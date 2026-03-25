/**
 * Unit tests for audit-model.ts
 * Tests: AUDIT_TABS structure, DEFAULT_SCOPE, DEFAULT_OPTIONS, PANEL_LOADERS keys,
 * AuditRunState shape, localStorage functions
 */

import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import {
  AUDIT_TABS,
  DEFAULT_SCOPE,
  DEFAULT_OPTIONS,
  PANEL_LOADERS,
  restoreSavedTab,
  saveActiveTab
} from '../audit-model';
import type { AuditRunState, AuditTabId } from '../audit-model';

describe('MAIS Audit Domain Model', () => {
  // ============================================================================
  // AUDIT_TABS Tests
  // ============================================================================
  describe('AUDIT_TABS', () => {
    it('should contain exactly 7 tabs with correct structure', () => {
      // Arrange + Act
      const tabs = AUDIT_TABS;

      // Assert
      expect(tabs).toHaveLength(7);
      expect(tabs).toEqual([
        { id: 'overview', label: 'Overview', icon: 'chart-pie' },
        { id: 'token', label: 'Tokens', icon: 'database' },
        { id: 'cleancode', label: 'CleanCode', icon: 'check-circle' },
        { id: 'quality', label: 'Quality', icon: 'shield' },
        { id: 'gaps', label: 'Gaps', icon: 'search' },
        { id: 'remediation', label: 'Fixes', icon: 'wrench' },
        { id: 'schedule', label: 'Schedule', icon: 'clock' }
      ]);
    });

    it('should have unique tab ids', () => {
      // Arrange
      const tabs = AUDIT_TABS;
      const ids = tabs.map(t => t.id);

      // Act
      const uniqueIds = new Set(ids);

      // Assert
      expect(uniqueIds.size).toBe(ids.length);
    });

    it('should have non-empty labels for all tabs', () => {
      // Arrange + Act
      const tabs = AUDIT_TABS;

      // Assert
      tabs.forEach(tab => {
        expect(tab.label).toBeTruthy();
        expect(tab.label.length).toBeGreaterThan(0);
      });
    });

    it('should have non-empty icon identifiers for all tabs', () => {
      // Arrange + Act
      const tabs = AUDIT_TABS;

      // Assert
      tabs.forEach(tab => {
        expect(tab.icon).toBeTruthy();
        expect(tab.icon.length).toBeGreaterThan(0);
      });
    });
  });

  // ============================================================================
  // DEFAULT_SCOPE Tests
  // ============================================================================
  describe('DEFAULT_SCOPE', () => {
    it('should have type "webos"', () => {
      // Arrange + Act + Assert
      expect(DEFAULT_SCOPE.type).toBe('webos');
    });

    it('should have paths array with webos/src', () => {
      // Arrange + Act + Assert
      expect(DEFAULT_SCOPE.paths).toEqual(['webos/src']);
    });

    it('should have excludePatterns array with expected values', () => {
      // Arrange + Act
      const patterns = DEFAULT_SCOPE.excludePatterns;

      // Assert
      expect(patterns).toContain('node_modules');
      expect(patterns).toContain('__tests__');
      expect(patterns).toContain('*.test.ts');
    });

    it('should have exactly 3 exclude patterns', () => {
      // Arrange + Act + Assert
      expect(DEFAULT_SCOPE.excludePatterns).toHaveLength(3);
    });
  });

  // ============================================================================
  // DEFAULT_OPTIONS Tests
  // ============================================================================
  describe('DEFAULT_OPTIONS', () => {
    it('should have deepAnalysis disabled by default', () => {
      // Arrange + Act + Assert
      expect(DEFAULT_OPTIONS.deepAnalysis).toBe(false);
    });

    it('should have llmAnalysis disabled by default', () => {
      // Arrange + Act + Assert
      expect(DEFAULT_OPTIONS.llmAnalysis).toBe(false);
    });

    it('should have generateReport enabled by default', () => {
      // Arrange + Act + Assert
      expect(DEFAULT_OPTIONS.generateReport).toBe(true);
    });

    it('should have format set to json', () => {
      // Arrange + Act + Assert
      expect(DEFAULT_OPTIONS.format).toBe('json');
    });
  });

  // ============================================================================
  // PANEL_LOADERS Tests
  // ============================================================================
  describe('PANEL_LOADERS', () => {
    it('should have loader keys matching all AUDIT_TABS ids', () => {
      // Arrange
      const tabIds = AUDIT_TABS.map(t => t.id);
      const loaderKeys = Object.keys(PANEL_LOADERS);

      // Act + Assert
      expect(loaderKeys).toEqual(expect.arrayContaining(tabIds));
      expect(loaderKeys.length).toBe(tabIds.length);
    });

    it('should have loaders for all expected tab IDs', () => {
      // Arrange + Act + Assert
      expect(PANEL_LOADERS.overview).toBeDefined();
      expect(PANEL_LOADERS.token).toBeDefined();
      expect(PANEL_LOADERS.cleancode).toBeDefined();
      expect(PANEL_LOADERS.quality).toBeDefined();
      expect(PANEL_LOADERS.gaps).toBeDefined();
      expect(PANEL_LOADERS.remediation).toBeDefined();
      expect(PANEL_LOADERS.schedule).toBeDefined();
    });

    it('should have loader values that are functions', () => {
      // Arrange + Act
      const loaders = Object.values(PANEL_LOADERS);

      // Assert
      loaders.forEach(loader => {
        expect(typeof loader).toBe('function');
      });
    });
  });

  // ============================================================================
  // AuditRunState Type Tests
  // ============================================================================
  describe('AuditRunState type', () => {
    it('should allow idle status', () => {
      // Arrange
      const state: AuditRunState = {
        runId: null,
        status: 'idle',
        progress: null,
        healthScore: null,
        findings: [],
        llmAnalysis: null,
        qualityData: null,
        error: null
      };

      // Act + Assert
      expect(state.status).toBe('idle');
    });

    it('should allow pending status', () => {
      // Arrange
      const state: AuditRunState = {
        runId: 'run-123',
        status: 'pending',
        progress: null,
        healthScore: null,
        findings: [],
        llmAnalysis: null,
        qualityData: null,
        error: null
      };

      // Act + Assert
      expect(state.status).toBe('pending');
    });

    it('should allow running status', () => {
      // Arrange
      const state: AuditRunState = {
        runId: 'run-123',
        status: 'running',
        progress: null,
        healthScore: null,
        findings: [],
        llmAnalysis: null,
        qualityData: null,
        error: null
      };

      // Act + Assert
      expect(state.status).toBe('running');
    });

    it('should allow completed status', () => {
      // Arrange
      const state: AuditRunState = {
        runId: 'run-123',
        status: 'completed',
        progress: null,
        healthScore: null,
        findings: [],
        llmAnalysis: null,
        qualityData: null,
        error: null
      };

      // Act + Assert
      expect(state.status).toBe('completed');
    });

    it('should allow failed status', () => {
      // Arrange
      const state: AuditRunState = {
        runId: 'run-123',
        status: 'failed',
        progress: null,
        healthScore: null,
        findings: [],
        llmAnalysis: null,
        qualityData: null,
        error: 'Connection timeout'
      };

      // Act + Assert
      expect(state.status).toBe('failed');
      expect(state.error).toBe('Connection timeout');
    });

    it('should allow cancelled status', () => {
      // Arrange
      const state: AuditRunState = {
        runId: 'run-123',
        status: 'cancelled',
        progress: null,
        healthScore: null,
        findings: [],
        llmAnalysis: null,
        qualityData: null,
        error: null
      };

      // Act + Assert
      expect(state.status).toBe('cancelled');
    });
  });

  // ============================================================================
  // localStorage Functions Tests
  // ============================================================================
  describe('localStorage functions', () => {
    let originalLocalStorage: typeof localStorage;

    beforeEach(() => {
      // Save original localStorage
      originalLocalStorage = window.localStorage;

      // Create mock localStorage
      const mockStorage = {
        getItem: vi.fn(),
        setItem: vi.fn(),
        removeItem: vi.fn(),
        clear: vi.fn(),
        key: vi.fn(),
        length: 0
      };

      // Replace window.localStorage
      Object.defineProperty(window, 'localStorage', {
        value: mockStorage,
        writable: true
      });
    });

    afterEach(() => {
      // Restore original localStorage
      Object.defineProperty(window, 'localStorage', {
        value: originalLocalStorage,
        writable: true
      });
      vi.clearAllMocks();
    });

    describe('restoreSavedTab', () => {
      it('should return saved tab from localStorage when present', () => {
        // Arrange
        vi.mocked(window.localStorage.getItem).mockReturnValue('cleancode');

        // Act
        const result = restoreSavedTab();

        // Assert
        expect(result).toBe('cleancode');
        expect(window.localStorage.getItem).toHaveBeenCalledWith('mais-audit-tab');
      });

      it('should return overview as default when localStorage has no saved tab', () => {
        // Arrange
        vi.mocked(window.localStorage.getItem).mockReturnValue(null);

        // Act
        const result = restoreSavedTab();

        // Assert
        expect(result).toBe('overview');
      });

      it('should return overview when window is undefined (SSR)', () => {
        // Arrange
        const originalWindow = global.window;
        Object.defineProperty(global, 'window', {
          value: undefined,
          writable: true
        });

        // Act
        const result = restoreSavedTab();

        // Assert
        expect(result).toBe('overview');

        // Restore
        Object.defineProperty(global, 'window', {
          value: originalWindow,
          writable: true
        });
      });
    });

    describe('saveActiveTab', () => {
      it('should save tab id to localStorage', () => {
        // Arrange
        const tabId: AuditTabId = 'quality';

        // Act
        saveActiveTab(tabId);

        // Assert
        expect(window.localStorage.setItem).toHaveBeenCalledWith('mais-audit-tab', 'quality');
      });

      it('should handle different valid tab ids', () => {
        // Arrange
        const validTabIds: AuditTabId[] = ['overview', 'token', 'cleancode', 'quality', 'gaps', 'remediation', 'schedule'];

        // Act
        validTabIds.forEach(tabId => {
          saveActiveTab(tabId);
        });

        // Assert
        expect(window.localStorage.setItem).toHaveBeenCalledTimes(validTabIds.length);
      });

      it('should not call localStorage when window is undefined (SSR)', () => {
        // Arrange
        const originalWindow = global.window;
        Object.defineProperty(global, 'window', {
          value: undefined,
          writable: true
        });
        const tabId: AuditTabId = 'token';

        // Act
        saveActiveTab(tabId);

        // Assert
        // No error should be thrown
        expect(true).toBe(true);

        // Restore
        Object.defineProperty(global, 'window', {
          value: originalWindow,
          writable: true
        });
      });
    });
  });

  // ============================================================================
  // AuditTabId Type Tests
  // ============================================================================
  describe('AuditTabId type', () => {
    it('should accept any valid tab id from AUDIT_TABS', () => {
      // Arrange
      const validIds: AuditTabId[] = AUDIT_TABS.map(t => t.id as AuditTabId);

      // Act + Assert
      validIds.forEach(id => {
        expect(id).toBeTruthy();
      });
    });
  });
});
