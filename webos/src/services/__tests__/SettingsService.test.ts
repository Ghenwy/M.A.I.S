import { describe, it, expect, vi, beforeEach } from 'vitest';

// Use a fresh module per test by importing directly from source
// SettingsService is a singleton so we test via its public API only.
import { SettingsService } from '../SettingsService';
import type { VirtualFileSystem } from '../../vfs/types';

function makeMockVFS(
  overrides: Partial<VirtualFileSystem> = {},
): VirtualFileSystem {
  return {
    list: vi.fn().mockResolvedValue({ ok: false }),
    read: vi.fn().mockResolvedValue({ ok: false }),
    readText: vi.fn().mockResolvedValue({ ok: false }),
    stat: vi.fn().mockResolvedValue({ ok: false }),
    exists: vi.fn().mockResolvedValue(false),
    write: vi.fn().mockResolvedValue({ ok: true }),
    mkdir: vi.fn().mockResolvedValue({ ok: true }),
    delete: vi.fn().mockResolvedValue({ ok: true }),
    move: vi.fn().mockResolvedValue({ ok: true }),
    copy: vi.fn().mockResolvedValue({ ok: true }),
    rename: vi.fn().mockResolvedValue({ ok: true }),
    on: vi.fn().mockReturnValue(() => {}),
    probe: vi.fn().mockResolvedValue(true),
    getBackendLevel: vi.fn().mockReturnValue(2),
    ...overrides,
  } as unknown as VirtualFileSystem;
}

describe('SettingsService', () => {
  beforeEach(() => {
    // Reset internal state between tests via re-init with no VFS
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
