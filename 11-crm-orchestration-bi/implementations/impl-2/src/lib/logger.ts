import pino from "pino";
import { config } from "../config.js";

export const logger = pino({
  level: config.LOG_LEVEL,
  ...(config.NODE_ENV === "development"
    ? {
        transport: {
          target: "pino-pretty",
          options: { colorize: true, translateTime: "SYS:standard" },
        },
      }
    : {}),
  redact: {
    paths: [
      "req.headers.authorization",
      "*.password",
      "*.token",
      "*.access_token",
      "*.refresh_token",
      "*.email",
      "*.phone",
    ],
    censor: "[REDACTED]",
  },
});

export type Logger = pino.Logger;
