/**
 * MaisPathService.test.ts
 * Unit tests for getMaisRoot() and resolvePath() portable path resolution.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('MaisPathService', () => {
  beforeEach(() => {
    vi.resetModules();
    // Clean up window.WEBOS_ROOT if set
    if (typeof window !== 'undefined') {
      delete (window as any).WEBOS_ROOT;
    }
    // Clean up process.env
    delete process.env.WEBOS_ROOT;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as any).WEBOS_ROOT;
    delete process.env.WEBOS_ROOT;
  });

  // -------------------------------------------------------------------------
  // getMaisRoot
  // -------------------------------------------------------------------------

  describe('getMaisRoot()', () => {
    it('should return window.WEBOS_ROOT when set on window object', async () => {
      // Arrange
      (window as any).WEBOS_ROOT = '/custom/webos/root';
      const { getMaisRoot } = await import('../MaisPathService');

      // Act
      const root = getMaisRoot();

      // Assert
      expect(root).toBe('/custom/webos/root');
    });

    it('should return process.env.WEBOS_ROOT when window.WEBOS_ROOT is not set', async () => {
      // Arrange — ensure no window.WEBOS_ROOT
      delete (window as any).WEBOS_ROOT;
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
      delete (window as any).WEBOS_ROOT;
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
      (window as any).WEBOS_ROOT = '/project/root';
      const { resolvePath } = await import('../MaisPathService');

      // Act
      const result = resolvePath('settings.local.json');

      // Assert
      expect(result).toBe('/project/root/settings.local.json');
    });

    it('should strip leading slash from relative path to avoid double slash', async () => {
      // Arrange
      (window as any).WEBOS_ROOT = '/project/root';
      const { resolvePath } = await import('../MaisPathService');

      // Act
      const result = resolvePath('/settings.local.json');

      // Assert
      expect(result).toBe('/project/root/settings.local.json');
      expect(result).not.toContain('//');
    });

    it('should handle nested relative paths correctly', async () => {
      // Arrange
      (window as any).WEBOS_ROOT = '/app';
      const { resolvePath } = await import('../MaisPathService');

      // Act
      const result = resolvePath('data/user/config.json');

      // Assert
      expect(result).toBe('/app/data/user/config.json');
    });

    it('should use fallback root when no env is set', async () => {
      // Arrange
      delete (window as any).WEBOS_ROOT;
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
