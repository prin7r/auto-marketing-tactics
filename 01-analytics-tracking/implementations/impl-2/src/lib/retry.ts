export interface RetryOptions {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  /** Jitter factor 0–1; default 0.3 */
  jitter?: number;
  /** Called before each retry with attempt number (1-based) and last error */
  onRetry?: (attempt: number, error: Error) => void;
  /** Return true to NOT retry this error (e.g. 400 bad request) */
  abortOn?: (error: Error) => boolean;
}

const DEFAULT_OPTS: Required<Omit<RetryOptions, "onRetry" | "abortOn">> = {
  maxAttempts: 3,
  baseDelayMs: 500,
  maxDelayMs: 30_000,
  jitter: 0.3,
};

function calcDelay(attempt: number, opts: RetryOptions): number {
  const jitter = opts.jitter ?? DEFAULT_OPTS.jitter;
  const base = opts.baseDelayMs ?? DEFAULT_OPTS.baseDelayMs;
  const max = opts.maxDelayMs ?? DEFAULT_OPTS.maxDelayMs;
  const exponential = base * Math.pow(2, attempt - 1);
  const capped = Math.min(exponential, max);
  const noise = capped * jitter * Math.random();
  return Math.round(capped + noise);
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: Partial<RetryOptions> = {}
): Promise<T> {
  const config: RetryOptions = { ...DEFAULT_OPTS, ...opts };
  let lastError: Error = new Error("unknown");

  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      if (config.abortOn?.(lastError)) {
        throw lastError;
      }

      if (attempt === config.maxAttempts) {
        break;
      }

      config.onRetry?.(attempt, lastError);
      const delay = calcDelay(attempt, config);
      await sleep(delay);
    }
  }

  throw lastError;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Helper: check if an Axios error has a specific HTTP status */
export function isHttpStatus(err: Error, ...statuses: number[]): boolean {
  const anyErr = err as { response?: { status?: number } };
  return statuses.includes(anyErr?.response?.status ?? -1);
}
