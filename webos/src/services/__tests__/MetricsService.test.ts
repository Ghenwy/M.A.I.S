/**
 * MetricsService.test.ts
 * Unit tests for MetricsService singleton polling, subscribe/unsubscribe, and offline handling.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MetricsService, type SystemMetrics } from '../MetricsService';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const SAMPLE_METRICS: SystemMetrics = {
  cpu: 42,
  memoryTotal: 8_000_000_000,
  memoryUsed: 4_000_000_000,
  memoryFree: 4_000_000_000,
  diskTotal: 500_000_000_000,
  diskUsed: 100_000_000_000,
  cpuCores: 4,
  cpuModel: 'Test CPU',
  loadAvg: [0.5, 0.4, 0.3],
  uptime: 3600,
};

// Stub AbortSignal.timeout if not available in this jsdom version
type AbortSignalWithOptionalTimeout = typeof AbortSignal & {
  timeout?: (ms: number) => AbortSignal;
};

if (typeof AbortSignal.timeout === 'undefined') {
  (AbortSignal as AbortSignalWithOptionalTimeout).timeout = (_ms: number) => new AbortController().signal;
}

type MetricsServiceTestState = typeof MetricsService & {
  lastMetrics: SystemMetrics | null;
  online: boolean;
  listeners: Set<(metrics: SystemMetrics) => void>;
};

function getMetricsServiceTestState(): MetricsServiceTestState {
  return MetricsService as unknown as MetricsServiceTestState;
}

function stubFetchOk(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, data: SAMPLE_METRICS }),
    } as unknown as Response),
  );
}

function stubFetchFail(): void {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network error')));
}

// Flush all pending microtasks and resolved promises
async function flushPromises(): Promise<void> {
  // Multiple rounds to settle chained .then() calls
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
}

// ---------------------------------------------------------------------------

describe('MetricsService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    MetricsService.stop();
    // Reset internal state
    const metricsServiceTestState = getMetricsServiceTestState();
    metricsServiceTestState.lastMetrics = null;
    metricsServiceTestState.online = false;
    metricsServiceTestState.listeners = new Set();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    MetricsService.stop();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  // -------------------------------------------------------------------------
  // start / stop
  // -------------------------------------------------------------------------

  describe('start()', () => {
    it('should poll immediately on start and update current metrics', async () => {
      // Arrange
      stubFetchOk();

      // Act
      MetricsService.start();
      await flushPromises();

      // Assert
      expect(MetricsService.current).not.toBeNull();
    });

    it('should set up repeating 3s interval', () => {
      // Arrange
      stubFetchOk();
      const setIntervalSpy = vi.spyOn(globalThis, 'setInterval');

      // Act
      MetricsService.start();

      // Assert
      expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 3000);
    });

    it('should not create duplicate interval on second start() call', () => {
      // Arrange
      stubFetchOk();
      const setIntervalSpy = vi.spyOn(globalThis, 'setInterval');

      // Act
      MetricsService.start();
      MetricsService.start();

      // Assert
      expect(setIntervalSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('stop()', () => {
    it('should clear the polling interval', () => {
      // Arrange
      stubFetchOk();
      const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');
      MetricsService.start();

      // Act
      MetricsService.stop();

      // Assert
      expect(clearIntervalSpy).toHaveBeenCalledTimes(1);
    });
  });

  // -------------------------------------------------------------------------
  // subscribe / unsubscribe
  // -------------------------------------------------------------------------

  describe('subscribe()', () => {
    it('should return an unsubscribe function', () => {
      // Arrange
      const listener = vi.fn();

      // Act
      const unsub = MetricsService.subscribe(listener);

      // Assert
      expect(typeof unsub).toBe('function');
    });

    it('should call listener immediately with last known metrics when already available', async () => {
      // Arrange — pre-populate lastMetrics by running a poll
      stubFetchOk();
      MetricsService.start();
      await flushPromises();
      expect(MetricsService.current).not.toBeNull();

      const listener = vi.fn();

      // Act
      MetricsService.subscribe(listener);

      // Assert
      expect(listener).toHaveBeenCalledOnce();
      expect(listener).toHaveBeenCalledWith(SAMPLE_METRICS);
    });

    it('should call listener on each poll cycle', async () => {
      // Arrange
      stubFetchOk();
      const listener = vi.fn();
      MetricsService.subscribe(listener);
      MetricsService.start();
      await flushPromises();
      const countAfterFirstPoll = listener.mock.calls.length;

      // Act — advance timer by 3s to trigger one more poll
      await vi.advanceTimersByTimeAsync(3000);
      await flushPromises();

      // Assert
      expect(listener.mock.calls.length).toBeGreaterThan(countAfterFirstPoll);
    });
  });

  describe('unsubscribe()', () => {
    it('should stop receiving updates after unsubscribe', async () => {
      // Arrange
      stubFetchOk();
      const listener = vi.fn();
      const unsub = MetricsService.subscribe(listener);
      MetricsService.start();
      await flushPromises();
      const callCountAfterStart = listener.mock.calls.length;
      unsub();

      // Act — trigger another poll
      await vi.advanceTimersByTimeAsync(3000);
      await flushPromises();

      // Assert
      expect(listener.mock.calls.length).toBe(callCountAfterStart);
    });
  });

  // -------------------------------------------------------------------------
  // isOnline / current
  // -------------------------------------------------------------------------

  describe('isOnline getter', () => {
    it('should be false before any successful poll', () => {
      // Arrange + Act + Assert
      expect(MetricsService.isOnline).toBe(false);
    });

    it('should be true after a successful poll', async () => {
      // Arrange
      stubFetchOk();

      // Act
      MetricsService.start();
      await flushPromises();

      // Assert
      expect(MetricsService.isOnline).toBe(true);
    });
  });

  describe('current getter', () => {
    it('should return null before first poll', () => {
      // Arrange + Act + Assert
      expect(MetricsService.current).toBeNull();
    });

    it('should return last fetched metrics after successful poll', async () => {
      // Arrange
      stubFetchOk();

      // Act
      MetricsService.start();
      await flushPromises();

      // Assert
      expect(MetricsService.current).toEqual(SAMPLE_METRICS);
    });
  });

  // -------------------------------------------------------------------------
  // poll failure
  // -------------------------------------------------------------------------

  describe('poll failure', () => {
    it('should set isOnline to false when fetch fails after prior success', async () => {
      // Arrange — succeed on first poll, fail on second
      let callCount = 0;
      vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          return { ok: true, json: async () => ({ ok: true, data: SAMPLE_METRICS }) } as unknown as Response;
        }
        throw new Error('network error');
      }));

      MetricsService.start();
      await flushPromises();
      expect(MetricsService.isOnline).toBe(true);

      // Act — trigger failure poll
      await vi.advanceTimersByTimeAsync(3000);
      await flushPromises();

      // Assert
      expect(MetricsService.isOnline).toBe(false);
    });

    it('should remain stable (no throw) when poll repeatedly fails', async () => {
      // Arrange
      stubFetchFail();
      const listener = vi.fn();
      MetricsService.subscribe(listener);
      MetricsService.start();

      // Act
      await flushPromises();
      await vi.advanceTimersByTimeAsync(3000);
      await flushPromises();

      // Assert — service stays running without throwing
      expect(MetricsService.isOnline).toBe(false);
      // No successful data means listener called 0 times via notify
      expect(listener).not.toHaveBeenCalled();
    });
  });
});
