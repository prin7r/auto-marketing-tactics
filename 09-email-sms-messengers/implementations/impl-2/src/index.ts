/**
 * Entry point — Fastify API server
 * Dual-track Email/SMS/Messengers: Customer.io (GLOBAL) + Unisender+Mindbox+Wazzup (RU)
 */
import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import { env } from "./config.js";
import { logger } from "./lib/logger.js";
import { healthRoutes } from "./routes/health.js";
import { usersRoutes } from "./routes/users.js";
import { eventsRoutes } from "./routes/events.js";
import { broadcastsRoutes } from "./routes/broadcasts.js";
import { journeysRoutes } from "./routes/journeys.js";
import { unsubscribeRoutes } from "./routes/unsubscribe.js";
import { pushRoutes } from "./routes/push.js";

const app = Fastify({
  logger: false, // We use pino directly
  trustProxy: true,
});

// Security middleware
await app.register(helmet, { contentSecurityPolicy: false });
await app.register(cors, { origin: false });

// Content-type parser for List-Unsubscribe-Post (RFC 8058)
app.addContentTypeParser(
  "application/x-www-form-urlencoded",
  { parseAs: "string" },
  (_req, body, done) => {
    try {
      const parsed: Record<string, string> = {};
      for (const pair of String(body).split("&")) {
        const [k, v] = pair.split("=");
        if (k) parsed[decodeURIComponent(k)] = decodeURIComponent(v ?? "");
      }
      done(null, parsed);
    } catch (err) {
      done(err as Error, undefined);
    }
  }
);

// Routes
await app.register(healthRoutes);
await app.register(usersRoutes);
await app.register(eventsRoutes);
await app.register(broadcastsRoutes);
await app.register(journeysRoutes);
await app.register(unsubscribeRoutes);
await app.register(pushRoutes);

// Start
try {
  await app.listen({ port: env.PORT, host: "0.0.0.0" });
  logger.info({ port: env.PORT, env: env.NODE_ENV }, "server started");
} catch (err) {
  logger.fatal({ err }, "server failed to start");
  process.exit(1);
}

// Graceful shutdown
const shutdown = async (): Promise<void> => {
  logger.info("shutting down...");
  await app.close();
  process.exit(0);
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
