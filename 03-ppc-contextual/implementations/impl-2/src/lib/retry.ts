import pRetry, { type Options as PRetryOptions } from "p-retry";
import { logger } from "./logger.js";

export interface RetryOptions extends PRetryOptions {
  operationName?: string;
}

/**
 * Retry wrapper with exponential backoff.
 * Respects rate-limit (429) and server error (5xx) responses.
 */
export async function withRetry<T>(
  fn: (attemptNumber: number) => Promise<T>,
  opts: RetryOptions = {}
): Promise<T> {
  const { operationName = "operation", ...retryOpts } = opts;

  return pRetry(fn, {
    retries: 5,
    minTimeout: 1000,
    maxTimeout: 30_000,
    factor: 2,
    onFailedAttempt(error) {
      logger.warn(
        {
          operationName,
          attempt: error.attemptNumber,
          retriesLeft: error.retriesLeft,
          message: error.message,
        },
        "[RETRY] attempt failed"
      );
    },
    ...retryOpts,
  });
}

/**
 * Determine if an HTTP status code is retryable.
 */
export function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status < 600);
}
