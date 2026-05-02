import IORedis from "ioredis";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";

export const redis = new IORedis(config.REDIS_URL, {
  maxRetriesPerRequest: null, // required by BullMQ
  enableReadyCheck: false,
  retryStrategy: (times) => {
    if (times > 10) {
      logger.error("[REDIS] Max reconnection attempts reached");
      return null;
    }
    return Math.min(times * 100, 3000);
  },
});

redis.on("error", (err) => {
  logger.error({ error: err.message }, "[REDIS] Connection error");
});

redis.on("connect", () => {
  logger.info("[REDIS] Connected");
});

export async function closeRedis(): Promise<void> {
  await redis.quit();
  logger.info("[REDIS] Connection closed");
}
