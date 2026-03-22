/**
 * types.ts - CleanCode Domain Types
 * Pure TypeScript interfaces - NO Svelte imports
 * Hexagonal Architecture: Domain Layer
 */

/**
 * Health score data from API
 */
export interface HealthScore {
  score: number;
  grade: string;
  dimensions: {
    profileCoverage: number;
    enrichmentLevel: number;
    violationRate: number;
    agentCompliance: number;
  };
}

/**
 * Profile summary data
 */
export interface ProfileSummary {
  id: string;
  version: string;
  tier: string;
  completeness_score: number;
  anti_patterns_count: number;
  last_verified: string;
}

/**
 * Violation rule data
 */
export interface ViolationRule {
  rule_id: string;
  count: number;
  severity: string;
  examples: Array<{ file?: string; line?: number; message?: string }>;
}

/**
 * Trend data
 */
export interface TrendData {
  change: number;
  changePercent: number;
}

/**
 * API response wrappers
 */
export interface HealthResponse {
  ok: boolean;
  data?: HealthScore;
}

export interface ProfilesResponse {
  ok: boolean;
  data?: { profiles?: ProfileSummary[] };
}

export interface ViolationsResponse {
  ok: boolean;
  data?: { byRule?: ViolationRule[] };
}

export interface TrendResponse {
  ok: boolean;
  data?: { change?: number; changePercent?: number };
}

/**
 * UI state types
 */
export type LoadState = 'loading' | 'loaded' | 'error';
