/**
 * Desktop Icon Renderer - Icon rendering and visual management
 * @module shell/desktop
 */

import type { EventBus } from '../../ipc/types';
import { sanitizeSvg } from '../../services/SanitizerService';
import { desktopConfigService } from './DesktopConfigService';
import type { DesktopShortcut } from './types';
import type { DesktopIconDragController } from './DesktopIconDragController';

// Grid and icon sizing constants
const GRID_GAP = 16;
const ICON_SIZE = 48;
const CELL_WIDTH = 80;
const CELL_HEIGHT = 88;
const GRID_TOP = 48;
const GRID_LEFT = 24;

interface TrackedListener {
  target: EventTarget;
  event: string;
  handler: EventListener;
  options?: boolean | EventListenerOptions;
}

export class DesktopIconRenderer {
  private el: HTMLElement;
  private bus: EventBus;
  private dragController: DesktopIconDragController | null;
  private iconLabels: Map<string, string>;
  private onSelectCallback: ((appId: string, cell: HTMLElement) => void) | null;
  private boundListeners: Map<string, TrackedListener> = new Map();
  private handlerIdCounter = 0;

  constructor(
    el: HTMLElement,
    bus: EventBus,
    dragController: DesktopIconDragController | null,
    iconLabels: Map<string, string>,
    onSelectCallback?: (appId: string, cell: HTMLElement) => void
  ) {
    this.el = el;
    this.bus = bus;
    this.dragController = dragController;
    this.iconLabels = iconLabels;
    this.onSelectCallback = onSelectCallback || null;
  }

  /**
   * Render a single desktop icon
   */
  renderIcon(shortcut: DesktopShortcut, index: number, iconSvgs: Record<string, string>): void {
    const position = this.calculateIconPosition(shortcut.appId, index);
    this.storeIconLabel(shortcut);

    const cell = this.createIconCell(shortcut, position);
    const iconWrap = this.createIconWrap(shortcut, iconSvgs);
    const label = this.createLabel(shortcut);

    this.attachDragController(cell, shortcut.appId);
    this.attachEventHandlers(cell, shortcut);

    cell.appendChild(iconWrap);
    cell.appendChild(label);
    this.el.appendChild(cell);
  }

  /**
   * Calculate icon position (saved or grid default)
   */
  private calculateIconPosition(appId: string, index: number): { x: number; y: number } {
    const savedPosition = desktopConfigService.getIconPosition(appId);

    if (savedPosition) {
      return { x: savedPosition.x, y: savedPosition.y };
    }

    // Default grid layout
    const col = Math.floor(index / 4);
    const row = index % 4;
    const x = GRID_LEFT + col * (CELL_WIDTH + GRID_GAP);
    const y = GRID_TOP + row * (CELL_HEIGHT + GRID_GAP);

    return { x, y };
  }

  /**
   * Store icon label for rename functionality
   */
  private storeIconLabel(shortcut: DesktopShortcut): void {
    this.iconLabels.set(shortcut.appId, shortcut.label);
  }

  /**
   * Create icon cell container
   */
  private createIconCell(shortcut: DesktopShortcut, position: { x: number; y: number }): HTMLElement {
    const cell = document.createElement('div');
    cell.dataset.desktopIcon = shortcut.appId;
    cell.setAttribute('role', 'button');
    cell.setAttribute('aria-label', `Open ${shortcut.label}`);
    cell.setAttribute('tabindex', '0');
    cell.style.cssText = [
      'position: absolute',
      `left: ${position.x}px`,
      `top: ${position.y}px`,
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

    return cell;
  }

  /**
   * Create icon wrapper with SVG
   */
  private createIconWrap(shortcut: DesktopShortcut, iconSvgs: Record<string, string>): HTMLElement {
    const iconWrap = document.createElement('div');
    iconWrap.innerHTML = sanitizeSvg(iconSvgs[shortcut.icon] ?? iconSvgs['folder']);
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

    return iconWrap;
  }

  /**
   * Create icon label
   */
  private createLabel(shortcut: DesktopShortcut): HTMLElement {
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

    return label;
  }

  /**
   * Attach drag controller to icon
   */
  private attachDragController(cell: HTMLElement, appId: string): void {
    if (this.dragController) {
      this.dragController.attach(cell, appId);
    }
  }

  /**
   * Attach event handlers to icon
   */
  private attachEventHandlers(cell: HTMLElement, shortcut: DesktopShortcut): void {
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
      this.selectIcon(shortcut.appId, cell);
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
  }

  /**
   * Add tracked event listener
   */
  private addTrackedListener(
    target: EventTarget,
    event: string,
    handler: EventListener,
    options?: boolean | EventListenerOptions
  ): string {
    const id = `${event}_${this.handlerIdCounter++}`;
    target.addEventListener(event, handler, options);
    this.boundListeners.set(id, { target, event, handler, options });
    return id;
  }

  /**
   * Select icon (highlight)
   */
  private selectIcon(appId: string, cell: HTMLElement): void {
    // Call callback synchronously if provided (for immediate visual feedback)
    if (this.onSelectCallback) {
      this.onSelectCallback(appId, cell);
    }
    // Also emit event for other potential listeners
    this.bus.emit('desktop:select', { appId, cell });
  }

  /**
   * Clear all rendered icons
   */
  clear(): void {
    while (this.el.firstChild) {
      this.el.removeChild(this.el.firstChild);
    }
    this.removeTrackedListeners();
    this.handlerIdCounter = 0;
  }

  /**
   * Remove all tracked listeners
   */
  private removeTrackedListeners(): void {
    this.boundListeners.forEach(({ target, event, handler, options }) => {
      target.removeEventListener(event, handler, options);
    });
    this.boundListeners.clear();
  }

  /**
   * Start inline rename for an icon
   */
  startRename(appId: string): void {
    const iconEl = this.el.querySelector(`[data-desktop-icon="${appId}"]`);
    if (!iconEl) return;

    const labelEl = iconEl.querySelector('.desktop-icon-label') as HTMLSpanElement;
    if (!labelEl) return;

    const currentLabel = this.iconLabels.get(appId) || appId;
    const input = this.createRenameInput(currentLabel, labelEl, appId);

    labelEl.replaceWith(input);
    input.focus();
    input.select();
  }

  /**
   * Create rename input element
   */
  private createRenameInput(currentLabel: string, labelEl: HTMLSpanElement, appId: string): HTMLInputElement {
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

    return input;
  }

  destroy(): void {
    this.clear();
  }
}
