export interface SystemMetrics {
  cpu: number;
  memoryUsed: number;
  memoryCache: number;
  memoryFree: number;
  memoryTotal: number;
}

export interface DiskMetrics {
  used: number;
  total: number;
  readSpeed: number;
  writeSpeed: number;
}

export interface ProcessMetric {
  pid: string;
  name: string;
  cpu: number;
  memory: number;
  status: string;
}

/** Server response shape from /api/system/metrics */
interface ServerMetricsResponse {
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
}

export class SystemMetricsGenerator {
  private cpuValue: number = 0;
  private memoryTotal: number = 0;
  private memoryUsed: number = 0;
  private memoryFree: number = 0;
  private diskTotal: number = 0;
  private diskUsed: number = 0;
  private serverAvailable: boolean = false;

  setCpuValue(value: number): void {
    this.cpuValue = Math.max(0, Math.min(100, value));
  }

  setWindowCount(_count: number): void {
    // Real metrics come from server; window count not used
  }

  /** Fetch real metrics from the server API. Returns true if successful. */
  async fetchFromServer(): Promise<boolean> {
    try {
      const res = await fetch('/api/system/metrics', { signal: AbortSignal.timeout(3000) });
      const json: ServerMetricsResponse = await res.json();
      if (!json.ok || !json.data) return false;

      const d = json.data;
      this.cpuValue = d.cpu;
      this.memoryTotal = Math.round(d.memoryTotal / (1024 * 1024)); // bytes → MB
      this.memoryUsed = Math.round(d.memoryUsed / (1024 * 1024));
      this.memoryFree = Math.round(d.memoryFree / (1024 * 1024));
      this.diskTotal = Math.round(d.diskTotal / (1024 * 1024)); // bytes → MB
      this.diskUsed = Math.round(d.diskUsed / (1024 * 1024));
      this.serverAvailable = true;
      return true;
    } catch {
      this.serverAvailable = false;
      return false;
    }
  }

  getCpuMetrics(): number {
    return Math.round(this.cpuValue);
  }

  getDiskMetrics(): DiskMetrics {
    return {
      used: this.diskUsed,
      total: this.diskTotal || 1, // avoid division by zero
      readSpeed: 0,
      writeSpeed: 0,
    };
  }

  getMemoryMetrics(): SystemMetrics {
    const cache = Math.max(0, this.memoryTotal - this.memoryUsed - this.memoryFree);
    return {
      cpu: this.cpuValue,
      memoryUsed: this.memoryUsed,
      memoryCache: cache,
      memoryFree: this.memoryFree,
      memoryTotal: this.memoryTotal || 1,
    };
  }

  isServerAvailable(): boolean {
    return this.serverAvailable;
  }

  getProcessMetrics(windows: Array<{ id: string; title: string }>): ProcessMetric[] {
    const processes: ProcessMetric[] = [];

    processes.push({
      pid: '1',
      name: 'kernel',
      cpu: Math.random() * 5,
      memory: 256,
      status: 'running',
    });

    processes.push({
      pid: '2',
      name: 'window-manager',
      cpu: Math.random() * 8,
      memory: 512,
      status: 'running',
    });

    windows.forEach((win, idx) => {
      processes.push({
        pid: `${100 + idx}`,
        name: win.title.substring(0, 20),
        cpu: Math.random() * 10,
        memory: 100 + Math.random() * 200,
        status: 'running',
      });
    });

    return processes;
  }
}
