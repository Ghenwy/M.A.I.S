/**
 * PanelConfig - Panel layout configuration per tab
 * Hexagonal architecture - domain layer (pure configuration)
 */

import type { PanelId } from './types';

/**
 * Get layout configuration for a panel
 * @returns CSS class name for layout
 */
export function getPanelLayoutClass(panelId: PanelId): string {
  const layoutMap: Record<PanelId, string> = {
    'overview': 'panel-overview',
    'memory': 'panel-stack',
    'agents': 'panel-stack',
    'plans': 'panel-plans',
    'intelligence': 'panel-intel',
    'quality': 'panel-quality',
    'tools': 'panel-tools',
    'github': 'panel-github',
  };
  return layoutMap[panelId] || 'panel-overview';
}

/**
 * Panel layout type definitions
 * Maps each panel to its grid structure
 */
export const PANEL_LAYOUTS = {
  overview: 'two-column',
  memory: 'stack',
  agents: 'stack',
  plans: 'full',
  intelligence: 'two-column',
  quality: 'full',
  tools: 'two-column',
  github: 'full',
} as const;

/**
 * Get panel IDs that belong to a specific tab
 */
export function getPanelIdsForTab(activePanel: string): string[] {
  const tabPanels: Record<string, string[]> = {
    'overview': ['overview-observatory'],
    'memory': ['memory-explorer', 'memory-cascade', 'memory-economics'],
    'agents': ['agents-roster', 'agents-insights', 'agents-activity'],
    'plans': ['plans-analytics'],
    'intelligence': ['intel-engine', 'intel-remediation', 'intel-session', 'intel-report'],
    'quality': ['quality-cleancode', 'quality-benchmark', 'quality-studio'],
    'tools': ['tools-terminal', 'tools-telegram', 'tools-alerts'],
    'github': ['github-panel'],
  };
  return tabPanels[activePanel] || [];
}
