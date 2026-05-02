import pino from "pino";
import { cfg } from "../config.js";

export function createLogger(name: string): pino.Logger {
  return pino({
    name,
    level: cfg.LOG_LEVEL,
    transport:
      cfg.NODE_ENV !== "production"
        ? { target: "pino-pretty", options: { colorize: true } }
        : undefined,
    base: { service: "analytics-impl2" },
    serializers: {
      err: pino.stdSerializers.err,
      req: pino.stdSerializers.req,
      res: pino.stdSerializers.res,
    },
  });
}

export const logger = createLogger("root");
