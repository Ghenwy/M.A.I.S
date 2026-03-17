/**
 * ClockWidget — Manages the top panel clock display.
 * Single responsibility: time formatting and periodic updates.
 */
export class ClockWidget {
  private el: HTMLElement;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.el = document.createElement('span');
    this.el.style.cssText = [
      'font-weight: var(--os-weight-medium)',
      'font-size: var(--os-text-sm)',
      'color: var(--os-text-primary)',
      'letter-spacing: var(--os-tracking-normal)',
      'white-space: nowrap',
    ].join(';');
    this.el.setAttribute('title', this.getFullDate());
    this.tick();
  }

  getElement(): HTMLElement {
    return this.el;
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), 1000);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tick(): void {
    const now = new Date();
    const h = now.getHours().toString().padStart(2, '0');
    const m = now.getMinutes().toString().padStart(2, '0');
    this.el.textContent = `${h}:${m}`;
    this.el.setAttribute('title', this.getFullDate());
  }

  private getFullDate(): string {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const now = new Date();
    return `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  }

  destroy(): void {
    this.stop();
    this.el.remove();
  }
}
