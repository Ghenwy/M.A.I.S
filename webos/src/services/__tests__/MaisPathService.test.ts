/**
 * MaisPathService.test.ts
 * Unit tests for getMaisRoot() and resolvePath() portable path resolution.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

type WindowWithWebosRoot = Window & typeof globalThis & {
  WEBOS_ROOT?: string;
};

function getWindowWithWebosRoot(): WindowWithWebosRoot | null {
  return typeof window === 'undefined' ? null : (window as WindowWithWebosRoot);
}

describe('MaisPathService', () => {
  beforeEach(() => {
    vi.resetModules();
    // Clean up window.WEBOS_ROOT if set
    const webosWindow = getWindowWithWebosRoot();
    if (webosWindow) {
      delete webosWindow.WEBOS_ROOT;
    }
    // Clean up process.env
    delete process.env.WEBOS_ROOT;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    const webosWindow = getWindowWithWebosRoot();
    if (webosWindow) {
      delete webosWindow.WEBOS_ROOT;
    }
    delete process.env.WEBOS_ROOT;
  });

  // -------------------------------------------------------------------------
  // getMaisRoot
  // -------------------------------------------------------------------------

  describe('getMaisRoot()', () => {
    it('should return window.WEBOS_ROOT when set on window object', async () => {
      // Arrange
      const webosWindow = getWindowWithWebosRoot();
      if (!webosWindow) {
        throw new Error('Expected window to be available in jsdom');
      }
      webosWindow.WEBOS_ROOT = '/custom/webos/root';
      const { getMaisRoot } = await import('../MaisPathService');

      // Act
      const root = getMaisRoot();

      // Assert
      expect(root).toBe('/custom/webos/root');
    });

    it('should return process.env.WEBOS_ROOT when window.WEBOS_ROOT is not set', async () => {
      // Arrange — ensure no window.WEBOS_ROOT
      const webosWindow = getWindowWithWebosRoot();
      if (webosWindow) {
        delete webosWindow.WEBOS_ROOT;
      }
      process.env.WEBOS_ROOT = '/env/webos/root';
      vi.resetModules();
      const { getMaisRoot } = await import('../MaisPathService');

      // Act
      const root = getMaisRoot();

      // Assert
      expect(root).toBe('/env/webos/root');
    });

    it('should fall back to process.cwd() when no env vars set', async () => {
      // Arrange
      const webosWindow = getWindowWithWebosRoot();
      if (webosWindow) {
        delete webosWindow.WEBOS_ROOT;
      }
      delete process.env.WEBOS_ROOT;
      vi.resetModules();
      const { getMaisRoot } = await import('../MaisPathService');

      // Act
      const root = getMaisRoot();

      // Assert — should be a non-empty string (process.cwd())
      expect(typeof root).toBe('string');
      expect(root.length).toBeGreaterThan(0);
      expect(root).not.toBe('.');
    });
  });

  // -------------------------------------------------------------------------
  // resolvePath
  // -------------------------------------------------------------------------

  describe('resolvePath()', () => {
    it('should join base root with relative path', async () => {
      // Arrange
      const webosWindow = getWindowWithWebosRoot();
      if (!webosWindow) {
        throw new Error('Expected window to be available in jsdom');
      }
      webosWindow.WEBOS_ROOT = '/project/root';
      const { resolvePath } = await import('../MaisPathService');

      // Act
      const result = resolvePath('settings.local.json');

      // Assert
      expect(result).toBe('/project/root/settings.local.json');
    });

    it('should strip leading slash from relative path to avoid double slash', async () => {
      // Arrange
      const webosWindow = getWindowWithWebosRoot();
      if (!webosWindow) {
        throw new Error('Expected window to be available in jsdom');
      }
      webosWindow.WEBOS_ROOT = '/project/root';
      const { resolvePath } = await import('../MaisPathService');

      // Act
      const result = resolvePath('/settings.local.json');

      // Assert
      expect(result).toBe('/project/root/settings.local.json');
      expect(result).not.toContain('//');
    });

    it('should handle nested relative paths correctly', async () => {
      // Arrange
      const webosWindow = getWindowWithWebosRoot();
      if (!webosWindow) {
        throw new Error('Expected window to be available in jsdom');
      }
      webosWindow.WEBOS_ROOT = '/app';
      const { resolvePath } = await import('../MaisPathService');

      // Act
      const result = resolvePath('data/user/config.json');

      // Assert
      expect(result).toBe('/app/data/user/config.json');
    });

    it('should use fallback root when no env is set', async () => {
      // Arrange
      const webosWindow = getWindowWithWebosRoot();
      if (webosWindow) {
        delete webosWindow.WEBOS_ROOT;
      }
      delete process.env.WEBOS_ROOT;
      vi.resetModules();
      const { resolvePath } = await import('../MaisPathService');

      // Act
      const result = resolvePath('file.txt');

      // Assert
      expect(result).toContain('file.txt');
      expect(result).toMatch(/[/\\]file\.txt$/);
    });
  });
});
