/**
 * Token Audit Client API
 * v1.0.0
 *
 * Frontend client for Token Audit API endpoints.
 * Provides typed functions for all token audit operations.
 */

// ============================================
// TYPES
// ============================================

export interface TokenTrendData {
  date: string;
  tokens: number;
  files: number;
}

export interface UsageTrendsSummary {
  total_tokens: number;
  avg_tokens: number;
  trend: 'increasing' | 'decreasing' | 'stable';
}

export interface UsageTrendsData {
  period: string;
  data: TokenTrendData[];
  summary: UsageTrendsSummary;
}

export interface AuditStatusData {
  scheduler_enabled: boolean;
  next_run: string | null;
  last_run: string | null;
  last_score: number | null;
  last_grade: string | null;
}

export interface SnapshotCategory {
  category: string;
  tokens: number;
  files_count: number;
}

export interface SnapshotResult {
  success: boolean;
  id?: number;
  error?: string;
}

export interface FileRiskDistribution {
  low: number;
  medium: number;
  high: number;
  critical: number;
}

export interface OldFile {
  path: string;
  age_days: number;
  size: string;
}

export interface FileAgesData {
  total_files: number;
  by_risk: FileRiskDistribution;
  oldest_files: OldFile[];
}

export interface RunNowResult {
  success: boolean;
  results?: any;
  error?: string;
}

// ============================================
// API RESPONSE WRAPPERS
// ============================================

interface APIResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

// ============================================
// API CLIENT
// ============================================

const BASE_URL = '/api/token';

/**
 * Fetch token usage trends for a given period
 *
 * @param period - Time period: '7d', '30d', or '90d' (default: '7d')
 * @returns Usage trends data with summary statistics
 */
export async function fetchUsageTrends(
  period: '7d' | '30d' | '90d' = '7d'
): Promise<UsageTrendsData> {
  const url = `${BASE_URL}/usage-trends?period=${period}`;
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  const json: APIResponse<UsageTrendsData> = await res.json();

  if (!json.ok || !json.data) {
    throw new Error(json.error || 'Failed to fetch usage trends');
  }

  return json.data;
}

/**
 * Fetch current audit scheduler status
 *
 * @returns Scheduler status including last run and next scheduled run
 */
export async function fetchAuditStatus(): Promise<AuditStatusData> {
  const url = `${BASE_URL}/audit-status`;
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  const json: APIResponse<AuditStatusData> = await res.json();

  if (!json.ok || !json.data) {
    throw new Error(json.error || 'Failed to fetch audit status');
  }

  return json.data;
}

/**
 * Save a token usage snapshot
 *
 * @param categories - Array of category data with token counts
 * @returns Snapshot result with ID if successful
 */
export async function saveSnapshot(
  categories: SnapshotCategory[]
): Promise<SnapshotResult> {
  const url = `${BASE_URL}/snapshot`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ categories })
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  const json: SnapshotResult = await res.json();

  if (!json.success) {
    throw new Error(json.error || 'Failed to save snapshot');
  }

  return json;
}

/**
 * Fetch file age analysis by risk category
 *
 * @param directory - Directory to analyze (default: '.claude/')
 * @returns File age distribution and oldest files list
 */
export async function fetchFileAges(
  directory: string = '.claude/'
): Promise<FileAgesData> {
  const url = `${BASE_URL}/file-ages?directory=${encodeURIComponent(directory)}`;
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  const json: APIResponse<FileAgesData> = await res.json();

  if (!json.ok || !json.data) {
    throw new Error(json.error || 'Failed to fetch file ages');
  }

  return json.data;
}

/**
 * Trigger an immediate token audit run
 *
 * @returns Results from the audit run
 */
export async function triggerAuditNow(): Promise<RunNowResult> {
  const url = `${BASE_URL}/schedule/run-now`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  const json: RunNowResult = await res.json();

  if (!json.success) {
    throw new Error(json.error || 'Failed to trigger audit');
  }

  return json;
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Format large token numbers with K/M/B suffixes
 *
 * @param tokens - Number of tokens
 * @returns Formatted string (e.g., "1.5M", "500K")
 */
export function formatTokenCount(tokens: number): string {
  if (tokens >= 1_000_000_000) {
    return `${(tokens / 1_000_000_000).toFixed(1)}B`;
  }
  if (tokens >= 1_000_000) {
    return `${(tokens / 1_000_000).toFixed(1)}M`;
  }
  if (tokens >= 1_000) {
    return `${(tokens / 1_000).toFixed(1)}K`;
  }
  return tokens.toString();
}

/**
 * Get trend indicator icon/character
 *
 * @param trend - Trend direction
 * @returns Character representing trend (↑, ↓, →)
 */
export function getTrendIndicator(
  trend: 'increasing' | 'decreasing' | 'stable'
): string {
  switch (trend) {
    case 'increasing':
      return '↑';
    case 'decreasing':
      return '↓';
    case 'stable':
      return '→';
  }
}

/**
 * Get risk level color class
 *
 * @param risk - Risk level
 * @returns CSS class name for styling
 */
export function getRiskColorClass(
  risk: 'low' | 'medium' | 'high' | 'critical'
): string {
  switch (risk) {
    case 'low':
      return 'risk-low';
    case 'medium':
      return 'risk-medium';
    case 'high':
      return 'risk-high';
    case 'critical':
      return 'risk-critical';
  }
}
