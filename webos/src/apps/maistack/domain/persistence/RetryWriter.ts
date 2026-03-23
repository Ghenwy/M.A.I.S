// RetryWriter: exponential backoff with jitter for async persistence operations.
// Pure TypeScript — no framework deps (hexagonal domain layer).

export interface RetryOptions {
  maxRetries?: number;   // default 3
  baseDelayMs?: number;  // default 1000
  backoffFactor?: number; // default 2
}

export class PersistenceError extends Error {
  constructor(
    message: string,
    public readonly attemptCount: number,
    public readonly cause: unknown,
  ) {
    super(message);
    this.name = 'PersistenceError';
  }
}

/**
 * Retries an async operation with exponential backoff and jitter.
 * Throws PersistenceError on final failure.
 */
export async function retryAsync<T>(
  fn: () => Promise<T>,
  opts?: RetryOptions,
): Promise<T> {
  const maxRetries = opts?.maxRetries ?? 3;
  const baseDelayMs = opts?.baseDelayMs ?? 1_000;
  const backoffFactor = opts?.backoffFactor ?? 2;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        // Jitter: randomize delay to avoid thundering herd on server recovery
        const delay = baseDelayMs * Math.pow(backoffFactor, attempt) * (0.5 + Math.random());
        await new Promise<void>((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw new PersistenceError(
    `Operation failed after ${maxRetries + 1} attempts`,
    maxRetries + 1,
    lastError,
  );
}
