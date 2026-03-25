import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StateStoreImpl } from '../StateStore';
import type { WindowRecord } from '../types';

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

function expectRecord(value: WindowRecord | undefined): WindowRecord {
  expect(value).toBeDefined();
  if (!value) {
    throw new Error('Expected WindowRecord to be present');
  }
  return value;
}

describe('StateStore', () => {
  let store: StateStoreImpl;

  beforeEach(() => {
    store = new StateStoreImpl();
  });

  describe('setWindow + getState', () => {
    it('should add a new window and include it in the state snapshot', () => {
      const record = makeRecord({ id: 'win-1' });
      store.setWindow(record);

      const state = store.getState();
      expect(state.windows.has('win-1')).toBe(true);
      expect(state.windowOrder).toContain('win-1');
    });

    it('should push new window id to end of windowOrder', () => {
      store.setWindow(makeRecord({ id: 'win-a' }));
      store.setWindow(makeRecord({ id: 'win-b' }));

      const order = store.getState().windowOrder;
      expect(order).toEqual(['win-a', 'win-b']);
    });

    it('should update nextZIndex when a window with higher zIndex is added', () => {
      store.setWindow(makeRecord({ id: 'win-z', zIndex: 5000 }));
      expect(store.getState().nextZIndex).toBeGreaterThanOrEqual(5001);
    });

    it('should update an existing window without duplicating its id in windowOrder', () => {
      store.setWindow(makeRecord({ id: 'win-u', title: 'Before' }));
      store.setWindow(makeRecord({ id: 'win-u', title: 'After' }));

      const state = store.getState();
      const occurrences = state.windowOrder.filter((id) => id === 'win-u').length;
      expect(occurrences).toBe(1);
      expect(expectRecord(state.windows.get('win-u')).title).toBe('After');
    });
  });

  describe('getWindow', () => {
    it('should return the WindowRecord for an existing id', () => {
      store.setWindow(makeRecord({ id: 'win-get', title: 'Get Me' }));
      const found = expectRecord(store.getWindow('win-get'));
      expect(found.title).toBe('Get Me');
    });

    it('should return undefined for an unknown id', () => {
      expect(store.getWindow('nonexistent')).toBeUndefined();
    });
  });

  describe('removeWindow', () => {
    it('should remove the window from state and windowOrder', () => {
      store.setWindow(makeRecord({ id: 'win-rm' }));
      store.removeWindow('win-rm');

      const state = store.getState();
      expect(state.windows.has('win-rm')).toBe(false);
      expect(state.windowOrder).not.toContain('win-rm');
    });

    it('should fall back focus to last remaining window when focused is removed', () => {
      store.setWindow(makeRecord({ id: 'a' }));
      store.setWindow(makeRecord({ id: 'b' }));
      store.setFocused('b');

      store.removeWindow('b');
      expect(store.getState().focusedWindowId).toBe('a');
    });

    it('should set focusedWindowId to null when the last window is removed', () => {
      store.setWindow(makeRecord({ id: 'only' }));
      store.setFocused('only');
      store.removeWindow('only');

      expect(store.getState().focusedWindowId).toBeNull();
    });
  });

  describe('setFocused', () => {
    it('should update focusedWindowId', () => {
      store.setWindow(makeRecord({ id: 'f1' }));
      store.setFocused('f1');
      expect(store.getState().focusedWindowId).toBe('f1');
    });

    it('should move focused window to last position in windowOrder', () => {
      store.setWindow(makeRecord({ id: 'a' }));
      store.setWindow(makeRecord({ id: 'b' }));
      store.setWindow(makeRecord({ id: 'c' }));

      store.setFocused('a');

      const order = store.getState().windowOrder;
      expect(order[order.length - 1]).toBe('a');
    });

    it('should accept null to clear focus without reordering', () => {
      store.setWindow(makeRecord({ id: 'n' }));
      store.setFocused('n');
      store.setFocused(null);
      expect(store.getState().focusedWindowId).toBeNull();
    });
  });

  describe('subscribe', () => {
    it('should call listener on setWindow', () => {
      const listener = vi.fn();
      store.subscribe(listener);
      store.setWindow(makeRecord({ id: 's1' }));
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('should call listener on removeWindow', () => {
      store.setWindow(makeRecord({ id: 's2' }));
      const listener = vi.fn();
      store.subscribe(listener);
      store.removeWindow('s2');
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('should stop notifying after unsubscribe', () => {
      const listener = vi.fn();
      const unsub = store.subscribe(listener);
      unsub();
      store.setWindow(makeRecord({ id: 's3' }));
      expect(listener).not.toHaveBeenCalled();
    });

    it('should receive a WMState snapshot with all properties', () => {
      const listener = vi.fn();
      store.subscribe(listener);
      store.setWindow(makeRecord({ id: 's4' }));

      const snapshot = listener.mock.calls[0][0];
      expect(snapshot).toHaveProperty('windows');
      expect(snapshot).toHaveProperty('focusedWindowId');
      expect(snapshot).toHaveProperty('windowOrder');
      expect(snapshot).toHaveProperty('nextZIndex');
    });
  });

  describe('getState - snapshot immutability', () => {
    it('should return a Map copy: mutating it does not affect internal state', () => {
      store.setWindow(makeRecord({ id: 'imm' }));
      const snapshot = store.getState();
      snapshot.windows.delete('imm');
      expect(store.getState().windows.has('imm')).toBe(true);
    });

    it('should return an array copy: mutating windowOrder does not affect internal state', () => {
      store.setWindow(makeRecord({ id: 'imm2' }));
      const snapshot = store.getState();
      snapshot.windowOrder.splice(0);
      expect(store.getState().windowOrder.length).toBe(1);
    });
  });
});
