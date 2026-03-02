import type { EventBus } from '../ipc/types';

type ThemeMode = 'light' | 'dark';

export class TopPanel {
  private el: HTMLElement;
  private clockEl!: HTMLElement;
  private clockTimer: ReturnType<typeof setInterval> | null = null;
  private currentTheme: ThemeMode = 'light';

  constructor(parent: HTMLElement, private bus: EventBus) {
    this.el = document.createElement('div');
    this.el.id = 'os-top-panel';
    this.el.className = 'os-glass-panel';
    this.el.style.cssText = [
      'position: fixed',
      'top: 0',
      'left: 0',
      'right: 0',
      'height: var(--os-height-top-panel)',
      'z-index: 5001',
      'display: flex',
      'align-items: center',
      'justify-content: space-between',
      'padding: 0 var(--os-space-3)',
      'font-family: var(--os-font-ui)',
      'font-size: var(--os-text-sm)',
      'color: var(--os-text-primary)',
      'user-select: none',
    ].join(';');

    this.el.appendChild(this.buildLeft());
    this.el.appendChild(this.buildCenter());
    this.el.appendChild(this.buildRight());

    parent.appendChild(this.el);
    this.startClock();
  }

  private buildLeft(): HTMLElement {
    const left = document.createElement('div');
    left.style.cssText = 'display:flex;align-items:center;gap:var(--os-space-2);min-width:120px';

    const label = document.createElement('span');
    label.textContent = 'MAIS WebOS';
    label.style.cssText = [
      'font-weight: var(--os-weight-semibold)',
      'letter-spacing: var(--os-tracking-wide)',
      'color: var(--os-text-primary)',
      'cursor: default',
    ].join(';');

    left.appendChild(label);
    return left;
  }

  private buildCenter(): HTMLElement {
    const center = document.createElement('div');
    center.style.cssText = [
      'position: absolute',
      'left: 50%',
      'transform: translateX(-50%)',
      'display: flex',
      'align-items: center',
    ].join(';');

    this.clockEl = document.createElement('span');
    this.clockEl.style.cssText = [
      'font-weight: var(--os-weight-medium)',
      'font-size: var(--os-text-sm)',
      'color: var(--os-text-primary)',
      'letter-spacing: var(--os-tracking-normal)',
    ].join(';');
    this.tickClock();

    center.appendChild(this.clockEl);
    return center;
  }

  private buildRight(): HTMLElement {
    const right = document.createElement('div');
    right.style.cssText = [
      'display: flex',
      'align-items: center',
      'gap: var(--os-space-2)',
      'min-width: 120px',
      'justify-content: flex-end',
    ].join(';');

    const themeBtn = document.createElement('button');
    themeBtn.textContent = 'Dark';
    themeBtn.style.cssText = [
      'background: var(--os-accent-subtle)',
      'border: 1px solid var(--os-border-default)',
      'border-radius: var(--os-radius-sm)',
      'color: var(--os-text-primary)',
      'font-family: var(--os-font-ui)',
      'font-size: var(--os-text-xs)',
      'padding: 2px var(--os-space-2)',
      'cursor: pointer',
      'transition: background var(--os-dur-fast) var(--os-ease-default)',
    ].join(';');
    themeBtn.setAttribute('aria-label', 'Toggle theme');

    themeBtn.addEventListener('click', () => {
      this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
      themeBtn.textContent = this.currentTheme === 'light' ? 'Dark' : 'Light';
      this.bus.emit('theme:change', { mode: this.currentTheme });
      document.documentElement.classList.toggle('dark', this.currentTheme === 'dark');
      document.documentElement.setAttribute('data-theme', this.currentTheme);
    });

    right.appendChild(themeBtn);
    return right;
  }

  private tickClock(): void {
    const now = new Date();
    const h = now.getHours().toString().padStart(2, '0');
    const m = now.getMinutes().toString().padStart(2, '0');
    const s = now.getSeconds().toString().padStart(2, '0');
    this.clockEl.textContent = `${h}:${m}:${s}`;
  }

  private startClock(): void {
    this.clockTimer = setInterval(() => this.tickClock(), 1000);
  }

  destroy(): void {
    if (this.clockTimer !== null) {
      clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
    this.el.remove();
  }
}

export function mountTopPanel(parent: HTMLElement, bus: EventBus): TopPanel {
  return new TopPanel(parent, bus);
}
