import pino from "pino";
import { config } from "../config.js";

export const logger = pino({
  level: config.LOG_LEVEL,
  transport:
    config.NODE_ENV !== "production"
      ? { target: "pino-pretty", options: { colorize: true } }
      : undefined,
  base: { service: "abm-personalization-impl-2" },
  redact: {
    // Never log raw PII in plaintext
    paths: ["req.headers.authorization", "*.ip", "*.ipAddress", "*.email"],
    censor: "[REDACTED]",
  },
});

export type Logger = typeof logger;
