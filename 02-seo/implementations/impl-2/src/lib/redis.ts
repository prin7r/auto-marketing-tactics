import Redis from "ioredis";
import { config } from "../config.js";
import { logger } from "./logger.js";

let _redis: Redis | null = null;

export function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: null, // required by BullMQ
      lazyConnect: false,
      enableReadyCheck: true,
    });
    _redis.on("error", (err) => {
      logger.error({ err }, "[REDIS] Connection error");
    });
    _redis.on("connect", () => {
      logger.info("[REDIS] Connected");
    });
  }
  return _redis;
}

export async function closeRedis(): Promise<void> {
  if (_redis) {
    await _redis.quit();
    _redis = null;
  }
}
