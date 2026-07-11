import { logger } from './logger';

export interface RetryOptions {
  /** Total attempts = 1 + retries. */
  retries: number;
  /** Base delay in ms; grows exponentially per attempt. */
  baseMs: number;
  /** Upper bound on any single backoff delay. */
  maxDelayMs?: number;
  /** Optional label for log lines. */
  label?: string;
  /** Return false to stop retrying a given error immediately. */
  shouldRetry?: (error: unknown) => boolean;
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Run `fn` with exponential backoff + full jitter.
 *
 * Delay for attempt n (0-indexed): min(maxDelay, baseMs * 2^n) with jitter in
 * [0, delay]. Jitter avoids thundering-herd retries when many batches fail at
 * once (e.g. a provider blip).
 */
export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryOptions
): Promise<T> {
  const { retries, baseMs, maxDelayMs = 15_000, label = 'operation', shouldRetry } = options;

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn(attempt);
    } catch (error) {
      lastError = error;

      const retryable = shouldRetry ? shouldRetry(error) : true;
      const attemptsLeft = retries - attempt;

      if (!retryable || attemptsLeft <= 0) {
        break;
      }

      const exp = baseMs * 2 ** attempt;
      const capped = Math.min(maxDelayMs, exp);
      // Full jitter — a random point in [0, capped].
      const delay = Math.floor(Math.random() * capped);

      logger.warn(
        { label, attempt: attempt + 1, totalAttempts: retries + 1, delay, err: errMessage(error) },
        `${label} failed; retrying after backoff`
      );

      await sleep(delay);
    }
  }

  throw lastError;
}

function errMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
