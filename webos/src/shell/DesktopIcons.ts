import type { EventBus } from '../ipc/types';
import { sanitizeSvg } from '../services/SanitizerService';

interface DesktopShortcut {
  appId: string;
  label: string;
  icon: string;
}

const DESKTOP_SHORTCUTS: DesktopShortcut[] = [
  { appId: 'terminal',       label: 'Terminal',    icon: 'terminal' },
  { appId: 'file-explorer',  label: 'Files',       icon: 'folder' },
  { appId: 'text-editor',    label: 'Editor',      icon: 'edit' },
  { appId: 'calculator',     label: 'Calculator',  icon: 'calculator' },
  { appId: 'image-viewer',   label: 'Images',      icon: 'image' },
  { appId: 'system-monitor', label: 'Monitor',     icon: 'monitor' },
  { appId: 'preferences',      label: 'Preferences', icon: 'settings' },
  { appId: 'mais-dashboard',   label: 'Dashboard',   icon: 'mais-dashboard' },
  { appId: 'maistack',         label: 'MaiStack',    icon: 'maistack' },
  { appId: 'maistack-git',     label: 'Git',         icon: 'maistack-git' },
];

const ICON_SVG: Record<string, string> = {
  terminal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
  folder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  calculator: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10.01"/><line x1="12" y1="10" x2="12" y2="10.01"/><line x1="16" y1="10" x2="16" y2="10.01"/><line x1="8" y1="14" x2="8" y2="14.01"/><line x1="12" y1="14" x2="12" y2="14.01"/><line x1="16" y1="14" x2="16" y2="14.01"/><line x1="8" y1="18" x2="12" y2="18"/><line x1="16" y1="18" x2="16" y2="18.01"/></svg>`,
  image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
  monitor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  'mais-dashboard': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
  'maistack': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="9" y1="10" x2="15" y2="10"/><line x1="9" y1="14" x2="13" y2="14"/></svg>`,
  'maistack-git': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/></svg>`,
};

const GRID_GAP = 16;
const ICON_SIZE = 48;
const CELL_WIDTH = 80;
const CELL_HEIGHT = 88;
const GRID_TOP = 48;
const GRID_LEFT = 24;

export class DesktopIcons {
  private el: HTMLElement;
  private selectedId: string | null = null;
  private boundHandlers: Map<string, { target: EventTarget; event: string; handler: EventListener }> = new Map();
  private handlerIdCounter = 0;

  constructor(parent: HTMLElement, private bus: EventBus) {
    this.el = document.createElement('div');
    this.el.id = 'os-desktop-icons';
    this.el.style.cssText = [
      'position: absolute',
      'inset: 0',
      'z-index: 200',
      'pointer-events: none',
    ].join(';');

    DESKTOP_SHORTCUTS.forEach((shortcut, i) => {
      this.renderIcon(shortcut, i);
    });

    parent.appendChild(this.el);
  }

  private addTrackedListener(target: EventTarget, event: string, handler: EventListener): string {
    const id = `${event}_${this.handlerIdCounter++}`;
    target.addEventListener(event, handler);
    this.boundHandlers.set(id, { target, event, handler });
    return id;
  }

  private renderIcon(shortcut: DesktopShortcut, index: number): void {
    const col = Math.floor(index / 4);
    const row = index % 4;
    const x = GRID_LEFT + col * (CELL_WIDTH + GRID_GAP);
    const y = GRID_TOP + row * (CELL_HEIGHT + GRID_GAP);

    const cell = document.createElement('div');
    cell.dataset.desktopIcon = shortcut.appId;
    cell.setAttribute('role', 'button');
    cell.setAttribute('aria-label', `Open ${shortcut.label}`);
    cell.setAttribute('tabindex', '0');
    cell.style.cssText = [
      'position: absolute',
      `left: ${x}px`,
      `top: ${y}px`,
      `width: ${CELL_WIDTH}px`,
      `height: ${CELL_HEIGHT}px`,
      'display: flex',
      'flex-direction: column',
      'align-items: center',
      'justify-content: flex-start',
      'gap: 4px',
      'cursor: pointer',
      'pointer-events: auto',
      'border-radius: 8px',
      'padding: 6px 4px',
      'transition: background var(--os-dur-fast) var(--os-ease-default)',
      'user-select: none',
    ].join(';');

    const iconWrap = document.createElement('div');
    iconWrap.innerHTML = sanitizeSvg(ICON_SVG[shortcut.icon] ?? ICON_SVG['folder']);
    iconWrap.style.cssText = [
      `width: ${ICON_SIZE}px`,
      `height: ${ICON_SIZE}px`,
      'border-radius: var(--os-radius-md)',
      'background: var(--os-glass-bg)',
      'backdrop-filter: blur(12px)',
      'border: 1px solid var(--os-glass-border)',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'color: var(--os-accent)',
      'padding: 10px',
      'box-sizing: border-box',
      'flex-shrink: 0',
    ].join(';');

    const label = document.createElement('span');
    label.textContent = shortcut.label;
    label.style.cssText = [
      'font-size: var(--os-text-xs)',
      'color: var(--os-text-primary)',
      'text-align: center',
      'line-height: 1.2',
      'max-width: 100%',
      'overflow: hidden',
      'text-overflow: ellipsis',
      'white-space: nowrap',
      'text-shadow: 0 1px 3px var(--os-shadow-base)',
    ].join(';');

    const clickHandler = (e: Event) => {
      e.stopPropagation();
      this.select(shortcut.appId, cell);
    };
    const dblClickHandler = (e: Event) => {
      e.stopPropagation();
      this.bus.emit('app:launch', { appId: shortcut.appId });
    };
    const keydownHandler = (e: Event) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'Enter') {
        e.preventDefault();
        this.bus.emit('app:launch', { appId: shortcut.appId });
      }
    };

    this.addTrackedListener(cell, 'click', clickHandler);
    this.addTrackedListener(cell, 'dblclick', dblClickHandler);
    this.addTrackedListener(cell, 'keydown', keydownHandler);

    cell.appendChild(iconWrap);
    cell.appendChild(label);
    this.el.appendChild(cell);
  }

  private select(appId: string, cell: HTMLElement): void {
    if (this.selectedId) {
      const prev = this.el.querySelector<HTMLElement>(`[data-desktop-icon="${this.selectedId}"]`);
      if (prev) prev.style.background = '';
    }
    this.selectedId = appId;
    cell.style.background = 'var(--os-accent-subtle)';
  }

  destroy(): void {
    // Remove all tracked event listeners
    this.boundHandlers.forEach(({ target, event, handler }) => {
      target.removeEventListener(event, handler);
    });
    this.boundHandlers.clear();

    // Clear DOM references
    this.el.remove();
    this.el = null as unknown as HTMLElement;
    this.selectedId = null;
  }
}

export function mountDesktopIcons(parent: HTMLElement, bus: EventBus): DesktopIcons {
  return new DesktopIcons(parent, bus);
}
