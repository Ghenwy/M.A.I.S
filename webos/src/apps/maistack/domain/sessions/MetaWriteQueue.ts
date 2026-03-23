// MetaWriteQueue: FIFO queue that serializes async operations per sessionId.
// - Operations on DIFFERENT sessions run in PARALLEL
// - Operations on the SAME session run in SEQUENCE (FIFO)
// - Error in one operation does NOT block subsequent operations
// - Memory: completed promise chains are cleaned up to prevent leaks

export class MetaWriteQueue {
  private queues = new Map<string, Promise<void>>();

  enqueue(sessionId: string, operation: () => Promise<void>): Promise<void> {
    const current = this.queues.get(sessionId) ?? Promise.resolve();
    const next = current
      .then(() => operation())
      .catch((err) => {
        console.debug('[MetaWriteQueue] operation failed for session:', sessionId, err);
      });

    this.queues.set(sessionId, next);

    // Cleanup: remove from map when this chain completes (prevents memory leak)
    next.finally(() => {
      if (this.queues.get(sessionId) === next) {
        this.queues.delete(sessionId);
      }
    });

    return next;
  }
}
