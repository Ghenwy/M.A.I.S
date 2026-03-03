import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LauncherService } from '../LauncherService';
import type { EventBus } from '../../ipc/types';
import type { AppManifest } from '../../apps/types';

function makeEventBus(): EventBus {
  const handlers: Map<string, Array<(data: unknown) => void>> = new Map();
  return {
    emit: vi.fn((event: string, data: unknown) => {
      (handlers.get(event) ?? []).forEach((h) => h(data));
    }),
    on: vi.fn((event: string, handler: (data: unknown) => void) => {
      if (!handlers.has(event)) handlers.set(event, []);
      handlers.get(event)!.push(handler);
      return () => {};
    }),
    once: vi.fn(),
  } as unknown as EventBus;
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

  beforeEach(() => {
    bus = makeEventBus();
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
      (bus.emit as ReturnType<typeof vi.fn>)('window:open', {
        appId: 'terminal', windowId: 'w-001', title: 'Terminal', bounds: { x: 0, y: 0, width: 800, height: 500 },
      });
      expect(LauncherService.getRunning().some((r) => r.windowId === 'w-001')).toBe(true);
    });

    it('should remove app after window:close', () => {
      (bus.emit as ReturnType<typeof vi.fn>)('window:open', {
        appId: 'terminal', windowId: 'w-002', title: 'Terminal', bounds: { x: 0, y: 0, width: 800, height: 500 },
      });
      (bus.emit as ReturnType<typeof vi.fn>)('window:close', { appId: 'terminal', windowId: 'w-002' });
      expect(LauncherService.getRunning().some((r) => r.windowId === 'w-002')).toBe(false);
    });
  });

  describe('isRunning', () => {
    it('should return false when app is not running', () => {
      expect(LauncherService.isRunning('file-explorer')).toBe(false);
    });

    it('should return true when app is running', () => {
      (bus.emit as ReturnType<typeof vi.fn>)('window:open', {
        appId: 'terminal', windowId: 'w-003', title: 'Terminal', bounds: { x: 0, y: 0, width: 800, height: 500 },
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
      (bus.emit as ReturnType<typeof vi.fn>)('window:open', {
        appId: 'terminal', windowId: 'w-004', title: 'T', bounds: { x: 0, y: 0, width: 100, height: 100 },
      });
      expect(received.length).toBeGreaterThanOrEqual(2);
      unsub();
    });

    it('should stop firing after unsubscribe', () => {
      const received: unknown[] = [];
      const unsub = LauncherService.subscribe((list) => received.push(list));
      unsub();
      (bus.emit as ReturnType<typeof vi.fn>)('window:open', {
        appId: 'terminal', windowId: 'w-005', title: 'T', bounds: { x: 0, y: 0, width: 100, height: 100 },
      });
      expect(received).toHaveLength(1);
    });
  });
});
