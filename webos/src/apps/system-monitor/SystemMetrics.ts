export interface SystemMetrics {
  cpu: number;
  memoryUsed: number;
  memoryCache: number;
  memoryFree: number;
  memoryTotal: number;
}

export interface ProcessMetric {
  pid: string;
  name: string;
  cpu: number;
  memory: number;
  status: string;
}

export class SystemMetricsGenerator {
  private cpuValue: number = 45;
  private memoryTotal: number = 8192; // 8GB in MB
  private baseMemoryUsed: number = 2048; // 2GB base
  private memoryPerWindow: number = 256; // 256MB per window
  private windowCount: number = 0;

  setCpuValue(value: number): void {
    this.cpuValue = Math.max(15, Math.min(85, value));
  }

  setWindowCount(count: number): void {
    this.windowCount = Math.max(0, count);
  }

  getCpuMetrics(): number {
    // Random walk for realistic CPU variation
    const change = (Math.random() - 0.5) * 8;
    this.cpuValue = Math.max(15, Math.min(85, this.cpuValue + change));
    return Math.round(this.cpuValue);
  }

  getMemoryMetrics(): SystemMetrics {
    const memoryUsed = this.baseMemoryUsed + this.windowCount * this.memoryPerWindow;
    const memoryCache = Math.max(0, Math.min(512, 512 - this.windowCount * 32));
    const memoryFree = this.memoryTotal - memoryUsed - memoryCache;

    return {
      cpu: this.cpuValue,
      memoryUsed: Math.max(0, memoryUsed),
      memoryCache: Math.max(0, memoryCache),
      memoryFree: Math.max(0, memoryFree),
      memoryTotal: this.memoryTotal,
    };
  }

  getProcessMetrics(windows: Array<{ id: string; title: string }>): ProcessMetric[] {
    const processes: ProcessMetric[] = [];

    // System process
    processes.push({
      pid: '1',
      name: 'kernel',
      cpu: Math.random() * 5,
      memory: 256,
      status: 'running',
    });

    // Window manager
    processes.push({
      pid: '2',
      name: 'window-manager',
      cpu: Math.random() * 8,
      memory: 512,
      status: 'running',
    });

    // Per-window processes
    windows.forEach((win, idx) => {
      const baseCpu = Math.random() * 10;
      const baseMem = 100 + Math.random() * 200;

      processes.push({
        pid: `${100 + idx}`,
        name: win.title.substring(0, 20),
        cpu: baseCpu,
        memory: baseMem,
        status: 'running',
      });
    });

    return processes;
  }
}
