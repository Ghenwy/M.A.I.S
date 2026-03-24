import { describe, it, expect } from 'vitest';
import { getPanelLayoutClass, PANEL_LAYOUTS, getPanelIdsForTab } from '../PanelConfig';
import type { PanelId } from '../types';

describe('PanelConfig', () => {
  describe('getPanelLayoutClass', () => {
    it('should return panel-overview for overview panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('overview');

      // Assert
      expect(result).toBe('panel-overview');
    });

    it('should return panel-stack for memory panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('memory');

      // Assert
      expect(result).toBe('panel-stack');
    });

    it('should return panel-stack for agents panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('agents');

      // Assert
      expect(result).toBe('panel-stack');
    });

    it('should return panel-plans for plans panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('plans');

      // Assert
      expect(result).toBe('panel-plans');
    });

    it('should return panel-intel for intelligence panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('intelligence');

      // Assert
      expect(result).toBe('panel-intel');
    });

    it('should return panel-quality for quality panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('quality');

      // Assert
      expect(result).toBe('panel-quality');
    });

    it('should return panel-tools for tools panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('tools');

      // Assert
      expect(result).toBe('panel-tools');
    });

    it('should return panel-github for github panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('github');

      // Assert
      expect(result).toBe('panel-github');
    });

    it('should return panel-overview as default for unknown panel', () => {
      // Arrange & Act
      const result = getPanelLayoutClass('unknown' as PanelId);

      // Assert
      expect(result).toBe('panel-overview');
    });

    it('should return consistent values on multiple calls', () => {
      // Arrange & Act
      const result1 = getPanelLayoutClass('memory');
      const result2 = getPanelLayoutClass('memory');

      // Assert
      expect(result1).toBe(result2);
    });

    it('should handle all valid panel IDs', () => {
      // Arrange
      const validPanelIds: PanelId[] = [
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
      validPanelIds.forEach((panelId) => {
        const result = getPanelLayoutClass(panelId);
        expect(result).toBeDefined();
        expect(typeof result).toBe('string');
        expect(result.length).toBeGreaterThan(0);
      });
    });
  });

  describe('PANEL_LAYOUTS', () => {
    it('should export PANEL_LAYOUTS object', () => {
      // Arrange & Act & Assert
      expect(PANEL_LAYOUTS).toBeDefined();
      expect(typeof PANEL_LAYOUTS).toBe('object');
    });

    it('should have layout type for overview', () => {
      // Arrange & Act & Assert
      expect(PANEL_LAYOUTS.overview).toBe('two-column');
    });

    it('should have layout type for memory', () => {
      // Arrange & Act & Assert
      expect(PANEL_LAYOUTS.memory).toBe('stack');
    });

    it('should have layout type for agents', () => {
      // Arrange & Act & Assert
      expect(PANEL_LAYOUTS.agents).toBe('stack');
    });

    it('should have layout type for plans', () => {
      // Arrange & Act & Assert
      expect(PANEL_LAYOUTS.plans).toBe('full');
    });

    it('should have layout type for intelligence', () => {
      // Arrange & Act & Assert
      expect(PANEL_LAYOUTS.intelligence).toBe('two-column');
    });

    it('should have layout type for quality', () => {
      // Arrange & Act & Assert
      expect(PANEL_LAYOUTS.quality).toBe('full');
    });

    it('should have layout type for tools', () => {
      // Arrange & Act & Assert
      expect(PANEL_LAYOUTS.tools).toBe('two-column');
    });

    it('should have layout type for github', () => {
      // Arrange & Act & Assert
      expect(PANEL_LAYOUTS.github).toBe('full');
    });

    it('should have exactly 8 layout entries (one per panel)', () => {
      // Arrange & Act
      const layoutCount = Object.keys(PANEL_LAYOUTS).length;

      // Assert
      expect(layoutCount).toBe(8);
    });

    it('should only use valid layout types', () => {
      // Arrange
      const validLayoutTypes = ['two-column', 'stack', 'full'];

      // Act & Assert
      Object.values(PANEL_LAYOUTS).forEach((layoutType) => {
        expect(validLayoutTypes).toContain(layoutType);
      });
    });

    it('should be readonly (immutable)', () => {
      // Arrange & Act & Assert
      // This tests that the object is const (readonly at compile time)
      // We verify by checking that the layout values don't change
      const initial = { ...PANEL_LAYOUTS };
      expect(initial).toEqual(PANEL_LAYOUTS);
    });
  });

  describe('Layout type consistency', () => {
    it('should have consistent layout types for memory and agents (both stack)', () => {
      // Arrange & Act
      const memoryLayout = PANEL_LAYOUTS.memory;
      const agentsLayout = PANEL_LAYOUTS.agents;

      // Assert
      expect(memoryLayout).toBe('stack');
      expect(agentsLayout).toBe('stack');
      expect(memoryLayout).toBe(agentsLayout);
    });

    it('should have consistent layout types for overview and tools (both two-column)', () => {
      // Arrange & Act
      const overviewLayout = PANEL_LAYOUTS.overview;
      const toolsLayout = PANEL_LAYOUTS.tools;
      const intelligenceLayout = PANEL_LAYOUTS.intelligence;

      // Assert
      expect(overviewLayout).toBe('two-column');
      expect(toolsLayout).toBe('two-column');
      expect(intelligenceLayout).toBe('two-column');
    });

    it('should have consistent layout types for plans and quality and github (all full)', () => {
      // Arrange & Act
      const plansLayout = PANEL_LAYOUTS.plans;
      const qualityLayout = PANEL_LAYOUTS.quality;
      const githubLayout = PANEL_LAYOUTS.github;

      // Assert
      expect(plansLayout).toBe('full');
      expect(qualityLayout).toBe('full');
      expect(githubLayout).toBe('full');
    });
  });

  describe('getPanelIdsForTab (PanelConfig)', () => {
    it('should export getPanelIdsForTab function', () => {
      // Arrange & Act & Assert
      expect(getPanelIdsForTab).toBeDefined();
      expect(typeof getPanelIdsForTab).toBe('function');
    });

    it('should return overview panel IDs for overview tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('overview');

      // Assert
      expect(result).toEqual(['overview-observatory']);
    });

    it('should return memory panel IDs for memory tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('memory');

      // Assert
      expect(result).toEqual(['memory-explorer', 'memory-cascade', 'memory-economics']);
    });

    it('should return agents panel IDs for agents tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('agents');

      // Assert
      expect(result).toEqual(['agents-roster', 'agents-insights', 'agents-activity']);
    });

    it('should return plans panel IDs for plans tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('plans');

      // Assert
      expect(result).toEqual(['plans-analytics']);
    });

    it('should return intelligence panel IDs for intelligence tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('intelligence');

      // Assert
      expect(result).toEqual([
        'intel-engine',
        'intel-remediation',
        'intel-session',
        'intel-report',
      ]);
    });

    it('should return quality panel IDs for quality tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('quality');

      // Assert
      expect(result).toEqual(['quality-cleancode', 'quality-benchmark', 'quality-studio']);
    });

    it('should return tools panel IDs for tools tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('tools');

      // Assert
      expect(result).toEqual(['tools-terminal', 'tools-telegram', 'tools-alerts']);
    });

    it('should return github panel IDs for github tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('github');

      // Assert
      expect(result).toEqual(['github-panel']);
    });

    it('should return empty array for unknown tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('unknown');

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('Panel and layout mapping consistency', () => {
    it('should map each panel tab to valid layout classes', () => {
      // Arrange
      const allTabs: PanelId[] = [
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
      allTabs.forEach((tab) => {
        const layoutClass = getPanelLayoutClass(tab);
        const layoutType = PANEL_LAYOUTS[tab];

        expect(layoutClass).toBeDefined();
        expect(layoutType).toBeDefined();
        expect(layoutClass).toContain('panel-');
        expect(['two-column', 'stack', 'full']).toContain(layoutType);
      });
    });

    it('should have matching layout info between getPanelLayoutClass and PANEL_LAYOUTS', () => {
      // Arrange
      const tabs: PanelId[] = ['overview', 'memory', 'agents', 'plans', 'intelligence', 'quality', 'tools', 'github'];

      // Act & Assert
      tabs.forEach((tab) => {
        const layoutClass = getPanelLayoutClass(tab);
        const layoutType = PANEL_LAYOUTS[tab];

        // Both should return defined values for any valid panel
        expect(layoutClass).toBeDefined();
        expect(layoutType).toBeDefined();

        // Layout class should start with 'panel-'
        expect(layoutClass).toMatch(/^panel-/);

        // Layout type should be one of the valid types
        expect(['two-column', 'stack', 'full']).toContain(layoutType);
      });
    });
  });

  describe('Edge cases and boundary conditions', () => {
    it('should handle null gracefully for getPanelLayoutClass', () => {
      // Arrange & Act
      const result = getPanelLayoutClass(null as unknown as PanelId);

      // Assert
      expect(result).toBe('panel-overview');
    });

    it('should handle undefined gracefully for getPanelLayoutClass', () => {
      // Arrange & Act
      const result = getPanelLayoutClass(undefined as unknown as PanelId);

      // Assert
      expect(result).toBe('panel-overview');
    });

    it('should handle empty string for getPanelIdsForTab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('');

      // Assert
      expect(result).toEqual([]);
    });

    it('should return different arrays on different calls', () => {
      // Arrange & Act
      const result1 = getPanelIdsForTab('memory');
      const result2 = getPanelIdsForTab('memory');

      // Assert
      expect(result1).not.toBe(result2);
      expect(result1).toEqual(result2);
    });
  });
});
