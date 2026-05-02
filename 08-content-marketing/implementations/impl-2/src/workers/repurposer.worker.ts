import { Worker, type Job } from "bullmq";
import { getConfig } from "../config.js";
import { getLogger } from "../lib/logger.js";
import { complete, parseJsonResponse, MODELS } from "../clients/anthropic.js";
import { getDb } from "../db.js";
import {
  buildRepurposeSystemPrompt,
  buildRepurposeUserPrompt,
  type RepurposeContext,
} from "../lib/prompts.js";

const log = getLogger("repurposer.worker");

export const REPURPOSER_QUEUE = "repurposer";

const PLATFORMS: RepurposeContext["targetPlatform"][] = [
  "twitter_thread",
  "linkedin",
  "telegram",
];

export interface RepurposerJobData {
  repurposeId: string;
  publicationId: string;
  title: string;
  content: string;
  platforms?: RepurposeContext["targetPlatform"][];
}

export function startRepurposerWorker(): Worker {
  const cfg = getConfig();

  const worker = new Worker<RepurposerJobData>(
    REPURPOSER_QUEUE,
    async (job: Job<RepurposerJobData>) => {
      const { repurposeId, publicationId, title, content } = job.data;
      const platforms = job.data.platforms ?? PLATFORMS;

      log.info({ repurposeId, publicationId, platforms }, "repurpose started");

      const db = getDb();
      const results: Record<string, string | string[]> = {};

      for (const platform of platforms) {
        const ctx: RepurposeContext = {
          articleTitle: title,
          articleBody: content,
          targetPlatform: platform,
        };

        const raw = await complete(
          MODELS.SONNET,
          buildRepurposeSystemPrompt(platform),
          [{ role: "user", content: buildRepurposeUserPrompt(ctx) }],
        );

        const parsed = parseJsonResponse<Record<string, unknown>>(raw);

        if (platform === "twitter_thread") {
          results.twitter_thread = (parsed.tweets as string[]) ?? [];
        } else if (platform === "linkedin") {
          results.linkedin = (parsed.post as string) ?? "";
        } else if (platform === "telegram") {
          results.telegram = (parsed.message as string) ?? "";
        }

        log.debug({ repurposeId, platform }, "platform variant generated");
      }

      await db.query(
        `UPDATE repurposes
         SET status = 'generated',
             variants = $1,
             updated_at = NOW()
         WHERE id = $2`,
        [JSON.stringify(results), repurposeId],
      );

      await db.query(
        `INSERT INTO ai_cost_log (entity_id, entity_type, model, operation, tokens_in, tokens_out)
         VALUES ($1, 'repurpose', $2, 'repurpose_generation', 0, 0)`,
        [repurposeId, MODELS.SONNET],
      );

      log.info({ repurposeId }, "repurpose complete");
      return { repurposeId, platforms };
    },
    {
      connection: { url: cfg.REDIS_URL },
      concurrency: 3,
    },
  );

  worker.on("failed", (job, err) => {
    log.error({ jobId: job?.id, err }, "repurposer job failed");
  });

  return worker;
}
