/**
 * ThemeService.test.ts
 * Unit tests for applyGlobalTheme DOM manipulation, bus emission, and persistence.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('ThemeService', () => {
  beforeEach(() => {
    vi.resetModules();
    // Clean up DOM
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Helper: create mocked module context
  async function loadWithMocks() {
    const busEmitMock = vi.fn();
    const settingsSetMock = vi.fn().mockResolvedValue(undefined);

    vi.doMock('../../ipc/EventBus', () => ({
      bus: { emit: busEmitMock, on: vi.fn() },
    }));
    vi.doMock('../SettingsService', () => ({
      SettingsService: { set: settingsSetMock },
    }));

    const { applyGlobalTheme } = await import('../ThemeService');
    return { applyGlobalTheme, busEmitMock, settingsSetMock };
  }

  // -------------------------------------------------------------------------

  describe('applyGlobalTheme("dark")', () => {
    it('should add dark class to document.documentElement', async () => {
      // Arrange
      const { applyGlobalTheme } = await loadWithMocks();

      // Act
      applyGlobalTheme('dark');

      // Assert — 'dark' is the canonical class matching tokens.css selectors (:root.dark)
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });

    it('should set data-theme attribute to dark', async () => {
      // Arrange
      const { applyGlobalTheme } = await loadWithMocks();

      // Act
      applyGlobalTheme('dark');

      // Assert
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });

    it('should emit theme:change event via bus with mode=dark', async () => {
      // Arrange
      const { applyGlobalTheme, busEmitMock } = await loadWithMocks();

      // Act
      applyGlobalTheme('dark');

      // Assert
      expect(busEmitMock).toHaveBeenCalledWith('theme:change', { mode: 'dark' });
    });

    it('should persist dark theme via SettingsService.set', async () => {
      // Arrange
      const { applyGlobalTheme, settingsSetMock } = await loadWithMocks();

      // Act
      applyGlobalTheme('dark');

      // Assert
      expect(settingsSetMock).toHaveBeenCalledWith('theme', 'dark');
    });
  });

  describe('applyGlobalTheme("light")', () => {
    it('should remove dark class when switching to light', async () => {
      // Arrange
      const { applyGlobalTheme } = await loadWithMocks();
      document.documentElement.classList.add('dark');

      // Act
      applyGlobalTheme('light');

      // Assert — 'dark' class is toggled off; no 'theme-light' class is added
      expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    it('should set data-theme attribute to light', async () => {
      // Arrange
      const { applyGlobalTheme } = await loadWithMocks();

      // Act
      applyGlobalTheme('light');

      // Assert
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    });
  });

  describe('idempotency', () => {
    it('should not throw when applying the same theme twice', async () => {
      // Arrange
      const { applyGlobalTheme } = await loadWithMocks();

      // Act + Assert
      expect(() => {
        applyGlobalTheme('dark');
        applyGlobalTheme('dark');
      }).not.toThrow();
    });
  });
});
