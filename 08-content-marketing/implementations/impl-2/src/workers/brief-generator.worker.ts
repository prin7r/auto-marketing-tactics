import { Worker, type Job } from "bullmq";
import { getConfig } from "../config.js";
import { getLogger } from "../lib/logger.js";
import { complete, parseJsonResponse, MODELS } from "../clients/anthropic.js";
import { getSurferSeoClient } from "../clients/surferseo.js";
import { getDb } from "../db.js";
import {
  buildBriefSystemPrompt,
  buildBriefUserPrompt,
  type BriefContext,
} from "../lib/prompts.js";

const log = getLogger("brief-generator.worker");

export const BRIEF_QUEUE = "brief-generator";

export interface BriefJobData {
  briefId: string;
  keyword: string;
  secondaryKeywords: string[];
  intent: "TOFU" | "MOFU" | "BOFU";
  wordCountTarget: number;
  audience: string;
  locale?: string;
}

export function startBriefGeneratorWorker(): Worker {
  const cfg = getConfig();

  const worker = new Worker<BriefJobData>(
    BRIEF_QUEUE,
    async (job: Job<BriefJobData>) => {
      const { briefId, keyword, locale = "en-US" } = job.data;
      log.info({ briefId, keyword }, "brief generation started");

      const db = getDb();

      // 1. Fetch SurferSEO data (optional — graceful degradation)
      let surferData: string | undefined;
      if (cfg.SURFERSEO_KEY) {
        try {
          const surfer = getSurferSeoClient();
          const brief = await surfer.getContentBrief(keyword, locale);
          surferData = JSON.stringify(brief.recommendations, null, 2);
        } catch (err) {
          log.warn({ err }, "SurferSEO unavailable — proceeding without");
        }
      }

      // 2. Build context
      const ctx: BriefContext = {
        keyword: job.data.keyword,
        secondaryKeywords: job.data.secondaryKeywords,
        intent: job.data.intent,
        wordCountTarget: job.data.wordCountTarget,
        audience: job.data.audience,
        surferData,
      };

      // 3. Generate brief via Claude Sonnet 4.6
      const raw = await complete(MODELS.SONNET, buildBriefSystemPrompt(), [
        { role: "user", content: buildBriefUserPrompt(ctx) },
      ]);

      const briefJson = parseJsonResponse<Record<string, unknown>>(raw);

      // 4. Persist
      await db.query(
        `UPDATE briefs
         SET status = 'generated',
             content = $1,
             updated_at = NOW()
         WHERE id = $2`,
        [JSON.stringify(briefJson), briefId],
      );

      // Log AI cost
      await db.query(
        `INSERT INTO ai_cost_log (entity_id, entity_type, model, operation, tokens_in, tokens_out)
         VALUES ($1, 'brief', $2, 'brief_generation', 0, 0)`,
        [briefId, MODELS.SONNET],
      );

      log.info({ briefId }, "brief generation complete");
      return { briefId, status: "generated" };
    },
    {
      connection: { url: cfg.REDIS_URL },
      concurrency: 3,
    },
  );

  worker.on("failed", (job, err) => {
    log.error({ jobId: job?.id, err }, "brief generation job failed");
  });

  return worker;
}
