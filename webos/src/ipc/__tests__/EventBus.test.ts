import { describe, it, expect, vi, beforeEach } from 'vitest';
import { bus } from '../EventBus';

// The EventBus is a singleton. Tests use unique event names to isolate
// themselves from each other and from any other bus activity.

describe('EventBus (singleton bus)', () => {
  describe('on + emit - basic handler dispatch', () => {
    it('should call a registered handler when the matching event is emitted', () => {
      const handler = vi.fn();
      const unsub = bus.on('os:boot', handler);

      bus.emit('os:boot', { timestamp: 1000 });

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith({ timestamp: 1000 });
      unsub();
    });

    it('should call all registered handlers for the same event', () => {
      const h1 = vi.fn();
      const h2 = vi.fn();
      const unsub1 = bus.on('os:shutdown', h1);
      const unsub2 = bus.on('os:shutdown', h2);

      bus.emit('os:shutdown', { reason: 'reboot' });

      expect(h1).toHaveBeenCalledTimes(1);
      expect(h2).toHaveBeenCalledTimes(1);
      unsub1();
      unsub2();
    });

    it('should pass the exact event payload to the handler', () => {
      const handler = vi.fn();
      const unsub = bus.on('theme:change', handler);
      const payload = { mode: 'dark' as const };

      bus.emit('theme:change', payload);

      expect(handler).toHaveBeenCalledWith(payload);
      unsub();
    });

    it('should not call a handler registered for a different event', () => {
      const handler = vi.fn();
      const unsub = bus.on('search:open', handler);

      bus.emit('search:close', undefined as unknown as void);

      expect(handler).not.toHaveBeenCalled();
      unsub();
    });
  });

  describe('unsubscribe - removing handlers', () => {
    it('should stop calling the handler after the unsubscribe function is invoked', () => {
      const handler = vi.fn();
      const unsub = bus.on('notification:show', handler);

      bus.emit('notification:show', {
        id: 'n1',
        title: 'Hello',
        message: 'World',
        type: 'info',
      });
      unsub();
      bus.emit('notification:show', {
        id: 'n2',
        title: 'After',
        message: 'Unsub',
        type: 'info',
      });

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('should only remove the unsubscribed handler and leave others intact', () => {
      const h1 = vi.fn();
      const h2 = vi.fn();
      const unsub1 = bus.on('notification:dismiss', h1);
      const unsub2 = bus.on('notification:dismiss', h2);

      unsub1();
      bus.emit('notification:dismiss', { id: 'x' });

      expect(h1).not.toHaveBeenCalled();
      expect(h2).toHaveBeenCalledTimes(1);
      unsub2();
    });
  });

  describe('once - single-fire handlers', () => {
    it('should call a once handler exactly once', () => {
      const handler = vi.fn();
      bus.once('app:quit', handler);

      bus.emit('app:quit', { appId: 'terminal', windowId: 'w1' });
      bus.emit('app:quit', { appId: 'terminal', windowId: 'w2' });

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('should pass the correct payload to the once handler', () => {
      const handler = vi.fn();
      bus.once('os:boot', handler);
      const payload = { timestamp: 9999 };

      bus.emit('os:boot', payload);

      expect(handler).toHaveBeenCalledWith(payload);
    });

    it('should not affect regular on handlers when once fires', () => {
      const regular = vi.fn();
      const once = vi.fn();
      const unsub = bus.on('os:shutdown', regular);
      bus.once('os:shutdown', once);

      bus.emit('os:shutdown', { reason: 'test' });
      bus.emit('os:shutdown', { reason: 'test2' });

      expect(regular).toHaveBeenCalledTimes(2);
      expect(once).toHaveBeenCalledTimes(1);
      unsub();
    });
  });

  describe('error isolation - handler errors do not break other handlers', () => {
    it('should continue calling remaining handlers when one throws', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const thrower = vi.fn(() => {
        throw new Error('handler boom');
      });
      const receiver = vi.fn();

      const unsub1 = bus.on('vfs:change', thrower);
      const unsub2 = bus.on('vfs:change', receiver);

      bus.emit('vfs:change', { path: '/tmp', type: 'created' });

      expect(thrower).toHaveBeenCalledTimes(1);
      expect(receiver).toHaveBeenCalledTimes(1);
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
      unsub1();
      unsub2();
    });

    it('should log the error to console.error when a handler throws', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const err = new Error('expected failure');
      const unsub = bus.on('app:launch', () => {
        throw err;
      });

      bus.emit('app:launch', { appId: 'test' });

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('app:launch'),
        err,
      );

      consoleSpy.mockRestore();
      unsub();
    });
  });
});
