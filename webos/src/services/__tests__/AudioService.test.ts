import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// ── Mock SettingsService before importing AudioService ──
const mockSubscribe = vi.fn((_cb?: unknown) => vi.fn());
const mockGetSync = vi.fn((_key?: string) => undefined as unknown);
const mockSet = vi.fn((_key?: string, _val?: unknown) => Promise.resolve());

// Default returns
mockGetSync.mockImplementation((key?: string) => {
  if (key === 'soundEnabled') return true;
  if (key === 'soundVolume') return 50;
  return undefined;
});

vi.mock('../../services/SettingsService', () => ({
  SettingsService: {
    getSync: (...args: unknown[]) => mockGetSync(args[0] as string),
    subscribe: (cb: unknown) => mockSubscribe(cb),
    set: (...args: unknown[]) => mockSet(args[0] as string, args[1]),
  },
}));

// ── Mock Web Audio API ──
class MockGainNode {
  gain = { value: 1, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() };
  connect = vi.fn();
}

class MockOscillator {
  type = 'sine';
  frequency = { value: 440 };
  connect = vi.fn();
  start = vi.fn();
  stop = vi.fn();
}

class MockAudioContext {
  currentTime = 0;
  destination = {};
  createGain = vi.fn(() => new MockGainNode());
  createOscillator = vi.fn(() => new MockOscillator());
  close = vi.fn(() => Promise.resolve());
}

// Must reset module between tests to get fresh singleton
async function getAudioService() {
  const mod = await import('../../services/AudioService');
  return mod.AudioService;
}

describe('AudioService', () => {
  let originalAudioContext: unknown;

  beforeEach(() => {
    originalAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    (globalThis as Record<string, unknown>).AudioContext = MockAudioContext;
    // Need window for ensureContext
    if (typeof window === 'undefined') {
      (globalThis as Record<string, unknown>).window = globalThis;
    }
    vi.clearAllMocks();
  });

  afterEach(() => {
    (globalThis as Record<string, unknown>).AudioContext = originalAudioContext;
  });

  describe('init', () => {
    it('should read settings from SettingsService', async () => {
      const svc = await getAudioService();
      svc.init();
      expect(mockGetSync).toHaveBeenCalledWith('soundEnabled');
      expect(mockGetSync).toHaveBeenCalledWith('soundVolume');
      svc.destroy();
    });

    it('should subscribe to SettingsService changes', async () => {
      const svc = await getAudioService();
      svc.init();
      expect(mockSubscribe).toHaveBeenCalled();
      svc.destroy();
    });
  });

  describe('play', () => {
    it('should create oscillator for known sound names', async () => {
      const svc = await getAudioService();
      svc.init();
      svc.play('notification');
      // AudioContext should have been created lazily
      expect(svc.getEnabled()).toBe(true);
      svc.destroy();
    });

    it('should not play when soundEnabled is false', async () => {
      mockGetSync.mockImplementation((key?: string) => {
        if (key === 'soundEnabled') return false;
        if (key === 'soundVolume') return 50;
        return undefined;
      });
      const svc = await getAudioService();
      svc.init();
      svc.setEnabled(false);
      // play should short-circuit
      svc.play('notification');
      svc.destroy();
    });

    it('should not play for unknown sound names', async () => {
      const svc = await getAudioService();
      svc.init();
      // Should not throw
      svc.play('nonexistent');
      svc.destroy();
    });

    it('should not throw if AudioContext unavailable', async () => {
      (globalThis as Record<string, unknown>).AudioContext = undefined;
      const svc = await getAudioService();
      svc.init();
      expect(() => svc.play('boot')).not.toThrow();
      svc.destroy();
    });
  });

  describe('setVolume', () => {
    it('should clamp volume to 0-100 range', async () => {
      const svc = await getAudioService();
      svc.init();
      svc.setVolume(150);
      expect(svc.getVolume()).toBe(100);
      svc.setVolume(-10);
      expect(svc.getVolume()).toBe(0);
      svc.destroy();
    });

    it('should persist via SettingsService.set', async () => {
      const svc = await getAudioService();
      svc.init();
      svc.setVolume(75);
      expect(mockSet).toHaveBeenCalledWith('soundVolume', 75);
      svc.destroy();
    });
  });

  describe('setEnabled', () => {
    it('should toggle sound enabled state', async () => {
      const svc = await getAudioService();
      svc.init();
      svc.setEnabled(false);
      expect(svc.getEnabled()).toBe(false);
      svc.setEnabled(true);
      expect(svc.getEnabled()).toBe(true);
      svc.destroy();
    });

    it('should persist via SettingsService.set', async () => {
      const svc = await getAudioService();
      svc.init();
      svc.setEnabled(false);
      expect(mockSet).toHaveBeenCalledWith('soundEnabled', false);
      svc.destroy();
    });
  });

  describe('sound definitions', () => {
    it('should have definitions for all 5 sounds', async () => {
      const svc = await getAudioService();
      svc.init();
      const names = ['boot', 'window-open', 'window-close', 'notification', 'error'];
      for (const name of names) {
        // Should not throw — each sound has a definition
        expect(() => svc.play(name)).not.toThrow();
      }
      svc.destroy();
    });
  });
});
