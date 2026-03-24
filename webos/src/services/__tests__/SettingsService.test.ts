import { describe, it, expect, vi, beforeEach } from 'vitest';

// Use a fresh module per test by importing directly from source
// SettingsService is a singleton so we test via its public API only.
import { SettingsService } from '../SettingsService';
import { makeMockVFS } from '../../__tests__/utils/testHelpers';

describe('SettingsService', () => {
  beforeEach(() => {
    // Reset singleton internal state between tests so each test gets a clean slate.
    // SettingsService.init() guards with initPromise — must clear it before re-init.
    const svc = SettingsService as typeof SettingsService & {
      initPromise: Promise<void> | null;
      settings: {
        theme: string;
        dockPosition: string;
        fontSize: number;
        wallpaper: string;
        soundEnabled: boolean;
        soundVolume: number;
      };
      vfs: unknown;
      listeners: Set<unknown>;
    };
    svc.initPromise = null;
    svc.settings = {
      theme: 'light',
      dockPosition: 'right',
      fontSize: 13,
      wallpaper: '',
      soundEnabled: true,
      soundVolume: 50,
    };
    svc.vfs = null;
    svc.listeners = new Set();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('no server')));
  });

  describe('getSync (pre-init defaults)', () => {
    it('should return default theme light before init', () => {
      expect(SettingsService.getSync('theme')).toBe('light');
    });

    it('should return default fontSize 13 before init', () => {
      expect(SettingsService.getSync('fontSize')).toBe(13);
    });

    it('should return default soundEnabled true before init', () => {
      expect(SettingsService.getSync('soundEnabled')).toBe(true);
    });
  });

  describe('init with no persisted data', () => {
    it('should load defaults when VFS returns no data', async () => {
      const vfs = makeMockVFS({ readText: vi.fn().mockResolvedValue({ ok: false }) });
      await SettingsService.init(vfs);
      expect(SettingsService.getSync('theme')).toBe('light');
      expect(SettingsService.getSync('fontSize')).toBe(13);
    });

    it('should merge persisted JSON with defaults', async () => {
      const vfs = makeMockVFS({
        readText: vi.fn().mockResolvedValue({ ok: true, data: JSON.stringify({ fontSize: 16 }) }),
      });
      await SettingsService.init(vfs);
      expect(SettingsService.getSync('fontSize')).toBe(16);
      // default not overridden
      expect(SettingsService.getSync('theme')).toBe('light');
    });
  });

  describe('set', () => {
    it('should update getSync immediately', async () => {
      const vfs = makeMockVFS();
      await SettingsService.init(vfs);
      await SettingsService.set('fontSize', 18);
      expect(SettingsService.getSync('fontSize')).toBe(18);
    });

    it('should call vfs.write after set', async () => {
      const vfs = makeMockVFS();
      await SettingsService.init(vfs);
      await SettingsService.set('soundVolume', 80);
      expect(vfs.write).toHaveBeenCalled();
    });
  });

  describe('subscribe', () => {
    it('should fire immediately with current settings on subscribe', async () => {
      const vfs = makeMockVFS();
      await SettingsService.init(vfs);
      const received: unknown[] = [];
      SettingsService.subscribe((s) => received.push(s));
      expect(received).toHaveLength(1);
    });

    it('should fire listener when a setting changes', async () => {
      const vfs = makeMockVFS();
      await SettingsService.init(vfs);
      const received: unknown[] = [];
      SettingsService.subscribe((s) => received.push(s));
      await SettingsService.set('theme', 'dark');
      // initial call + change call
      expect(received.length).toBeGreaterThanOrEqual(2);
    });

    it('should stop firing after unsubscribe', async () => {
      const vfs = makeMockVFS();
      await SettingsService.init(vfs);
      const received: unknown[] = [];
      const unsub = SettingsService.subscribe((s) => received.push(s));
      unsub();
      await SettingsService.set('theme', 'light');
      // only the initial call before unsubscribe
      expect(received).toHaveLength(1);
    });
  });

  describe('getAllSync', () => {
    it('should return a copy of all settings', async () => {
      const vfs = makeMockVFS();
      await SettingsService.init(vfs);
      const all = SettingsService.getAllSync();
      expect(all).toHaveProperty('theme');
      expect(all).toHaveProperty('fontSize');
      expect(all).toHaveProperty('dockPosition');
    });
  });
});
