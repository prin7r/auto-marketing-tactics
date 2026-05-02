import Fastify from "fastify";
import cors from "@fastify/cors";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";
import { getPool, closePool } from "./lib/db.js";

import { healthRoutes } from "./routes/health.js";
import { postsRoutes } from "./routes/posts.js";
import { reelsRoutes } from "./routes/reels.js";
import { storiesRoutes } from "./routes/stories.js";
import { listeningRoutes } from "./routes/listening.js";
import { communityRoutes } from "./routes/community.js";
import { influencersRoutes } from "./routes/influencers.js";
import { insightsRoutes } from "./routes/insights.js";

import { startAyrsharePosterWorker } from "./workers/ayrshare-poster.worker.js";
import { startNativePosterWorker } from "./workers/native-poster.worker.js";
import { startListeningIngestWorker } from "./workers/listening-ingest.worker.js";
import { startCommunitySyncWorker } from "./workers/community-sync.worker.js";
import { startCaptionGeneratorWorker } from "./workers/caption-generator.worker.js";

import { getQueue, QUEUE_LISTENING } from "./lib/queue.js";

const app = Fastify({
  loggerInstance: logger,
  disableRequestLogging: config.NODE_ENV === "production",
});

await app.register(cors, { origin: true });

await app.register(healthRoutes);
await app.register(postsRoutes);
await app.register(reelsRoutes);
await app.register(storiesRoutes);
await app.register(listeningRoutes);
await app.register(communityRoutes);
await app.register(influencersRoutes);
await app.register(insightsRoutes);

// ── Start BullMQ workers ──────────────────────────────────────────────────────
const workers = [
  startAyrsharePosterWorker(),
  startNativePosterWorker(),
  startListeningIngestWorker(),
  startCommunitySyncWorker(),
  startCaptionGeneratorWorker(),
];

logger.info({ workerCount: workers.length }, "[APP] Workers started");

// ── Schedule recurring Brand24 poll (every 5 min) ─────────────────────────────
await getQueue(QUEUE_LISTENING).add(
  "poll-init",
  { since: new Date(Date.now() - 5 * 60 * 1000).toISOString() },
  {
    repeat: { every: 5 * 60 * 1000 },
    jobId: "listening-poll-recurring",
  }
);

// ── Graceful shutdown ─────────────────────────────────────────────────────────
const shutdown = async (signal: string) => {
  logger.info({ signal }, "[APP] Shutting down");
  await app.close();
  await Promise.all(workers.map((w) => w.close()));
  await closePool();
  process.exit(0);
};

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

// ── Start listening ───────────────────────────────────────────────────────────
const address = await app.listen({ port: config.PORT, host: "0.0.0.0" });
logger.info({ address, marketMode: config.MARKET_MODE }, "[APP] Server started");

// Verify DB connectivity on startup
try {
  await getPool().query("SELECT 1");
  logger.info({}, "[APP] PostgreSQL connected");
} catch (err) {
  logger.error({ err }, "[APP] PostgreSQL connection failed");
}
