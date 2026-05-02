import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import { getConfig } from "./config.js";
import { getLogger } from "./lib/logger.js";
import { healthRoutes } from "./routes/health.js";
import { briefRoutes } from "./routes/briefs.js";
import { draftRoutes } from "./routes/drafts.js";
import { reviewRoutes } from "./routes/review.js";
import { publishRoutes } from "./routes/publish.js";
import { repurposeRoutes } from "./routes/repurpose.js";
import { startBriefGeneratorWorker } from "./workers/brief-generator.worker.js";
import { startDraftGeneratorWorker } from "./workers/draft-generator.worker.js";
import { startUniquenessCheckerWorker } from "./workers/uniqueness-checker.worker.js";
import { startPublisherWorker } from "./workers/publisher.worker.js";
import { startRepurposerWorker } from "./workers/repurposer.worker.js";
import { closeDb } from "./db.js";
import { closeRedis } from "./redis.js";

async function main(): Promise<void> {
  const cfg = getConfig();
  const log = getLogger("main");

  const app = Fastify({
    logger: false, // using pino directly
    disableRequestLogging: true,
  });

  await app.register(cors, { origin: true });
  await app.register(helmet);

  // Routes
  await app.register(healthRoutes);
  await app.register(briefRoutes);
  await app.register(draftRoutes);
  await app.register(reviewRoutes);
  await app.register(publishRoutes);
  await app.register(repurposeRoutes);

  // BullMQ workers
  const workers = [
    startBriefGeneratorWorker(),
    startDraftGeneratorWorker(),
    startUniquenessCheckerWorker(),
    startPublisherWorker(),
    startRepurposerWorker(),
  ];

  // Graceful shutdown
  const shutdown = async (signal: string): Promise<void> => {
    log.info({ signal }, "shutting down");
    await app.close();
    await Promise.all(workers.map((w) => w.close()));
    await closeDb();
    await closeRedis();
    process.exit(0);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  await app.listen({ port: cfg.PORT, host: "0.0.0.0" });
  log.info({ port: cfg.PORT, env: cfg.NODE_ENV }, "server started");
}

main().catch((err: unknown) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
