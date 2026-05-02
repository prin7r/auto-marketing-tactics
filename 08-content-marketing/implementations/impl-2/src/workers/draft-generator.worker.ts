import { Worker, type Job } from "bullmq";
import type Redis from "ioredis";
import { getConfig } from "../config.js";
import { getLogger } from "../lib/logger.js";
import { complete, parseJsonResponse, MODELS } from "../clients/anthropic.js";
import { getRedis } from "../redis.js";
import { getDb } from "../db.js";
import {
  buildOutlineSystemPrompt,
  buildOutlineUserPrompt,
  buildSectionSystemPrompt,
  buildSectionUserPrompt,
  buildFinalAssemblySystemPrompt,
  buildFinalAssemblyUserPrompt,
} from "../lib/prompts.js";

const log = getLogger("draft-generator.worker");

export const DRAFT_QUEUE = "draft-generator";
const CACHE_TTL = 60 * 60 * 24 * 7; // 7 days

export interface DraftJobData {
  draftId: string;
  briefId: string;
  keyword: string;
  title: string;
  outline: string;
  targetWordCount: number;
}

interface SectionPlan {
  h2: string;
  h3s: string[];
  keyPoints: string[];
  wordCount: number;
}

interface OutlinePlan {
  sections: SectionPlan[];
}

async function getCached(redis: Redis, key: string): Promise<string | null> {
  return redis.get(key);
}

async function setCache(redis: Redis, key: string, value: string): Promise<void> {
  await redis.set(key, value, "EX", CACHE_TTL);
}

export function startDraftGeneratorWorker(): Worker {
  const cfg = getConfig();

  const worker = new Worker<DraftJobData>(
    DRAFT_QUEUE,
    async (job: Job<DraftJobData>) => {
      const { draftId, keyword, title, outline, targetWordCount } = job.data;
      log.info({ draftId, keyword }, "draft generation started");

      const db = getDb();
      const redis = getRedis();

      // ── Step 1: Generate section outline ─────────────────────────────────
      const outlineCacheKey = `outline:${draftId}`;
      let outlineRaw = await getCached(redis, outlineCacheKey);

      if (!outlineRaw) {
        outlineRaw = await complete(MODELS.SONNET, buildOutlineSystemPrompt(), [
          {
            role: "user",
            content: buildOutlineUserPrompt({ briefId: job.data.briefId, keyword, outline, targetWordCount }),
          },
        ]);
        await setCache(redis, outlineCacheKey, outlineRaw);
        log.debug({ draftId }, "outline generated and cached");
      } else {
        log.debug({ draftId }, "outline loaded from cache");
      }

      const plan = parseJsonResponse<OutlinePlan>(outlineRaw);

      // ── Step 2: Generate each section with chaining ───────────────────────
      const sectionTexts: string[] = [];
      for (let i = 0; i < plan.sections.length; i++) {
        const sec = plan.sections[i];
        const secCacheKey = `section:${draftId}:${i}`;
        let sectionText = await getCached(redis, secCacheKey);

        if (!sectionText) {
          sectionText = await complete(
            MODELS.SONNET,
            buildSectionSystemPrompt(),
            [
              {
                role: "user",
                content: buildSectionUserPrompt(
                  sec.h2,
                  sec.keyPoints,
                  sec.wordCount,
                  sectionTexts[i - 1],
                ),
              },
            ],
          );
          await setCache(redis, secCacheKey, sectionText);
          log.debug({ draftId, section: i, h2: sec.h2 }, "section generated and cached");
        } else {
          log.debug({ draftId, section: i }, "section loaded from cache");
        }

        sectionTexts.push(sectionText);
      }

      // ── Step 3: Final assembly pass ───────────────────────────────────────
      const assemblyCacheKey = `assembly:${draftId}`;
      let finalContent = await getCached(redis, assemblyCacheKey);

      if (!finalContent) {
        finalContent = await complete(
          MODELS.SONNET,
          buildFinalAssemblySystemPrompt(),
          [
            {
              role: "user",
              content: buildFinalAssemblyUserPrompt(title, sectionTexts),
            },
          ],
        );
        await setCache(redis, assemblyCacheKey, finalContent);
        log.debug({ draftId }, "assembly complete and cached");
      } else {
        log.debug({ draftId }, "assembly loaded from cache");
      }

      // ── Persist ───────────────────────────────────────────────────────────
      await db.query(
        `UPDATE drafts
         SET status = 'generated',
             content = $1,
             updated_at = NOW()
         WHERE id = $2`,
        [finalContent, draftId],
      );

      await db.query(
        `INSERT INTO ai_cost_log (entity_id, entity_type, model, operation, tokens_in, tokens_out)
         VALUES ($1, 'draft', $2, 'draft_generation', 0, 0)`,
        [draftId, MODELS.SONNET],
      );

      log.info({ draftId }, "draft generation complete");
      return { draftId, status: "generated" };
    },
    {
      connection: { url: cfg.REDIS_URL },
      concurrency: 2,
    },
  );

  worker.on("failed", (job, err) => {
    log.error({ jobId: job?.id, err }, "draft generation job failed");
  });

  return worker;
}
