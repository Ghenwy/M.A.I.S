import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MetaWriteQueue } from '../MetaWriteQueue';

describe('MetaWriteQueue', () => {
  let queue: MetaWriteQueue;

  beforeEach(() => {
    queue = new MetaWriteQueue();
  });

  it('serializes operations for the same session', async () => {
    const executionOrder: string[] = [];

    const op1 = vi.fn(async () => {
      executionOrder.push('op1-start');
      await new Promise((resolve) => setTimeout(resolve, 10));
      executionOrder.push('op1-end');
    });

    const op2 = vi.fn(async () => {
      executionOrder.push('op2-start');
      await new Promise((resolve) => setTimeout(resolve, 10));
      executionOrder.push('op2-end');
    });

    const op3 = vi.fn(async () => {
      executionOrder.push('op3-start');
      await new Promise((resolve) => setTimeout(resolve, 10));
      executionOrder.push('op3-end');
    });

    const p1 = queue.enqueue('session1', op1);
    const p2 = queue.enqueue('session1', op2);
    const p3 = queue.enqueue('session1', op3);

    await Promise.all([p1, p2, p3]);

    expect(executionOrder).toEqual(['op1-start', 'op1-end', 'op2-start', 'op2-end', 'op3-start', 'op3-end']);
    expect(op1).toHaveBeenCalledOnce();
    expect(op2).toHaveBeenCalledOnce();
    expect(op3).toHaveBeenCalledOnce();
  });

  it('runs operations for different sessions in parallel', async () => {
    const executionOrder: string[] = [];
    let resolveOp1Block: (() => void) | null = null;

    const op1 = vi.fn(async () => {
      executionOrder.push('session1-op1-start');
      // Block until op2 has started on session2
      await new Promise<void>((resolve) => {
        resolveOp1Block = resolve;
      });
      executionOrder.push('session1-op1-end');
    });

    const op2 = vi.fn(async () => {
      executionOrder.push('session2-op1-start');
      await new Promise((resolve) => setTimeout(resolve, 2));
      executionOrder.push('session2-op1-end');
      // Now unblock op1
      if (resolveOp1Block) resolveOp1Block();
    });

    const p1 = queue.enqueue('session1', op1);
    // Give session1 a tiny head start but not much
    const p2 = queue.enqueue('session2', op2);

    await Promise.all([p1, p2]);

    // session2 should start while session1 is blocked
    expect(executionOrder).toContain('session1-op1-start');
    expect(executionOrder).toContain('session2-op1-start');
    const session1StartIdx = executionOrder.indexOf('session1-op1-start');
    const session2StartIdx = executionOrder.indexOf('session2-op1-start');
    expect(session2StartIdx).toBeGreaterThan(session1StartIdx);
    expect(executionOrder).toContain('session2-op1-end');
  });

  it('error in one operation does not block subsequent operations', async () => {
    const executionOrder: string[] = [];

    const op1 = vi.fn(async () => {
      executionOrder.push('op1');
      throw new Error('op1 failed');
    });

    const op2 = vi.fn(async () => {
      executionOrder.push('op2');
    });

    const op3 = vi.fn(async () => {
      executionOrder.push('op3');
    });

    const p1 = queue.enqueue('session1', op1);
    const p2 = queue.enqueue('session1', op2);
    const p3 = queue.enqueue('session1', op3);

    await Promise.all([p1, p2, p3]);

    expect(executionOrder).toEqual(['op1', 'op2', 'op3']);
    expect(op1).toHaveBeenCalledOnce();
    expect(op2).toHaveBeenCalledOnce();
    expect(op3).toHaveBeenCalledOnce();
  });

  it('returns a promise that resolves when the operation completes', async () => {
    let operationCompleted = false;

    const op = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      operationCompleted = true;
    });

    const promise = queue.enqueue('session1', op);
    expect(operationCompleted).toBe(false);

    await promise;
    expect(operationCompleted).toBe(true);
    expect(op).toHaveBeenCalledOnce();
  });

  it('cleans up completed queue entries', async () => {
    const op1 = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 2));
    });

    const op2 = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 2));
    });

    // Enqueue operations on the same session
    const p1 = queue.enqueue('session1', op1);
    const p2 = queue.enqueue('session1', op2);

    // Wait for both to complete
    await Promise.all([p1, p2]);

    // After completion, the queue entry should be cleaned up
    // We verify by enqueuing a new operation and checking that it starts fresh
    // (no waiting on the previous chain)
    let newOpStarted = false;
    const op3 = vi.fn(async () => {
      newOpStarted = true;
    });

    const p3 = queue.enqueue('session1', op3);
    await p3;

    expect(newOpStarted).toBe(true);
    expect(op3).toHaveBeenCalledOnce();
  });

  it('handles multiple concurrent sessions with mixed errors', async () => {
    const executionOrder: string[] = [];

    const session1Op1 = vi.fn(async () => {
      executionOrder.push('s1-op1');
      throw new Error('s1-op1 failed');
    });

    const session1Op2 = vi.fn(async () => {
      executionOrder.push('s1-op2');
    });

    const session2Op1 = vi.fn(async () => {
      executionOrder.push('s2-op1');
    });

    const session2Op2 = vi.fn(async () => {
      executionOrder.push('s2-op2');
      throw new Error('s2-op2 failed');
    });

    const session2Op3 = vi.fn(async () => {
      executionOrder.push('s2-op3');
    });

    const promises = [
      queue.enqueue('session1', session1Op1),
      queue.enqueue('session1', session1Op2),
      queue.enqueue('session2', session2Op1),
      queue.enqueue('session2', session2Op2),
      queue.enqueue('session2', session2Op3),
    ];

    await Promise.all(promises);

    // Session 1 ops execute sequentially
    const s1Op1Idx = executionOrder.indexOf('s1-op1');
    const s1Op2Idx = executionOrder.indexOf('s1-op2');
    expect(s1Op2Idx).toBeGreaterThan(s1Op1Idx);

    // Session 2 ops execute sequentially
    const s2Op1Idx = executionOrder.indexOf('s2-op1');
    const s2Op2Idx = executionOrder.indexOf('s2-op2');
    const s2Op3Idx = executionOrder.indexOf('s2-op3');
    expect(s2Op2Idx).toBeGreaterThan(s2Op1Idx);
    expect(s2Op3Idx).toBeGreaterThan(s2Op2Idx);

    // Verify all operations were called
    expect(session1Op1).toHaveBeenCalledOnce();
    expect(session1Op2).toHaveBeenCalledOnce();
    expect(session2Op1).toHaveBeenCalledOnce();
    expect(session2Op2).toHaveBeenCalledOnce();
    expect(session2Op3).toHaveBeenCalledOnce();
  });
});
