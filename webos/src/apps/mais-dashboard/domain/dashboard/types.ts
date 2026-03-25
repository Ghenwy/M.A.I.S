/**
 * Domain types for MAIS+ Dashboard
 * Hexagonal architecture - domain layer (pure TypeScript, no Svelte dependencies)
 */

import type { Component } from 'svelte';

/**
 * All available panel IDs in the dashboard
 */
export type PanelId =
  | 'overview'
  | 'memory'
  | 'agents'
  | 'plans'
  | 'intelligence'
  | 'quality'
  | 'tools'
  | 'github';

/**
 * Theme mode supported by dashboard
 */
export type ThemeMode = 'light' | 'dark';

/**
 * Navigation tab definition
 */
export interface NavTab {
  id: PanelId;
  label: string;
}

/**
 * Lazy panel module type
 */
export type SvelteComponentModule = {
  // Dynamic panel imports intentionally erase heterogeneous prop signatures at the loader boundary.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  default: Component<any>;
};

/**
 * Panel loader function signature
 */
export type PanelLoader = () => Promise<SvelteComponentModule>;

/**
 * Panel configuration with layout metadata
 */
export interface PanelConfig {
  id: string;
  layoutClass: string;
  loader: PanelLoader;
}

/**
 * Dashboard state interface
 */
export interface DashboardState {
  activePanel: PanelId;
  theme: ThemeMode;
}

/**
 * Storage key for persisted panel
 */
export const STORAGE_KEY = 'mais-dashboard-panel' as const;

/**
 * Navigation tabs configuration
 */
export const NAV_TABS: readonly NavTab[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'memory', label: 'Memory' },
  { id: 'agents', label: 'Agents' },
  { id: 'plans', label: 'Plans' },
  { id: 'intelligence', label: 'Intelligence' },
  { id: 'quality', label: 'Quality' },
  { id: 'tools', label: 'Tools' },
  { id: 'github', label: 'GitHub' },
] as const;
