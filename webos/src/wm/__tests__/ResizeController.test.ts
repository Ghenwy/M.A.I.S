/**
 * ResizeController.test.ts
 * Unit tests for ResizeController resize handle logic.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ResizeController } from '../ResizeController';
import { StateStore } from '../StateStore';
import { ZIndexManager } from '../ZIndexManager';
import type { WindowRecord } from '../types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeWindowRecord(id: string, overrides: Partial<WindowRecord> = {}): WindowRecord {
  const el = document.createElement('div');
  return {
    id,
    appId: 'test-app',
    title: 'Test',
    state: 'normal',
    bounds: { x: 100, y: 100, width: 400, height: 300 },
    zIndex: 1001,
    isResizable: true,
    isDraggable: true,
    minWidth: 100,
    minHeight: 80,
    maxWidth: 1200,
    maxHeight: 900,
    element: el,
    createdAt: Date.now(),
    focusedAt: Date.now(),
    ...overrides,
  };
}

function makeWindowWithHandles(id: string, overrides: Partial<WindowRecord> = {}): { windowEl: HTMLElement; handlesContainer: HTMLElement } {
  const windowEl = document.createElement('div');
  windowEl.className = 'os-window';

  const handlesContainer = document.createElement('div');
  handlesContainer.className = 'os-resize-handles';

  for (const pos of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) {
    const h = document.createElement('div');
    h.className = `os-resize-handle os-resize-handle--${pos}`;
    h.setAttribute('data-resize', pos);
    // Stub pointer capture
    h.setPointerCapture = vi.fn();
    h.releasePointerCapture = vi.fn();
    handlesContainer.appendChild(h);
  }

  windowEl.appendChild(handlesContainer);
  document.body.appendChild(windowEl);

  const record = makeWindowRecord(id, { element: windowEl, ...overrides });
  StateStore.setWindow(record);

  return { windowEl, handlesContainer };
}

function makePointerEvent(
  type: string,
  opts: { button?: number; clientX?: number; clientY?: number; pointerId?: number } = {},
): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: opts.button ?? 0,
    clientX: opts.clientX ?? 0,
    clientY: opts.clientY ?? 0,
    pointerId: opts.pointerId ?? 1,
  });
}

// ---------------------------------------------------------------------------

describe('ResizeController', () => {
  const windowId = 'resize-window-1';

  beforeEach(() => {
    const state = StateStore.getState();
    for (const id of [...state.windows.keys()]) StateStore.removeWindow(id);
    StateStore.setFocused(null);
    ZIndexManager.reset();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------

  describe('attach()', () => {
    it('should set cursor style on all 8 resize handles', () => {
      // Arrange
      const { windowEl, handlesContainer } = makeWindowWithHandles(windowId);
      const ctrl = new ResizeController();

      // Act
      ctrl.attach(windowEl, windowId);

      // Assert
      const handles = handlesContainer.querySelectorAll<HTMLElement>('[data-resize]');
      expect(handles.length).toBe(8);
      handles.forEach(h => {
        expect(h.style.cursor).not.toBe('');
      });
    });

    it('should not attach handles on non-resizable window', () => {
      // Arrange — record with isResizable=false
      const { windowEl } = makeWindowWithHandles(windowId, { isResizable: false });
      const ctrl = new ResizeController();
      const handle = windowEl.querySelector<HTMLElement>('[data-resize="e"]')!;
      // Act
      ctrl.attach(windowEl, windowId);

      // Pointerdown on handle should not start resize because isResizable=false
      handle.dispatchEvent(makePointerEvent('pointerdown', { clientX: 500, clientY: 250 }));

      // Assert — no resize state set (willChange not set)
      expect(windowEl.style.willChange).not.toBe('transform');
    });

    it('should do nothing when .os-resize-handles container is missing', () => {
      // Arrange
      const windowEl = document.createElement('div');
      // No handles container
      const record = makeWindowRecord(windowId, { element: windowEl });
      StateStore.setWindow(record);
      const ctrl = new ResizeController();

      // Act + Assert — should not throw
      expect(() => ctrl.attach(windowEl, windowId)).not.toThrow();
    });
  });

  describe('resize E direction', () => {
    it('should increase window width when dragging east handle right', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 1 as any; });
      const { windowEl } = makeWindowWithHandles(windowId);
      const ctrl = new ResizeController();
      ctrl.attach(windowEl, windowId);
      const eHandle = windowEl.querySelector<HTMLElement>('[data-resize="e"]')!;

      // Act
      eHandle.dispatchEvent(makePointerEvent('pointerdown', { clientX: 500, clientY: 250 }));
      eHandle.dispatchEvent(makePointerEvent('pointermove', { clientX: 550, clientY: 250 }));
      eHandle.dispatchEvent(makePointerEvent('pointerup',   { clientX: 550, clientY: 250 }));

      // Assert
      const record = StateStore.getWindow(windowId);
      expect(record!.bounds.width).toBe(450); // 400 + 50
    });
  });

  describe('resize W direction', () => {
    it('should increase width and move x left when dragging west handle left', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 1 as any; });
      const { windowEl } = makeWindowWithHandles(windowId);
      const ctrl = new ResizeController();
      ctrl.attach(windowEl, windowId);
      const wHandle = windowEl.querySelector<HTMLElement>('[data-resize="w"]')!;

      // Act — drag handle 50px to the left (dx = -50)
      wHandle.dispatchEvent(makePointerEvent('pointerdown', { clientX: 100, clientY: 250 }));
      wHandle.dispatchEvent(makePointerEvent('pointermove', { clientX: 50, clientY: 250 }));
      wHandle.dispatchEvent(makePointerEvent('pointerup',   { clientX: 50, clientY: 250 }));

      // Assert
      const record = StateStore.getWindow(windowId);
      expect(record!.bounds.width).toBe(450);  // 400 + 50
      expect(record!.bounds.x).toBe(50);        // 100 - 50
    });
  });

  describe('resize S direction', () => {
    it('should increase height when dragging south handle down', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 1 as any; });
      const { windowEl } = makeWindowWithHandles(windowId);
      const ctrl = new ResizeController();
      ctrl.attach(windowEl, windowId);
      const sHandle = windowEl.querySelector<HTMLElement>('[data-resize="s"]')!;

      // Act
      sHandle.dispatchEvent(makePointerEvent('pointerdown', { clientX: 300, clientY: 400 }));
      sHandle.dispatchEvent(makePointerEvent('pointermove', { clientX: 300, clientY: 460 }));
      sHandle.dispatchEvent(makePointerEvent('pointerup',   { clientX: 300, clientY: 460 }));

      // Assert
      const record = StateStore.getWindow(windowId);
      expect(record!.bounds.height).toBe(360); // 300 + 60
    });
  });

  describe('resize N direction', () => {
    it('should increase height and move y up when dragging north handle up', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 1 as any; });
      const { windowEl } = makeWindowWithHandles(windowId);
      const ctrl = new ResizeController();
      ctrl.attach(windowEl, windowId);
      const nHandle = windowEl.querySelector<HTMLElement>('[data-resize="n"]')!;

      // Act — drag handle 40px up (dy = -40)
      nHandle.dispatchEvent(makePointerEvent('pointerdown', { clientX: 300, clientY: 100 }));
      nHandle.dispatchEvent(makePointerEvent('pointermove', { clientX: 300, clientY: 60 }));
      nHandle.dispatchEvent(makePointerEvent('pointerup',   { clientX: 300, clientY: 60 }));

      // Assert
      const record = StateStore.getWindow(windowId);
      expect(record!.bounds.height).toBe(340);
      expect(record!.bounds.y).toBe(60);
    });
  });

  describe('corner resize SE', () => {
    it('should increase both width and height when dragging SE corner', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 1 as any; });
      const { windowEl } = makeWindowWithHandles(windowId);
      const ctrl = new ResizeController();
      ctrl.attach(windowEl, windowId);
      const seHandle = windowEl.querySelector<HTMLElement>('[data-resize="se"]')!;

      // Act
      seHandle.dispatchEvent(makePointerEvent('pointerdown', { clientX: 500, clientY: 400 }));
      seHandle.dispatchEvent(makePointerEvent('pointermove', { clientX: 560, clientY: 450 }));
      seHandle.dispatchEvent(makePointerEvent('pointerup',   { clientX: 560, clientY: 450 }));

      // Assert
      const record = StateStore.getWindow(windowId);
      expect(record!.bounds.width).toBe(460);
      expect(record!.bounds.height).toBe(350);
    });
  });

  describe('min/max clamping', () => {
    it('should not resize below minWidth', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 1 as any; });
      const { windowEl } = makeWindowWithHandles(windowId, { minWidth: 100 });
      const ctrl = new ResizeController();
      ctrl.attach(windowEl, windowId);
      const eHandle = windowEl.querySelector<HTMLElement>('[data-resize="e"]')!;

      // Act — drag very far left from east handle to try to shrink below min
      eHandle.dispatchEvent(makePointerEvent('pointerdown', { clientX: 500, clientY: 250 }));
      eHandle.dispatchEvent(makePointerEvent('pointermove', { clientX: 100, clientY: 250 })); // dx = -400
      eHandle.dispatchEvent(makePointerEvent('pointerup',   { clientX: 100, clientY: 250 }));

      // Assert
      const record = StateStore.getWindow(windowId);
      expect(record!.bounds.width).toBeGreaterThanOrEqual(100);
    });

    it('should not resize above maxWidth', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 1 as any; });
      const { windowEl } = makeWindowWithHandles(windowId, { maxWidth: 500 });
      const ctrl = new ResizeController();
      ctrl.attach(windowEl, windowId);
      const eHandle = windowEl.querySelector<HTMLElement>('[data-resize="e"]')!;

      // Act — drag far right to try to exceed maxWidth
      eHandle.dispatchEvent(makePointerEvent('pointerdown', { clientX: 500, clientY: 250 }));
      eHandle.dispatchEvent(makePointerEvent('pointermove', { clientX: 1100, clientY: 250 }));
      eHandle.dispatchEvent(makePointerEvent('pointerup',   { clientX: 1100, clientY: 250 }));

      // Assert
      const record = StateStore.getWindow(windowId);
      expect(record!.bounds.width).toBeLessThanOrEqual(500);
    });
  });

  describe('pointer up finalizes bounds', () => {
    it('should remove is-resizing class on pointerup', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(1 as any);
      const { windowEl } = makeWindowWithHandles(windowId);
      const ctrl = new ResizeController();
      ctrl.attach(windowEl, windowId);
      const eHandle = windowEl.querySelector<HTMLElement>('[data-resize="e"]')!;
      eHandle.dispatchEvent(makePointerEvent('pointerdown', { clientX: 500, clientY: 250 }));
      expect(windowEl.classList.contains('is-resizing')).toBe(true);

      // Act
      eHandle.dispatchEvent(makePointerEvent('pointerup', { clientX: 550, clientY: 250 }));

      // Assert
      expect(windowEl.classList.contains('is-resizing')).toBe(false);
    });
  });
});
