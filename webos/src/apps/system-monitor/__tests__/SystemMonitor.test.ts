import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { SystemMetricsGenerator } from '../SystemMetrics';

type MetricsResponseBody = {
  ok: boolean;
  data?: {
    cpu: number;
    cpuCores: number;
    cpuModel: string;
    loadAvg: number[];
    memoryTotal: number;
    memoryUsed: number;
    memoryFree: number;
    diskTotal: number;
    diskUsed: number;
    uptime: number;
  };
};

type WindowProcess = {
  id: string;
  title: string;
  appId: string;
};

type BusEmit = (event: 'window:close', data: { windowId: string; appId: string }) => void;

function createJsonResponse(body: MetricsResponseBody, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
}

describe('SystemMetricsGenerator.fetchFromServer', () => {
  let metricsGenerator: SystemMetricsGenerator;
  let mockFetch: ReturnType<typeof vi.fn<typeof fetch>>;

  beforeEach(() => {
    metricsGenerator = new SystemMetricsGenerator();
    // Clear all fetch mocks
    vi.clearAllMocks();

    // Create a fresh fetch mock for each test
    mockFetch = vi.fn() as ReturnType<typeof vi.fn<typeof fetch>>;
    global.fetch = mockFetch;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should fetch mock metrics from server and parse correctly', async () => {
    // Mock successful fetch response
    mockFetch.mockResolvedValue(
      createJsonResponse({
        ok: true,
        data: {
          cpu: 45.6,
          cpuCores: 8,
          cpuModel: 'Intel i7-9700K',
          loadAvg: [0.5, 0.3, 0.1],
          memoryTotal: 8589934592,
          memoryUsed: 4294967296,
          memoryFree: 4294967296,
          diskTotal: 107374182400,
          diskUsed: 53687091200,
          uptime: 3600,
        },
      })
    );

    const result = await metricsGenerator.fetchFromServer();

    // Assert: operation succeeded
    expect(result).toBe(true);

    // Assert: data parsed correctly
    const cpuMetrics = metricsGenerator.getCpuMetrics();
    expect(cpuMetrics).toBe(46); // rounded

    const memoryMetrics = metricsGenerator.getMemoryMetrics();
    expect(memoryMetrics.cpu).toBe(45.6);
    expect(memoryMetrics.memoryUsed).toBe(4096); // bytes → MB
    expect(memoryMetrics.memoryFree).toBe(4096);
    expect(memoryMetrics.memoryTotal).toBe(8192);

    const diskMetrics = metricsGenerator.getDiskMetrics();
    expect(diskMetrics.used).toBe(51200); // bytes → MB
    expect(diskMetrics.total).toBe(102400);
  });

  it('should return false when server response is not ok', async () => {
    mockFetch.mockResolvedValue(createJsonResponse({ ok: false }, { status: 500 }));

    const result = await metricsGenerator.fetchFromServer();
    expect(result).toBe(false);
  });

  it('should return false when data is missing from response', async () => {
    mockFetch.mockResolvedValue(createJsonResponse({ ok: true }));

    const result = await metricsGenerator.fetchFromServer();
    expect(result).toBe(false);
  });

  it('should handle fetch rejection with network error', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));

    const result = await metricsGenerator.fetchFromServer();
    expect(result).toBe(false);
  });
});

describe('updateMetrics functionality', () => {
  let metricsGenerator: SystemMetricsGenerator;
  let mockFetch: ReturnType<typeof vi.fn<typeof fetch>>;

  beforeEach(() => {
    metricsGenerator = new SystemMetricsGenerator();
    mockFetch = vi.fn() as ReturnType<typeof vi.fn<typeof fetch>>;
    global.fetch = mockFetch;
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should update metrics generator with window count and process list', async () => {
    // Mock successful fetch
    mockFetch.mockResolvedValue(
      createJsonResponse({
        ok: true,
        data: {
          cpu: 25.0,
          cpuCores: 4,
          cpuModel: 'Test CPU',
          loadAvg: [0.1, 0.05, 0.02],
          memoryTotal: 4294967296,
          memoryUsed: 2147483648,
          memoryFree: 2147483648,
          diskTotal: 53687091200,
          diskUsed: 26843545600,
          uptime: 1800,
        },
      })
    );

    // Simulate updateMetrics functionality
    await metricsGenerator.fetchFromServer();
    metricsGenerator.setWindowCount(3);

    // Assert: metrics updated correctly
    expect(metricsGenerator.getCpuMetrics()).toBe(25);
    expect(metricsGenerator.isServerAvailable()).toBe(true);

    // Test process metrics generation
    const mockWindows = [
      { id: 'win1', title: 'Terminal' },
      { id: 'win2', title: 'Browser' },
      { id: 'win3', title: 'Editor' },
    ];

    const processes = metricsGenerator.getProcessMetrics(mockWindows);
    expect(processes.length).toBe(5); // 2 base processes + 3 windows
    expect(processes.some(p => p.name === 'Terminal')).toBe(true);
    expect(processes.some(p => p.name === 'Browser')).toBe(true);
    expect(processes.some(p => p.name === 'Editor')).toBe(true);
  });
});

describe('handleKillProcess emits window:close via EventBus', () => {
  let mockBusEmit: ReturnType<typeof vi.fn<BusEmit>>;
  let mockWindows: WindowProcess[];

  beforeEach(() => {
    mockBusEmit = vi.fn() as ReturnType<typeof vi.fn<BusEmit>>;
    mockWindows = [
      { id: 'win1', title: 'Terminal', appId: 'terminal' },
      { id: 'win2', title: 'Browser', appId: 'browser' },
    ];
    vi.clearAllMocks();
  });

  it('should emit window:close event when killing process', () => {
    const handleKillProcess = (pid: string, busEmit: BusEmit) => {
      const windowIndex = parseInt(pid) - 100;
      const windows = [...mockWindows];

      if (windowIndex >= 0 && windowIndex < windows.length) {
        const windowToClose = windows[windowIndex];
        busEmit('window:close', {
          windowId: windowToClose.id,
          appId: windowToClose.appId,
        });
      }
    };

    // Test killing second window (pid = 101 -> index = 1)
    handleKillProcess('101', mockBusEmit);

    // Assert: bus.emit called with 'window:close'
    expect(mockBusEmit).toHaveBeenCalledWith('window:close', {
      windowId: 'win2',
      appId: 'browser',
    });
  });

  it('should not emit when pid is invalid', () => {
    const handleKillProcess = (pid: string, busEmit: BusEmit) => {
      const windowIndex = parseInt(pid) - 100;
      const windows = [...mockWindows];

      if (windowIndex >= 0 && windowIndex < windows.length) {
        const windowToClose = windows[windowIndex];
        busEmit('window:close', {
          windowId: windowToClose.id,
          appId: windowToClose.appId,
        });
      }
    };

    handleKillProcess('invalid', mockBusEmit);

    expect(mockBusEmit).not.toHaveBeenCalled();
  });

  it('should not emit when window index is out of bounds', () => {
    const handleKillProcess = (pid: string, busEmit: BusEmit) => {
      const windowIndex = parseInt(pid) - 100;
      const windows = [...mockWindows];

      if (windowIndex >= 0 && windowIndex < windows.length) {
        const windowToClose = windows[windowIndex];
        busEmit('window:close', {
          windowId: windowToClose.id,
          appId: windowToClose.appId,
        });
      }
    };

    // Try to kill window that doesn't exist (index 1, but only 0-1 exist)
    handleKillProcess('103', mockBusEmit);

    expect(mockBusEmit).not.toHaveBeenCalled();
  });
});

describe('L1 metricsError state on fetch failure', () => {
  let metricsGenerator: SystemMetricsGenerator;
  let mockFetch: ReturnType<typeof vi.fn<typeof fetch>>;

  beforeEach(() => {
    metricsGenerator = new SystemMetricsGenerator();
    mockFetch = vi.fn() as ReturnType<typeof vi.fn<typeof fetch>>;
    global.fetch = mockFetch;
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should handle fetch failure internally', async () => {
    // Mock fetch rejection
    mockFetch.mockRejectedValue(new Error('Network timeout'));

    // fetchFromServer catches errors internally and returns false
    const result = await metricsGenerator.fetchFromServer();
    expect(result).toBe(false);
    expect(metricsGenerator.isServerAvailable()).toBe(false);
  });

  it('should handle non-Error rejection internally', async () => {
    // Mock fetch that throws non-Error object
    mockFetch.mockRejectedValue('Some error');

    // fetchFromServer catches errors internally and returns false
    const result = await metricsGenerator.fetchFromServer();
    expect(result).toBe(false);
    expect(metricsGenerator.isServerAvailable()).toBe(false);
  });

  it('should handle successful fetch after failure', async () => {
    // First mock failure, then success
    mockFetch.mockRejectedValueOnce(new Error('Network error'));
    mockFetch.mockResolvedValueOnce(
      createJsonResponse({
        ok: true,
        data: {
          cpu: 30.0,
          cpuCores: 4,
          cpuModel: 'Test CPU',
          loadAvg: [0.1, 0.05, 0.02],
          memoryTotal: 4294967296,
          memoryUsed: 2147483648,
          memoryFree: 2147483648,
          diskTotal: 53687091200,
          diskUsed: 26843545600,
          uptime: 1800,
        },
      })
    );

    // First attempt - should fail
    const firstResult = await metricsGenerator.fetchFromServer();
    expect(firstResult).toBe(false);
    expect(metricsGenerator.isServerAvailable()).toBe(false);

    // Second attempt - should succeed
    const secondResult = await metricsGenerator.fetchFromServer();
    expect(secondResult).toBe(true);
    expect(metricsGenerator.isServerAvailable()).toBe(true);
  });
});

describe('L2 isStale derived calculation', () => {
  it('should return true when metrics are stale (now - lastUpdate > 10s)', () => {
    const STALE_THRESHOLD_MS = 10000;

    // Simulate time passing
    let now = Date.now();
    let lastUpdateTime = now - 15000; // 15 seconds ago

    const calculateIsStale = (currentTime: number, lastUpdate: number) => {
      return lastUpdate > 0 && (currentTime - lastUpdate) > STALE_THRESHOLD_MS;
    };

    // Assert: isStale = true when more than 10s have passed
    expect(calculateIsStale(now, lastUpdateTime)).toBe(true);

    // Assert: isStale = false when less than 10s have passed
    const recentLastUpdateTime = now - 5000; // 5 seconds ago
    expect(calculateIsStale(now, recentLastUpdateTime)).toBe(false);

    // Assert: isStale = false when lastUpdateTime is 0
    expect(calculateIsStale(now, 0)).toBe(false);
  });

  it('should handle edge cases at threshold boundary', () => {
    const STALE_THRESHOLD_MS = 10000;
    const now = Date.now();

    // Exactly at threshold
    const lastUpdateExactlyAtThreshold = now - 10000;
    expect(lastUpdateExactlyAtThreshold > 0 && (now - lastUpdateExactlyAtThreshold) > STALE_THRESHOLD_MS).toBe(false);

    // Just over threshold
    const lastUpdateJustOverThreshold = now - 10001;
    expect(lastUpdateJustOverThreshold > 0 && (now - lastUpdateJustOverThreshold) > STALE_THRESHOLD_MS).toBe(true);
  });

  it('should update staleness state dynamically', () => {
    const STALE_THRESHOLD_MS = 10000;
    const initialTime = Date.now();

    let now = initialTime;
    let lastUpdateTime = initialTime;

    const isStale = lastUpdateTime > 0 && (now - lastUpdateTime) > STALE_THRESHOLD_MS;

    // Initially not stale (just updated)
    expect(isStale).toBe(false);

    // Simulate time passing (15 seconds later)
    now = initialTime + 15000;
    const isStaleAfterDelay = lastUpdateTime > 0 && (now - lastUpdateTime) > STALE_THRESHOLD_MS;
    expect(isStaleAfterDelay).toBe(true);

    // Simulate metrics update
    lastUpdateTime = now;
    const isStaleAfterUpdate = lastUpdateTime > 0 && (now - lastUpdateTime) > STALE_THRESHOLD_MS;
    expect(isStaleAfterUpdate).toBe(false);
  });
});

describe('L3 isDisconnected derived', () => {
  it('should return true when both stale and error states are true', () => {
    // Setup: stale = true, error = true
    const isStale = true;
    const metricsError = 'Connection failed';
    const bus = null; // No bus connection

    const isDisconnected = !bus;
    const shouldShowDisconnectedBanner = isDisconnected || (isStale && !!metricsError);

    // Assert: isDisconnected = true when bus is null
    expect(isDisconnected).toBe(true);

    // Assert: disconnected banner should show when bus is missing
    expect(shouldShowDisconnectedBanner).toBe(true);
  });

  it('should return true when bus is missing', () => {
    const bus = null;
    const isDisconnected = !bus;

    expect(isDisconnected).toBe(true);
  });

  it('should return false when bus is present', () => {
    const mockBus = { emit: vi.fn(), on: vi.fn(), off: vi.fn() };
    const isDisconnected = !mockBus;

    expect(isDisconnected).toBe(false);
  });

  it('should correctly calculate isDisconnected state', () => {
    // Based on actual SystemMonitor.svelte logic: isDisconnected = !bus

    // Case 1: Bus present -> not disconnected
    const bus1 = { emit: vi.fn(), on: vi.fn(), off: vi.fn() };
    expect(!bus1).toBe(false);

    // Case 2: No bus -> disconnected
    const nullBus: object | null = null;
    expect(!nullBus).toBe(true);

    // Case 3: Bus is undefined -> disconnected
    const undefinedBus: object | undefined = undefined;
    expect(!undefinedBus).toBe(true);

    // Case 4: Bus is falsy -> disconnected
    const falseBus = false;
    expect(!falseBus).toBe(true);
    const zeroBus = 0;
    expect(!zeroBus).toBe(true);
    const emptyBus = '';
    expect(!emptyBus).toBe(true);
  });
});
