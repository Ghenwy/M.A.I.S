/**
 * Desktop Context Menu Handler - Context menu rendering and interaction logic
 * @module shell/desktop
 */

import type { EventBus } from '../../ipc/types';
import { getBackgroundMenuItems, getIconMenuItems } from './DesktopContextMenu';
import { constrainContextMenuPosition } from '../../utils/contextMenuPosition';
import { desktopConfigService } from './DesktopConfigService';
import type { DesktopShortcut } from './types';
import type { ContextMenuItem } from '../../components/ContextMenu.svelte';

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  target: { type: 'background' | 'icon'; appId?: string } | null;
}

interface IconLabelsMap {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
}

export class DesktopContextMenuHandler {
  private contextMenuState: ContextMenuState = {
    visible: false,
    x: 0,
    y: 0,
    target: null,
  };
  private contextMenuKeyHandler: ((e: KeyboardEvent) => void) | null = null;
  private parent: HTMLElement;
  private bus: EventBus;
  private iconLabels: IconLabelsMap;

  constructor(parent: HTMLElement, bus: EventBus, iconLabels: IconLabelsMap) {
    this.parent = parent;
    this.bus = bus;
    this.iconLabels = iconLabels;
  }

  /**
   * Check if we should handle the context menu event for desktop
   */
  shouldHandleDesktopContextMenu(target: HTMLElement): boolean {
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

    return target === this.parent || target === this.parent.querySelector('#os-desktop-icons');
  }

  /**
   * Show background context menu
   */
  showBackgroundContextMenu(x: number, y: number): void {
    this.contextMenuState = {
      visible: true,
      x,
      y,
      target: { type: 'background' },
    };
    this.renderContextMenu();
  }

  /**
   * Show icon context menu
   */
  showIconContextMenu(x: number, y: number, appId: string): void {
    const hasCustomPosition = desktopConfigService.getIconPosition(appId) !== undefined;
    this.contextMenuState = {
      visible: true,
      x,
      y,
      target: { type: 'icon', appId },
    };
    this.renderContextMenu(hasCustomPosition);
  }

  /**
   * Get z-index for context menu (above all windows)
   */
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

  /**
   * Render the context menu
   */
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

    const menu = this.createMenuElement(items, overlayZ);
    container.appendChild(menu);

    const backdrop = document.createElement('div');
    backdrop.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: ${overlayZ};
    `;
    backdrop.onclick = () => this.closeContextMenu();

    container.appendChild(backdrop);
    document.body.appendChild(container);

    // Position menu with constraints
    const rect = menu.getBoundingClientRect();
    const adjusted = constrainContextMenuPosition(
      { x: this.contextMenuState.x, y: this.contextMenuState.y },
      { width: rect.width || menu.offsetWidth, height: rect.height || menu.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
    );
    menu.style.left = `${adjusted.x}px`;
    menu.style.top = `${adjusted.y}px`;
    menu.focus();

    // Setup keyboard handler
    this.setupContextMenuKeyHandler();
  }

  /**
   * Create menu element with items
   */
  private createMenuElement(items: ContextMenuItem[], overlayZ: number): HTMLElement {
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
        const divider = this.createDivider();
        menu.appendChild(divider);
        return;
      }

      const btn = this.createMenuItem(item);
      menu.appendChild(btn);
    });

    return menu;
  }

  /**
   * Create menu item button
   */
  private createMenuItem(item: ContextMenuItem): HTMLElement {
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

    return btn;
  }

  /**
   * Create menu divider
   */
  private createDivider(): HTMLElement {
    const divider = document.createElement('div');
    divider.className = 'context-divider';
    divider.style.cssText = `
      height: 1px;
      margin: var(--os-space-1) 0;
      background: var(--os-border-subtle);
    `;
    return divider;
  }

  /**
   * Setup keyboard handler for context menu
   */
  private setupContextMenuKeyHandler(): void {
    this.detachContextMenuKeyHandler();
    this.contextMenuKeyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        this.closeContextMenu();
      }
    };
    document.addEventListener('keydown', this.contextMenuKeyHandler, true);
  }

  /**
   * Detach keyboard handler
   */
  private detachContextMenuKeyHandler(): void {
    if (!this.contextMenuKeyHandler) return;
    document.removeEventListener('keydown', this.contextMenuKeyHandler, true);
    this.contextMenuKeyHandler = null;
  }

  /**
   * Handle menu action
   */
  private handleMenuAction(action: string): void {
    const target = this.contextMenuState.target;

    if (target?.type === 'background') {
      this.handleBackgroundAction(action);
    } else if (target?.type === 'icon' && target.appId) {
      this.handleIconAction(action, target.appId);
    }
  }

  /**
   * Handle background menu actions
   */
  private handleBackgroundAction(action: string): void {
    switch (action) {
      case 'organize':
        this.bus.emit('desktop:organize', {});
        break;
      case 'refresh':
        this.bus.emit('desktop:refresh', {});
        break;
      case 'display-settings':
        this.bus.emit('app:launch', { appId: 'preferences' });
        break;
      case 'new-file':
      case 'new-folder':
        this.bus.emit('notification:show', {
          id: `desktop-${Date.now()}`,
          title: 'Create Item',
          message: 'Create file/folder functionality coming soon',
          type: 'info',
        });
        break;
    }
  }

  /**
   * Handle icon menu actions
   */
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
        this.bus.emit('desktop:reset-position', { appId });
        break;
      case 'rename':
        this.bus.emit('desktop:rename', { appId });
        break;
      case 'delete':
        this.bus.emit('desktop:remove-icon', { appId });
        break;
      case 'properties':
        this.showProperties(appId);
        break;
    }
  }

  /**
   * Copy path to clipboard
   */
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

  /**
   * Show icon properties
   */
  private showProperties(appId: string): void {
    const label = this.iconLabels.get(appId) || appId;
    this.bus.emit('notification:show', {
      id: `props-${Date.now()}`,
      title: 'Properties',
      message: `App: ${appId}\nLabel: ${label}`,
      type: 'info',
    });
  }

  /**
   * Close the context menu
   */
  closeContextMenu(): void {
    const existing = document.querySelector('.desktop-context-menu-container');
    if (existing) existing.remove();
    this.contextMenuState.visible = false;
    this.detachContextMenuKeyHandler();
  }

  /**
   * Get current context menu target (for rename and position reset)
   */
  getTarget(): ContextMenuState['target'] {
    return this.contextMenuState.target;
  }

  destroy(): void {
    this.closeContextMenu();
  }
}
