import pino from "pino";

let _logger: pino.Logger | null = null;

export function getLogger(): pino.Logger {
  if (!_logger) {
    const level =
      (process.env["LOG_LEVEL"] as pino.Level | undefined) ?? "info";
    _logger = pino({
      level,
      transport:
        process.env["NODE_ENV"] !== "production"
          ? { target: "pino-pretty", options: { colorize: true } }
          : undefined,
    });
  }
  return _logger;
}

export default getLogger;
