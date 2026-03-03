// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { KeyboardShortcuts } from '../KeyboardShortcuts';

function fireKeydown(key: string, mods: { ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean; metaKey?: boolean } = {}): void {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ctrlKey: mods.ctrlKey ?? false,
    shiftKey: mods.shiftKey ?? false,
    altKey: mods.altKey ?? false,
    metaKey: mods.metaKey ?? false,
  });
  window.dispatchEvent(event);
}

describe('KeyboardShortcuts', () => {
  beforeEach(() => {
    // Ensure clean slate each test
    KeyboardShortcuts.destroy();
    KeyboardShortcuts.init();
  });

  afterEach(() => {
    KeyboardShortcuts.destroy();
  });

  describe('register', () => {
    it('should invoke handler when matching key combo fires', () => {
      const handler = vi.fn();
      KeyboardShortcuts.register('ctrl+k', handler);
      fireKeydown('k', { ctrlKey: true });
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('should not invoke handler for wrong modifier', () => {
      const handler = vi.fn();
      KeyboardShortcuts.register('ctrl+j', handler);
      fireKeydown('j', { shiftKey: true });
      expect(handler).not.toHaveBeenCalled();
    });

    it('should not invoke handler for wrong key', () => {
      const handler = vi.fn();
      KeyboardShortcuts.register('ctrl+m', handler);
      fireKeydown('n', { ctrlKey: true });
      expect(handler).not.toHaveBeenCalled();
    });

    it('should handle shift modifier correctly', () => {
      const handler = vi.fn();
      KeyboardShortcuts.register('shift+s', handler);
      fireKeydown('s', { shiftKey: true });
      expect(handler).toHaveBeenCalledTimes(1);
    });
  });

  describe('unregister', () => {
    it('should stop invoking handler after unregister', () => {
      const handler = vi.fn();
      KeyboardShortcuts.register('ctrl+u', handler);
      KeyboardShortcuts.unregister('ctrl+u');
      fireKeydown('u', { ctrlKey: true });
      expect(handler).not.toHaveBeenCalled();
    });

    it('should not throw when unregistering a non-existent combo', () => {
      expect(() => KeyboardShortcuts.unregister('ctrl+nonexistent')).not.toThrow();
    });
  });

  describe('default shortcuts', () => {
    it('should dispatch os:launcher:toggle on ctrl+space', () => {
      const listener = vi.fn();
      window.addEventListener('os:launcher:toggle', listener);
      fireKeydown(' ', { ctrlKey: true });
      window.removeEventListener('os:launcher:toggle', listener);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('should dispatch os:window:close-focused on ctrl+q', () => {
      const listener = vi.fn();
      window.addEventListener('os:window:close-focused', listener);
      fireKeydown('q', { ctrlKey: true });
      window.removeEventListener('os:window:close-focused', listener);
      expect(listener).toHaveBeenCalledTimes(1);
    });
  });

  describe('init idempotency', () => {
    it('should not double-attach on multiple init calls', () => {
      const handler = vi.fn();
      KeyboardShortcuts.register('ctrl+i', handler);
      // Second init should be a no-op
      KeyboardShortcuts.init();
      fireKeydown('i', { ctrlKey: true });
      expect(handler).toHaveBeenCalledTimes(1);
    });
  });
});
