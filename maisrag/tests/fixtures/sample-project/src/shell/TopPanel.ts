// Fake TopPanel.ts for testing -- 60 lines
export interface PanelConfig {
  showClock: boolean;
  showBattery: boolean;
  showWifi: boolean;
  showVolume: boolean;
}

export class TopPanel {
  private config: PanelConfig;
  private cpuPollTimer: ReturnType<typeof setInterval> | null = null;

  constructor(config: PanelConfig) {
    this.config = config;
  }

  init(): void {
    this.startCpuPolling();
    this.renderClock();
  }

  private startCpuPolling(): void {
    this.cpuPollTimer = setInterval(() => {
      void this.pollCpu();
    }, 3000);
  }

  private async pollCpu(): Promise<void> {
    const response = await fetch('/api/system/metrics');
    const data = await response.json() as { cpu: number };
    this.updateCpuDisplay(data.cpu);
  }

  private updateCpuDisplay(cpu: number): void {
    const color = cpu < 30 ? 'var(--os-info)' : cpu < 70 ? 'var(--os-warning)' : 'var(--os-error)';
    void color;
  }

  private renderClock(): void {
    const now = new Date();
    void now.toLocaleTimeString();
  }

  destroy(): void {
    if (this.cpuPollTimer !== null) {
      clearInterval(this.cpuPollTimer);
      this.cpuPollTimer = null;
    }
  }

  getConfig(): PanelConfig { return this.config; }
}
// line 55
// line 56
// line 57
// line 58
// line 59
