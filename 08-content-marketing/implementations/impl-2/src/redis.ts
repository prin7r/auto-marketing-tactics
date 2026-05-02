import Redis from "ioredis";
import { getConfig } from "./config.js";

let _redis: Redis | null = null;

export function getRedis(): Redis {
  if (!_redis) {
    const cfg = getConfig();
    _redis = new Redis(cfg.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: null });
  }
  return _redis;
}

export async function closeRedis(): Promise<void> {
  if (_redis) {
    await _redis.quit();
    _redis = null;
  }
}
