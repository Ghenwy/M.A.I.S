// domain/queue/MessageQueue.ts — Pure queue functions for MaiStack message queue (Issue #114)
// No side effects, no framework deps, immutable arrays throughout.

export const MAX_QUEUE_SIZE = 10;

export function canEnqueue(queue: readonly string[], text: string): boolean {
  return text.trim().length > 0 && queue.length < MAX_QUEUE_SIZE;
}

export function enqueue(queue: readonly string[], text: string): string[] {
  if (!canEnqueue(queue, text)) return [...queue];
  return [...queue, text.trim()];
}

export function dequeue(queue: readonly string[]): { next: string | undefined; rest: string[] } {
  if (queue.length === 0) return { next: undefined, rest: [] };
  const [next, ...rest] = queue;
  return { next, rest };
}

export function peek(queue: readonly string[]): string | undefined {
  return queue[0];
}

export function clearQueue(): string[] {
  return [];
}
