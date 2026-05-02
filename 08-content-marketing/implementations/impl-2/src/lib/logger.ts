import pino from "pino";
import { getConfig } from "../config.js";

let _logger: pino.Logger | null = null;

export function getLogger(name?: string): pino.Logger {
  if (!_logger) {
    const cfg = getConfig();
    _logger = pino({
      level: cfg.LOG_LEVEL,
      transport:
        cfg.NODE_ENV !== "production"
          ? { target: "pino-pretty", options: { colorize: true } }
          : undefined,
    });
  }
  return name ? _logger.child({ name }) : _logger;
}
