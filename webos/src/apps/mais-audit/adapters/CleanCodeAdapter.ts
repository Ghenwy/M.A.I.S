/**
 * MAIS Audit - CleanCode Adapter
 *
 * Adapter that wraps the existing /api/cleancode/* endpoints.
 * Implements CleanCodePort interface.
 */

import type { CleanCodePort } from '../domain/ports';
import type {
  CleanCodeHealthResponse,
  ViolationsResponse,
  CleanCodeProfilesResponse,
  CleanCodeTrendResponse,
  Finding
} from '../domain/types';
import { fetchWithCsrf } from '../../../services/CsrfService';

/**
 * CleanCodeAdapter
 *
 * Wraps existing /api/cleancode/* endpoints for the mais-audit app.
 * Follows the actual API response format from cleancode-routes.ts (src/server)
 */
export class CleanCodeAdapter implements CleanCodePort {
  private baseUrl: string;

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  /**
   * Get CleanCode health score
   * Calls: GET /api/cleancode/health
   */
  async getHealth(): Promise<CleanCodeHealthResponse['data']> {
    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/cleancode/health`, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`CleanCode health API failed: ${response.status}`);
      }

      const json: CleanCodeHealthResponse = await response.json();

      if (!json.ok || !json.data) {
        throw new Error('Invalid CleanCode health response');
      }

      return json.data;
    } catch (error) {
      console.error('CleanCodeAdapter.getHealth failed:', error);
      // Return default health when API fails
      return {
        score: 1,
        grade: '?',
        dimensions: {
          profileCoverage: 1,
          enrichmentLevel: 1,
          violationRate: 0,
          agentCompliance: 1
        },
        profileCount: 0,
        enrichedCount: 0,
        violationsCount: 0,
        generated: new Date().toISOString()
      };
    }
  }

  /**
   * Get violations list
   * Calls: GET /api/cleancode/violations
   */
  async getViolations(filters?: {
    severity?: string;
    profile?: string;
    page?: number;
    pageSize?: number;
  }): Promise<ViolationsResponse['data']> {
    try {
      const params = new URLSearchParams();
      if (filters?.severity) params.set('severity', filters.severity);
      if (filters?.profile) params.set('profile', filters.profile);
      if (filters?.page) params.set('page', String(filters.page));
      if (filters?.pageSize) params.set('pageSize', String(filters.pageSize));

      const url = `${this.baseUrl}/api/cleancode/violations${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetchWithCsrf(url, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`Violations API failed: ${response.status}`);
      }

      const json: ViolationsResponse = await response.json();

      if (!json.ok || !json.data) {
        return { violations: [], summary: { total: 0 } };
      }

      return json.data;
    } catch (error) {
      console.error('CleanCodeAdapter.getViolations failed:', error);
      return { violations: [], summary: { total: 0 } };
    }
  }

  /**
   * Get available profiles
   * Calls: GET /api/cleancode/profiles
   */
  async getProfiles(): Promise<CleanCodeProfilesResponse['data']> {
    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/cleancode/profiles`, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`Profiles API failed: ${response.status}`);
      }

      const json: CleanCodeProfilesResponse = await response.json();

      if (!json.ok || !json.data) {
        return [];
      }

      return json.data;
    } catch (error) {
      console.error('CleanCodeAdapter.getProfiles failed:', error);
      return [];
    }
  }

  /**
   * Get trend data
   * Calls: GET /api/cleancode/trend
   */
  async getTrend(period: '7d' | '30d'): Promise<CleanCodeTrendResponse['data']> {
    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/cleancode/trend?period=${period}`, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`Trend API failed: ${response.status}`);
      }

      const json: CleanCodeTrendResponse = await response.json();

      if (!json.ok || !json.data) {
        return { available: false };
      }

      return json.data;
    } catch (error) {
      console.error('CleanCodeAdapter.getTrend failed:', error);
      return { available: false };
    }
  }

  /**
   * Convert violations to findings
   * Helper method for orchestrator
   */
  violationsToFindings(violations: ViolationsResponse['data']['violations']): Finding[] {
    return violations.map(v => ({
      id: v.id,
      category: this.mapCategory(v.category),
      severity: this.mapSeverity(v.severity),
      type: v.type,
      message: v.message,
      location: v.file ? {
        file: v.file,
        line: v.line,
        column: v.column
      } : undefined,
      source: v.source,
      recommendation: v.recommendation
    }));
  }

  private mapCategory(apiCategory: string): Finding['category'] {
    const categoryMap: Record<string, Finding['category']> = {
      'complexity': 'cleancode',
      'naming': 'cleancode',
      'architecture': 'cleancode',
      'security': 'security',
      'performance': 'quality',
      'tokens': 'token'
    };
    return categoryMap[apiCategory.toLowerCase()] || 'cleancode';
  }

  private mapSeverity(apiSeverity: string): Finding['severity'] {
    const severityMap: Record<string, Finding['severity']> = {
      'critical': 'critical',
      'high': 'high',
      'medium': 'medium',
      'low': 'low',
      'info': 'low'
    };
    return severityMap[apiSeverity.toLowerCase()] || 'medium';
  }
}
