import { describe, it, expect } from 'vitest';
import { PANEL_LOADERS, getPanelIdsForTab } from '../PanelRegistry';

describe('PanelRegistry', () => {
  describe('PANEL_LOADERS', () => {
    it('should export PANEL_LOADERS object', () => {
      // Arrange & Act & Assert
      expect(PANEL_LOADERS).toBeDefined();
      expect(typeof PANEL_LOADERS).toBe('object');
    });

    it('should have overview-observatory panel', () => {
      // Arrange & Act & Assert
      expect(PANEL_LOADERS['overview-observatory']).toBeDefined();
      expect(typeof PANEL_LOADERS['overview-observatory']).toBe('function');
    });

    it('should have all memory tab panels registered', () => {
      // Arrange & Act & Assert
      expect(PANEL_LOADERS['memory-explorer']).toBeDefined();
      expect(PANEL_LOADERS['memory-cascade']).toBeDefined();
      expect(PANEL_LOADERS['memory-economics']).toBeDefined();
    });

    it('should have all agents tab panels registered', () => {
      // Arrange & Act & Assert
      expect(PANEL_LOADERS['agents-roster']).toBeDefined();
      expect(PANEL_LOADERS['agents-insights']).toBeDefined();
      expect(PANEL_LOADERS['agents-activity']).toBeDefined();
    });

    it('should have plans-analytics panel', () => {
      // Arrange & Act & Assert
      expect(PANEL_LOADERS['plans-analytics']).toBeDefined();
    });

    it('should have all intelligence tab panels registered', () => {
      // Arrange & Act & Assert
      expect(PANEL_LOADERS['intel-engine']).toBeDefined();
      expect(PANEL_LOADERS['intel-remediation']).toBeDefined();
      expect(PANEL_LOADERS['intel-session']).toBeDefined();
      expect(PANEL_LOADERS['intel-report']).toBeDefined();
    });

    it('should have all quality tab panels registered', () => {
      // Arrange & Act & Assert
      expect(PANEL_LOADERS['quality-cleancode']).toBeDefined();
      expect(PANEL_LOADERS['quality-benchmark']).toBeDefined();
      expect(PANEL_LOADERS['quality-studio']).toBeDefined();
    });

    it('should have all tools tab panels registered', () => {
      // Arrange & Act & Assert
      expect(PANEL_LOADERS['tools-terminal']).toBeDefined();
      expect(PANEL_LOADERS['tools-telegram']).toBeDefined();
      expect(PANEL_LOADERS['tools-alerts']).toBeDefined();
    });

    it('should have github-panel registered', () => {
      // Arrange & Act & Assert
      expect(PANEL_LOADERS['github-panel']).toBeDefined();
    });

    it('should have at least 16 panels registered', () => {
      // Arrange & Act
      const panelCount = Object.keys(PANEL_LOADERS).length;

      // Assert
      expect(panelCount).toBeGreaterThanOrEqual(16);
    });

    it('should return functions for all loaders', () => {
      // Arrange & Act & Assert
      Object.values(PANEL_LOADERS).forEach((loader) => {
        expect(typeof loader).toBe('function');
      });
    });

    it('should have consistent naming convention (kebab-case)', () => {
      // Arrange & Act
      const panelIds = Object.keys(PANEL_LOADERS);

      // Assert
      panelIds.forEach((id) => {
        expect(id).toMatch(/^[a-z]+-[a-z]+(-[a-z]+)?$/);
      });
    });
  });

  describe('getPanelIdsForTab', () => {
    it('should return overview panel IDs for overview tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('overview');

      // Assert
      expect(result).toEqual(['overview-observatory']);
    });

    it('should return all memory panels for memory tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('memory');

      // Assert
      expect(result).toEqual(['memory-explorer', 'memory-cascade', 'memory-economics']);
    });

    it('should return all agents panels for agents tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('agents');

      // Assert
      expect(result).toEqual(['agents-roster', 'agents-insights', 'agents-activity']);
    });

    it('should return plans panel for plans tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('plans');

      // Assert
      expect(result).toEqual(['plans-analytics']);
    });

    it('should return all intelligence panels for intelligence tab', () => {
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

    it('should return all quality panels for quality tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('quality');

      // Assert
      expect(result).toEqual(['quality-cleancode', 'quality-benchmark', 'quality-studio']);
    });

    it('should return all tools panels for tools tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('tools');

      // Assert
      expect(result).toEqual(['tools-terminal', 'tools-telegram', 'tools-alerts']);
    });

    it('should return github panel for github tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('github');

      // Assert
      expect(result).toEqual(['github-panel']);
    });

    it('should return empty array for unknown tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('unknown-tab');

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array for undefined tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab(undefined as any);

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array for null tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab(null as any);

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array for empty string tab', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('');

      // Assert
      expect(result).toEqual([]);
    });

    it('should be case-sensitive for tab names', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('Overview');

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle tabs with extra whitespace', () => {
      // Arrange & Act
      const result = getPanelIdsForTab(' overview ');

      // Assert
      expect(result).toEqual([]);
    });

    it('should return correct order for memory tab panels', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('memory');

      // Assert
      expect(result[0]).toBe('memory-explorer');
      expect(result[1]).toBe('memory-cascade');
      expect(result[2]).toBe('memory-economics');
    });

    it('should return correct order for agents tab panels', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('agents');

      // Assert
      expect(result[0]).toBe('agents-roster');
      expect(result[1]).toBe('agents-insights');
      expect(result[2]).toBe('agents-activity');
    });

    it('should return correct order for intelligence tab panels', () => {
      // Arrange & Act
      const result = getPanelIdsForTab('intelligence');

      // Assert
      expect(result[0]).toBe('intel-engine');
      expect(result[1]).toBe('intel-remediation');
      expect(result[2]).toBe('intel-session');
      expect(result[3]).toBe('intel-report');
    });

    it('should have consistent panel counts across calls', () => {
      // Arrange & Act
      const result1 = getPanelIdsForTab('memory');
      const result2 = getPanelIdsForTab('memory');

      // Assert
      expect(result1).toEqual(result2);
    });

    it('should not mutate the returned arrays between calls', () => {
      // Arrange & Act
      const result1 = getPanelIdsForTab('memory');
      const result2 = getPanelIdsForTab('memory');

      // Assert
      expect(result1).not.toBe(result2);
      expect(result1).toEqual(result2);
    });
  });

  describe('Panel registration consistency', () => {
    it('should have all panel loaders referenced in getPanelIdsForTab', () => {
      // Arrange
      const allTabs = ['overview', 'memory', 'agents', 'plans', 'intelligence', 'quality', 'tools', 'github'];
      const loaderIds = Object.keys(PANEL_LOADERS);

      // Act
      const referencedPanels = new Set<string>();
      allTabs.forEach((tab) => {
        const panelIds = getPanelIdsForTab(tab);
        panelIds.forEach((id) => referencedPanels.add(id));
      });

      // Assert
      loaderIds.forEach((loaderId) => {
        expect(referencedPanels).toContain(loaderId);
      });
    });

    it('should not have duplicate panel IDs in single tab', () => {
      // Arrange
      const allTabs = ['overview', 'memory', 'agents', 'plans', 'intelligence', 'quality', 'tools', 'github'];

      // Act & Assert
      allTabs.forEach((tab) => {
        const panelIds = getPanelIdsForTab(tab);
        const uniqueIds = new Set(panelIds);
        expect(panelIds.length).toBe(uniqueIds.size);
      });
    });

    it('should not share panels between different tabs', () => {
      // Arrange
      const allTabs = ['overview', 'memory', 'agents', 'plans', 'intelligence', 'quality', 'tools', 'github'];
      const panelsByTab: Record<string, Set<string>> = {};

      // Act
      allTabs.forEach((tab) => {
        panelsByTab[tab] = new Set(getPanelIdsForTab(tab));
      });

      // Assert
      const allTabList = Object.values(allTabs);
      for (let i = 0; i < allTabList.length; i++) {
        for (let j = i + 1; j < allTabList.length; j++) {
          const tab1 = allTabList[i];
          const tab2 = allTabList[j];
          const intersection = [...panelsByTab[tab1]].filter((id) => panelsByTab[tab2].has(id));
          expect(intersection).toEqual([]);
        }
      }
    });
  });
});
