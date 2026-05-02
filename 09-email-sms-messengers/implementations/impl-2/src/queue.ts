import { Queue } from "bullmq";
import { env } from "./config.js";

const connection = { url: env.REDIS_URL };

export const broadcastQueue = new Queue("broadcast", { connection });
export const bounceQueue = new Queue("bounce-sync", { connection });
export const cleanerQueue = new Queue("list-cleaner", { connection });
export const dkimQueue = new Queue("dkim-checker", { connection });
