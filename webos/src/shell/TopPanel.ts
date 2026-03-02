import type { EventBus } from '../ipc/types';
import { SettingsService } from '../services/SettingsService';
import { AudioService } from '../services/AudioService';
import { escapeHtml } from '../utils/sanitize';

type ThemeMode = 'light' | 'dark';

interface SystemInfo {
  hostname: string;
  platform: string;
  arch: string;
  release: string;
  user: string;
  homeDir: string;
  cpuCores: number;
  totalMemory: number;
}

export class TopPanel {
  private el: HTMLElement;
  private clockEl!: HTMLElement;
  private titleSpan!: HTMLElement;
  private clockTimer: ReturnType<typeof setInterval> | null = null;
  private currentTheme: ThemeMode = 'light';
  private activePopover: HTMLElement | null = null;
  private dismissHandler: ((e: MouseEvent) => void) | null = null;
  private systemInfo: SystemInfo | null = null;
  private cpuProgressCircle: SVGCircleElement | null = null;
  private cpuTextEl: HTMLElement | null = null;
  private cpuPollTimer: ReturnType<typeof setInterval> | null = null;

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
    this.fetchSystemInfo();

    // Apply persisted theme on init
    const savedTheme = SettingsService.getSync('theme');
    if (savedTheme && savedTheme !== this.currentTheme) {
      this.applyTheme(savedTheme);
    }

    this.startCpuPolling();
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

    right.appendChild(this.buildCpuMini());

    const wifiBtn = this.createIconButton(this.getWifiIcon(), 'Wi-Fi status');
    wifiBtn.addEventListener('click', () => {
      this.togglePopover(this.buildWifiPopover(), wifiBtn);
    });
    right.appendChild(wifiBtn);

    const volBtn = this.createIconButton(this.getVolumeIcon(), 'Volume control');
    volBtn.addEventListener('click', () => {
      this.togglePopover(this.buildVolumePopover(), volBtn);
      this.wireVolumePopover();
    });
    right.appendChild(volBtn);

    const bellBtn = this.createIconButton(this.getBellIcon(), 'Notifications');
    bellBtn.addEventListener('click', () => {
      this.togglePopover(this.buildNotificationsPopover(), bellBtn);
    });
    right.appendChild(bellBtn);
    const avatar = this.createAvatarCircle();
    avatar.style.cursor = 'pointer';
    avatar.addEventListener('click', (e) => {
      this.togglePopover(this.buildUserPopover(), e.currentTarget as HTMLElement);
    });
    right.appendChild(avatar);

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

  private createPopover(html: string, anchor: HTMLElement): void {
    this.dismissPopover();

    const pop = document.createElement('div');
    pop.className = 'os-glass-overlay';
    pop.innerHTML = html;
    pop.style.cssText = [
      'position: fixed',
      'top: calc(var(--os-height-top-panel) + 4px)',
      'min-width: 200px',
      'padding: var(--os-space-4)',
      'border-radius: var(--os-radius-md)',
      'font-family: var(--os-font-ui)',
      'font-size: var(--os-text-sm)',
      'color: var(--os-text-primary)',
      'z-index: 6000',
      'animation: os-panel-slide-down var(--os-dur-panel) var(--os-ease-decelerate) forwards',
    ].join(';');

    const anchorRect = anchor.getBoundingClientRect();
    const left = Math.max(8, anchorRect.left + anchorRect.width / 2 - 100);
    pop.style.left = `${left}px`;

    document.body.appendChild(pop);
    this.activePopover = pop;

    this.dismissHandler = (e: MouseEvent) => {
      if (!pop.contains(e.target as Node) && !anchor.contains(e.target as Node)) {
        this.dismissPopover();
      }
    };
    setTimeout(() => {
      document.addEventListener('click', this.dismissHandler!);
    }, 0);
  }

  private dismissPopover(): void {
    if (this.activePopover) {
      this.activePopover.remove();
      this.activePopover = null;
    }
    if (this.dismissHandler) {
      document.removeEventListener('click', this.dismissHandler);
      this.dismissHandler = null;
    }
  }

  private togglePopover(html: string, anchor: HTMLElement): void {
    if (this.activePopover) {
      this.dismissPopover();
      return;
    }
    this.createPopover(html, anchor);
  }

  private async fetchSystemInfo(): Promise<void> {
    try {
      const res = await fetch('/api/system/info', { signal: AbortSignal.timeout(3000) });
      const json = await res.json();
      if (json.ok && json.data) {
        this.systemInfo = json.data;
        // Update avatar with real initial
        const avatar = this.el.querySelector<HTMLElement>('[style*="border-radius: var(--os-radius-full)"]');
        if (avatar && this.systemInfo) {
          avatar.textContent = this.systemInfo.user.charAt(0).toUpperCase();
        }
      }
    } catch {
      // Server not available, keep defaults
    }
  }

  private buildWifiPopover(): string {
    const hostname = escapeHtml(this.systemInfo?.hostname || 'unknown');
    const platform = escapeHtml(this.systemInfo?.platform || 'unknown');
    return [
      '<div style="display:flex;flex-direction:column;gap:var(--os-space-3)">',
      '<div style="font-weight:var(--os-weight-semibold)">Network</div>',
      '<div style="display:flex;align-items:center;gap:var(--os-space-2)">',
      '<div style="width:8px;height:8px;border-radius:50%;background:var(--os-success)"></div>',
      '<span>Connected</span>',
      '</div>',
      `<div style="color:var(--os-text-secondary)">Host: ${hostname}</div>`,
      `<div style="color:var(--os-text-muted);font-size:var(--os-text-xs)">Platform: ${platform}</div>`,
      '</div>',
    ].join('');
  }

  private buildVolumePopover(): string {
    const vol = SettingsService.getSync('soundVolume') ?? 50;
    const enabled = SettingsService.getSync('soundEnabled') ?? true;
    return [
      '<div style="display:flex;flex-direction:column;gap:var(--os-space-3);min-width:180px">',
      '<div style="font-weight:var(--os-weight-semibold)">Volume</div>',
      `<input type="range" min="0" max="100" value="${escapeHtml(String(vol))}" `,
      'class="vol-slider" ',
      'style="width:100%;accent-color:var(--os-accent);cursor:pointer" ',
      'aria-label="Volume slider" />',
      `<div class="vol-label" style="color:var(--os-text-muted);font-size:var(--os-text-xs);text-align:center">${escapeHtml(String(vol))}%</div>`,
      `<button class="vol-mute" style="background:var(--os-accent-subtle);border:1px solid var(--os-border-default);border-radius:var(--os-radius-sm);padding:4px 8px;color:var(--os-text-primary);font-family:var(--os-font-ui);font-size:var(--os-text-xs);cursor:pointer">${enabled ? 'Mute' : 'Unmute'}</button>`,
      '</div>',
    ].join('');
  }

  private wireVolumePopover(): void {
    if (!this.activePopover) return;
    const slider = this.activePopover.querySelector<HTMLInputElement>('.vol-slider');
    const label = this.activePopover.querySelector<HTMLElement>('.vol-label');
    const muteBtn = this.activePopover.querySelector<HTMLButtonElement>('.vol-mute');

    if (slider) {
      slider.addEventListener('input', () => {
        const v = parseInt(slider.value, 10);
        if (label) label.textContent = `${v}%`;
        AudioService.setVolume(v);
      });
    }
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        const nowEnabled = !AudioService.getEnabled();
        AudioService.setEnabled(nowEnabled);
        muteBtn.textContent = nowEnabled ? 'Mute' : 'Unmute';
      });
    }
  }

  private buildNotificationsPopover(): string {
    return [
      '<div style="display:flex;flex-direction:column;align-items:center;gap:var(--os-space-3);min-width:180px;padding:var(--os-space-4) 0">',
      '<div style="width:32px;height:32px;color:var(--os-text-muted)">' + this.getBellIcon() + '</div>',
      '<div style="color:var(--os-text-secondary)">No notifications</div>',
      '</div>',
    ].join('');
  }

  private buildUserPopover(): string {
    const user = escapeHtml(this.systemInfo?.user || 'user');
    const hostname = escapeHtml(this.systemInfo?.hostname || 'localhost');
    const arch = escapeHtml(this.systemInfo?.arch || 'unknown');
    const cores = escapeHtml(String(this.systemInfo?.cpuCores || '?'));
    const memGB = this.systemInfo ? Math.round(this.systemInfo.totalMemory / (1024 * 1024 * 1024)) : '?';
    const memGBEscaped = escapeHtml(String(memGB));
    const initial = escapeHtml((this.systemInfo?.user || 'user').charAt(0).toUpperCase());

    return [
      '<div style="display:flex;flex-direction:column;gap:var(--os-space-3);min-width:200px">',
      '<div style="display:flex;align-items:center;gap:var(--os-space-3)">',
      `<div style="width:32px;height:32px;border-radius:50%;background:var(--os-accent);display:flex;align-items:center;justify-content:center;color:var(--os-text-inverse);font-weight:var(--os-weight-bold)">${initial}</div>`,
      '<div>',
      `<div style="font-weight:var(--os-weight-semibold)">${user}</div>`,
      `<div style="color:var(--os-text-muted);font-size:var(--os-text-xs)">${user}@${hostname}</div>`,
      '</div>',
      '</div>',
      `<div style="color:var(--os-text-secondary);font-size:var(--os-text-xs)">${arch} | ${cores} cores | ${memGBEscaped} GB RAM</div>`,
      '<div style="border-top:1px solid var(--os-border-subtle);padding-top:var(--os-space-2);color:var(--os-text-secondary);font-size:var(--os-text-xs)">MAIS WebOS v1.0.0</div>',
      '</div>',
    ].join('');
  }

  private buildCpuMini(): HTMLElement {
    const SIZE = 24;
    const STROKE = 2;
    const RADIUS = (SIZE - STROKE) / 2;        // 11
    const CIRC = 2 * Math.PI * RADIUS;         // ~69.1

    const wrapper = document.createElement('div');
    wrapper.style.cssText = [
      'position: relative',
      `width: ${SIZE}px`,
      `height: ${SIZE}px`,
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'cursor: default',
      'flex-shrink: 0',
    ].join(';');
    wrapper.setAttribute('title', 'CPU: —');

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${SIZE} ${SIZE}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = [
      'position: absolute',
      'top: 0',
      'left: 0',
      'width: 100%',
      'height: 100%',
      'transform: rotate(-90deg)',
    ].join(';');

    const cx = String(SIZE / 2);
    const cy = String(SIZE / 2);
    const r  = String(RADIUS);

    // Background track
    const bgCircle = document.createElementNS(svgNS, 'circle');
    bgCircle.setAttribute('cx', cx);
    bgCircle.setAttribute('cy', cy);
    bgCircle.setAttribute('r', r);
    bgCircle.setAttribute('fill', 'none');
    bgCircle.setAttribute('stroke', 'var(--os-border-subtle)');
    bgCircle.setAttribute('stroke-width', String(STROKE));
    bgCircle.setAttribute('stroke-linecap', 'round');
    svg.appendChild(bgCircle);

    // Progress arc
    const progressCircle = document.createElementNS(svgNS, 'circle');
    progressCircle.setAttribute('cx', cx);
    progressCircle.setAttribute('cy', cy);
    progressCircle.setAttribute('r', r);
    progressCircle.setAttribute('fill', 'none');
    progressCircle.setAttribute('stroke', 'var(--os-info)');
    progressCircle.setAttribute('stroke-width', String(STROKE));
    progressCircle.setAttribute('stroke-linecap', 'round');
    progressCircle.setAttribute('stroke-dasharray', String(CIRC));
    progressCircle.setAttribute('stroke-dashoffset', String(CIRC)); // 0% initially
    progressCircle.style.transition = 'stroke-dashoffset 0.4s ease, stroke 0.4s ease';
    svg.appendChild(progressCircle);

    this.cpuProgressCircle = progressCircle as unknown as SVGCircleElement;
    wrapper.appendChild(svg);

    // Percentage text
    const textEl = document.createElement('span');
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

    this.cpuTextEl = textEl;
    return wrapper;
  }

  private updateCpuMini(cpu: number): void {
    if (!this.cpuProgressCircle || !this.cpuTextEl) return;

    const RADIUS = 11;
    const CIRC = 2 * Math.PI * RADIUS;
    const dashoffset = CIRC - (cpu / 100) * CIRC;

    this.cpuProgressCircle.setAttribute('stroke-dashoffset', String(dashoffset));

    const color = cpu < 30 ? 'var(--os-info)' : cpu < 70 ? 'var(--os-warning)' : 'var(--os-error)';
    this.cpuProgressCircle.setAttribute('stroke', color);

    this.cpuTextEl.textContent = String(cpu);

    const wrapper = this.cpuTextEl.closest<HTMLElement>('[title]');
    if (wrapper) wrapper.setAttribute('title', `CPU: ${cpu}%`);
  }

  private startCpuPolling(): void {
    const poll = async (): Promise<void> => {
      try {
        const res = await fetch('/api/system/metrics', { signal: AbortSignal.timeout(3000) });
        const json = await res.json() as { ok: boolean; data?: { cpu: number } };
        if (json.ok && json.data) {
          this.updateCpuMini(Math.round(json.data.cpu));
        }
      } catch { /* server unavailable — keep last value */ }
    };

    void poll(); // immediate first poll
    this.cpuPollTimer = setInterval(() => { void poll(); }, 3000);
  }

  destroy(): void {
    this.dismissPopover();
    if (this.clockTimer !== null) {
      clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
    if (this.cpuPollTimer !== null) {
      clearInterval(this.cpuPollTimer);
      this.cpuPollTimer = null;
    }
    this.el.remove();
  }
}

export function mountTopPanel(parent: HTMLElement, bus: EventBus): TopPanel {
  return new TopPanel(parent, bus);
}
