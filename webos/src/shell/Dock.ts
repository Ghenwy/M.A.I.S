import type { EventBus } from '../ipc/types';
import type { AppManifest } from '../apps/types';
import { sanitizeSvg } from '../services/SanitizerService';

export const BUILT_IN_APPS: AppManifest[] = [
  {
    id: 'terminal',
    name: 'Terminal',
    version: '1.0.0',
    description: 'System terminal',
    icon: 'terminal',
    category: 'system',
    entrypoint: 'apps/terminal/index',
    windowDefaults: { width: 800, height: 500, minWidth: 400, minHeight: 300, resizable: true, centered: true },
    permissions: { vfs: 'read-write', ipc: ['*'] },
  },
  {
    id: 'file-explorer',
    name: 'Files',
    version: '1.0.0',
    description: 'File explorer',
    icon: 'folder',
    category: 'system',
    entrypoint: 'apps/file-explorer/index',
    windowDefaults: { width: 900, height: 600, minWidth: 500, minHeight: 400, resizable: true, centered: true },
    permissions: { vfs: 'read-write' },
  },
  {
    id: 'text-editor',
    name: 'Editor',
    version: '1.0.0',
    description: 'Text editor',
    icon: 'edit',
    category: 'productivity',
    entrypoint: 'apps/text-editor/index',
    windowDefaults: { width: 800, height: 600, minWidth: 400, minHeight: 300, resizable: true, centered: true },
    permissions: { vfs: 'read-write' },
  },
  {
    id: 'calculator',
    name: 'Calculator',
    version: '1.0.0',
    description: 'Calculator app',
    icon: 'calculator',
    category: 'utility',
    entrypoint: 'apps/calculator/index',
    windowDefaults: { width: 320, height: 520, minWidth: 280, minHeight: 480, resizable: true, centered: true },
    permissions: {},
  },
  {
    id: 'image-viewer',
    name: 'Images',
    version: '1.0.0',
    description: 'Image viewer with zoom and pan',
    icon: 'image',
    category: 'media',
    entrypoint: 'apps/image-viewer/index',
    windowDefaults: { width: 900, height: 700, minWidth: 500, minHeight: 400, resizable: true, centered: true },
    permissions: { vfs: 'read' },
    keywords: ['image', 'viewer', 'photo'],
    fileAssociations: ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'],
  },
  {
    id: 'system-monitor',
    name: 'Monitor',
    version: '1.0.0',
    description: 'System metrics and process monitoring',
    icon: 'monitor',
    category: 'system',
    entrypoint: 'apps/system-monitor/index',
    windowDefaults: { width: 600, height: 500, minWidth: 400, minHeight: 350, resizable: true, centered: true },
    permissions: { notifications: true },
    keywords: ['system', 'monitor', 'cpu', 'memory'],
  },
  {
    id: 'preferences',
    name: 'Preferences',
    version: '1.0.0',
    description: 'System preferences and appearance settings',
    icon: 'settings',
    category: 'system',
    entrypoint: 'apps/preferences/index',
    windowDefaults: { width: 480, height: 500, minWidth: 400, minHeight: 420, resizable: true, centered: true },
    permissions: { vfs: 'read-write' },
    keywords: ['settings', 'preferences', 'theme', 'appearance'],
  },
  {
    id: 'mais-dashboard',
    name: 'MAIS Dashboard',
    version: '1.0.0',
    description: 'MAIS+ Framework operational dashboard -- agents, memory, executor, intelligence',
    icon: 'mais-dashboard',
    category: 'system',
    entrypoint: 'apps/mais-dashboard/index',
    windowDefaults: { width: 1200, height: 800, minWidth: 900, minHeight: 600, resizable: true, centered: true },
    permissions: { vfs: 'read', notifications: true, ipc: ['theme:change', 'window:focus', 'app:launch'] },
    keywords: ['dashboard', 'monitoring', 'agents', 'memory', 'mais', 'executor'],
  },
  {
    id: 'maistack',
    name: 'MaiStack',
    version: '1.0.0',
    description: 'AI-first IDE chat app -- chat with Claude, manage sessions, browse project files',
    icon: 'maistack',
    category: 'productivity',
    entrypoint: 'apps/maistack/index',
    windowDefaults: { width: 1100, height: 750, minWidth: 700, minHeight: 500, resizable: true, centered: true },
    permissions: { vfs: 'read-write', notifications: true, ipc: ['theme:change', 'window:focus', 'app:launch'] },
    keywords: ['ai', 'chat', 'ide', 'claude', 'maistack', 'assistant'],
  },
  {
    id: 'maistack-git',
    name: 'MaiStack Git',
    version: '1.0.0',
    description: 'Git operations window -- status, diff, log, branches, commit, push, pull',
    icon: 'maistack-git',
    category: 'productivity',
    entrypoint: 'apps/maistack/git-index',
    windowDefaults: { width: 680, height: 600, minWidth: 480, minHeight: 400, resizable: true, centered: true },
    permissions: { vfs: 'read-write', ipc: ['theme:change', 'window:focus'] },
    keywords: ['git', 'version-control', 'maistack', 'diff', 'commit'],
  },
  {
    id: 'mais-audit',
    name: 'MAIS Audit',
    version: '1.0.0',
    description: 'Autonomous LLM-driven audit system -- tokens, CleanCode, quality, gaps, scheduled audits',
    icon: 'mais-audit',
    category: 'system',
    entrypoint: 'apps/mais-audit/index',
    windowDefaults: { width: 1100, height: 750, minWidth: 700, minHeight: 500, resizable: true, centered: true },
    permissions: { vfs: 'read-write', notifications: true, ipc: ['theme:change', 'window:focus', 'app:launch'] },
    keywords: ['audit', 'tokens', 'cleancode', 'quality', 'llm', 'analysis'],
  },
];

export const ICON_SVG: Record<string, string> = {
  terminal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
  folder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  calculator: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10"/><line x1="12" y1="10" x2="12" y2="10"/><line x1="16" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="8" y2="14"/><line x1="12" y1="14" x2="12" y2="14"/><line x1="16" y1="14" x2="16" y2="14"/><line x1="8" y1="18" x2="12" y2="18"/><line x1="16" y1="18" x2="16" y2="18"/></svg>`,
  image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
  monitor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  'mais-dashboard': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
  'maistack': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="9" y1="10" x2="15" y2="10"/><line x1="9" y1="14" x2="13" y2="14"/></svg>`,
  'maistack-git': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/></svg>`,
  'mais-audit': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12l2 2 4-4"/><path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
};

export class ShellDock {
  private el: HTMLElement;
  private apps: AppManifest[];
  private activeWindows: Set<string> = new Set();
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private currentFocusIndex: number = 0;
  private hoverZone: HTMLElement | null = null;
  private currentPosition: 'bottom' | 'left' | 'right' = 'right';
  private unsubOpen: (() => void) | null = null;
  private unsubClose: (() => void) | null = null;
  private unsubPosition: (() => void) | null = null;

  constructor(parent: HTMLElement, private bus: EventBus, apps?: AppManifest[], initialPosition: 'bottom' | 'left' | 'right' = 'right') {
    this.apps = apps ?? BUILT_IN_APPS;
    this.currentPosition = initialPosition;
    this.el = document.createElement('div');
    this.el.id = 'os-dock-container';
    this.el.setAttribute('role', 'toolbar');
    this.el.setAttribute('aria-label', 'Application dock');
    this.el.style.cssText = this.buildInitialCss(initialPosition);
    this.el.className = 'os-glass-dock';

    this.apps.forEach((app) => this.renderIcon(app));
    parent.appendChild(this.el);
    this.setupAutohide(parent);
    this.setupKeyboardNavigation();

    this.unsubOpen = this.bus.on('window:open', ({ appId }) => {
      this.activeWindows.add(appId);
      this.refreshIndicators();
    });
    this.unsubClose = this.bus.on('window:close', ({ appId }) => {
      this.activeWindows.delete(appId);
      this.refreshIndicators();
    });
    this.unsubPosition = this.bus.on('dock:position:change', ({ position }) => {
      this.applyPosition(position);
    });
  }

  private buildInitialCss(pos: 'bottom' | 'left' | 'right'): string {
    const shared = [
      'position: fixed',
      'z-index: 5000',
      'display: flex',
      'padding: var(--os-space-2) var(--os-space-4)',
      'gap: var(--os-space-2)',
      'transition: transform var(--os-dur-slow) var(--os-ease-spring)',
    ];
    switch (pos) {
      case 'bottom':
        return [...shared,
          'bottom: var(--os-space-3)',
          'left: 50%',
          'transform: translateX(-50%)',
          'align-items: flex-end',
          'flex-direction: row',
        ].join(';');
      case 'left':
        return [...shared,
          'left: var(--os-space-3)',
          'top: 50%',
          'transform: translateY(-50%)',
          'align-items: center',
          'flex-direction: column',
        ].join(';');
      case 'right':
        return [...shared,
          'right: var(--os-space-3)',
          'top: 50%',
          'transform: translateY(-50%)',
          'align-items: center',
          'flex-direction: column',
        ].join(';');
    }
  }

  private applyPosition(pos: 'bottom' | 'left' | 'right'): void {
    this.currentPosition = pos;
    switch (pos) {
      case 'bottom':
        this.el.style.bottom = 'var(--os-space-3)';
        this.el.style.left = '50%';
        this.el.style.right = 'auto';
        this.el.style.top = 'auto';
        this.el.style.transform = 'translateX(-50%)';
        this.el.style.flexDirection = 'row';
        if (this.hoverZone) {
          this.hoverZone.style.bottom = '0';
          this.hoverZone.style.left = '0';
          this.hoverZone.style.right = '0';
          this.hoverZone.style.top = 'auto';
          this.hoverZone.style.width = 'auto';
          this.hoverZone.style.height = '8px';
        }
        break;
      case 'left':
        this.el.style.left = 'var(--os-space-3)';
        this.el.style.top = '50%';
        this.el.style.right = 'auto';
        this.el.style.bottom = 'auto';
        this.el.style.transform = 'translateY(-50%)';
        this.el.style.flexDirection = 'column';
        if (this.hoverZone) {
          this.hoverZone.style.left = '0';
          this.hoverZone.style.top = '0';
          this.hoverZone.style.bottom = '0';
          this.hoverZone.style.right = 'auto';
          this.hoverZone.style.width = '8px';
          this.hoverZone.style.height = 'auto';
        }
        break;
      case 'right':
        this.el.style.right = 'var(--os-space-3)';
        this.el.style.top = '50%';
        this.el.style.left = 'auto';
        this.el.style.bottom = 'auto';
        this.el.style.transform = 'translateY(-50%)';
        this.el.style.flexDirection = 'column';
        if (this.hoverZone) {
          this.hoverZone.style.right = '0';
          this.hoverZone.style.top = '0';
          this.hoverZone.style.bottom = '0';
          this.hoverZone.style.left = 'auto';
          this.hoverZone.style.width = '8px';
          this.hoverZone.style.height = 'auto';
        }
        break;
    }

    this.hideDock();
  }

  private buildHoverZoneCss(pos: 'bottom' | 'left' | 'right'): string {
    const shared = ['position: fixed', 'z-index: 4999', 'cursor: default'];
    switch (pos) {
      case 'bottom':
        return [...shared, 'bottom: 0', 'left: 0', 'right: 0', 'height: 8px', 'width: auto', 'top: auto'].join(';');
      case 'right':
        return [...shared, 'right: 0', 'top: 0', 'bottom: 0', 'width: 8px', 'height: auto', 'left: auto'].join(';');
      case 'left':
        return [...shared, 'left: 0', 'top: 0', 'bottom: 0', 'width: 8px', 'height: auto', 'right: auto'].join(';');
    }
  }

  private setupAutohide(parent: HTMLElement): void {
    const hoverZone = document.createElement('div');
    hoverZone.style.cssText = this.buildHoverZoneCss(this.currentPosition);

    hoverZone.addEventListener('mouseenter', () => this.showDock());

    this.el.addEventListener('mouseenter', () => this.showDock());
    this.el.addEventListener('mouseleave', () => this.scheduleHide());

    this.hoverZone = hoverZone;
    parent.appendChild(hoverZone);
    this.hideDock();
  }

  private setupKeyboardNavigation(): void {
    this.el.addEventListener('keydown', (e) => {
      const wrappers = Array.from(this.el.children) as HTMLElement[];
      if (wrappers.length === 0) return;

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          this.currentFocusIndex = (this.currentFocusIndex - 1 + wrappers.length) % wrappers.length;
          this.updateRovingTabindex(wrappers);
          wrappers[this.currentFocusIndex].focus();
          break;
        case 'ArrowRight':
          e.preventDefault();
          this.currentFocusIndex = (this.currentFocusIndex + 1) % wrappers.length;
          this.updateRovingTabindex(wrappers);
          wrappers[this.currentFocusIndex].focus();
          break;
        case 'Home':
          e.preventDefault();
          this.currentFocusIndex = 0;
          this.updateRovingTabindex(wrappers);
          wrappers[0].focus();
          break;
        case 'End':
          e.preventDefault();
          this.currentFocusIndex = wrappers.length - 1;
          this.updateRovingTabindex(wrappers);
          wrappers[this.currentFocusIndex].focus();
          break;
      }
    });
  }

  private updateRovingTabindex(wrappers: HTMLElement[]): void {
    wrappers.forEach((wrapper, index) => {
      wrapper.setAttribute('tabindex', index === this.currentFocusIndex ? '0' : '-1');
    });
  }

  private showDock(): void {
    if (this.hideTimer !== null) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
    switch (this.currentPosition) {
      case 'bottom':
        this.el.style.transform = 'translateX(-50%) translateY(0)';
        break;
      case 'right':
        this.el.style.transform = 'translateX(0) translateY(-50%)';
        break;
      case 'left':
        this.el.style.transform = 'translateX(0) translateY(-50%)';
        break;
    }
  }

  private scheduleHide(): void {
    if (this.hideTimer !== null) clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.hideDock(), 1000);
  }

  private hideDock(): void {
    switch (this.currentPosition) {
      case 'bottom':
        this.el.style.transform = 'translateX(-50%) translateY(calc(100% + 12px))';
        break;
      case 'right':
        this.el.style.transform = 'translateX(calc(100% + 12px)) translateY(-50%)';
        break;
      case 'left':
        this.el.style.transform = 'translateX(calc(-100% - 12px)) translateY(-50%)';
        break;
    }
  }

  private renderIcon(app: AppManifest): void {
    const wrapper = document.createElement('div');
    wrapper.dataset.appId = app.id;
    wrapper.style.cssText = [
      'position: relative',
      'display: flex',
      'flex-direction: column',
      'align-items: center',
      'gap: 3px',
      'cursor: pointer',
    ].join(';');
    wrapper.setAttribute('role', 'button');
    wrapper.setAttribute('aria-label', `Launch ${app.name}`);
    const isFirst = this.el.children.length === 0;
    wrapper.setAttribute('tabindex', isFirst ? '0' : '-1');

    const iconEl = document.createElement('div');
    iconEl.innerHTML = sanitizeSvg(ICON_SVG[app.icon] ?? ICON_SVG['terminal']);
    iconEl.style.cssText = [
      'width: var(--os-icon-dock)',
      'height: var(--os-icon-dock)',
      'border-radius: var(--os-radius-md)',
      'background: var(--os-accent-subtle)',
      'border: 1px solid var(--os-border-subtle)',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'color: var(--os-accent)',
      'padding: 10px',
      'transition: transform var(--os-dur-normal) var(--os-ease-spring)',
      'box-sizing: border-box',
    ].join(';');

    const dot = document.createElement('div');
    dot.className = `dock-dot-${app.id}`;
    dot.style.cssText = [
      'width: 3px',
      'height: 3px',
      'border-radius: var(--os-radius-full)',
      'background: var(--os-success)',
      'opacity: 0',
      'transition: opacity var(--os-dur-fast) var(--os-ease-default)',
    ].join(';');

    iconEl.addEventListener('mouseenter', () => {
      iconEl.style.transform = 'scale(1.25) translateY(-6px)';
      this.magnifyNeighbors(wrapper, 1.12);
    });
    iconEl.addEventListener('mouseleave', () => {
      iconEl.style.transform = 'scale(1)';
      this.resetNeighbors(wrapper);
    });

    wrapper.addEventListener('click', () => {
      this.bus.emit('app:launch', { appId: app.id });
    });
    wrapper.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.bus.emit('app:launch', { appId: app.id });
      }
    });

    wrapper.appendChild(iconEl);
    wrapper.appendChild(dot);
    this.el.appendChild(wrapper);
  }

  private refreshIndicators(): void {
    this.apps.forEach((app) => {
      const dot = this.el.querySelector<HTMLElement>(`.dock-dot-${app.id}`);
      if (dot) {
        dot.style.opacity = this.activeWindows.has(app.id) ? '1' : '0';
      }
    });
  }

  private magnifyNeighbors(wrapper: HTMLElement, scale: number): void {
    const siblings = Array.from(this.el.children) as HTMLElement[];
    const index = siblings.indexOf(wrapper);

    if (index - 1 >= 0) {
      const prevIcon = siblings[index - 1].querySelector<HTMLElement>('[style*="transition"]');
      if (prevIcon) prevIcon.style.transform = `scale(${scale})`;
    }
    if (index + 1 < siblings.length) {
      const nextIcon = siblings[index + 1].querySelector<HTMLElement>('[style*="transition"]');
      if (nextIcon) nextIcon.style.transform = `scale(${scale})`;
    }
  }

  private resetNeighbors(wrapper: HTMLElement): void {
    const siblings = Array.from(this.el.children) as HTMLElement[];
    const index = siblings.indexOf(wrapper);

    if (index - 1 >= 0) {
      const prevIcon = siblings[index - 1].querySelector<HTMLElement>('[style*="transition"]');
      if (prevIcon) prevIcon.style.transform = 'scale(1)';
    }
    if (index + 1 < siblings.length) {
      const nextIcon = siblings[index + 1].querySelector<HTMLElement>('[style*="transition"]');
      if (nextIcon) nextIcon.style.transform = 'scale(1)';
    }
  }

  destroy(): void {
    if (this.hideTimer !== null) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
    this.unsubOpen?.();
    this.unsubClose?.();
    this.unsubPosition?.();
    this.hoverZone?.remove();
    this.el.remove();
  }
}

export function mountDock(parent: HTMLElement, bus: EventBus, apps?: AppManifest[], initialPosition?: 'bottom' | 'left' | 'right'): ShellDock {
  return new ShellDock(parent, bus, apps, initialPosition);
}
