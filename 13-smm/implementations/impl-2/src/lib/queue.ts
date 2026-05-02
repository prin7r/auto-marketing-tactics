import { Queue, type ConnectionOptions } from "bullmq";
import { config } from "../config.js";

function redisConnection(): ConnectionOptions {
  const url = new URL(config.REDIS_URL);
  return {
    host: url.hostname,
    port: Number(url.port) || 6379,
    password: url.password || undefined,
  };
}

let conn: ConnectionOptions | null = null;

export function getRedisConnection(): ConnectionOptions {
  if (!conn) conn = redisConnection();
  return conn;
}

const queues = new Map<string, Queue>();

export function getQueue(name: string): Queue {
  if (!queues.has(name)) {
    queues.set(name, new Queue(name, { connection: getRedisConnection() }));
  }
  return queues.get(name)!;
}

export const QUEUE_AYRSHARE = "ayrshare-post";
export const QUEUE_NATIVE = "native-post";
export const QUEUE_CAPTION = "caption-generate";
export const QUEUE_LISTENING = "listening-ingest";
export const QUEUE_COMMUNITY = "community-sync";
