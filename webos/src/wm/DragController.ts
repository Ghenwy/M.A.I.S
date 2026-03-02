import type { DragState, WindowBounds } from './types';
import { StateStore } from './StateStore';
import { getSnapZoneManager, type SnapZone } from './SnapZoneManager';

export class DragController {
  private state: DragState = {
    isDragging: false,
    windowId: null,
    startX: 0,
    startY: 0,
    offsetX: 0,
    offsetY: 0,
  };

  private rafId: number | null = null;
  private pendingX: number = 0;
  private pendingY: number = 0;
  private activeWindow: HTMLElement | null = null;
  private container: HTMLElement | null = null;
  private activeSnapZone: SnapZone | null = null;

  attach(titlebar: HTMLElement, windowEl: HTMLElement, windowId: string, container?: HTMLElement): void {
    this.container = container || document.documentElement;
    titlebar.addEventListener('pointerdown', (e: PointerEvent) => {
      this.onPointerDown(e, titlebar, windowEl, windowId);
    });
  }

  private onPointerDown(
    e: PointerEvent,
    titlebar: HTMLElement,
    windowEl: HTMLElement,
    windowId: string,
  ): void {
    if (e.button !== 0) return;

    // Do not intercept clicks on window control buttons
    const target = e.target as HTMLElement;
    if (target.closest('.os-window-controls')) return;

    const record = StateStore.getWindow(windowId);
    if (!record || !record.isDraggable) return;

    e.preventDefault();

    titlebar.setPointerCapture(e.pointerId);

    const rect = windowEl.getBoundingClientRect();
    this.state = {
      isDragging: true,
      windowId,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
    };

    this.activeWindow = windowEl;
    windowEl.style.willChange = 'transform';
    windowEl.classList.add('is-dragging');

    const onMove = (ev: PointerEvent) => this.onPointerMove(ev);
    const onUp = (ev: PointerEvent) => {
      this.onPointerUp(ev, windowEl, windowId);
      titlebar.removeEventListener('pointermove', onMove);
      titlebar.removeEventListener('pointerup', onUp);
      titlebar.removeEventListener('pointercancel', onUp);
    };

    titlebar.addEventListener('pointermove', onMove);
    titlebar.addEventListener('pointerup', onUp);
    titlebar.addEventListener('pointercancel', onUp);
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.state.isDragging || !this.activeWindow) return;

    this.pendingX = e.clientX - this.state.offsetX;
    this.pendingY = e.clientY - this.state.offsetY;

    // Check snap zones
    if (this.container) {
      const rect = this.container.getBoundingClientRect();
      const snapZoneMgr = getSnapZoneManager();
      const zone = snapZoneMgr.checkSnap(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
      );

      if (zone) {
        this.activeSnapZone = zone;
        snapZoneMgr.showPreview(zone, this.activeWindow.parentElement || this.container);
      } else {
        this.activeSnapZone = null;
        snapZoneMgr.hidePreview();
      }
    }

    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(() => this.flushTransform());
    }
  }

  private flushTransform(): void {
    this.rafId = null;
    if (!this.activeWindow || !this.state.isDragging) return;

    const x = this.pendingX;
    const y = this.pendingY;

    this.activeWindow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  private onPointerUp(
    _e: PointerEvent,
    windowEl: HTMLElement,
    windowId: string,
  ): void {
    if (!this.state.isDragging) return;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    const snapZoneMgr = getSnapZoneManager();
    snapZoneMgr.hidePreview();

    let x = this.pendingX;
    let y = this.pendingY;
    let width = windowEl.offsetWidth;
    let height = windowEl.offsetHeight;

    // If snapped to a zone, use zone bounds instead
    if (this.activeSnapZone) {
      x = this.activeSnapZone.x;
      y = this.activeSnapZone.y;
      width = this.activeSnapZone.width;
      height = this.activeSnapZone.height;
    }

    windowEl.style.willChange = '';
    windowEl.classList.remove('is-dragging');

    windowEl.style.left = '0px';
    windowEl.style.top = '0px';
    windowEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;

    const record = StateStore.getWindow(windowId);
    if (record) {
      const updated: typeof record = {
        ...record,
        bounds: {
          x,
          y,
          width: this.activeSnapZone ? width : record.bounds.width,
          height: this.activeSnapZone ? height : record.bounds.height,
        } satisfies WindowBounds,
      };
      StateStore.setWindow(updated);

      // Update window element dimensions if snapped
      if (this.activeSnapZone) {
        windowEl.style.width = `${width}px`;
        windowEl.style.height = `${height}px`;
      }
    }

    this.state = {
      isDragging: false,
      windowId: null,
      startX: 0,
      startY: 0,
      offsetX: 0,
      offsetY: 0,
    };
    this.activeWindow = null;
    this.activeSnapZone = null;
  }
}
