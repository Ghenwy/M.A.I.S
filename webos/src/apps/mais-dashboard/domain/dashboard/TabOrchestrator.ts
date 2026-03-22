/**
 * TabOrchestrator - Domain logic for tab switching and panel layout
 * Hexagonal architecture - domain layer (pure TypeScript, no framework dependencies)
 */

import type { PanelId } from './types';

/**
 * Layout class mapping for each panel
 * Determines CSS grid/layout strategy per panel
 */
const LAYOUT_MAP: Record<PanelId, string> = {
  'overview': 'panel-overview',
  'memory': 'panel-stack',
  'agents': 'panel-stack',
  'plans': 'panel-plans',
  'intelligence': 'panel-intel',
  'quality': 'panel-quality',
  'tools': 'panel-tools',
  'github': 'panel-github',
} as const;

/**
 * Get panel layout class for a given panel ID
 * @param panelId - The panel identifier
 * @returns CSS class string for layout
 */
export function getPanelLayoutClass(panelId: PanelId): string {
  return LAYOUT_MAP[panelId] || 'panel-overview';
}

/**
 * Validate if a string is a valid PanelId
 * @param id - String to validate
 * @returns True if valid PanelId
 */
export function isValidPanelId(id: string): id is PanelId {
  return Object.keys(LAYOUT_MAP).includes(id);
}

/**
 * Get default panel ID
 * @returns Default panel (overview)
 */
export function getDefaultPanelId(): PanelId {
  return 'overview';
}

/**
 * Restore saved panel from localStorage
 * Falls back to default if unavailable
 * @returns Saved panel ID or default
 */
export function restoreSavedPanel(): PanelId {
  try {
    const saved = localStorage.getItem('mais-dashboard-panel');
    if (saved && isValidPanelId(saved)) {
      return saved;
    }
  } catch {
    // Storage unavailable
  }
  return getDefaultPanelId();
}

/**
 * Persist active panel to localStorage
 * @param panelId - Panel ID to save
 */
export function saveActivePanel(panelId: PanelId): void {
  try {
    localStorage.setItem('mais-dashboard-panel', panelId);
  } catch {
    // Storage unavailable - silent fail
  }
}
