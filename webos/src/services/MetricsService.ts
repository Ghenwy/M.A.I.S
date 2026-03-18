/**
 * MetricsService — singleton that polls /api/system/metrics once (every 3s)
 * and notifies all subscribers. Prevents duplicated requests from TopPanel
 * and dashboard VitalsBar polling the same endpoint independently.
 */

export interface SystemMetrics {
  cpu: number;
  memoryTotal: number;
  memoryUsed: number;
  memoryFree: number;
  diskTotal: number;
  diskUsed: number;
  cpuCores: number;
  cpuModel: string;
  loadAvg: number[];
  uptime: number;
}

type MetricsListener = (metrics: SystemMetrics) => void;

const POLL_INTERVAL = 3000;

class MetricsServiceClass {
  private listeners = new Set<MetricsListener>();
  private lastMetrics: SystemMetrics | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private online = false;

  start(): void {
    if (this.timer !== null) return; // already running
    void this.poll();
    this.timer = setInterval(() => { void this.poll(); }, POLL_INTERVAL);
  }

  stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  subscribe(fn: MetricsListener): () => void {
    this.listeners.add(fn);
    if (this.lastMetrics) fn(this.lastMetrics); // immediate with last known value
    return () => { this.listeners.delete(fn); };
  }

  get isOnline(): boolean { return this.online; }
  get current(): SystemMetrics | null { return this.lastMetrics; }

  private async poll(): Promise<void> {
    try {
      const res = await fetch('/api/system/metrics', { signal: AbortSignal.timeout(3000) });
      if (!res.ok) throw new Error(`${res.status}`);
      const json = await res.json() as { ok: boolean; data?: SystemMetrics };
      if (json.ok && json.data) {
        this.lastMetrics = json.data;
        this.online = true;
        this.notify(json.data);
      }
    } catch (err) {
      console.warn('[MetricsService] poll failed:', err instanceof Error ? err.message : String(err));
      this.online = false;
    }
  }

  private notify(m: SystemMetrics): void {
    this.listeners.forEach(fn => fn(m));
  }
}

export const MetricsService = new MetricsServiceClass();
