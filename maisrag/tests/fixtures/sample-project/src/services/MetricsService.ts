// Fake MetricsService.ts for testing -- 35 lines
export interface SystemMetrics {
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
}

export class MetricsService {
  private pollInterval = 3000;

  async getMetrics(): Promise<SystemMetrics> {
    const response = await fetch('/api/system/metrics');
    return response.json() as Promise<SystemMetrics>;
  }

  startPolling(callback: (metrics: SystemMetrics) => void): () => void {
    const timer = setInterval(() => {
      void this.getMetrics().then(callback);
    }, this.pollInterval);
    return () => clearInterval(timer);
  }
}
// line 31
// line 32
// line 33
// line 34
