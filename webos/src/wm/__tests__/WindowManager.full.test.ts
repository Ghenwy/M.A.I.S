/**
 * WindowManager.full.test.ts
 * Comprehensive unit test suite for WindowManager (wm singleton).
 * Covers createWindow, closeWindow, focusWindow, minimizeWindow,
 * maximizeWindow, restoreWindow, getWindows, unfocusAll.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { AppManifest } from '../../apps/types';
import type { StateStoreImpl } from '../StateStore';
import type { EventBus } from '../../ipc/types';
import type { WindowBounds, WindowRecord } from '../types';

function expectDefined<T>(value: T | null | undefined, message: string): T {
  expect(value, message).toBeDefined();
  expect(value, message).not.toBeNull();
  return value as T;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeManifest(overrides: Partial<AppManifest> = {}): AppManifest {
  return {
    id: 'test-app',
    name: 'Test App',
    version: '1.0.0',
    description: 'Test',
    icon: 'icon.svg',
    category: 'utility',
    entrypoint: 'App.svelte',
    permissions: {},
    windowDefaults: {
      width: 800,
      height: 600,
      minWidth: 320,
      minHeight: 240,
      resizable: true,
    },
    ...overrides,
  };
}

// Fire animationend so post-animation DOM state resolves synchronously in tests.
function fireAnimationEnd(el: HTMLElement, animationName: string): void {
  const evt = new Event('animationend') as AnimationEvent;
  Object.defineProperty(evt, 'animationName', { value: animationName });
  el.dispatchEvent(evt);
}

function getWindowRecord(stateStore: StateStoreImpl, id: string): WindowRecord {
  return expectDefined(stateStore.getWindow(id), `Expected window record ${id}`);
}

function getWindowElement(root: HTMLElement, id: string): HTMLElement {
  return expectDefined(
    root.querySelector<HTMLElement>(`[data-window-id="${id}"]`),
    `Expected window element ${id}`,
  );
}

function getPrevBounds(record: WindowRecord): WindowBounds {
  return expectDefined(record.prevBounds, `Expected prevBounds for ${record.id}`);
}

// ---------------------------------------------------------------------------

describe('WindowManager', () => {
  // Import modules lazily so all wm/StateStore/ZIndexManager share the same
  // singleton instances without resetModules(). We clear state in beforeEach.
  let wm: typeof import('../WindowManager').wm;
  let StateStore: StateStoreImpl;
  let ZIndexManager: typeof import('../ZIndexManager').ZIndexManager;
  let root: HTMLDivElement;
  let bus: {
    emit: ReturnType<typeof vi.fn>;
    on: ReturnType<typeof vi.fn>;
    once: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    const wmMod = await import('../WindowManager');
    const ssMod = await import('../StateStore');
    const ziMod = await import('../ZIndexManager');

    wm = wmMod.wm;
    StateStore = ssMod.StateStore;
    ZIndexManager = ziMod.ZIndexManager;

    // Clear all windows from StateStore
    const state = StateStore.getState();
    for (const id of [...state.windows.keys()]) {
      StateStore.removeWindow(id);
    }
    StateStore.setFocused(null);
    ZIndexManager.reset();

    root = document.createElement('div');
    root.style.width = '1280px';
    root.style.height = '800px';
    Object.defineProperty(root, 'offsetWidth',  { configurable: true, get: () => 1280 });
    Object.defineProperty(root, 'offsetHeight', { configurable: true, get: () => 800 });
    document.body.appendChild(root);

    bus = { emit: vi.fn(), on: vi.fn(), once: vi.fn() };
    wm.init(root, bus as unknown as EventBus);
  });

  afterEach(() => {
    root.remove();
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // createWindow
  // -------------------------------------------------------------------------

  describe('createWindow', () => {
    it('should return a non-empty string window id', () => {
      // Arrange
      const manifest = makeManifest();

      // Act
      const id = wm.createWindow(manifest);

      // Assert
      expect(typeof id).toBe('string');
      expect(id.length).toBeGreaterThan(0);
    });

    it('should append a DOM element to root container', () => {
      // Arrange
      const manifest = makeManifest();

      // Act
      wm.createWindow(manifest);

      // Assert
      const winEl = root.querySelector('.os-window');
      expect(winEl).not.toBeNull();
    });

    it('should set correct initial bounds (centered) on the element style', () => {
      // Arrange
      const manifest = makeManifest();

      // Act
      wm.createWindow(manifest);

      // Assert
      const winEl = root.querySelector<HTMLElement>('.os-window');
      expect(winEl?.style.width).toBe('800px');
      expect(winEl?.style.height).toBe('600px');
    });

    it('should emit window:open event with windowId and appId', () => {
      // Arrange
      const manifest = makeManifest({ id: 'my-app', name: 'My App' });

      // Act
      const id = wm.createWindow(manifest);

      // Assert
      expect(bus.emit).toHaveBeenCalledWith('window:open', expect.objectContaining({
        appId: 'my-app',
        windowId: id,
        title: 'My App',
      }));
    });

    it('should assign a positive z-index to the created window', () => {
      // Arrange
      const manifest = makeManifest();

      // Act
      const id = wm.createWindow(manifest);
      const record = getWindowRecord(StateStore, id);

      // Assert
      expect(record.zIndex).toBeGreaterThan(0);
    });

    it('should register window in StateStore', () => {
      // Arrange
      const manifest = makeManifest();

      // Act
      const id = wm.createWindow(manifest);

      // Assert
      expect(StateStore.getWindow(id)).toBeDefined();
    });

    it('should focus the window immediately after creation', () => {
      // Arrange
      const manifest = makeManifest();

      // Act
      const id = wm.createWindow(manifest);

      // Assert
      expect(StateStore.getState().focusedWindowId).toBe(id);
    });
  });

  // -------------------------------------------------------------------------
  // closeWindow
  // -------------------------------------------------------------------------

  describe('closeWindow', () => {
    it('should emit window:close event with windowId', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      bus.emit.mockClear();

      // Act
      wm.closeWindow(id);

      // Assert
      expect(bus.emit).toHaveBeenCalledWith('window:close', expect.objectContaining({ windowId: id }));
    });

    it('should remove element from DOM after animationend', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const winEl = getWindowElement(root, id);

      // Act
      wm.closeWindow(id);
      fireAnimationEnd(winEl, 'os-window-close');

      // Assert
      expect(root.querySelector(`[data-window-id="${id}"]`)).toBeNull();
    });

    it('should remove window from StateStore after animationend', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const winEl = getWindowElement(root, id);

      // Act
      wm.closeWindow(id);
      fireAnimationEnd(winEl, 'os-window-close');

      // Assert
      expect(StateStore.getWindow(id)).toBeUndefined();
    });

    it('should do nothing when window id does not exist', () => {
      // Arrange
      const beforeCount = wm.getWindows().length;

      // Act + Assert
      expect(() => wm.closeWindow('nonexistent-id')).not.toThrow();
      expect(wm.getWindows().length).toBe(beforeCount);
    });
  });

  // -------------------------------------------------------------------------
  // focusWindow
  // -------------------------------------------------------------------------

  describe('focusWindow', () => {
    it('should add is-focused class to window element', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const winEl = getWindowElement(root, id);
      winEl.classList.remove('is-focused');

      // Act
      wm.focusWindow(id);

      // Assert
      expect(winEl.classList.contains('is-focused')).toBe(true);
    });

    it('should emit window:focus event with windowId', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      bus.emit.mockClear();

      // Act
      wm.focusWindow(id);

      // Assert
      expect(bus.emit).toHaveBeenCalledWith('window:focus', expect.objectContaining({ windowId: id }));
    });

    it('should update z-index to a higher value when raising', () => {
      // Arrange
      const id1 = wm.createWindow(makeManifest({ id: 'app1' }));
      const id2 = wm.createWindow(makeManifest({ id: 'app2' }));
      const zBefore = getWindowRecord(StateStore, id1).zIndex;

      // Act
      wm.focusWindow(id1);
      const zAfter = getWindowRecord(StateStore, id1).zIndex;

      // Assert
      expect(zAfter).toBeGreaterThan(zBefore);
      const z2 = getWindowRecord(StateStore, id2).zIndex;
      expect(zAfter).toBeGreaterThan(z2);
    });

    it('should remove is-focused from previously focused window', () => {
      // Arrange
      const id1 = wm.createWindow(makeManifest({ id: 'app1' }));
      const id2 = wm.createWindow(makeManifest({ id: 'app2' }));
      const el1 = getWindowElement(root, id1);

      // Act
      wm.focusWindow(id2);

      // Assert
      expect(el1.classList.contains('is-focused')).toBe(false);
    });

    it('should update focusedWindowId in StateStore', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());

      // Act
      wm.focusWindow(id);

      // Assert
      expect(StateStore.getState().focusedWindowId).toBe(id);
    });
  });

  // -------------------------------------------------------------------------
  // minimizeWindow
  // -------------------------------------------------------------------------

  describe('minimizeWindow', () => {
    it('should set visibility to hidden after animationend', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const winEl = getWindowElement(root, id);

      // Act
      wm.minimizeWindow(id);
      fireAnimationEnd(winEl, 'os-window-minimize');

      // Assert
      expect(winEl.style.visibility).toBe('hidden');
    });

    it('should set state to minimized after animationend', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const winEl = getWindowElement(root, id);

      // Act
      wm.minimizeWindow(id);
      fireAnimationEnd(winEl, 'os-window-minimize');

      // Assert
      expect(StateStore.getWindow(id)?.state).toBe('minimized');
    });

    it('should NOT emit window:close when minimizing', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const winEl = getWindowElement(root, id);
      bus.emit.mockClear();

      // Act
      wm.minimizeWindow(id);
      fireAnimationEnd(winEl, 'os-window-minimize');

      // Assert
      const closeCalls = bus.emit.mock.calls.filter(c => c[0] === 'window:close');
      expect(closeCalls).toHaveLength(0);
    });

    it('should be idempotent when called twice on already minimized window', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const winEl = getWindowElement(root, id);
      wm.minimizeWindow(id);
      fireAnimationEnd(winEl, 'os-window-minimize');
      bus.emit.mockClear();

      // Act — second call should be a no-op
      expect(() => wm.minimizeWindow(id)).not.toThrow();

      // Assert
      const minCalls = bus.emit.mock.calls.filter(c => c[0] === 'window:minimize');
      expect(minCalls).toHaveLength(0);
    });
  });

  // -------------------------------------------------------------------------
  // maximizeWindow
  // -------------------------------------------------------------------------

  describe('maximizeWindow', () => {
    it('should set window state to maximized', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());

      // Act
      wm.maximizeWindow(id);

      // Assert
      expect(StateStore.getWindow(id)?.state).toBe('maximized');
    });

    it('should emit window:maximize event', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      bus.emit.mockClear();

      // Act
      wm.maximizeWindow(id);

      // Assert
      expect(bus.emit).toHaveBeenCalledWith('window:maximize', expect.objectContaining({ windowId: id }));
    });

    it('should apply full container-width bounds to element style', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const winEl = getWindowElement(root, id);

      // Act
      wm.maximizeWindow(id);

      // Assert
      expect(winEl.style.width).toBe('1280px');
    });

    it('should toggle back to normal state when called on maximized window', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      wm.maximizeWindow(id);
      expect(StateStore.getWindow(id)?.state).toBe('maximized');

      // Act
      wm.maximizeWindow(id);

      // Assert
      expect(StateStore.getWindow(id)?.state).toBe('normal');
    });

    it('should save prevBounds before maximizing', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const originalBounds = { ...getWindowRecord(StateStore, id).bounds };

      // Act
      wm.maximizeWindow(id);
      const record = getWindowRecord(StateStore, id);
      const prevBounds = getPrevBounds(record);

      // Assert
      expect(prevBounds.width).toBe(originalBounds.width);
      expect(prevBounds.height).toBe(originalBounds.height);
    });
  });

  // -------------------------------------------------------------------------
  // restoreWindow
  // -------------------------------------------------------------------------

  describe('restoreWindow', () => {
    it('should restore state to normal from maximized', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      wm.maximizeWindow(id);

      // Act
      wm.restoreWindow(id);

      // Assert
      expect(StateStore.getWindow(id)?.state).toBe('normal');
    });

    it('should restore element width to saved prevBounds width', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const originalWidth = getWindowRecord(StateStore, id).bounds.width;
      wm.maximizeWindow(id);
      const winEl = getWindowElement(root, id);

      // Act
      wm.restoreWindow(id);

      // Assert
      expect(winEl.style.width).toBe(`${originalWidth}px`);
    });

    it('should emit window:restore event', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      wm.maximizeWindow(id);
      bus.emit.mockClear();

      // Act
      wm.restoreWindow(id);

      // Assert
      expect(bus.emit).toHaveBeenCalledWith('window:restore', expect.objectContaining({ windowId: id }));
    });

    it('should restore visibility when restoring from minimized', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const winEl = getWindowElement(root, id);
      wm.minimizeWindow(id);
      fireAnimationEnd(winEl, 'os-window-minimize');
      expect(winEl.style.visibility).toBe('hidden');

      // Act
      wm.restoreWindow(id);

      // Assert
      expect(winEl.style.visibility).toBe('');
    });
  });

  // -------------------------------------------------------------------------
  // getWindows
  // -------------------------------------------------------------------------

  describe('getWindows', () => {
    it('should return empty array when no windows exist', () => {
      // Arrange — clean state ensured in beforeEach

      // Act
      const windows = wm.getWindows();

      // Assert
      expect(Array.isArray(windows)).toBe(true);
      expect(windows).toHaveLength(0);
    });

    it('should return one record per created window', () => {
      // Arrange
      wm.createWindow(makeManifest({ id: 'a1' }));
      wm.createWindow(makeManifest({ id: 'a2' }));

      // Act
      const windows = wm.getWindows();

      // Assert
      expect(windows).toHaveLength(2);
    });

    it('should return snapshot (not live reference)', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const snapshot = wm.getWindows();

      // Act — close window after snapshot
      const winEl = getWindowElement(root, id);
      wm.closeWindow(id);
      fireAnimationEnd(winEl, 'os-window-close');

      // Assert — snapshot not mutated
      expect(snapshot).toHaveLength(1);
      expect(wm.getWindows()).toHaveLength(0);
    });
  });

  // -------------------------------------------------------------------------
  // unfocusAll
  // -------------------------------------------------------------------------

  describe('unfocusAll', () => {
    it('should remove is-focused class from focused window', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      const winEl = getWindowElement(root, id);
      expect(winEl.classList.contains('is-focused')).toBe(true);

      // Act
      wm.unfocusAll();

      // Assert
      expect(winEl.classList.contains('is-focused')).toBe(false);
    });

    it('should set focusedWindowId to null in StateStore', () => {
      // Arrange
      const id = wm.createWindow(makeManifest());
      // Ensure focus is set
      wm.focusWindow(id);
      expect(StateStore.getState().focusedWindowId).toBe(id);

      // Act
      wm.unfocusAll();

      // Assert
      expect(StateStore.getState().focusedWindowId).toBeNull();
    });

    it('should not throw when no window is focused', () => {
      // Arrange
      StateStore.setFocused(null);

      // Act + Assert
      expect(() => wm.unfocusAll()).not.toThrow();
    });
  });
});
