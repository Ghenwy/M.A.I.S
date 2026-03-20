/**
 * MAIS Audit - Domain Model
 *
 * Tab definitions, panel loaders, and state management for mais-audit app.
 */

import type { AuditScope, AuditOptions, AuditProgress, HealthScore, Finding, GapAnalysis, QualityData } from './types';

// Tab definitions
export const AUDIT_TABS = [
  { id: 'overview', label: 'Overview', icon: 'chart-pie' },
  { id: 'token', label: 'Tokens', icon: 'database' },
  { id: 'cleancode', label: 'CleanCode', icon: 'check-circle' },
  { id: 'quality', label: 'Quality', icon: 'shield' },
  { id: 'gaps', label: 'Gaps', icon: 'search' },
  { id: 'remediation', label: 'Fixes', icon: 'wrench' },
  { id: 'schedule', label: 'Schedule', icon: 'clock' }
] as const;

export type AuditTabId = typeof AUDIT_TABS[number]['id'];

// Dynamic Svelte component import — module shape: { default: SvelteComponent constructor }
type ComponentModule = { default: unknown };

// Panel component lazy loaders
export const PANEL_LOADERS: Record<string, () => Promise<ComponentModule>> = {
  overview: () => import('../components/OverviewPanel.svelte'),
  token: () => import('../components/TokenPanel.svelte'),
  cleancode: () => import('../components/CleanCodePanel.svelte'),
  quality: () => import('../components/QualityPanel.svelte'),
  gaps: () => import('../components/GapsPanel.svelte'),
  remediation: () => import('../components/RemediationPanel.svelte'),
  schedule: () => import('../components/ScheduleConfig.svelte')
};

// Audit run state
export interface AuditRunState {
  runId: string | null;
  status: 'idle' | 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress: AuditProgress | null;
  healthScore: HealthScore | null;
  findings: Finding[];
  llmAnalysis: GapAnalysis | null;
  qualityData: QualityData | null;
  error: string | null;
}

// Default scope options
export const DEFAULT_SCOPE: AuditScope = {
  type: 'webos',
  paths: ['webos/src'],
  excludePatterns: ['node_modules', '__tests__', '*.test.ts']
};

export const DEFAULT_OPTIONS: AuditOptions = {
  deepAnalysis: false,
  llmAnalysis: false,
  generateReport: true,
  format: 'json'
};

// Re-export AuditOrchestrator so components can import it from this module
export type { AuditOrchestrator } from './AuditOrchestrator';

// Local storage key for active tab
const STORAGE_KEY = 'mais-audit-tab';

export function restoreSavedTab(): AuditTabId {
  if (typeof window === 'undefined') return 'overview';
  return (localStorage.getItem(STORAGE_KEY) as AuditTabId) || 'overview';
}

export function saveActiveTab(tab: AuditTabId): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, tab);
}
