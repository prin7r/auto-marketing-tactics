import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import { env } from "./config.js";
import { logger } from "./lib/logger.js";
import { closeDb } from "./lib/db.js";
import { healthRoutes } from "./routes/health.js";
import { repurposeRoutes } from "./routes/repurpose.js";
import { postsRoutes } from "./routes/posts.js";
import { podcastsRoutes } from "./routes/podcasts.js";
import { webinarsRoutes } from "./routes/webinars.js";
import { youtubeRoutes } from "./routes/youtube.js";
import { engagementRoutes } from "./routes/engagement.js";
import { startRepurposerWorker } from "./workers/repurposer.worker.js";
import { startCrossPosterWorker } from "./workers/cross-poster.worker.js";
import { startEngagementCollectorWorker, scheduleEngagementCollection } from "./workers/engagement-collector.worker.js";
import { startPodcastTranscoderWorker } from "./workers/podcast-transcoder.worker.js";

async function bootstrap(): Promise<void> {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      transport: env.NODE_ENV !== "production"
        ? { target: "pino-pretty", options: { colorize: true } }
        : undefined,
    },
  });

  await app.register(cors, { origin: true });
  await app.register(multipart, {
    limits: { fileSize: 2 * 1024 * 1024 * 1024 }, // 2 GB for video uploads
  });

  // Register routes
  await app.register(healthRoutes);
  await app.register(repurposeRoutes);
  await app.register(postsRoutes);
  await app.register(podcastsRoutes);
  await app.register(webinarsRoutes);
  await app.register(youtubeRoutes);
  await app.register(engagementRoutes);

  // Start BullMQ workers
  const workers = [
    startRepurposerWorker(),
    startCrossPosterWorker(),
    startEngagementCollectorWorker(),
    startPodcastTranscoderWorker(),
  ];
  logger.info(`[BOOT] Started ${workers.length} BullMQ workers`);

  // Schedule daily engagement collection
  await scheduleEngagementCollection();

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info({ signal }, "[SHUTDOWN] Shutting down gracefully");
    await app.close();
    for (const w of workers) await w.close();
    await closeDb();
    process.exit(0);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  await app.listen({ port: env.PORT, host: "0.0.0.0" });
  logger.info(`[BOOT] Thought-Leadership Engine listening on :${env.PORT}`);
}

bootstrap().catch((err) => {
  logger.error({ err }, "[BOOT] Fatal startup error");
  process.exit(1);
});
