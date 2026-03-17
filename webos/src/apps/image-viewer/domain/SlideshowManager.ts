/**
 * domain/SlideshowManager.ts — Slideshow state machine
 * Hexagonal architecture: domain layer — pure TypeScript, no framework imports
 */

export class SlideshowManager {
  private timer: ReturnType<typeof setInterval> | null = null;
  private isRunningFlag: boolean = false;

  constructor(private intervalMs: number) {}

  start(onNext: () => void): void {
    if (this.isRunningFlag) return;
    this.isRunningFlag = true;
    this.timer = setInterval(onNext, this.intervalMs);
  }

  stop(): void {
    if (!this.isRunningFlag) return;
    this.isRunningFlag = false;
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  toggle(onNext: () => void): void {
    if (this.isRunningFlag) {
      this.stop();
    } else {
      this.start(onNext);
    }
  }

  isRunning(): boolean {
    return this.isRunningFlag;
  }

  destroy(): void {
    this.stop();
  }
}
