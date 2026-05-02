import { Queue } from "bullmq";
import { redis } from "./redis.js";

const connection = redis;

export const enrichAccountQueue = new Queue("cognism-enrich", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 2_000 },
    removeOnComplete: { count: 500 },
    removeOnFail: { count: 200 },
  },
});

export const bomboraSurgeQueue = new Queue("bombora-surge", {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: "fixed", delay: 10_000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  },
});

export const sixsenseScoringQueue = new Queue("sixsense-scoring", {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: "exponential", delay: 5_000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  },
});

export const apolloContactQueue = new Queue("apollo-contacts", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 3_000 },
    removeOnComplete: { count: 200 },
    removeOnFail: { count: 100 },
  },
});

export const icpScorerQueue = new Queue("icp-scorer", {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: "exponential", delay: 1_000 },
    removeOnComplete: { count: 500 },
    removeOnFail: { count: 200 },
  },
});
