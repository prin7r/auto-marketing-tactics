import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";
import { healthRoutes } from "./routes/health.js";
import { campaignRoutes } from "./routes/campaigns.js";
import { audienceRoutes } from "./routes/audiences.js";
import { creativeRoutes } from "./routes/creatives.js";
import { insightsRoutes } from "./routes/insights.js";
import { startWorkers } from "./workers/index.js";

const app = Fastify({
  logger: logger as never,
  trustProxy: true,
});

await app.register(helmet);
await app.register(cors, { origin: config.NODE_ENV === "production" ? false : true });
await app.register(rateLimit, {
  max: 100,
  timeWindow: "1 minute",
});

// Routes
await app.register(healthRoutes, { prefix: "/health" });
await app.register(campaignRoutes, { prefix: "/campaigns" });
await app.register(audienceRoutes, { prefix: "/audiences" });
await app.register(creativeRoutes, { prefix: "/creatives" });
await app.register(insightsRoutes, { prefix: "/insights" });

// Start background workers
await startWorkers();

try {
  await app.listen({ port: config.PORT, host: "0.0.0.0" });
  logger.info(`[IMPL2] Social targeting API listening on port ${config.PORT}`);
} catch (err) {
  logger.error({ err }, "[IMPL2] Failed to start server");
  process.exit(1);
}

// Graceful shutdown
const shutdown = async (signal: string) => {
  logger.info(`[IMPL2] Received ${signal}, shutting down`);
  await app.close();
  process.exit(0);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
