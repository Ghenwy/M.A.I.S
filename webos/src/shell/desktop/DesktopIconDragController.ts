/**
 * Desktop Icon Drag Controller - Handles drag & drop for desktop icons
 * @module shell/desktop
 *
 * Based on DragController.ts pattern but adapted for desktop icons:
 * - Pointer Events API for smooth cross-device dragging
 * - RAF-based transforms for 60fps animations
 * - Grid snapping on drop
 * - Boundary constraints (icons stay within desktop)
 * - Auto-persist on drop via DesktopConfigService
 */

import { desktopConfigService } from './DesktopConfigService';

// Movement threshold in pixels to distinguish click from drag
const DRAG_THRESHOLD = 5;

interface IconDragState {
  isDragging: boolean;
  isDragInitiated: boolean; // Track if pointerdown happened (for threshold check)
  iconId: string | null;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  currentX: number;
  currentY: number;
  originalX: number;
  originalY: number;
}

export class DesktopIconDragController {
  private state: IconDragState = {
    isDragging: false,
    isDragInitiated: false,
    iconId: null,
    startX: 0,
    startY: 0,
    offsetX: 0,
    offsetY: 0,
    currentX: 0,
    currentY: 0,
    originalX: 0,
    originalY: 0,
  };

  private rafId: number | null = null;
  private pendingX = 0;
  private pendingY = 0;
  private activeIcon: HTMLElement | null = null;
  private container: HTMLElement | null = null;
  private boundHandlers: Map<string, { event: string; handler: EventListener }> = new Map();

  constructor(container: HTMLElement, _configService: typeof desktopConfigService) {
    this.container = container;
  }

  attach(iconEl: HTMLElement, appId: string): void {
    // Container is already set in constructor
    const pointerdownHandler = (e: Event) => {
      this.onPointerDown(e as PointerEvent, iconEl, appId);
    };

    iconEl.addEventListener('pointerdown', pointerdownHandler);
    this.boundHandlers.set(`${appId}-pointerdown`, { event: 'pointerdown', handler: pointerdownHandler });
  }

  detach(iconEl: HTMLElement): void {
    this.boundHandlers.forEach(({ event, handler }) => {
      iconEl.removeEventListener(event, handler);
    });
    this.boundHandlers.clear();
  }

  private onPointerDown(e: PointerEvent, iconEl: HTMLElement, appId: string): void {
    if (e.button !== 0) return; // Only left-click

    // Set pointer capture for reliable event delivery
    iconEl.setPointerCapture(e.pointerId);

    const rect = iconEl.getBoundingClientRect();
    const containerRect = this.container?.getBoundingClientRect();

    // Mark that we have a potential drag starting, but don't set isDragging yet
    // This allows click events to fire if the user doesn't move beyond threshold
    this.state = {
      isDragging: false,
      isDragInitiated: true,
      iconId: appId,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      currentX: rect.left - (containerRect?.left ?? 0),
      currentY: rect.top - (containerRect?.top ?? 0),
      originalX: rect.left - (containerRect?.left ?? 0),
      originalY: rect.top - (containerRect?.top ?? 0),
    };

    this.activeIcon = iconEl;

    const onMove = (ev: PointerEvent) => this.onPointerMove(ev);
    const onUp = (ev: PointerEvent) => {
      this.onPointerUp(ev);
      iconEl.removeEventListener('pointermove', onMove);
      iconEl.removeEventListener('pointerup', onUp);
      iconEl.removeEventListener('pointercancel', onUp);
    };

    iconEl.addEventListener('pointermove', onMove);
    iconEl.addEventListener('pointerup', onUp);
    iconEl.addEventListener('pointercancel', onUp);
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.state.isDragInitiated || !this.activeIcon || !this.container) return;

    // Check if movement exceeds threshold to initiate actual drag
    if (!this.state.isDragging) {
      const dx = e.clientX - this.state.startX;
      const dy = e.clientY - this.state.startY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < DRAG_THRESHOLD) {
        return; // Still within click territory, don't start drag
      }

      // Movement exceeds threshold - start actual drag
      this.state.isDragging = true;
      this.activeIcon.classList.add('is-dragging');
      this.activeIcon.style.zIndex = '250';
      this.activeIcon.style.willChange = 'transform';
    }

    const containerRect = this.container.getBoundingClientRect();
    const iconWidth = this.activeIcon.offsetWidth;
    const iconHeight = this.activeIcon.offsetHeight;

    // Calculate new position relative to container
    let newX = e.clientX - containerRect.left - this.state.offsetX;
    let newY = e.clientY - containerRect.top - this.state.offsetY;

    // Apply boundary constraints
    const minX = 0;
    const minY = 0;
    const maxX = containerRect.width - iconWidth;
    const maxY = containerRect.height - iconHeight;

    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));

    this.pendingX = newX;
    this.pendingY = newY;

    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(() => this.flushTransform());
    }
  }

  private flushTransform(): void {
    this.rafId = null;
    if (!this.activeIcon || !this.state.isDragging) return;

    this.state.currentX = this.pendingX;
    this.state.currentY = this.pendingY;

    this.activeIcon.style.left = `${this.pendingX}px`;
    this.activeIcon.style.top = `${this.pendingY}px`;
    this.activeIcon.style.transform = '';
  }

  private async onPointerUp(_e: PointerEvent): Promise<void> {
    if (!this.state.isDragInitiated || !this.activeIcon) return;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    const iconEl = this.activeIcon;
    const appId = this.state.iconId;
    if (!appId) {
      return;
    }
    const wasDragging = this.state.isDragging;

    // Only process drag completion if we were actually dragging
    if (wasDragging) {
      // Apply grid snapping if enabled
      let finalX = this.state.currentX;
      let finalY = this.state.currentY;

      if (desktopConfigService.isSnapToGrid()) {
        const gridSize = desktopConfigService.getGridSize();
        finalX = Math.round(finalX / gridSize) * gridSize;
        finalY = Math.round(finalY / gridSize) * gridSize;
      }

      // Apply final position
      iconEl.style.left = `${finalX}px`;
      iconEl.style.top = `${finalY}px`;
      iconEl.style.zIndex = '';
      iconEl.style.willChange = '';
      iconEl.classList.remove('is-dragging');

      // Persist position if it changed
      if (finalX !== this.state.originalX || finalY !== this.state.originalY) {
        await desktopConfigService.setIconPosition(appId, finalX, finalY);
      }
    }

    // Reset state
    this.state = {
      isDragging: false,
      isDragInitiated: false,
      iconId: null,
      startX: 0,
      startY: 0,
      offsetX: 0,
      offsetY: 0,
      currentX: 0,
      currentY: 0,
      originalX: 0,
      originalY: 0,
    };

    this.activeIcon = null;

    // If drag occurred, mark element to help click handler distinguish
    if (wasDragging) {
      setTimeout(() => {
        iconEl.dataset.dragJustEnded = 'true';
        setTimeout(() => delete iconEl.dataset.dragJustEnded, 200);
      }, 0);
    }
  }

  isDragging(): boolean {
    return this.state.isDragging;
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.boundHandlers.clear();
    this.activeIcon = null;
    this.container = null;
  }
}
