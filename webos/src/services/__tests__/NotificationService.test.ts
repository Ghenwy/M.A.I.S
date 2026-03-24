import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotificationService } from '../NotificationService';
import type { EventBus } from '../../ipc/types';

function expectHandlers(list: Array<(data: unknown) => void> | undefined): Array<(data: unknown) => void> {
  if (list) {
    return list;
  }
  throw new Error('Expected event handler list to be initialized');
}

function makeEventBus(): EventBus {
  const handlers: Map<string, Array<(data: unknown) => void>> = new Map();
  return {
    emit: vi.fn((event: string, data: unknown) => {
      (handlers.get(event) ?? []).forEach((h) => h(data));
    }),
    on: vi.fn((event: string, handler: (data: unknown) => void) => {
      if (!handlers.has(event)) handlers.set(event, []);
      expectHandlers(handlers.get(event)).push(handler);
      return () => {
        const list = handlers.get(event) ?? [];
        const idx = list.indexOf(handler);
        if (idx !== -1) list.splice(idx, 1);
      };
    }),
    once: vi.fn(),
  } as unknown as EventBus;
}

describe('NotificationService', () => {
  let bus: EventBus;

  beforeEach(() => {
    bus = makeEventBus();
    // Drain existing queue by dismissing all
    NotificationService.getAll().forEach((t) => NotificationService.dismiss(t.id));
  });

  describe('show', () => {
    it('should add a notification to the queue', () => {
      NotificationService.show({ id: 'n1', title: 'Hello', message: 'World', type: 'info' });
      const all = NotificationService.getAll();
      expect(all).toHaveLength(1);
      expect(all[0].id).toBe('n1');
    });

    it('should replace notification with same id', () => {
      NotificationService.show({ id: 'n1', title: 'First', message: 'msg', type: 'info' });
      NotificationService.show({ id: 'n1', title: 'Second', message: 'msg', type: 'success' });
      const all = NotificationService.getAll();
      expect(all).toHaveLength(1);
      expect(all[0].title).toBe('Second');
    });

    it('should cap queue at 5 items', () => {
      for (let i = 0; i < 8; i++) {
        NotificationService.show({ id: `n${i}`, title: `N${i}`, message: '', type: 'info', duration: 0 });
      }
      expect(NotificationService.getAll().length).toBeLessThanOrEqual(5);
    });
  });

  describe('dismiss', () => {
    it('should remove a notification by id', () => {
      NotificationService.show({ id: 'n-dismiss', title: 'T', message: 'M', type: 'info', duration: 0 });
      expect(NotificationService.getAll().some((t) => t.id === 'n-dismiss')).toBe(true);
      NotificationService.dismiss('n-dismiss');
      expect(NotificationService.getAll().some((t) => t.id === 'n-dismiss')).toBe(false);
    });

    it('should not throw when dismissing non-existent id', () => {
      expect(() => NotificationService.dismiss('ghost')).not.toThrow();
    });
  });

  describe('subscribe', () => {
    it('should call listener immediately with current queue', () => {
      const received: unknown[] = [];
      const unsub = NotificationService.subscribe((q) => received.push(q));
      expect(received).toHaveLength(1);
      unsub();
    });

    it('should fire listener when notification is added', () => {
      const received: unknown[] = [];
      const unsub = NotificationService.subscribe((q) => received.push(q));
      NotificationService.show({ id: 'sub-test', title: 'T', message: 'M', type: 'info', duration: 0 });
      // initial + show call
      expect(received.length).toBeGreaterThanOrEqual(2);
      unsub();
      NotificationService.dismiss('sub-test');
    });

    it('should fire listener when notification is dismissed', () => {
      NotificationService.show({ id: 'sub-dismiss', title: 'T', message: 'M', type: 'info', duration: 0 });
      const received: unknown[] = [];
      const unsub = NotificationService.subscribe((q) => received.push(q));
      NotificationService.dismiss('sub-dismiss');
      expect(received.length).toBeGreaterThanOrEqual(2);
      unsub();
    });

    it('should stop firing after unsubscribe', () => {
      const received: unknown[] = [];
      const unsub = NotificationService.subscribe((q) => received.push(q));
      unsub();
      NotificationService.show({ id: 'after-unsub', title: 'T', message: 'M', type: 'info', duration: 0 });
      expect(received).toHaveLength(1);
      NotificationService.dismiss('after-unsub');
    });
  });

  describe('init (bus integration)', () => {
    it('should show notification when bus emits notification:show', () => {
      NotificationService.init(bus);
      (bus.emit as ReturnType<typeof vi.fn>).getMockImplementation();
      // Trigger via bus
      const busEmit = bus as unknown as { emit: (e: string, d: unknown) => void };
      busEmit.emit('notification:show', { id: 'bus-n1', title: 'Bus', message: 'msg', type: 'info' });
      expect(NotificationService.getAll().some((t) => t.id === 'bus-n1')).toBe(true);
      NotificationService.dismiss('bus-n1');
    });
  });
});
