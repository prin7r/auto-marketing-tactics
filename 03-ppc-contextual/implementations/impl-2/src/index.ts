import Fastify from "fastify";
import helmet from "@fastify/helmet";
import cors from "@fastify/cors";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";
import { testConnection } from "./db.js";

// Routes
import { healthRoutes } from "./routes/health.js";
import { campaignRoutes } from "./routes/campaigns.js";
import { biddingRoutes } from "./routes/bidding.js";
import { performanceRoutes } from "./routes/performance.js";
import { negativeKeywordRoutes } from "./routes/negative-keywords.js";
import { eridRoutes } from "./routes/erid.js";

// Workers
import {
  startGoogleAdsSyncWorker,
  scheduleGoogleAdsSync,
} from "./workers/google-ads-sync.worker.js";
import {
  startYandexDirectSyncWorker,
  scheduleYandexDirectSync,
} from "./workers/yandex-direct-sync.worker.js";
import {
  startPmaxAssetRotatorWorker,
  schedulePmaxAssetRotation,
} from "./workers/pmax-asset-rotator.worker.js";
import {
  startBidOptimizerWorker,
  scheduleBidOptimizer,
} from "./workers/bid-optimizer.worker.js";

async function bootstrap(): Promise<void> {
  // ── Fastify ──────────────────────────────────────────────────────────────
  const app = Fastify({
    loggerInstance: logger,
    trustProxy: true,
  });

  await app.register(helmet);
  await app.register(cors, {
    origin: config.NODE_ENV === "production" ? false : true,
  });

  // ── Routes ───────────────────────────────────────────────────────────────
  await app.register(healthRoutes);
  await app.register(campaignRoutes, { prefix: "/api/v1" });
  await app.register(biddingRoutes, { prefix: "/api/v1" });
  await app.register(performanceRoutes, { prefix: "/api/v1" });
  await app.register(negativeKeywordRoutes, { prefix: "/api/v1" });
  await app.register(eridRoutes, { prefix: "/api/v1" });

  // ── Database ─────────────────────────────────────────────────────────────
  await testConnection();

  // ── Workers ──────────────────────────────────────────────────────────────
  const workers = [
    startGoogleAdsSyncWorker(),
    startYandexDirectSyncWorker(),
    startPmaxAssetRotatorWorker(),
    startBidOptimizerWorker(),
  ];

  // Schedule recurring jobs
  await Promise.all([
    scheduleGoogleAdsSync(),
    scheduleYandexDirectSync(),
    schedulePmaxAssetRotation(),
    scheduleBidOptimizer(),
  ]);

  logger.info("[APP] All workers started and jobs scheduled");

  // ── Graceful shutdown ────────────────────────────────────────────────────
  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, "[APP] Shutting down gracefully");

    await app.close();
    await Promise.all(workers.map((w) => w.close()));

    logger.info("[APP] Shutdown complete");
    process.exit(0);
  };

  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));

  // ── Start listening ──────────────────────────────────────────────────────
  await app.listen({ port: config.PORT, host: "0.0.0.0" });
  logger.info({ port: config.PORT }, "[APP] PPC Contextual impl-2 started");
}

bootstrap().catch((err) => {
  logger.fatal({ err }, "[APP] Fatal startup error");
  process.exit(1);
});
