/**
 * PanelRegistry - Lazy panel import definitions
 * Hexagonal architecture - domain layer (panel loader factory)
 */

import type { PanelLoader } from './types';

/**
 * Panel loader registry
 * Maps panel IDs to their dynamic import functions
 * Each import() creates a separate Vite chunk
 */
export const PANEL_LOADERS: Record<string, PanelLoader> = {
  // Overview tab
  'overview-observatory': () => import('../../components/AgentObservatory.svelte'),

  // Memory tab
  'memory-explorer': () => import('../../components/MemoryExplorer.svelte'),
  'memory-cascade': () => import('../../components/CascadeTree.svelte'),
  'memory-economics': () => import('../../components/UsageEconomics.svelte'),

  // Agents tab
  'agents-roster': () => import('../../components/AgentRoster.svelte'),
  'agents-insights': () => import('../../components/AgentInsightsPanel.svelte'),
  'agents-activity': () => import('../../components/ActivityTriPanel.svelte'),

  // Plans tab
  'plans-analytics': () => import('../../components/PlanAnalytics.svelte'),

  // Intelligence tab
  'intel-engine': () => import('../../components/IntelligenceEngine.svelte'),
  'intel-remediation': () => import('../../components/RemediationCoPilot.svelte'),
  'intel-session': () => import('../../components/SessionIntelligence.svelte'),
  'intel-report': () => import('../../components/ReportGenerator.svelte'),

  // Quality tab
  'quality-cleancode': () => import('../../components/CleanCodePanel.svelte'),
  'quality-benchmark': () => import('../../components/AgentBenchmarkPanel.svelte'),
  'quality-studio': () => import('../../components/AgentStudioPanel.svelte'),

  // Tools tab
  'tools-terminal': () => import('../../components/TerminalOverlay.svelte'),
  'tools-telegram': () => import('../../components/TelegramPanel.svelte'),
  'tools-alerts': () => import('../../components/AlertThresholds.svelte'),

  // GitHub tab
  'github-panel': () => import('../../components/GithubPanel.svelte'),
} as const;

/**
 * Get panel IDs for a specific tab
 * @param activePanel - The active panel ID
 * @returns Array of panel IDs to load for that tab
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
