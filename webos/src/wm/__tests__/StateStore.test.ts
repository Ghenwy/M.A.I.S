import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StateStore } from '../StateStore';
import type { WindowRecord } from '../types';

// StateStore is a singleton. Clean up windows added in each test via afterEach
// is not possible without access to internals, so each test uses unique IDs
// and removes its own windows at the end.

function makeRecord(overrides: Partial<WindowRecord> & { id: string }): WindowRecord {
  return {
    appId: 'test-app',
    title: 'Test Window',
    state: 'normal',
    bounds: { x: 0, y: 0, width: 800, height: 600 },
    zIndex: 1000,
    isResizable: true,
    isDraggable: true,
    minWidth: 200,
    minHeight: 150,
    element: { tagName: 'DIV' } as unknown as HTMLElement,
    createdAt: Date.now(),
    focusedAt: Date.now(),
    ...overrides,
  };
}

// Helper to remove windows added during a test
function cleanupWindows(...ids: string[]): void {
  for (const id of ids) {
    StateStore.removeWindow(id);
  }
}

describe('StateStore (singleton)', () => {
  describe('setWindow + getState - add window', () => {
    it('should add a new window and include it in the state snapshot', () => {
      const record = makeRecord({ id: 'win-add-1' });
      StateStore.setWindow(record);

      const state = StateStore.getState();
      expect(state.windows.has('win-add-1')).toBe(true);
      expect(state.windowOrder).toContain('win-add-1');

      cleanupWindows('win-add-1');
    });

    it('should push new window id to windowOrder on first insert', () => {
      const record = makeRecord({ id: 'win-order-1' });
      const beforeOrder = StateStore.getState().windowOrder.length;
      StateStore.setWindow(record);

      const afterOrder = StateStore.getState().windowOrder;
      expect(afterOrder.length).toBe(beforeOrder + 1);
      expect(afterOrder[afterOrder.length - 1]).toBe('win-order-1');

      cleanupWindows('win-order-1');
    });

    it('should update nextZIndex when a window with higher zIndex is added', () => {
      const record = makeRecord({ id: 'win-z-1', zIndex: 5000 });
      StateStore.setWindow(record);

      const state = StateStore.getState();
      expect(state.nextZIndex).toBeGreaterThanOrEqual(5001);

      cleanupWindows('win-z-1');
    });

    it('should update an existing window without duplicating its id in windowOrder', () => {
      const record = makeRecord({ id: 'win-update-1', title: 'Before' });
      StateStore.setWindow(record);

      const updated = { ...record, title: 'After' };
      StateStore.setWindow(updated);

      const state = StateStore.getState();
      const occurrences = state.windowOrder.filter((id) => id === 'win-update-1').length;
      expect(occurrences).toBe(1);
      expect(state.windows.get('win-update-1')!.title).toBe('After');

      cleanupWindows('win-update-1');
    });
  });

  describe('getWindow', () => {
    it('should return the WindowRecord for an existing id', () => {
      const record = makeRecord({ id: 'win-get-1', title: 'Get Me' });
      StateStore.setWindow(record);

      const found = StateStore.getWindow('win-get-1');
      expect(found).toBeDefined();
      expect(found!.title).toBe('Get Me');

      cleanupWindows('win-get-1');
    });

    it('should return undefined for an unknown id', () => {
      expect(StateStore.getWindow('win-nonexistent-xyz')).toBeUndefined();
    });
  });

  describe('removeWindow - cleanup and focus fallback', () => {
    it('should remove the window from state and windowOrder', () => {
      const record = makeRecord({ id: 'win-rm-1' });
      StateStore.setWindow(record);
      StateStore.removeWindow('win-rm-1');

      const state = StateStore.getState();
      expect(state.windows.has('win-rm-1')).toBe(false);
      expect(state.windowOrder).not.toContain('win-rm-1');
    });

    it('should set focusedWindowId to last remaining window when focused window is removed', () => {
      const a = makeRecord({ id: 'win-focus-a' });
      const b = makeRecord({ id: 'win-focus-b' });
      StateStore.setWindow(a);
      StateStore.setWindow(b);
      StateStore.setFocused('win-focus-b');

      StateStore.removeWindow('win-focus-b');

      const state = StateStore.getState();
      expect(state.focusedWindowId).toBe('win-focus-a');

      cleanupWindows('win-focus-a');
    });

    it('should set focusedWindowId to null when the last window is removed', () => {
      const record = makeRecord({ id: 'win-last-1' });
      StateStore.setWindow(record);
      StateStore.setFocused('win-last-1');

      // Remove all other potential windows first by checking the order
      const state = StateStore.getState();
      const others = state.windowOrder.filter((id) => id !== 'win-last-1');
      for (const id of others) {
        StateStore.removeWindow(id);
      }

      StateStore.removeWindow('win-last-1');
      expect(StateStore.getState().focusedWindowId).toBeNull();
    });
  });

  describe('setFocused - reordering', () => {
    it('should update focusedWindowId', () => {
      const record = makeRecord({ id: 'win-foc-1' });
      StateStore.setWindow(record);
      StateStore.setFocused('win-foc-1');

      expect(StateStore.getState().focusedWindowId).toBe('win-foc-1');

      cleanupWindows('win-foc-1');
    });

    it('should move focused window to the last position in windowOrder', () => {
      const a = makeRecord({ id: 'win-reorder-a' });
      const b = makeRecord({ id: 'win-reorder-b' });
      const c = makeRecord({ id: 'win-reorder-c' });
      StateStore.setWindow(a);
      StateStore.setWindow(b);
      StateStore.setWindow(c);

      StateStore.setFocused('win-reorder-a');

      const order = StateStore.getState().windowOrder;
      const idx = order.indexOf('win-reorder-a');
      // Must be last among the three
      expect(idx).toBeGreaterThan(order.indexOf('win-reorder-b'));
      expect(idx).toBeGreaterThan(order.indexOf('win-reorder-c'));

      cleanupWindows('win-reorder-a', 'win-reorder-b', 'win-reorder-c');
    });

    it('should accept null to clear focus', () => {
      const record = makeRecord({ id: 'win-null-foc' });
      StateStore.setWindow(record);
      StateStore.setFocused('win-null-foc');
      StateStore.setFocused(null);

      expect(StateStore.getState().focusedWindowId).toBeNull();

      cleanupWindows('win-null-foc');
    });
  });

  describe('subscribe - listener notifications', () => {
    it('should call the subscriber on setWindow mutation', () => {
      const listener = vi.fn();
      const unsub = StateStore.subscribe(listener);

      const record = makeRecord({ id: 'win-sub-1' });
      StateStore.setWindow(record);

      expect(listener).toHaveBeenCalled();

      unsub();
      cleanupWindows('win-sub-1');
    });

    it('should call the subscriber on removeWindow mutation', () => {
      const record = makeRecord({ id: 'win-sub-rm-1' });
      StateStore.setWindow(record);

      const listener = vi.fn();
      const unsub = StateStore.subscribe(listener);
      StateStore.removeWindow('win-sub-rm-1');

      expect(listener).toHaveBeenCalled();
      unsub();
    });

    it('should call the subscriber on setFocused mutation', () => {
      const record = makeRecord({ id: 'win-sub-foc-1' });
      StateStore.setWindow(record);

      const listener = vi.fn();
      const unsub = StateStore.subscribe(listener);
      StateStore.setFocused('win-sub-foc-1');

      expect(listener).toHaveBeenCalled();
      unsub();
      cleanupWindows('win-sub-foc-1');
    });

    it('should stop notifying after unsubscribe is called', () => {
      const listener = vi.fn();
      const unsub = StateStore.subscribe(listener);
      unsub();

      const record = makeRecord({ id: 'win-unsub-1' });
      StateStore.setWindow(record);

      expect(listener).not.toHaveBeenCalled();
      cleanupWindows('win-unsub-1');
    });

    it('should receive a WMState snapshot as the argument', () => {
      const listener = vi.fn();
      const unsub = StateStore.subscribe(listener);

      const record = makeRecord({ id: 'win-snap-1' });
      StateStore.setWindow(record);

      const received = listener.mock.calls[0][0];
      expect(received).toHaveProperty('windows');
      expect(received).toHaveProperty('focusedWindowId');
      expect(received).toHaveProperty('windowOrder');
      expect(received).toHaveProperty('nextZIndex');

      unsub();
      cleanupWindows('win-snap-1');
    });
  });

  describe('getState - snapshot immutability', () => {
    it('should return a Map copy: mutating it does not affect internal state', () => {
      const record = makeRecord({ id: 'win-immut-1' });
      StateStore.setWindow(record);

      const snapshot = StateStore.getState();
      snapshot.windows.delete('win-immut-1');

      expect(StateStore.getState().windows.has('win-immut-1')).toBe(true);

      cleanupWindows('win-immut-1');
    });

    it('should return an array copy: mutating windowOrder does not affect internal state', () => {
      const record = makeRecord({ id: 'win-immut-2' });
      StateStore.setWindow(record);

      const snapshot = StateStore.getState();
      const originalLength = snapshot.windowOrder.length;
      snapshot.windowOrder.splice(0);

      expect(StateStore.getState().windowOrder.length).toBe(originalLength);

      cleanupWindows('win-immut-2');
    });
  });
});
