import type { ResizeState, ResizeHandle, WindowBounds } from './types';
import { StateStore } from './StateStore';

const HANDLE_CURSORS: Record<ResizeHandle['position'], string> = {
  n:  'n-resize',
  s:  's-resize',
  e:  'e-resize',
  w:  'w-resize',
  ne: 'ne-resize',
  nw: 'nw-resize',
  se: 'se-resize',
  sw: 'sw-resize',
};

export class ResizeController {
  private state: ResizeState = {
    isResizing: false,
    windowId: null,
    handle: null,
    startX: 0,
    startY: 0,
    startBounds: null,
  };

  private rafId: number | null = null;
  private pendingBounds: WindowBounds | null = null;
  private activeWindow: HTMLElement | null = null;

  attach(windowEl: HTMLElement, windowId: string): void {
    const handlesContainer = windowEl.querySelector('.os-resize-handles');
    if (!handlesContainer) return;

    const positions: ResizeHandle['position'][] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

    for (const pos of positions) {
      const handle = handlesContainer.querySelector<HTMLElement>(
        `[data-resize="${pos}"]`,
      );
      if (!handle) continue;

      handle.style.cursor = HANDLE_CURSORS[pos];
      handle.addEventListener('pointerdown', (e: PointerEvent) => {
        this.onPointerDown(e, handle, windowEl, windowId, pos);
      });
    }
  }

  private onPointerDown(
    e: PointerEvent,
    handleEl: HTMLElement,
    windowEl: HTMLElement,
    windowId: string,
    position: ResizeHandle['position'],
  ): void {
    if (e.button !== 0) return;

    const record = StateStore.getWindow(windowId);
    if (!record || !record.isResizable) return;

    e.preventDefault();
    e.stopPropagation();

    handleEl.setPointerCapture(e.pointerId);

    this.state = {
      isResizing: true,
      windowId,
      handle: position,
      startX: e.clientX,
      startY: e.clientY,
      startBounds: { ...record.bounds },
    };

    this.activeWindow = windowEl;
    windowEl.style.willChange = 'transform';
    windowEl.classList.add('is-resizing');

    const onMove = (ev: PointerEvent) => this.onPointerMove(ev, windowId);
    const onUp = (ev: PointerEvent) => {
      this.onPointerUp(ev, windowEl, windowId);
      handleEl.removeEventListener('pointermove', onMove);
      handleEl.removeEventListener('pointerup', onUp);
      handleEl.removeEventListener('pointercancel', onUp);
    };

    handleEl.addEventListener('pointermove', onMove);
    handleEl.addEventListener('pointerup', onUp);
    handleEl.addEventListener('pointercancel', onUp);
  }

  private onPointerMove(e: PointerEvent, windowId: string): void {
    if (!this.state.isResizing || !this.state.startBounds) return;

    const record = StateStore.getWindow(windowId);
    if (!record) return;

    const dx = e.clientX - this.state.startX;
    const dy = e.clientY - this.state.startY;
    const sb = this.state.startBounds;

    let { x, y, width, height } = sb;
    const handle = this.state.handle;
    if (!handle) return;

    if (handle.includes('e')) width  = sb.width  + dx;
    if (handle.includes('s')) height = sb.height + dy;
    if (handle.includes('w')) { width  = sb.width  - dx; x = sb.x + dx; }
    if (handle.includes('n')) { height = sb.height - dy; y = sb.y + dy; }

    width  = Math.max(record.minWidth,  record.maxWidth  ? Math.min(width,  record.maxWidth)  : width);
    height = Math.max(record.minHeight, record.maxHeight ? Math.min(height, record.maxHeight) : height);

    if (handle.includes('w') && width === record.minWidth) {
      x = sb.x + sb.width - record.minWidth;
    }
    if (handle.includes('n') && height === record.minHeight) {
      y = sb.y + sb.height - record.minHeight;
    }

    this.pendingBounds = { x, y, width, height };

    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(() => this.flushResize());
    }
  }

  private flushResize(): void {
    this.rafId = null;
    if (!this.activeWindow || !this.state.isResizing || !this.pendingBounds) return;

    const { x, y, width, height } = this.pendingBounds;
    const el = this.activeWindow;

    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    el.style.width  = `${width}px`;
    el.style.height = `${height}px`;
  }

  private onPointerUp(
    _e: PointerEvent,
    windowEl: HTMLElement,
    windowId: string,
  ): void {
    if (!this.state.isResizing) return;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    windowEl.style.willChange = '';
    windowEl.classList.remove('is-resizing');

    if (this.pendingBounds) {
      const { x, y, width, height } = this.pendingBounds;
      windowEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      windowEl.style.width  = `${width}px`;
      windowEl.style.height = `${height}px`;

      const record = StateStore.getWindow(windowId);
      if (record) {
        StateStore.setWindow({ ...record, bounds: { x, y, width, height } });
      }
    }

    this.state = {
      isResizing: false,
      windowId: null,
      handle: null,
      startX: 0,
      startY: 0,
      startBounds: null,
    };
    this.activeWindow = null;
    this.pendingBounds = null;
  }
}
