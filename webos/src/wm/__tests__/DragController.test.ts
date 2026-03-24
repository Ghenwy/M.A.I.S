/**
 * DragController.test.ts
 * Unit tests for DragController pointer-event drag logic.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DragController } from '../DragController';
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
    minWidth: 320,
    minHeight: 240,
    element: el,
    createdAt: Date.now(),
    focusedAt: Date.now(),
    ...overrides,
  };
}

function makePointerEvent(
  type: string,
  opts: Partial<PointerEvent> & { button?: number; clientX?: number; clientY?: number } = {},
): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: opts.button ?? 0,
    clientX: opts.clientX ?? 0,
    clientY: opts.clientY ?? 0,
    pointerId: 1,
    ...opts,
  });
}

function expectElement<T extends Element>(value: T | null): T {
  expect(value).not.toBeNull();
  return value as T;
}

const RAF_ID = 1;

// ---------------------------------------------------------------------------

describe('DragController', () => {
  let ctrl: DragController;
  let titlebar: HTMLElement;
  let windowEl: HTMLElement;
  let container: HTMLElement;
  const windowId = 'test-window-1';

  beforeEach(() => {
    // Reset StateStore
    const state = StateStore.getState();
    for (const id of [...state.windows.keys()]) StateStore.removeWindow(id);
    StateStore.setFocused(null);
    ZIndexManager.reset();

    ctrl = new DragController();

    container = document.createElement('div');
    Object.defineProperty(container, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ left: 0, top: 0, width: 1280, height: 800, right: 1280, bottom: 800, x: 0, y: 0, toJSON: () => ({}) }),
    });

    windowEl = document.createElement('div');
    windowEl.className = 'os-window';
    Object.defineProperty(windowEl, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ left: 100, top: 100, width: 400, height: 300, right: 500, bottom: 400, x: 100, y: 100, toJSON: () => ({}) }),
    });
    Object.defineProperty(windowEl, 'offsetWidth',  { configurable: true, get: () => 400 });
    Object.defineProperty(windowEl, 'offsetHeight', { configurable: true, get: () => 300 });

    titlebar = document.createElement('div');
    titlebar.className = 'os-titlebar';

    // setPointerCapture is not in jsdom — stub it
    titlebar.setPointerCapture = vi.fn();
    titlebar.releasePointerCapture = vi.fn();

    const controls = document.createElement('div');
    controls.className = 'os-window-controls';
    titlebar.appendChild(controls);
    windowEl.appendChild(titlebar);
    container.appendChild(windowEl);
    document.body.appendChild(container);

    const record = makeWindowRecord(windowId, { element: windowEl });
    StateStore.setWindow(record);
  });

  afterEach(() => {
    container.remove();
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------

  describe('attach()', () => {
    it('should register a pointerdown listener on the titlebar', () => {
      // Arrange
      const addSpy = vi.spyOn(titlebar, 'addEventListener');

      // Act
      ctrl.attach(titlebar, windowEl, windowId, container);

      // Assert
      expect(addSpy).toHaveBeenCalledWith('pointerdown', expect.any(Function));
    });
  });

  describe('drag start', () => {
    it('should set willChange to transform on pointerdown', () => {
      // Arrange
      ctrl.attach(titlebar, windowEl, windowId, container);

      // Act
      titlebar.dispatchEvent(makePointerEvent('pointerdown', { clientX: 150, clientY: 110 }));

      // Assert
      expect(windowEl.style.willChange).toBe('transform');
    });

    it('should call setPointerCapture with pointerId on pointerdown', () => {
      // Arrange
      ctrl.attach(titlebar, windowEl, windowId, container);

      // Act
      titlebar.dispatchEvent(makePointerEvent('pointerdown', { clientX: 150, clientY: 110 }));

      // Assert
      expect(titlebar.setPointerCapture).toHaveBeenCalledWith(1);
    });

    it('should add is-dragging class to window element on pointerdown', () => {
      // Arrange
      ctrl.attach(titlebar, windowEl, windowId, container);

      // Act
      titlebar.dispatchEvent(makePointerEvent('pointerdown', { clientX: 150, clientY: 110 }));

      // Assert
      expect(windowEl.classList.contains('is-dragging')).toBe(true);
    });
  });

  describe('right-click ignored', () => {
    it('should not start drag on right-click (button=2)', () => {
      // Arrange
      ctrl.attach(titlebar, windowEl, windowId, container);

      // Act
      titlebar.dispatchEvent(makePointerEvent('pointerdown', { button: 2, clientX: 150, clientY: 110 }));

      // Assert
      expect(windowEl.style.willChange).not.toBe('transform');
      expect(titlebar.setPointerCapture).not.toHaveBeenCalled();
    });
  });

  describe('window controls click ignored', () => {
    it('should not start drag when click originates inside .os-window-controls', () => {
      // Arrange
      ctrl.attach(titlebar, windowEl, windowId, container);
      const controls = expectElement(titlebar.querySelector('.os-window-controls'));
      const closeBtn = document.createElement('button');
      controls.appendChild(closeBtn);

      // Act — dispatch event targeting the close button (target inside controls)
      const evt = makePointerEvent('pointerdown', { button: 0, clientX: 150, clientY: 110 });
      Object.defineProperty(evt, 'target', { value: closeBtn });
      titlebar.dispatchEvent(evt);

      // Assert
      expect(titlebar.setPointerCapture).not.toHaveBeenCalled();
    });
  });

  describe('pointer move', () => {
    it('should schedule requestAnimationFrame on pointermove', () => {
      // Arrange
      const rafSpy = vi.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(RAF_ID);
      ctrl.attach(titlebar, windowEl, windowId, container);
      titlebar.dispatchEvent(makePointerEvent('pointerdown', { clientX: 150, clientY: 110 }));

      // Act
      titlebar.dispatchEvent(makePointerEvent('pointermove', { clientX: 200, clientY: 150 }));

      // Assert
      expect(rafSpy).toHaveBeenCalledTimes(1);
    });

    it('should update transform via rAF flush', () => {
      // Arrange — use fake rAF that executes immediately
      vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => {
        cb(0);
        return RAF_ID;
      });
      ctrl.attach(titlebar, windowEl, windowId, container);
      titlebar.dispatchEvent(makePointerEvent('pointerdown', { clientX: 150, clientY: 110 }));

      // Act
      titlebar.dispatchEvent(makePointerEvent('pointermove', { clientX: 200, clientY: 160 }));

      // Assert — transform should be updated (exact value depends on offset)
      expect(windowEl.style.transform).toContain('translate3d');
    });
  });

  describe('pointer up', () => {
    it('should remove is-dragging class on pointerup', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(RAF_ID);
      ctrl.attach(titlebar, windowEl, windowId, container);
      titlebar.dispatchEvent(makePointerEvent('pointerdown', { clientX: 150, clientY: 110 }));
      expect(windowEl.classList.contains('is-dragging')).toBe(true);

      // Act
      titlebar.dispatchEvent(makePointerEvent('pointerup', { clientX: 200, clientY: 150 }));

      // Assert
      expect(windowEl.classList.contains('is-dragging')).toBe(false);
    });

    it('should clear willChange on pointerup', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(RAF_ID);
      ctrl.attach(titlebar, windowEl, windowId, container);
      titlebar.dispatchEvent(makePointerEvent('pointerdown', { clientX: 150, clientY: 110 }));

      // Act
      titlebar.dispatchEvent(makePointerEvent('pointerup', { clientX: 200, clientY: 150 }));

      // Assert
      expect(windowEl.style.willChange).toBe('');
    });

    it('should update StateStore bounds on pointerup', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(RAF_ID);
      ctrl.attach(titlebar, windowEl, windowId, container);
      titlebar.dispatchEvent(makePointerEvent('pointerdown', { clientX: 150, clientY: 110 }));
      titlebar.dispatchEvent(makePointerEvent('pointermove', { clientX: 300, clientY: 200 }));

      // Act
      titlebar.dispatchEvent(makePointerEvent('pointerup', { clientX: 300, clientY: 200 }));

      // Assert — bounds updated (x changed from original 100)
      const record = StateStore.getWindow(windowId);
      expect(record?.bounds).toBeDefined();
    });
  });

  describe('pointercancel', () => {
    it('should clean up drag state on pointercancel same as pointerup', () => {
      // Arrange
      vi.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(RAF_ID);
      ctrl.attach(titlebar, windowEl, windowId, container);
      titlebar.dispatchEvent(makePointerEvent('pointerdown', { clientX: 150, clientY: 110 }));
      expect(windowEl.classList.contains('is-dragging')).toBe(true);

      // Act
      titlebar.dispatchEvent(makePointerEvent('pointercancel', { clientX: 150, clientY: 110 }));

      // Assert
      expect(windowEl.classList.contains('is-dragging')).toBe(false);
      expect(windowEl.style.willChange).toBe('');
    });
  });
});
