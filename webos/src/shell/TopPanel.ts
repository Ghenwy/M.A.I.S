import type { EventBus } from '../ipc/types';
import { SettingsService } from '../services/SettingsService';

type ThemeMode = 'light' | 'dark';

export class TopPanel {
  private el: HTMLElement;
  private clockEl!: HTMLElement;
  private titleSpan!: HTMLElement;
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
    this.setupWindowFocusListener();

    // Apply persisted theme on init
    const savedTheme = SettingsService.getSync('theme');
    if (savedTheme && savedTheme !== this.currentTheme) {
      this.applyTheme(savedTheme);
    }
  }

  private applyTheme(mode: ThemeMode): void {
    this.currentTheme = mode;
    document.documentElement.classList.toggle('dark', mode === 'dark');
    document.documentElement.setAttribute('data-theme', mode);
    this.bus.emit('theme:change', { mode });
    // Update button text if it exists
    const themeBtn = this.el.querySelector<HTMLButtonElement>('[aria-label="Toggle theme"]');
    if (themeBtn) {
      themeBtn.textContent = mode === 'light' ? 'Dark' : 'Light';
    }
  }

  private buildLeft(): HTMLElement {
    const left = document.createElement('div');
    left.style.cssText = 'display:flex;align-items:center;gap:var(--os-space-2);min-width:180px';

    const launcherBtn = document.createElement('button');
    launcherBtn.innerHTML = this.getLauncherIcon();
    launcherBtn.style.cssText = [
      'background: transparent',
      'border: none',
      'width: 20px',
      'height: 20px',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'color: var(--os-text-primary)',
      'cursor: pointer',
      'padding: 0',
      'transition: opacity var(--os-dur-fast) var(--os-ease-default)',
    ].join(';');
    launcherBtn.setAttribute('aria-label', 'Launcher');
    launcherBtn.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('os:launcher:toggle'));
    });
    launcherBtn.addEventListener('mouseenter', () => launcherBtn.style.opacity = '0.7');
    launcherBtn.addEventListener('mouseleave', () => launcherBtn.style.opacity = '1');

    const label = document.createElement('span');
    label.textContent = 'MAIS WebOS';
    label.style.cssText = [
      'font-weight: var(--os-weight-semibold)',
      'letter-spacing: var(--os-tracking-wide)',
      'color: var(--os-text-primary)',
      'cursor: default',
      'font-size: var(--os-text-xs)',
    ].join(';');

    left.appendChild(launcherBtn);
    left.appendChild(label);
    return left;
  }

  private getLauncherIcon(): string {
    return '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="12" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>';
  }

  private buildCenter(): HTMLElement {
    const center = document.createElement('div');
    center.style.cssText = [
      'position: absolute',
      'left: 50%',
      'transform: translateX(-50%)',
      'display: flex',
      'align-items: center',
      'gap: var(--os-space-3)',
      'max-width: 300px',
    ].join(';');

    this.titleSpan = document.createElement('span');
    this.titleSpan.style.cssText = [
      'font-weight: var(--os-weight-medium)',
      'font-size: var(--os-text-sm)',
      'color: var(--os-text-primary)',
      'letter-spacing: var(--os-tracking-normal)',
      'white-space: nowrap',
      'overflow: hidden',
      'text-overflow: ellipsis',
      'min-width: 0',
    ].join(';');
    this.titleSpan.textContent = '';

    this.clockEl = document.createElement('span');
    this.clockEl.style.cssText = [
      'font-weight: var(--os-weight-medium)',
      'font-size: var(--os-text-sm)',
      'color: var(--os-text-primary)',
      'letter-spacing: var(--os-tracking-normal)',
      'white-space: nowrap',
    ].join(';');
    this.clockEl.setAttribute('title', this.getFullDate());
    this.tickClock();

    center.appendChild(this.titleSpan);
    center.appendChild(this.clockEl);
    return center;
  }

  private getFullDate(): string {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const now = new Date();
    return `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  }

  private buildRight(): HTMLElement {
    const right = document.createElement('div');
    right.style.cssText = [
      'display: flex',
      'align-items: center',
      'gap: var(--os-space-3)',
      'min-width: 200px',
      'justify-content: flex-end',
    ].join(';');

    right.appendChild(this.createIconButton(this.getWifiIcon(), 'Wi-Fi status'));
    right.appendChild(this.createIconButton(this.getVolumeIcon(), 'Volume control'));
    right.appendChild(this.createIconButton(this.getBellIcon(), 'Notifications', () => {
      window.dispatchEvent(new CustomEvent('os:notifications:toggle'));
    }));
    right.appendChild(this.createAvatarCircle());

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
      const newMode: ThemeMode = this.currentTheme === 'light' ? 'dark' : 'light';
      this.applyTheme(newMode);
      SettingsService.set('theme', newMode).catch((err) => {
        console.warn('[TopPanel] Failed to persist theme:', err);
      });
    });

    right.appendChild(themeBtn);
    return right;
  }

  private createIconButton(icon: string, label: string, onClick?: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.innerHTML = icon;
    btn.style.cssText = [
      'background: transparent',
      'border: none',
      'width: 18px',
      'height: 18px',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'color: var(--os-text-primary)',
      'cursor: pointer',
      'padding: 0',
      'transition: opacity var(--os-dur-fast) var(--os-ease-default)',
    ].join(';');
    btn.setAttribute('aria-label', label);
    btn.addEventListener('mouseenter', () => btn.style.opacity = '0.7');
    btn.addEventListener('mouseleave', () => btn.style.opacity = '1');
    if (onClick) btn.addEventListener('click', onClick);
    return btn;
  }

  private createAvatarCircle(): HTMLElement {
    const avatar = document.createElement('div');
    avatar.style.cssText = [
      'width: 20px',
      'height: 20px',
      'border-radius: var(--os-radius-full)',
      'background: var(--os-accent)',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'color: var(--os-text-inverse)',
      'font-size: 10px',
      'font-weight: var(--os-weight-bold)',
      'cursor: default',
    ].join(';');
    avatar.textContent = 'U';
    return avatar;
  }

  private getWifiIcon(): string {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.94 0"/></svg>';
  }

  private getVolumeIcon(): string {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
  }

  private getBellIcon(): string {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
  }

  private tickClock(): void {
    const now = new Date();
    const h = now.getHours().toString().padStart(2, '0');
    const m = now.getMinutes().toString().padStart(2, '0');
    this.clockEl.textContent = `${h}:${m}`;
    this.clockEl.setAttribute('title', this.getFullDate());
  }

  private setupWindowFocusListener(): void {
    this.bus.on('window:focus', ({ title }) => {
      if (this.titleSpan) {
        this.titleSpan.textContent = title || '';
      }
    });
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
