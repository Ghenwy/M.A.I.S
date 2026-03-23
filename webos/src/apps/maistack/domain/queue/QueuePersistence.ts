/**
 * QueuePersistence: localStorage-backed persistence for the message queue (P2-3).
 *
 * Queued messages are lost on page reload when the queue is only held in Svelte state.
 * This module serialises the queue to localStorage so reload restores pending messages.
 *
 * Limits:
 *   MAX_QUEUE_ITEMS = 10  (matches MessageQueue.canEnqueue cap)
 *
 * Degrades gracefully: localStorage unavailable or quota exceeded → silent no-op.
 */

const QUEUE_KEY_PREFIX = 'maistack.queue.';
const MAX_QUEUE_ITEMS = 10;

/**
 * Persist the message queue for the given sessionId.
 * Silently no-ops if localStorage is unavailable.
 */
export function persistQueue(sessionId: string | null | undefined, queue: string[]): void {
  if (!sessionId) return;
  try {
    const trimmed = queue.slice(0, MAX_QUEUE_ITEMS);
    localStorage.setItem(`${QUEUE_KEY_PREFIX}${sessionId}`, JSON.stringify(trimmed));
  } catch {
    // localStorage unavailable or quota exceeded — degrade gracefully
  }
}

/**
 * Load the persisted message queue for the given sessionId.
 * Returns [] if nothing is persisted or on any error.
 */
export function loadQueue(sessionId: string | null | undefined): string[] {
  if (!sessionId) return [];
  try {
    const raw = localStorage.getItem(`${QUEUE_KEY_PREFIX}${sessionId}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as unknown[])
      .filter((item): item is string => typeof item === 'string')
      .slice(0, MAX_QUEUE_ITEMS);
  } catch {
    return [];
  }
}

/**
 * Remove the persisted queue for the given sessionId.
 * Called on session deletion or new chat to avoid stale data.
 */
export function clearPersistedQueue(sessionId: string | null | undefined): void {
  if (!sessionId) return;
  try {
    localStorage.removeItem(`${QUEUE_KEY_PREFIX}${sessionId}`);
  } catch {
    // ignore
  }
}
