/**
 * Concurrency limiter for shell-stream endpoint.
 *
 * Prevents abuse by limiting simultaneous SSE streams per session and per IP.
 * The limiter is module-level singleton: one instance for the entire server process.
 *
 * Limits (P2-2):
 *   MAX_STREAMS_PER_SESSION = 2  (same chat session cannot have > 2 concurrent streams)
 *   MAX_STREAMS_PER_IP      = 3  (per client IP across all sessions)
 */

const MAX_STREAMS_PER_SESSION = 2;
const MAX_STREAMS_PER_IP = 3;

const sessionCounts = new Map<string, number>();
const ipCounts = new Map<string, number>();

export interface AcquireResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Attempt to acquire a slot for the given session and IP.
 * Returns { allowed: true } on success; { allowed: false, reason } on limit breach.
 * Must be paired with a release() call in a try/finally block.
 */
export function acquire(sessionId: string | undefined, ip: string): AcquireResult {
  const ipCount = ipCounts.get(ip) ?? 0;
  if (ipCount >= MAX_STREAMS_PER_IP) {
    return {
      allowed: false,
      reason: `Too many concurrent streams from this IP (max ${MAX_STREAMS_PER_IP})`,
    };
  }

  if (sessionId) {
    const sessionCount = sessionCounts.get(sessionId) ?? 0;
    if (sessionCount >= MAX_STREAMS_PER_SESSION) {
      return {
        allowed: false,
        reason: `Too many concurrent streams for this session (max ${MAX_STREAMS_PER_SESSION})`,
      };
    }
    sessionCounts.set(sessionId, sessionCount + 1);
  }

  ipCounts.set(ip, ipCount + 1);
  return { allowed: true };
}

/**
 * Release a previously acquired slot.
 * Safe to call even if no slot was acquired (counts are clamped at 0).
 */
export function release(sessionId: string | undefined, ip: string): void {
  if (sessionId) {
    const count = sessionCounts.get(sessionId) ?? 0;
    if (count <= 1) {
      sessionCounts.delete(sessionId);
    } else {
      sessionCounts.set(sessionId, count - 1);
    }
  }

  const ipCount = ipCounts.get(ip) ?? 0;
  if (ipCount <= 1) {
    ipCounts.delete(ip);
  } else {
    ipCounts.set(ip, ipCount - 1);
  }
}
