import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventBusImpl } from '../EventBus';
import type { EventBus } from '../types';

describe('EventBus', () => {
  let bus: EventBus;

  beforeEach(() => {
    bus = new EventBusImpl();
  });

  describe('on + emit', () => {
    it('should call a registered handler when the matching event is emitted', () => {
      const handler = vi.fn();
      bus.on('os:boot', handler);
      bus.emit('os:boot', { timestamp: 1000 });

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith({ timestamp: 1000 });
    });

    it('should call all registered handlers for the same event', () => {
      const h1 = vi.fn();
      const h2 = vi.fn();
      bus.on('os:shutdown', h1);
      bus.on('os:shutdown', h2);

      bus.emit('os:shutdown', { reason: 'reboot' });
      expect(h1).toHaveBeenCalledTimes(1);
      expect(h2).toHaveBeenCalledTimes(1);
    });

    it('should not call a handler registered for a different event', () => {
      const handler = vi.fn();
      bus.on('search:open', handler);
      bus.emit('search:close', undefined as unknown as void);
      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('unsubscribe', () => {
    it('should stop calling the handler after unsubscribe', () => {
      const handler = vi.fn();
      const unsub = bus.on('notification:show', handler);

      bus.emit('notification:show', {
        id: 'n1', title: 'Hello', message: 'World', type: 'info',
      });
      unsub();
      bus.emit('notification:show', {
        id: 'n2', title: 'After', message: 'Unsub', type: 'info',
      });

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('should only remove the unsubscribed handler, leaving others intact', () => {
      const h1 = vi.fn();
      const h2 = vi.fn();
      const unsub1 = bus.on('notification:dismiss', h1);
      bus.on('notification:dismiss', h2);

      unsub1();
      bus.emit('notification:dismiss', { id: 'x' });

      expect(h1).not.toHaveBeenCalled();
      expect(h2).toHaveBeenCalledTimes(1);
    });
  });

  describe('once', () => {
    it('should call a once handler exactly once then auto-remove', () => {
      const handler = vi.fn();
      bus.once('app:quit', handler);

      bus.emit('app:quit', { appId: 'terminal', windowId: 'w1' });
      bus.emit('app:quit', { appId: 'terminal', windowId: 'w2' });

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('should not affect regular on handlers when once fires', () => {
      const regular = vi.fn();
      const once = vi.fn();
      bus.on('os:shutdown', regular);
      bus.once('os:shutdown', once);

      bus.emit('os:shutdown', { reason: 'test' });
      bus.emit('os:shutdown', { reason: 'test2' });

      expect(regular).toHaveBeenCalledTimes(2);
      expect(once).toHaveBeenCalledTimes(1);
    });
  });

  describe('error isolation', () => {
    it('should continue calling remaining handlers when one throws', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const thrower = vi.fn(() => { throw new Error('handler boom'); });
      const receiver = vi.fn();

      bus.on('vfs:change', thrower);
      bus.on('vfs:change', receiver);

      bus.emit('vfs:change', { path: '/tmp', type: 'created' });

      expect(thrower).toHaveBeenCalledTimes(1);
      expect(receiver).toHaveBeenCalledTimes(1);
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });

    it('should log the error with event name to console.error', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const err = new Error('expected failure');
      bus.on('app:launch', () => { throw err; });

      bus.emit('app:launch', { appId: 'test' });

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('app:launch'),
        err,
      );

      consoleSpy.mockRestore();
    });
  });
});
