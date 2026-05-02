import { Queue } from "bullmq";
import IORedis from "ioredis";
import { env } from "../config.js";

let _connection: IORedis | null = null;

export function getRedis(): IORedis {
  if (!_connection) {
    _connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });
  }
  return _connection;
}

export const QUEUES = {
  CATALOG_SYNC: "catalog-sync",
  CAPI_DISPATCH: "capi-dispatch",
  FEED_GENERATE: "feed-generate",
  CPA_RECONCILE: "cpa-reconcile",
} as const;

const _queues: Record<string, Queue> = {};

export function getQueue(name: string): Queue {
  if (!_queues[name]) {
    _queues[name] = new Queue(name, { connection: getRedis() });
  }
  return _queues[name];
}
