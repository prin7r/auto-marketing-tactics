import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { Pool } from "pg";
import Redis from "ioredis";
import { Queue } from "bullmq";

import { getConfig } from "./config.js";
import { getLogger } from "./lib/logger.js";

import { healthRoutes } from "./routes/health.js";
import { mentionRoutes } from "./routes/mentions.js";
import { journalistRoutes } from "./routes/journalists.js";
import { pitchRoutes } from "./routes/pitches.js";
import { pressReleaseRoutes } from "./routes/press-releases.js";
import { influencerRoutes } from "./routes/influencers.js";

import { Brand24Client } from "./clients/brand24.js";
import { YouScanClient } from "./clients/youscan.js";
import { MuckRackClient } from "./clients/muckrack.js";
import { HypeAuditorClient } from "./clients/hypeauditor.js";
import { TrendHeroClient } from "./clients/trendhero.js";
import { MtsOrdClient } from "./clients/mts-ord.js";
import { AnthropicClient } from "./clients/anthropic.js";

import { createMentionIngestWorker } from "./workers/mention-ingest.worker.js";
import { createCrisisDetectorWorker } from "./workers/crisis-detector.worker.js";
import { createPitchPersonalizerWorker } from "./workers/pitch-personalizer.worker.js";
import { createEridRegistrarWorker } from "./workers/erid-registrar.worker.js";
import { createInfluencerFraudCheckWorker } from "./workers/influencer-fraud-check.worker.js";

async function main(): Promise<void> {
  const config = getConfig();
  const log = getLogger();

  // ── Infrastructure ────────────────────────────────────────────────────────

  const db = new Pool({ connectionString: config.DATABASE_URL });
  const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });

  // ── API Clients ───────────────────────────────────────────────────────────

  const brand24 = new Brand24Client(config.BRAND24_TOKEN);
  const youscan = new YouScanClient(config.YOUSCAN_TOKEN);
  const muckrack = new MuckRackClient(config.MUCKRACK_KEY);
  const hypeauditor = new HypeAuditorClient(config.HYPEAUDITOR_KEY);
  const trendHero = new TrendHeroClient(config.TRENDHERO_KEY);
  const mtsOrd = new MtsOrdClient(
    config.MTS_ORD_LOGIN,
    config.MTS_ORD_PASSWORD,
    config.MTS_ORD_BASE_URL
  );
  const anthropic = new AnthropicClient(config.ANTHROPIC_API_KEY);

  // ── BullMQ Queues ─────────────────────────────────────────────────────────

  const mentionIngestQueue = new Queue("mention-ingest", { connection: redis });
  const crisisQueue = new Queue("detect-crisis", { connection: redis });
  const pitchQueue = new Queue("personalize-pitch", { connection: redis });
  const eridQueue = new Queue("register-erid", { connection: redis });
  const fraudQueue = new Queue("fraud-check", { connection: redis });
  const alertQueue = new Queue("alerts", { connection: redis });

  // ── Workers ───────────────────────────────────────────────────────────────

  const workers = [
    createMentionIngestWorker({ redis, db, brand24, youscan }),
    createCrisisDetectorWorker({ redis, db, alertQueue }),
    createPitchPersonalizerWorker({ redis, db, anthropic, muckrack }),
    createEridRegistrarWorker({ redis, db, mtsOrd }),
    createInfluencerFraudCheckWorker({ redis, db, trendHero }),
  ];

  // ── Scheduled polling (every 60 min) ─────────────────────────────────────

  const schedulePolling = async (): Promise<void> => {
    await mentionIngestQueue.add(
      "ingest-mentions",
      {
        brand24ProjectIds: config.BRAND24_PROJECT_IDS,
        youScanTopicIds: config.YOUSCAN_TOPIC_IDS,
        sinceMinutes: 65, // slight overlap to avoid gaps
      },
      {
        repeat: { every: 60 * 60 * 1000 },
        jobId: "scheduled-ingest",
      }
    );
    await crisisQueue.add(
      "detect-crisis",
      { windowMinutes: config.CRISIS_WINDOW_MINUTES },
      {
        repeat: { every: 15 * 60 * 1000 }, // every 15 min
        jobId: "scheduled-crisis-check",
      }
    );
  };

  // ── Fastify App ───────────────────────────────────────────────────────────

  const app = Fastify({
    logger: false, // using pino directly
  });

  await app.register(cors, { origin: true });
  await app.register(helmet);
  await app.register(rateLimit, {
    max: 200,
    timeWindow: "1 minute",
  });

  // Routes
  await app.register(healthRoutes, { db, redis });
  await app.register(mentionRoutes, { db });
  await app.register(journalistRoutes, { db, muckrack });
  await app.register(pitchRoutes, { db, anthropic, muckrack, pitchQueue });
  await app.register(pressReleaseRoutes, { db, anthropic });
  await app.register(influencerRoutes, { db, hypeauditor, mtsOrd, eridQueue, fraudQueue });

  // ── Startup ───────────────────────────────────────────────────────────────

  await db.query("SELECT 1"); // verify DB connection
  await redis.ping();         // verify Redis connection
  await schedulePolling();

  const address = await app.listen({ port: config.PORT, host: "0.0.0.0" });
  log.info({ address }, "PR Media Stack impl-2 started");

  // ── Graceful shutdown ─────────────────────────────────────────────────────

  const shutdown = async (): Promise<void> => {
    log.info("shutting down...");
    await app.close();
    await Promise.all(workers.map((w) => w.close()));
    await Promise.all([
      mentionIngestQueue.close(),
      crisisQueue.close(),
      pitchQueue.close(),
      eridQueue.close(),
      fraudQueue.close(),
      alertQueue.close(),
    ]);
    await db.end();
    redis.disconnect();
    process.exit(0);
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main().catch((err) => {
  console.error("fatal startup error:", err);
  process.exit(1);
});
