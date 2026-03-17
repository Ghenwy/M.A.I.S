/**
 * Desktop Icons - Icon rendering with drag & drop, context menus, and persistence
 * @module shell/desktop
 */

import type { EventBus } from '../ipc/types';
import type { VirtualFileSystem } from '../vfs/types';
import { desktopConfigService } from './desktop/DesktopConfigService';
import { DesktopIconDragController } from './desktop/DesktopIconDragController';
import { DesktopContextMenuHandler } from './desktop/DesktopContextMenuHandler';
import { DesktopIconRenderer } from './desktop/DesktopIconRenderer';
import type { DesktopShortcut } from './desktop/types';

export const DESKTOP_SHORTCUTS: DesktopShortcut[] = [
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
  { appId: 'mais-audit',     label: 'Audit',        icon: 'mais-audit' },
];

export const ICON_SVG: Record<string, string> = {
  terminal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
  folder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  calculator: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10.01"/><line x1="12" y1="10" x2="12" y2="10.01"/><line x1="16" y1="10" x2="16" y2="10.01"/><line x1="8" y1="14" x2="8" y2="14.01"/><line x1="12" y1="14" x2="12" y2="14.01"/><line x1="16" y1="14" x2="16" y2="14.01"/><line x1="8" y1="18" x2="12" y2="18"/><line x1="16" y1="18" x2="16" y2="18.01"/></svg>`,
  image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
  monitor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  'mais-dashboard': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
  'maistack': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="9" y1="10" x2="15" y2="10"/><line x1="9" y1="14" x2="13" y2="14"/></svg>`,
  'maistack-git': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" y1="9" x2="6" y2="21"/></svg>`,
  'mais-audit': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12l2 2 4-4"/><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"/></svg>`,
};

export class DesktopIcons {
  private el: HTMLElement;
  private selectedId: string | null = null;
  private boundHandlers: Map<string, {
    target: EventTarget;
    event: string;
    handler: EventListener;
    options?: boolean | EventListenerOptions;
  }> = new Map();
  private handlerIdCounter = 0;
  private dragController: DesktopIconDragController | null = null;
  private contextMenuKeyHandler: ((e: KeyboardEvent) => void) | null = null;
  private contextMenuState: {
    visible: boolean;
    x: number;
    y: number;
    target: { type: 'background' | 'icon'; appId?: string } | null;
  } = { visible: false, x: 0, y: 0, target: null };
  private iconLabels: Map<string, string> = new Map();
  private bus: EventBus;
  private parent: HTMLElement;

  constructor(parent: HTMLElement, bus: EventBus) {
    this.parent = parent;
    this.bus = bus;
    this.el = document.createElement('div');
    this.el.id = 'os-desktop-icons';
    this.el.style.cssText = [
      'position: absolute',
      'inset: 0',
      'z-index: 200',
      'pointer-events: none',
    ].join(';');

    parent.appendChild(this.el);
  }

  async init(vfs: VirtualFileSystem): Promise<void> {
    await desktopConfigService.init(vfs);

    // Initialize drag controller
    this.dragController = new DesktopIconDragController(this.el, desktopConfigService);

    // Render icons
    DESKTOP_SHORTCUTS.forEach((shortcut, i) => {
      this.renderIcon(shortcut, i);
    });

    // Setup context menu handler
    this.setupContextMenuHandlers();
  }

  private addTrackedListener(
    target: EventTarget,
    event: string,
    handler: EventListener,
    options?: boolean | EventListenerOptions,
  ): string {
    const id = `${event}_${this.handlerIdCounter++}`;
    target.addEventListener(event, handler, options);
    this.boundHandlers.set(id, { target, event, handler, options });
    return id;
  }

  private removeTrackedListeners(): void {
    this.boundHandlers.forEach(({ target, event, handler, options }) => {
      target.removeEventListener(event, handler, options);
    });
    this.boundHandlers.clear();
  }

  private renderIcon(shortcut: DesktopShortcut, index: number): void {
    // Try to load saved position, otherwise use grid
    const savedPosition = desktopConfigService.getIconPosition(shortcut.appId);
    let x: number, y: number;

    if (savedPosition) {
      x = savedPosition.x;
      y = savedPosition.y;
    } else {
      // Default grid layout
      const col = Math.floor(index / 4);
      const row = index % 4;
      x = GRID_LEFT + col * (CELL_WIDTH + GRID_GAP);
      y = GRID_TOP + row * (CELL_HEIGHT + GRID_GAP);
    }

    // Store label for rename functionality
    this.iconLabels.set(shortcut.appId, shortcut.label);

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
    label.className = 'desktop-icon-label';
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

    // Attach drag controller
    if (this.dragController) {
      this.dragController.attach(cell, shortcut.appId);
    }

    // Event handlers - single click to select + launch
    const clickHandler = (e: Event) => {
      // Ignore clicks if currently dragging or if drag just ended
      if (this.dragController?.isDragging()) {
        return;
      }
      // Check if this click is part of a drag operation that just ended
      if (cell.dataset.dragJustEnded) {
        return;
      }
      e.stopPropagation();
      this.select(shortcut.appId, cell);
      // Single-click also launches the app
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
    this.addTrackedListener(cell, 'keydown', keydownHandler);

    cell.appendChild(iconWrap);
    cell.appendChild(label);
    this.el.appendChild(cell);
  }

  private setupContextMenuHandlers(): void {
    const contextMenuHandler = (e: Event) => {
      const me = e as MouseEvent;
      const target = me.target as HTMLElement | null;

      if (!target || !this.shouldHandleDesktopContextMenu(target)) {
        return;
      }

      me.preventDefault();
      me.stopPropagation();

      const iconEl = target.closest('[data-desktop-icon]') as HTMLElement;

      if (iconEl) {
        // Click was on an icon - show icon menu
        const appId = iconEl.dataset.desktopIcon;
        if (appId) {
          this.select(appId, iconEl);
          this.showIconContextMenu(me.clientX, me.clientY, appId);
        }
      } else {
        // Click was on empty space - show background menu
        this.showBackgroundContextMenu(me.clientX, me.clientY);
      }
    };

    this.addTrackedListener(this.parent, 'contextmenu', contextMenuHandler as EventListener, true);
  }

  private shouldHandleDesktopContextMenu(target: HTMLElement): boolean {
    if (target.closest('.desktop-context-menu-container')) return false;
    if (target.closest('.os-window, #os-top-panel, #os-dock-container, #os-launcher-container')) {
      return false;
    }
    if (target.closest('input, textarea, select, [contenteditable="true"], [contenteditable="plaintext-only"], [data-native-context-menu]')) {
      return false;
    }

    if (target.closest('[data-desktop-icon]')) {
      return true;
    }

    return target === this.parent || target === this.el;
  }

  private getContextMenuZIndex(): number {
    let highestWindowZ = 0;
    document.querySelectorAll<HTMLElement>('.os-window').forEach((windowEl) => {
      const value = Number.parseInt(window.getComputedStyle(windowEl).zIndex || '0', 10);
      if (!Number.isNaN(value)) {
        highestWindowZ = Math.max(highestWindowZ, value);
      }
    });

    return Math.max(6000, highestWindowZ + 10);
  }

  private showBackgroundContextMenu(x: number, y: number): void {
    this.contextMenuState = {
      visible: true,
      x,
      y,
      target: { type: 'background' },
    };
    this.renderContextMenu();
  }

  private showIconContextMenu(x: number, y: number, appId: string): void {
    const hasCustomPosition = desktopConfigService.getIconPosition(appId) !== undefined;
    this.contextMenuState = {
      visible: true,
      x,
      y,
      target: { type: 'icon', appId },
    };
    this.renderContextMenu(hasCustomPosition);
  }

  private renderContextMenu(hasCustomPosition = false): void {
    const existing = document.querySelector('.desktop-context-menu-container');
    if (existing) existing.remove();

    if (!this.contextMenuState.visible) return;

    const overlayZ = this.getContextMenuZIndex();
    const container = document.createElement('div');
    container.className = 'desktop-context-menu-container';
    container.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: ${overlayZ};
    `;

    const items = this.contextMenuState.target?.type === 'icon' && this.contextMenuState.target.appId
      ? getIconMenuItems(this.contextMenuState.target.appId, hasCustomPosition)
      : getBackgroundMenuItems();

    const menu = document.createElement('div');
    menu.className = 'context-menu os-glass-overlay';
    menu.setAttribute('role', 'menu');
    menu.tabIndex = -1;
    menu.style.cssText = `
      position: fixed;
      left: ${this.contextMenuState.x}px;
      top: ${this.contextMenuState.y}px;
      z-index: ${overlayZ + 1};
      min-width: 180px;
      padding: var(--os-space-1) 0;
      border-radius: var(--os-radius-md);
    `;

    items.forEach((item) => {
      if (item.divider) {
        const divider = document.createElement('div');
        divider.className = 'context-divider';
        divider.style.cssText = `
          height: 1px;
          margin: var(--os-space-1) 0;
          background: var(--os-border-subtle);
        `;
        menu.appendChild(divider);
        return;
      }

      const btn = document.createElement('button');
      btn.className = 'context-item';
      btn.type = 'button';
      btn.style.cssText = `
        display: flex;
        align-items: center;
        gap: var(--os-space-2);
        width: 100%;
        padding: var(--os-space-1) var(--os-space-3);
        height: 30px;
        background: none;
        border: none;
        cursor: default;
        font-family: var(--os-font-ui);
        font-size: var(--os-text-sm);
        color: var(--os-text-primary);
        text-align: left;
      `;

      const iconSpan = document.createElement('span');
      iconSpan.className = 'context-icon';
      iconSpan.textContent = item.icon || '';
      iconSpan.style.cssText = `
        width: 16px;
        text-align: center;
        flex-shrink: 0;
      `;

      const labelSpan = document.createElement('span');
      labelSpan.className = 'context-label';
      labelSpan.textContent = item.label || '';
      labelSpan.style.cssText = `flex: 1;`;

      btn.appendChild(iconSpan);
      btn.appendChild(labelSpan);

      if (item.shortcut) {
        const shortcutSpan = document.createElement('span');
        shortcutSpan.className = 'context-shortcut';
        shortcutSpan.textContent = item.shortcut;
        shortcutSpan.style.cssText = `
          font-size: var(--os-text-xs);
          color: var(--os-text-muted);
          margin-left: var(--os-space-4);
        `;
        btn.appendChild(shortcutSpan);
      }

      btn.onmouseenter = () => {
        btn.style.background = 'var(--os-accent)';
        btn.style.color = 'var(--os-accent-on)';
      };
      btn.onmouseleave = () => {
        btn.style.background = '';
        btn.style.color = '';
      };

      btn.onclick = () => {
        this.handleMenuAction(item.action || '');
        this.closeContextMenu();
      };

      menu.appendChild(btn);
    });

    const backdrop = document.createElement('div');
    backdrop.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: ${overlayZ};
    `;
    backdrop.onclick = () => this.closeContextMenu();

    container.appendChild(backdrop);
    container.appendChild(menu);
    document.body.appendChild(container);

    const rect = menu.getBoundingClientRect();
    const adjusted = constrainContextMenuPosition(
      { x: this.contextMenuState.x, y: this.contextMenuState.y },
      { width: rect.width || menu.offsetWidth, height: rect.height || menu.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
    );
    menu.style.left = `${adjusted.x}px`;
    menu.style.top = `${adjusted.y}px`;
    menu.focus();

    this.detachContextMenuKeyHandler();
    this.contextMenuKeyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        this.closeContextMenu();
      }
    };
    document.addEventListener('keydown', this.contextMenuKeyHandler, true);
  }

  private detachContextMenuKeyHandler(): void {
    if (!this.contextMenuKeyHandler) return;
    document.removeEventListener('keydown', this.contextMenuKeyHandler, true);
    this.contextMenuKeyHandler = null;
  }

  private handleMenuAction(action: string): void {
    const target = this.contextMenuState.target;

    if (target?.type === 'background') {
      this.handleBackgroundAction(action);
    } else if (target?.type === 'icon' && target.appId) {
      this.handleIconAction(action, target.appId);
    }
  }

  private handleBackgroundAction(action: string): void {
    switch (action) {
      case 'organize':
        this.organizeIcons();
        break;
      case 'refresh':
        this.refresh();
        break;
      case 'display-settings':
        this.bus.emit('app:launch', { appId: 'preferences' });
        break;
      case 'new-file':
      case 'new-folder':
        // These would require InputDialog - placeholder for now
        this.bus.emit('notification:show', {
          id: `desktop-${Date.now()}`,
          title: 'Create Item',
          message: 'Create file/folder functionality coming soon',
          type: 'info',
        });
        break;
    }
  }

  private handleIconAction(action: string, appId: string): void {
    switch (action) {
      case 'open':
        this.bus.emit('app:launch', { appId });
        break;
      case 'copy-path':
        this.copyPath(appId, false);
        break;
      case 'copy-full-path':
        this.copyPath(appId, true);
        break;
      case 'reset-position':
        desktopConfigService.removeIconPosition(appId);
        this.refresh();
        break;
      case 'rename':
        this.startRename(appId);
        break;
      case 'delete':
        desktopConfigService.removeIconPosition(appId);
        this.refresh();
        break;
      case 'properties':
        this.showProperties(appId);
        break;
    }
  }

  private copyPath(appId: string, full: boolean): void {
    const path = full ? `/Desktop/${appId}` : `~/Desktop/${appId}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(path);
    }
    this.bus.emit('notification:show', {
      id: `copy-${Date.now()}`,
      title: 'Path Copied',
      message: path,
      type: 'info',
    });
  }

  private startRename(appId: string): void {
    const iconEl = this.el.querySelector(`[data-desktop-icon="${appId}"]`);
    if (!iconEl) return;

    const labelEl = iconEl.querySelector('.desktop-icon-label') as HTMLSpanElement;
    if (!labelEl) return;

    const currentLabel = this.iconLabels.get(appId) || appId;

    // Create inline input
    const input = document.createElement('input');
    input.type = 'text';
    input.value = currentLabel;
    input.style.cssText = `
      width: 100%;
      background: var(--os-surface-base);
      border: 1px solid var(--os-border-focus);
      border-radius: 4px;
      color: var(--os-text-primary);
      font-size: var(--os-text-xs);
      text-align: center;
      padding: 2px;
      outline: none;
    `;

    labelEl.replaceWith(input);
    input.focus();
    input.select();

    const finish = () => {
      const newLabel = input.value.trim() || currentLabel;
      this.iconLabels.set(appId, newLabel);

      const newLabelEl = document.createElement('span');
      newLabelEl.className = 'desktop-icon-label';
      newLabelEl.textContent = newLabel;
      newLabelEl.style.cssText = labelEl.style.cssText;

      input.replaceWith(newLabelEl);
    };

    input.onblur = finish;
    input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        input.blur();
      } else if (e.key === 'Escape') {
        input.value = currentLabel;
        input.blur();
      }
    };
  }

  private showProperties(appId: string): void {
    const label = this.iconLabels.get(appId) || appId;
    this.bus.emit('notification:show', {
      id: `props-${Date.now()}`,
      title: 'Properties',
      message: `App: ${appId}\nLabel: ${label}`,
      type: 'info',
    });
  }

  private organizeIcons(): void {
    // Reset all positions to grid
    desktopConfigService.getAllIconPositions().forEach(pos => {
      desktopConfigService.removeIconPosition(pos.appId);
    });
    this.refresh();
  }

  private refresh(): void {
    this.closeContextMenu();

    // Remove all icons
    while (this.el.firstChild) {
      this.el.removeChild(this.el.firstChild);
    }

    this.removeTrackedListeners();
    this.handlerIdCounter = 0;

    DESKTOP_SHORTCUTS.forEach((shortcut, i) => {
      this.renderIcon(shortcut, i);
    });
    this.setupContextMenuHandlers();
  }

  closeContextMenu(): void {
    const existing = document.querySelector('.desktop-context-menu-container');
    if (existing) existing.remove();
    this.contextMenuState.visible = false;
    this.detachContextMenuKeyHandler();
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
    this.removeTrackedListeners();

    if (this.dragController) {
      this.dragController.destroy();
    }

    this.closeContextMenu();

    this.el.remove();
    this.el = null as unknown as HTMLElement;
    this.selectedId = null;
  }
}

export function mountDesktopIcons(parent: HTMLElement, bus: EventBus): DesktopIcons {
  return new DesktopIcons(parent, bus);
}
