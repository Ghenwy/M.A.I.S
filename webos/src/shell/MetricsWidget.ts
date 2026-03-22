import { MetricsService } from '../services/MetricsService';

/**
 * MetricsWidget — CPU mini ring display for top panel.
 * Single responsibility: metrics polling and visual updates.
 */
export class MetricsWidget {
  private el: HTMLElement;
  private progressCircle: SVGCircleElement | null = null;
  private textEl: HTMLElement | null = null;
  private unsub: (() => void) | null = null;

  // Constants matching original design
  private readonly SIZE = 24;
  private readonly STROKE = 2;
  private readonly RADIUS = (this.SIZE - this.STROKE) / 2; // 11
  private readonly CIRCUMFERENCE = 2 * Math.PI * this.RADIUS; // ~69.1

  constructor() {
    this.el = this.buildCpuMini();
    this.startPolling();
  }

  getElement(): HTMLElement {
    return this.el;
  }

  private buildCpuMini(): HTMLElement {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = [
      'position: relative',
      `width: ${this.SIZE}px`,
      `height: ${this.SIZE}px`,
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'cursor: default',
      'flex-shrink: 0',
    ].join(';');
    wrapper.setAttribute('title', 'CPU: —');
    wrapper.setAttribute('aria-label', 'CPU usage: —');

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${this.SIZE} ${this.SIZE}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = [
      'position: absolute',
      'top: 0',
      'left: 0',
      'width: 100%',
      'height: 100%',
      'transform: rotate(-90deg)',
    ].join(';');

    const cx = String(this.SIZE / 2);
    const cy = String(this.SIZE / 2);
    const r = String(this.RADIUS);

    // Background track
    const bgCircle = document.createElementNS(svgNS, 'circle');
    bgCircle.setAttribute('cx', cx);
    bgCircle.setAttribute('cy', cy);
    bgCircle.setAttribute('r', r);
    bgCircle.setAttribute('fill', 'none');
    bgCircle.setAttribute('stroke', 'var(--os-border-subtle)');
    bgCircle.setAttribute('stroke-width', String(this.STROKE));
    bgCircle.setAttribute('stroke-linecap', 'round');
    svg.appendChild(bgCircle);

    // Progress arc
    const progressCircle = document.createElementNS(svgNS, 'circle');
    progressCircle.setAttribute('cx', cx);
    progressCircle.setAttribute('cy', cy);
    progressCircle.setAttribute('r', r);
    progressCircle.setAttribute('fill', 'none');
    progressCircle.setAttribute('stroke', 'var(--os-info)');
    progressCircle.setAttribute('stroke-width', String(this.STROKE));
    progressCircle.setAttribute('stroke-linecap', 'round');
    progressCircle.setAttribute('stroke-dasharray', String(this.CIRCUMFERENCE));
    progressCircle.setAttribute('stroke-dashoffset', String(this.CIRCUMFERENCE));
    progressCircle.style.transition = 'stroke-dashoffset 0.4s ease, stroke 0.4s ease';
    svg.appendChild(progressCircle);

    this.progressCircle = progressCircle as unknown as SVGCircleElement;
    wrapper.appendChild(svg);

    // Percentage text
    const textEl = document.createElement('span');
    textEl.setAttribute('aria-live', 'polite');
    textEl.style.cssText = [
      'position: relative',
      'z-index: 1',
      'font-size: 6px',
      'font-family: var(--os-font-mono)',
      'font-weight: var(--os-weight-bold)',
      'color: var(--os-text-primary)',
      'line-height: 1',
      'user-select: none',
      'pointer-events: none',
    ].join(';');
    textEl.textContent = '—';
    wrapper.appendChild(textEl);

    this.textEl = textEl;
    return wrapper;
  }

  private update(cpu: number): void {
    if (!this.progressCircle || !this.textEl) return;

    const dashoffset = this.CIRCUMFERENCE - (cpu / 100) * this.CIRCUMFERENCE;
    this.progressCircle.setAttribute('stroke-dashoffset', String(dashoffset));

    const color = cpu < 30 ? 'var(--os-info)' : cpu < 70 ? 'var(--os-warning)' : 'var(--os-error)';
    this.progressCircle.setAttribute('stroke', color);

    this.textEl.textContent = String(cpu);

    const wrapper = this.textEl.closest<HTMLElement>('[title]');
    if (wrapper) {
      wrapper.setAttribute('title', `CPU: ${cpu}%`);
      wrapper.setAttribute('aria-label', `CPU usage: ${cpu}%`);
    }
  }

  private startPolling(): void {
    this.unsub = MetricsService.subscribe((m) => {
      this.update(Math.round(m.cpu));
    });
  }

  destroy(): void {
    if (this.unsub) {
      this.unsub();
      this.unsub = null;
    }
    this.el.remove();
  }
}
