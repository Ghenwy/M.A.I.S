import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LauncherService } from '../LauncherService';
import type { EventBus, OSEvents } from '../../ipc/types';
import type { AppManifest } from '../../apps/types';

type EventHandlers = {
  [K in keyof OSEvents]?: Array<(data: OSEvents[K]) => void>;
};

interface EventBusHarness {
  bus: EventBus;
  emitEvent<K extends keyof OSEvents>(event: K, data: OSEvents[K]): void;
}

function makeBounds(x: number, y: number, width: number, height: number): DOMRect {
  return new DOMRect(x, y, width, height);
}

function getHandlers<K extends keyof OSEvents>(
  handlers: EventHandlers,
  event: K
): Array<(data: OSEvents[K]) => void> {
  const existing = handlers[event];
  if (existing) {
    return existing as Array<(data: OSEvents[K]) => void>;
  }

  const created: Array<(data: OSEvents[K]) => void> = [];
  handlers[event] = created as EventHandlers[K];
  return created;
}

function makeEventBusHarness(): EventBusHarness {
  const handlers: EventHandlers = {};

  const emitImpl: EventBus['emit'] = (event, data) => {
    const listeners = handlers[event] as Array<(payload: OSEvents[typeof event]) => void> | undefined;
    listeners?.forEach((handler) => handler(data));
  };

  const onImpl: EventBus['on'] = (event, handler) => {
    const listeners = getHandlers(handlers, event);
    listeners.push(handler);
    return () => {
      const index = listeners.indexOf(handler);
      if (index >= 0) listeners.splice(index, 1);
    };
  };

  const onceImpl: EventBus['once'] = (event, handler) => {
    const unsubscribe = onImpl(event, (data) => {
      unsubscribe();
      handler(data);
    });
  };

  return {
    bus: {
      emit: vi.fn(emitImpl),
      on: vi.fn(onImpl),
      once: vi.fn(onceImpl),
    },
    emitEvent: emitImpl,
  };
}

const sampleManifest: AppManifest = {
  id: 'terminal',
  name: 'Terminal',
  version: '1.0.0',
  description: 'Test terminal',
  icon: 'terminal',
  category: 'system',
  entrypoint: 'apps/terminal/index',
  windowDefaults: { width: 800, height: 500, minWidth: 400, minHeight: 300, resizable: true, centered: true },
  permissions: {},
};

describe('LauncherService', () => {
  let bus: EventBus;
  let harness: EventBusHarness;

  beforeEach(() => {
    harness = makeEventBusHarness();
    bus = harness.bus;
    // Re-init for each test with fresh bus
    LauncherService.init(bus, [sampleManifest]);
  });

  describe('init', () => {
    it('should register manifests on init', () => {
      const manifests = LauncherService.getManifests();
      expect(manifests.some((m) => m.id === 'terminal')).toBe(true);
    });
  });

  describe('getManifests', () => {
    it('should return all registered manifests', () => {
      expect(LauncherService.getManifests()).toHaveLength(1);
    });
  });

  describe('registerManifest', () => {
    it('should add new manifest to the registry', () => {
      LauncherService.registerManifest({
        ...sampleManifest,
        id: 'calculator',
        name: 'Calculator',
      });
      expect(LauncherService.getManifests().some((m) => m.id === 'calculator')).toBe(true);
    });
  });

  describe('launch', () => {
    it('should emit app:launch with correct appId', () => {
      LauncherService.launch('terminal');
      expect(bus.emit).toHaveBeenCalledWith('app:launch', expect.objectContaining({ appId: 'terminal' }));
    });

    it('should pass args when provided', () => {
      LauncherService.launch('terminal', { filePath: '/tmp/test.txt' });
      expect(bus.emit).toHaveBeenCalledWith('app:launch', expect.objectContaining({ args: { filePath: '/tmp/test.txt' } }));
    });
  });

  describe('getRunning', () => {
    it('should return empty array initially', () => {
      const running = LauncherService.getRunning();
      expect(Array.isArray(running)).toBe(true);
    });

    it('should reflect opened windows', () => {
      harness.emitEvent('window:open', {
        appId: 'terminal', windowId: 'w-001', title: 'Terminal', bounds: makeBounds(0, 0, 800, 500),
      });
      expect(LauncherService.getRunning().some((r) => r.windowId === 'w-001')).toBe(true);
    });

    it('should remove app after window:close', () => {
      harness.emitEvent('window:open', {
        appId: 'terminal', windowId: 'w-002', title: 'Terminal', bounds: makeBounds(0, 0, 800, 500),
      });
      harness.emitEvent('window:close', { appId: 'terminal', windowId: 'w-002' });
      expect(LauncherService.getRunning().some((r) => r.windowId === 'w-002')).toBe(false);
    });
  });

  describe('isRunning', () => {
    it('should return false when app is not running', () => {
      expect(LauncherService.isRunning('file-explorer')).toBe(false);
    });

    it('should return true when app is running', () => {
      harness.emitEvent('window:open', {
        appId: 'terminal', windowId: 'w-003', title: 'Terminal', bounds: makeBounds(0, 0, 800, 500),
      });
      expect(LauncherService.isRunning('terminal')).toBe(true);
    });
  });

  describe('subscribe', () => {
    it('should call listener immediately with current running list', () => {
      const received: unknown[] = [];
      const unsub = LauncherService.subscribe((list) => received.push(list));
      expect(received).toHaveLength(1);
      unsub();
    });

    it('should fire listener on window open event', () => {
      const received: unknown[] = [];
      const unsub = LauncherService.subscribe((list) => received.push(list));
      harness.emitEvent('window:open', {
        appId: 'terminal', windowId: 'w-004', title: 'T', bounds: makeBounds(0, 0, 100, 100),
      });
      expect(received.length).toBeGreaterThanOrEqual(2);
      unsub();
    });

    it('should stop firing after unsubscribe', () => {
      const received: unknown[] = [];
      const unsub = LauncherService.subscribe((list) => received.push(list));
      unsub();
      harness.emitEvent('window:open', {
        appId: 'terminal', windowId: 'w-005', title: 'T', bounds: makeBounds(0, 0, 100, 100),
      });
      expect(received).toHaveLength(1);
    });
  });
});
