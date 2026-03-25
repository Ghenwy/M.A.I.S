/**
 * MAIS Audit - Token Adapter
 *
 * Adapter that wraps the existing /api/token/* endpoints.
 * Implements TokenPort interface.
 *
 * Note: The token API doesn't provide a single health endpoint.
 * We aggregate data from multiple endpoints to calculate token health.
 */

import type { TokenPort } from '../domain/ports';
import type { TokenHealthCalculated } from '../domain/types';
import { fetchWithCsrf } from '../../../services/CsrfService';

/**
 * Safe division: returns fallback when denominator is zero.
 * Prevents NaN from propagating through score calculations.
 */
function safeDivide(numerator: number, denominator: number, fallback: number = 0): number {
  return denominator > 0 ? numerator / denominator : fallback;
}

interface FileAgeCategory {
  count: number;
  risk: 'low' | 'medium' | 'high' | 'critical';
}

interface FileAgeResponse {
  ok: boolean;
  data?: {
    categories: Record<string, FileAgeCategory>;
  };
}

interface UsageTrendResponse {
  ok: boolean;
  data?: {
    data?: Array<{ date: string; tokens: number; files_count?: number }>;
    summary?: {
      avg_tokens?: number;
      peak_tokens?: number;
      trend?: 'up' | 'down' | 'stable';
    };
  };
}

interface AuditStatusResponse {
  ok: boolean;
  data?: {
    scheduler_enabled: boolean;
    next_run: string | null;
    last_run: string | null;
    last_score: number | null;
    last_grade: string | null;
    mode: string;
  };
}

interface SnapshotResponse {
  ok: boolean;
  data?: {
    path?: string;
    timestamp?: string;
  };
}

/**
 * TokenAdapter
 *
 * Aggregates token data from multiple API endpoints to provide
 * a unified view of token health.
 */
export class TokenAdapter implements TokenPort {
  private baseUrl: string;

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  /**
   * Get token health status (aggregated from multiple endpoints)
   */
  async getHealth(): Promise<TokenHealthCalculated> {
    try {
      // Fetch all token data in parallel
      const [fileAges, usageTrends, auditStatus] = await Promise.allSettled([
        this.fetchFileAges(),
        this.fetchUsageTrends('30d'),
        this.fetchAuditStatus()
      ]);

      // Extract data from results
      const fileAgesData = fileAges.status === 'fulfilled' ? fileAges.value : null;
      const usageData = usageTrends.status === 'fulfilled' ? usageTrends.value : null;
      // auditStatus is fetched for parallel warm-up; scheduler data is not used in health score calculation
      void auditStatus;

      // Calculate scores
      const cascadeScore = this.calculateCascadeScore(fileAgesData);
      const memoryScore = this.calculateMemoryScore(fileAgesData);
      const sessionScore = this.calculateSessionScore(fileAgesData);

      // Aggregate overall score
      const score = Math.round((cascadeScore * 0.4 + memoryScore * 0.3 + sessionScore * 0.3));

      // Calculate grade
      let grade: 'A' | 'B' | 'C' | 'D' | 'F';
      if (score >= 90) grade = 'A';
      else if (score >= 80) grade = 'B';
      else if (score >= 70) grade = 'C';
      else if (score >= 60) grade = 'D';
      else grade = 'F';

      return {
        score,
        grade,
        cascade: {
          totalTokens: usageData?.summary?.avg_tokens ?? 0,
          filesCount: this.sumFileCounts(fileAgesData)
        },
        memory: {
          /**
           * Intentionally zero. The /api/token/* endpoints do not expose
           * memory file sizes. To populate this field, the backend would
           * need a new endpoint (e.g. GET /api/token/memory-stats) that
           * reads .claude/Memory/*.json and sums byte sizes.
           */
          totalSize: 0,
          totalTokens: usageData?.summary?.avg_tokens ?? 0
        },
        sessions: {
          /**
           * Intentionally zero. The current token API does not track
           * individual session counts. To populate, the backend would
           * need to expose a session-count metric from agentMemory.json
           * or the audit scheduler's run history.
           */
          totalCount: 0,
          byAge: this.categorizeByAge(fileAgesData)
        }
      };
    } catch (error) {
      console.error('TokenAdapter.getHealth failed:', error);
      return {
        score: 0,
        grade: 'F',
        cascade: { totalTokens: 0, filesCount: 0 },
        memory: { totalSize: 0, totalTokens: 0 },
        sessions: { totalCount: 0, byAge: {} }
      };
    }
  }

  /**
   * Get file age analysis
   */
  async getFileAges(): Promise<{ categories: Record<string, { count: number; risk: string }> }> {
    const data = await this.fetchFileAges();
    if (!data) return { categories: {} };
    return { categories: data };
  }

  /**
   * Get usage trends
   */
  async getUsageTrends(period: '7d' | '30d' | '90d'): Promise<{
    data: Array<{ date: string; tokens: number }>;
    summary?: { avg_tokens: number; peak_tokens: number; trend: 'up' | 'down' | 'stable' };
  }> {
    const response = await this.fetchUsageTrends(period);
    if (!response) {
      return { data: [] };
    }
    return {
      data: response.data?.map(d => ({ date: d.date, tokens: d.tokens })) ?? [],
      summary: response.summary ? {
        avg_tokens: response.summary.avg_tokens ?? 0,
        peak_tokens: response.summary.peak_tokens ?? 0,
        trend: response.summary.trend ?? 'stable'
      } : undefined
    };
  }

  /**
   * Create snapshot
   */
  async createSnapshot(): Promise<{ ok: boolean; path: string }> {
    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/token/snapshot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`Snapshot API failed: ${response.status}`);
      }

      const data: SnapshotResponse = await response.json();
      return { ok: data.ok ?? true, path: data.data?.path ?? '' };
    } catch (error) {
      console.error('TokenAdapter.createSnapshot failed:', error);
      return { ok: false, path: '' };
    }
  }

  // ============================================================================
  // PRIVATE HELPERS
  // ============================================================================

  private async fetchFileAges(): Promise<Record<string, FileAgeCategory> | null> {
    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/token/file-ages`, {
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) return null;
      const data: FileAgeResponse = await response.json();
      return data.data?.categories ?? null;
    } catch {
      return null;
    }
  }

  private async fetchUsageTrends(period: string): Promise<UsageTrendResponse['data'] | null> {
    try {
      const response = await fetchWithCsrf(
        `${this.baseUrl}/api/token/usage-trends?period=${period}`,
        { headers: { 'Content-Type': 'application/json' } }
      );
      if (!response.ok) return null;
      const data: UsageTrendResponse = await response.json();
      return data.data ?? null;
    } catch {
      return null;
    }
  }

  private async fetchAuditStatus(): Promise<AuditStatusResponse['data'] | null> {
    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/token/audit-status`, {
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) return null;
      const data: AuditStatusResponse = await response.json();
      return data.data ?? null;
    } catch {
      return null;
    }
  }

  private calculateCascadeScore(fileAges: Record<string, FileAgeCategory> | null): number {
    if (!fileAges) return 50;
    const recent = fileAges['recent']?.count ?? 0;
    const total = this.sumFileCounts(fileAges);
    return Math.round(safeDivide(recent, total, 0.5) * 100);
  }

  private calculateMemoryScore(fileAges: Record<string, FileAgeCategory> | null): number {
    if (!fileAges) return 50;
    const total = this.sumFileCounts(fileAges);
    // Penalize for old files; recent count is not directly used in this formula
    const ancient = fileAges['ancient']?.count ?? 0;
    const ancientRatio = safeDivide(ancient, total, 0.5);
    return Math.max(0, 100 - ancientRatio * 100);
  }

  private calculateSessionScore(fileAges: Record<string, FileAgeCategory> | null): number {
    if (!fileAges) return 50;
    const critical = fileAges['ancient']?.risk === 'critical' ? 20 : 0;
    const high = (fileAges['old']?.risk === 'high' ? 10 : 0);
    return Math.max(0, 100 - critical - high);
  }

  private sumFileCounts(fileAges: Record<string, FileAgeCategory> | null): number {
    if (!fileAges) return 0;
    return Object.values(fileAges).reduce((sum, cat) => sum + cat.count, 0);
  }

  private categorizeByAge(fileAges: Record<string, FileAgeCategory> | null): Record<string, number> {
    if (!fileAges) return {};
    const result: Record<string, number> = {};
    for (const [key, value] of Object.entries(fileAges)) {
      result[key] = value.count;
    }
    return result;
  }
}
