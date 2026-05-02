/**
 * Rank Tracker Worker — Rush Analytics API polling
 * Rush Analytics: https://rush-analytics.ru/api
 * Polls daily for keyword positions (RU market)
 */
import { Worker, Queue, type Job } from "bullmq";
import axios from "axios";
import Bottleneck from "bottleneck";
import { getRedis } from "../lib/redis.js";
import { query } from "../lib/db.js";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

interface RankTrackerPayload {
  project_id?: string; // Rush Analytics project ID
  date?: string;
}

interface RushKeywordPosition {
  keyword: string;
  position: number | null;
  url: string | null;
  region: string;
  engine: "yandex" | "google";
  date: string;
}

interface RushProjectsResponse {
  projects: Array<{ id: string; name: string; domain: string }>;
}

interface RushPositionsResponse {
  positions: RushKeywordPosition[];
}

const RUSH_BASE = "https://api.rush-analytics.ru/v1";

// Rush: conservative rate limit
const limiter = new Bottleneck({ maxConcurrent: 2, minTime: 500 });

const rushClient = axios.create({
  baseURL: RUSH_BASE,
  headers: {
    "X-Api-Key": config.RUSH_ANALYTICS_KEY,
    Accept: "application/json",
  },
  timeout: 30_000,
});

async function fetchProjects(): Promise<Array<{ id: string; domain: string }>> {
  return limiter.schedule(async () => {
    const resp = await rushClient.get<RushProjectsResponse>("/projects");
    return resp.data.projects.map((p) => ({ id: p.id, domain: p.domain }));
  });
}

async function fetchPositions(
  projectId: string,
  date: string
): Promise<RushKeywordPosition[]> {
  return limiter.schedule(async () => {
    const resp = await rushClient.get<RushPositionsResponse>(`/projects/${projectId}/positions`, {
      params: { date },
    });
    return resp.data.positions;
  });
}

async function runRankTracker(job: Job<RankTrackerPayload>): Promise<void> {
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const targetDate = job.data.date ?? yesterday;

  logger.info({ date: targetDate }, "[RANK_TRACKER] Starting Rush Analytics poll");

  let projects: Array<{ id: string; domain: string }>;
  try {
    projects = await fetchProjects();
  } catch (err) {
    logger.error({ err }, "[RANK_TRACKER] Failed to fetch projects");
    throw err;
  }

  let totalPositions = 0;
  for (const project of projects) {
    if (job.data.project_id && project.id !== job.data.project_id) continue;

    try {
      const positions = await fetchPositions(project.id, targetDate);

      for (const pos of positions) {
        await query(
          `INSERT INTO rankings_rush (project_id, domain, keyword, position, url, region, engine, date)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (project_id, keyword, region, engine, date) DO UPDATE
             SET position = EXCLUDED.position, url = EXCLUDED.url`,
          [
            project.id,
            project.domain,
            pos.keyword,
            pos.position,
            pos.url,
            pos.region,
            pos.engine,
            pos.date,
          ]
        );
        totalPositions++;
      }

      logger.info({ projectId: project.id, positions: positions.length }, "[RANK_TRACKER] Project positions saved");
    } catch (err) {
      logger.warn({ projectId: project.id, err }, "[RANK_TRACKER] Failed to fetch positions for project");
    }
  }

  logger.info({ totalPositions, date: targetDate }, "[RANK_TRACKER] Rank tracking complete");
  await job.updateProgress(100);
}

const worker = new Worker<RankTrackerPayload>("rank-tracker", runRankTracker, {
  connection: getRedis(),
  concurrency: 1,
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err }, "[RANK_TRACKER] Job failed");
});

worker.on("completed", (job) => {
  logger.info({ jobId: job.id }, "[RANK_TRACKER] Job completed");
});

const queue = new Queue<RankTrackerPayload>("rank-tracker", { connection: getRedis() });

async function scheduleDailySync() {
  await queue.add(
    "daily-rank-tracker",
    {},
    {
      repeat: { pattern: "0 9 * * *" }, // 09:00 UTC daily
      jobId: "rank-tracker-daily",
    }
  );
  logger.info("[RANK_TRACKER] Daily sync scheduled (09:00 UTC)");
}

scheduleDailySync().catch((err) => {
  logger.error({ err }, "[RANK_TRACKER] Failed to schedule daily job");
});

logger.info("[RANK_TRACKER] Worker started");
