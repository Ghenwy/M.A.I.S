import { describe, it, expect, vi, beforeEach } from 'vitest';

type SseHandler = ((event: { data: string }) => void) | null;

describe('EvalBridge', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('fetchBenchmark returns null on network error', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network error'));
    const { fetchBenchmark } = await import('../../src/services/EvalBridge');
    const result = await fetchBenchmark();
    expect(result).toBeNull();
  });

  it('fetchBenchmark returns data on success', async () => {
    const mockData = { agents: [], generated: '2026-03-10' };
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData)
    });
    const { fetchBenchmark } = await import('../../src/services/EvalBridge');
    const result = await fetchBenchmark();
    expect(result).toEqual(mockData);
  });

  it('fetchBaseline returns null on 404', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false, status: 404 });
    const { fetchBaseline } = await import('../../src/services/EvalBridge');
    const result = await fetchBaseline();
    expect(result).toBeNull();
  });

  it('subscribeSSE returns unsubscribe function', async () => {
    const mockEventSource = {
      onmessage: null as SseHandler,
      onerror: null as SseHandler,
      close: vi.fn()
    };
    // Con `new`, vitest 4 exige una funcion normal: una flecha no es constructor.
    const eventSourceConstructor = vi.fn().mockImplementation(function () {
      return mockEventSource;
    });
    globalThis.EventSource = eventSourceConstructor as unknown as typeof EventSource;
    const { subscribeSSE } = await import('../../src/services/EvalBridge');
    const unsub = subscribeSSE(() => {});
    expect(typeof unsub).toBe('function');
    unsub();
    expect(mockEventSource.close).toHaveBeenCalled();
  });

  it('subscribeSSE calls callback on message', async () => {
    let handler: SseHandler = null;
    const mockEventSource = {
      set onmessage(fn: SseHandler) { handler = fn; },
      get onmessage() { return handler; },
      onerror: null as SseHandler,
      close: vi.fn()
    };
    // Con `new`, vitest 4 exige una funcion normal: una flecha no es constructor.
    const eventSourceConstructor = vi.fn().mockImplementation(function () {
      return mockEventSource;
    });
    globalThis.EventSource = eventSourceConstructor as unknown as typeof EventSource;
    const { subscribeSSE } = await import('../../src/services/EvalBridge');
    const cb = vi.fn();
    subscribeSSE(cb);
    const registeredHandler = handler as SseHandler;
    if (registeredHandler) {
      registeredHandler({ data: JSON.stringify({ type: 'progress', data: 'test' }) });
    }
    expect(cb).toHaveBeenCalledWith({ type: 'progress', data: 'test' });
  });
});
