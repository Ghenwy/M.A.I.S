import type { EventBus } from '../ipc/types';
import { SettingsService } from '../services/SettingsService';
import { applyGlobalTheme } from '../services/ThemeService';
import { buildWifiPopover, buildVolumePopover, buildNotificationsPopover, buildUserPopover, wireVolumePopover } from './TopPanelPopovers';
import { ClockWidget } from './ClockWidget';
import { MetricsWidget } from './MetricsWidget';
import { PanelIcons, createIconButton, createAvatarCircle } from './PanelIcons';
import { PopoverManager } from './PopoverManager';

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

/**
 * TopPanel — Main top bar component (refactored).
 * Orchestrates layout, popovers, theme toggle, and delegates to widgets.
 */
export class TopPanel {
  private el: HTMLElement;
  private titleSpan!: HTMLElement;
  private currentTheme: ThemeMode = 'light';
  private systemInfo: SystemInfo | null = null;
  private clockWidget: ClockWidget;
  private metricsWidget: MetricsWidget;
  private readonly popovers: PopoverManager;

  constructor(parent: HTMLElement, private bus: EventBus) {
    this.el = this.createContainer();
    this.clockWidget = new ClockWidget();
    this.metricsWidget = new MetricsWidget();
    this.popovers = new PopoverManager();

    this.el.appendChild(this.buildLeft());
    this.el.appendChild(this.buildCenter());
    this.el.appendChild(this.buildRight());

    parent.appendChild(this.el);

    this.clockWidget.start();
    this.setupWindowFocusListener();
    this.fetchSystemInfo();
    this.applyPersistedTheme();
  }

  private createContainer(): HTMLElement {
    const container = document.createElement('div');
    container.id = 'os-top-panel';
    container.className = 'os-glass-panel';
    container.style.cssText = [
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
    return container;
  }

  private applyPersistedTheme(): void {
    const savedTheme = SettingsService.getSync('theme') as ThemeMode | undefined;
    if (savedTheme && savedTheme !== this.currentTheme) {
      this.applyTheme(savedTheme);
    }
  }

  private applyTheme(mode: ThemeMode): void {
    this.currentTheme = mode;
    document.documentElement.classList.toggle('dark', mode === 'dark');
    document.documentElement.setAttribute('data-theme', mode);
    this.bus.emit('theme:change', { mode });
    this.updateThemeButton();
  }

  private updateThemeButton(): void {
    const themeBtn = this.el.querySelector<HTMLButtonElement>('[aria-label="Toggle theme"]');
    if (themeBtn) {
      themeBtn.textContent = this.currentTheme === 'light' ? 'Dark' : 'Light';
    }
  }

  private buildLeft(): HTMLElement {
    const left = document.createElement('div');
    left.style.cssText = 'display:flex;align-items:center;gap:var(--os-space-2);min-width:180px';

    const launcherBtn = createIconButton(PanelIcons.LAUNCHER, 'Launcher', () => {
      window.dispatchEvent(new CustomEvent('os:launcher:toggle'));
    });
    left.appendChild(launcherBtn);

    const label = document.createElement('span');
    label.textContent = 'MAIS WebOS';
    label.style.cssText = [
      'font-weight: var(--os-weight-semibold)',
      'letter-spacing: var(--os-tracking-wide)',
      'color: var(--os-text-primary)',
      'cursor: default',
      'font-size: var(--os-text-xs)',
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

    center.appendChild(this.titleSpan);
    center.appendChild(this.clockWidget.getElement());

    return center;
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

    right.appendChild(this.metricsWidget.getElement());

    const wifiBtn = createIconButton(PanelIcons.WIFI, 'Wi-Fi status');
    wifiBtn.addEventListener('click', () => this.popovers.toggle(buildWifiPopover(this.systemInfo), wifiBtn));
    right.appendChild(wifiBtn);

    const volBtn = createIconButton(PanelIcons.VOLUME, 'Volume control');
    volBtn.addEventListener('click', () => {
      this.popovers.toggle(buildVolumePopover(), volBtn);
      wireVolumePopover(this.popovers.getActivePopover()!);
    });
    right.appendChild(volBtn);

    const bellBtn = createIconButton(PanelIcons.BELL, 'Notifications');
    bellBtn.addEventListener('click', () => this.popovers.toggle(buildNotificationsPopover(PanelIcons.BELL), bellBtn));
    right.appendChild(bellBtn);

    const avatar = createAvatarCircle();
    avatar.style.cursor = 'pointer';
    avatar.addEventListener('click', (e) => this.popovers.toggle(buildUserPopover(this.systemInfo), e.currentTarget as HTMLElement));
    right.appendChild(avatar);

    const themeBtn = this.createThemeButton();
    right.appendChild(themeBtn);

    return right;
  }

  private createThemeButton(): HTMLButtonElement {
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
      applyGlobalTheme(newMode);
    });
    return themeBtn;
  }

  private setupWindowFocusListener(): void {
    this.bus.on('window:focus', ({ title }) => {
      this.titleSpan.textContent = title || '';
    });

    this.bus.on('theme:change', ({ mode }) => {
      this.currentTheme = mode;
      this.updateThemeButton();
    });
  }

  private async fetchSystemInfo(): Promise<void> {
    try {
      const res = await fetch('/api/system/info', { signal: AbortSignal.timeout(3000) });
      const json = await res.json();
      if (json.ok && json.data) {
        this.systemInfo = json.data;
        const avatar = this.el.querySelector<HTMLElement>('[style*="border-radius: var(--os-radius-full)"]');
        if (avatar && this.systemInfo) {
          avatar.textContent = this.systemInfo.user.charAt(0).toUpperCase();
        }
      }
    } catch (err) {
      console.warn('[TopPanel] fetchSystemInfo failed:', err instanceof Error ? err.message : String(err));
    }
  }

  destroy(): void {
    this.popovers.destroy();
    this.clockWidget.destroy();
    this.metricsWidget.destroy();
    this.el.remove();
  }
}

export function mountTopPanel(parent: HTMLElement, bus: EventBus): TopPanel {
  return new TopPanel(parent, bus);
}
