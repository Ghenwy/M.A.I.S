/**
 * MAIS Audit - Scheduler Adapter
 *
 * Adapter that wraps the existing audit scheduler.
 * Implements SchedulerPort interface.
 *
 * Note: Currently falls back to token audit scheduler endpoints
 * until dedicated audit scheduler endpoints are implemented.
 */

import type { SchedulerPort } from '../domain/ports';
import type { SchedulerStatusResponse, AuditScope, AuditOptions } from '../domain/types';

interface AuditStatusAPIResponse {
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

/**
 * SchedulerAdapter
 *
 * Manages audit scheduling configuration.
 * Falls back to token scheduler endpoints when dedicated endpoints don't exist.
 */
export class SchedulerAdapter implements SchedulerPort {
  private baseUrl: string;

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl;
  }

  /**
   * Get scheduler status.
   * Tries dedicated endpoint first, falls back to /api/token/audit-status, then VFS read.
   */
  async getStatus(): Promise<SchedulerStatusResponse> {
    // Try dedicated audit scheduler status endpoint (now real after Phase 2.4)
    try {
      const response = await fetch(`${this.baseUrl}/api/audit/scheduler/status`, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        const data = await response.json() as { ok: boolean; data?: SchedulerStatusResponse };
        if (data.ok && data.data) {
          return data.data;
        }
      }
    } catch {
      // Fall through to token audit-status fallback
    }

    // Fallback: token audit-status endpoint
    try {
      const response = await fetch(`${this.baseUrl}/api/token/audit-status`, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`Scheduler status API failed: ${response.status}`);
      }

      const data: AuditStatusAPIResponse = await response.json();

      if (!data.ok || !data.data) {
        return { enabled: false, mode: 'disabled' };
      }

      return {
        enabled: data.data.scheduler_enabled,
        mode: data.data.mode === 'active' ? 'active' : 'disabled',
        nextRun: data.data.next_run ?? undefined,
        lastRun: data.data.last_run ?? undefined,
        interval: 'daily',
        scope: { type: 'mais', paths: ['.claude/'] }
      };
    } catch (error) {
      console.error('SchedulerAdapter.getStatus failed:', error);
      return { enabled: false, mode: 'disabled' };
    }
  }

  /**
   * Configure scheduler
   * Calls PATCH /api/audit/scheduler/config (now persists to disk after Phase 2.4).
   */
  async configure(config: {
    enabled: boolean;
    interval: 'daily' | 'weekly' | 'monthly';
    time: string;
    scope: AuditScope;
    options?: AuditOptions;
  }): Promise<{ ok: boolean }> {
    try {
      const response = await fetch(`${this.baseUrl}/api/audit/scheduler/config`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });

      if (response.ok) {
        return { ok: true };
      }

      throw new Error(`Scheduler config API failed: ${response.status}`);
    } catch (error) {
      console.error('SchedulerAdapter.configure failed:', error);
      return { ok: false };
    }
  }

  /**
   * Trigger immediate run
   * Calls: POST /api/token/schedule/run-now (fallback)
   */
  async runNow(): Promise<{ runId: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/api/token/schedule/run-now`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`Run now API failed: ${response.status}`);
      }

      const data = await response.json();

      // Generate run ID if not provided
      if (data.ok && data.runId) {
        return { runId: data.runId };
      }

      // Synthetic run ID for client-side tracking
      return { runId: `run-${Date.now()}-${Math.random().toString(36).substring(2, 8)}` };
    } catch (error) {
      console.error('SchedulerAdapter.runNow failed:', error);
      // Return synthetic run ID for tracking
      return { runId: `run-${Date.now()}-${Math.random().toString(36).substring(2, 8)}` };
    }
  }
}
