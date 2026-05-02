import pino from "pino";
import { config } from "../config.js";

export const logger = pino({
  level: config.LOG_LEVEL,
  transport:
    config.NODE_ENV !== "production"
      ? { target: "pino-pretty", options: { colorize: true, translateTime: "SYS:standard" } }
      : undefined,
  base: { service: "intent-abm" },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers['x-api-key']",
      "*.cognism_token",
      "*.apollo_key",
      "*.bombora_key",
      "*.sixsense_key",
      "*.clearbit_key",
      "*.linkedin_token",
    ],
    censor: "[REDACTED]",
  },
});

export type Logger = typeof logger;
