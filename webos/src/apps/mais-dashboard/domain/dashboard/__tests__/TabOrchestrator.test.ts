/**
 * Unit tests for TabOrchestrator.ts
 * Tests: getPanelLayoutClass, isValidPanelId, getDefaultPanelId, restoreSavedPanel, saveActivePanel
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getPanelLayoutClass,
  isValidPanelId,
  getDefaultPanelId,
  restoreSavedPanel,
  saveActivePanel,
} from '../TabOrchestrator';
import type { PanelId } from '../types';

describe('TabOrchestrator', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  // ============================================================================
  // getPanelLayoutClass Tests
  // ============================================================================
  describe('getPanelLayoutClass', () => {
    it('should return correct layout class for overview panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('overview');

      // Assert
      expect(result).toBe('panel-overview');
    });

    it('should return correct layout class for memory panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('memory');

      // Assert
      expect(result).toBe('panel-stack');
    });

    it('should return correct layout class for agents panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('agents');

      // Assert
      expect(result).toBe('panel-stack');
    });

    it('should return correct layout class for plans panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('plans');

      // Assert
      expect(result).toBe('panel-plans');
    });

    it('should return correct layout class for intelligence panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('intelligence');

      // Assert
      expect(result).toBe('panel-intel');
    });

    it('should return correct layout class for quality panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('quality');

      // Assert
      expect(result).toBe('panel-quality');
    });

    it('should return correct layout class for tools panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('tools');

      // Assert
      expect(result).toBe('panel-tools');
    });

    it('should return correct layout class for github panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('github');

      // Assert
      expect(result).toBe('panel-github');
    });

    it('should return default layout class for invalid panel ID', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('invalid-panel' as unknown as PanelId);

      // Assert
      expect(result).toBe('panel-overview');
    });

    it('should return default layout class for empty string', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('' as unknown as PanelId);

      // Assert
      expect(result).toBe('panel-overview');
    });

    it('should return default layout class for undefined', () => {
      // Arrange & Act
      const result = getPanelLayoutClass(undefined as unknown as PanelId);

      // Assert
      expect(result).toBe('panel-overview');
    });
  });

  // ============================================================================
  // isValidPanelId Tests
  // ============================================================================
  describe('isValidPanelId', () => {
    it('should return true for overview panel', () => {
      // Arrange & Act
      const result = isValidPanelId('overview');

      // Assert
      expect(result).toBe(true);
    });

    it('should return true for all valid panel IDs', () => {
      // Arrange
      const validPanels = ['overview', 'memory', 'agents', 'plans', 'intelligence', 'quality', 'tools', 'github'];

      // Act & Assert
      validPanels.forEach((panel) => {
        expect(isValidPanelId(panel)).toBe(true);
      });
    });

    it('should return false for invalid panel ID', () => {
      // Arrange & Act
      const result = isValidPanelId('invalid-panel');

      // Assert
      expect(result).toBe(false);
    });

    it('should return false for empty string', () => {
      // Arrange & Act
      const result = isValidPanelId('');

      // Assert
      expect(result).toBe(false);
    });

    it('should return false for undefined', () => {
      // Arrange & Act
      const result = isValidPanelId(undefined as unknown as string);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false for null', () => {
      // Arrange & Act
      const result = isValidPanelId(null as unknown as string);

      // Assert
      expect(result).toBe(false);
    });

    it('should be case-sensitive', () => {
      // Arrange & Act
      const result = isValidPanelId('Overview');

      // Assert
      expect(result).toBe(false);
    });

    it('should reject panel ID with trailing spaces', () => {
      // Arrange & Act
      const result = isValidPanelId('overview ');

      // Assert
      expect(result).toBe(false);
    });

    it('should reject panel ID with leading spaces', () => {
      // Arrange & Act
      const result = isValidPanelId(' overview');

      // Assert
      expect(result).toBe(false);
    });
  });

  // ============================================================================
  // getDefaultPanelId Tests
  // ============================================================================
  describe('getDefaultPanelId', () => {
    it('should return overview as default panel', () => {
      // Arrange & Act
      const result = getDefaultPanelId();

      // Assert
      expect(result).toBe('overview');
    });

    it('should always return the same default panel', () => {
      // Arrange & Act
      const result1 = getDefaultPanelId();
      const result2 = getDefaultPanelId();

      // Assert
      expect(result1).toBe(result2);
      expect(result1).toBe('overview');
    });
  });

  // ============================================================================
  // restoreSavedPanel Tests
  // ============================================================================
  describe('restoreSavedPanel', () => {
    it('should return default panel when localStorage is empty', () => {
      // Arrange
      localStorage.clear();

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('overview');
    });

    it('should restore valid panel ID from localStorage', () => {
      // Arrange
      localStorage.setItem('mais-dashboard-panel', 'memory');

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('memory');
    });

    it('should restore agents panel from localStorage', () => {
      // Arrange
      localStorage.setItem('mais-dashboard-panel', 'agents');

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('agents');
    });

    it('should restore plans panel from localStorage', () => {
      // Arrange
      localStorage.setItem('mais-dashboard-panel', 'plans');

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('plans');
    });

    it('should restore intelligence panel from localStorage', () => {
      // Arrange
      localStorage.setItem('mais-dashboard-panel', 'intelligence');

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('intelligence');
    });

    it('should restore quality panel from localStorage', () => {
      // Arrange
      localStorage.setItem('mais-dashboard-panel', 'quality');

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('quality');
    });

    it('should restore tools panel from localStorage', () => {
      // Arrange
      localStorage.setItem('mais-dashboard-panel', 'tools');

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('tools');
    });

    it('should restore github panel from localStorage', () => {
      // Arrange
      localStorage.setItem('mais-dashboard-panel', 'github');

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('github');
    });

    it('should return default panel when saved ID is invalid', () => {
      // Arrange
      localStorage.setItem('mais-dashboard-panel', 'invalid-panel');

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('overview');
    });

    it('should return default panel when saved value is empty string', () => {
      // Arrange
      localStorage.setItem('mais-dashboard-panel', '');

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('overview');
    });

    it('should return default panel when localStorage throws (unavailable)', () => {
      // Arrange
      const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage unavailable');
      });

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('overview');
      getItemSpy.mockRestore();
    });

    it('should handle localStorage returning null', () => {
      // Arrange
      localStorage.clear();

      // Act
      const result = restoreSavedPanel();

      // Assert
      expect(result).toBe('overview');
    });
  });

  // ============================================================================
  // saveActivePanel Tests
  // ============================================================================
  describe('saveActivePanel', () => {
    it('should save overview panel to localStorage', () => {
      // Arrange
      localStorage.clear();

      // Act
      saveActivePanel('overview');

      // Assert
      expect(localStorage.getItem('mais-dashboard-panel')).toBe('overview');
    });

    it('should save memory panel to localStorage', () => {
      // Arrange
      localStorage.clear();

      // Act
      saveActivePanel('memory');

      // Assert
      expect(localStorage.getItem('mais-dashboard-panel')).toBe('memory');
    });

    it('should save agents panel to localStorage', () => {
      // Arrange
      localStorage.clear();

      // Act
      saveActivePanel('agents');

      // Assert
      expect(localStorage.getItem('mais-dashboard-panel')).toBe('agents');
    });

    it('should save plans panel to localStorage', () => {
      // Arrange
      localStorage.clear();

      // Act
      saveActivePanel('plans');

      // Assert
      expect(localStorage.getItem('mais-dashboard-panel')).toBe('plans');
    });

    it('should overwrite previously saved panel', () => {
      // Arrange
      localStorage.setItem('mais-dashboard-panel', 'memory');

      // Act
      saveActivePanel('agents');

      // Assert
      expect(localStorage.getItem('mais-dashboard-panel')).toBe('agents');
    });

    it('should handle multiple consecutive saves', () => {
      // Arrange
      localStorage.clear();

      // Act
      saveActivePanel('overview');
      saveActivePanel('memory');
      saveActivePanel('agents');

      // Assert
      expect(localStorage.getItem('mais-dashboard-panel')).toBe('agents');
    });

    it('should silently fail when localStorage is unavailable', () => {
      // Arrange
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Storage unavailable');
      });

      // Act & Assert - should not throw
      expect(() => {
        saveActivePanel('memory');
      }).not.toThrow();

      setItemSpy.mockRestore();
    });

    it('should persist all valid panel IDs', () => {
      // Arrange
      const validPanels: Array<'overview' | 'memory' | 'agents' | 'plans' | 'intelligence' | 'quality' | 'tools' | 'github'> = [
        'overview',
        'memory',
        'agents',
        'plans',
        'intelligence',
        'quality',
        'tools',
        'github',
      ];

      // Act & Assert
      validPanels.forEach((panel) => {
        localStorage.clear();
        saveActivePanel(panel);
        expect(localStorage.getItem('mais-dashboard-panel')).toBe(panel);
      });
    });
  });

  // ============================================================================
  // Integration: saveActivePanel + restoreSavedPanel
  // ============================================================================
  describe('saveActivePanel + restoreSavedPanel integration', () => {
    it('should save and restore memory panel roundtrip', () => {
      // Arrange
      localStorage.clear();

      // Act
      saveActivePanel('memory');
      const restored = restoreSavedPanel();

      // Assert
      expect(restored).toBe('memory');
    });

    it('should save and restore agents panel roundtrip', () => {
      // Arrange
      localStorage.clear();

      // Act
      saveActivePanel('agents');
      const restored = restoreSavedPanel();

      // Assert
      expect(restored).toBe('agents');
    });

    it('should save and restore intelligence panel roundtrip', () => {
      // Arrange
      localStorage.clear();

      // Act
      saveActivePanel('intelligence');
      const restored = restoreSavedPanel();

      // Assert
      expect(restored).toBe('intelligence');
    });

    it('should maintain state through multiple save/restore cycles', () => {
      // Arrange
      localStorage.clear();

      // Act & Assert
      saveActivePanel('memory');
      expect(restoreSavedPanel()).toBe('memory');

      saveActivePanel('agents');
      expect(restoreSavedPanel()).toBe('agents');

      saveActivePanel('plans');
      expect(restoreSavedPanel()).toBe('plans');
    });
  });
});
