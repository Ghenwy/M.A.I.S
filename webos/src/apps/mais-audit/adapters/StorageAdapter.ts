/**
 * MAIS Audit - Storage Adapter
 *
 * Adapter that persists audit data to VFS.
 * Implements StoragePort interface.
 */

import type { StoragePort } from '../domain/ports';
import type { AuditReport, ScheduleConfig } from '../domain/types';
import { fetchWithCsrf } from '../../../services/CsrfService';

interface FSReadResponse {
  ok: boolean;
  data?: string;
  content?: string;
}

interface FSListResponse {
  ok: boolean;
  data?: {
    entries?: Array<{ name: string; type: string; size?: number; mtime?: string }>;
    files?: Array<{ name: string; type: string; size?: number; mtime?: string }>;
  };
}

/**
 * StorageAdapter
 *
 * Persists audit data to the Virtual File System.
 * Uses /api/fs/* endpoints for file operations.
 */
export class StorageAdapter implements StoragePort {
  private baseUrl: string;
  private reportsPath: string;

  constructor(baseUrl: string = '', reportsPath: string = '.claude/Framework/reports/mais-audit') {
    this.baseUrl = baseUrl;
    this.reportsPath = reportsPath;
  }

  /**
   * Save audit report to VFS
   */
  async saveReport(report: AuditReport): Promise<string> {
    const filename = `audit-${report.runId}.json`;
    const path = `${this.reportsPath}/${filename}`;

    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/fs/write`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path,
          content: JSON.stringify(report, null, 2)
        })
      });

      if (!response.ok) {
        console.warn(`StorageAdapter.saveReport: API returned ${response.status}`);
        // Still return path even if save failed
        return path;
      }

      return path;
    } catch (error) {
      console.error('StorageAdapter.saveReport failed:', error);
      return path;
    }
  }

  /**
   * Load audit report by runId
   */
  async loadReport(runId: string): Promise<AuditReport | null> {
    const filename = `audit-${runId}.json`;
    const path = `${this.reportsPath}/${filename}`;

    try {
      const response = await fetchWithCsrf(
        `${this.baseUrl}/api/fs/read?path=${encodeURIComponent(path)}`,
        { headers: { 'Content-Type': 'application/json' } }
      );

      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Read failed: ${response.status}`);
      }

      const data: FSReadResponse = await response.json();
      const content = data.content ?? data.data;

      if (!content) return null;

      if (typeof content === 'string') {
        return JSON.parse(content) as AuditReport;
      }

      return content as AuditReport;
    } catch (error) {
      console.error('StorageAdapter.loadReport failed:', error);
      return null;
    }
  }

  /**
   * List audit reports
   */
  async listReports(limit: number = 20): Promise<Array<{ runId: string; timestamp: string; scope: string }>> {
    try {
      const response = await fetchWithCsrf(
        `${this.baseUrl}/api/fs/list?path=${encodeURIComponent(this.reportsPath)}`,
        { headers: { 'Content-Type': 'application/json' } }
      );

      if (!response.ok) {
        return [];
      }

      const data: FSListResponse = await response.json();
      const entries = data.data?.entries ?? data.data?.files ?? [];

      // Filter and sort by name (contains timestamp)
      const reports = entries
        .filter(e => e.name.startsWith('audit-') && e.name.endsWith('.json'))
        .sort((a, b) => b.name.localeCompare(a.name))
        .slice(0, limit)
        .map(e => {
          // Parse runId from filename: audit-{timestamp}-{random}.json
          const runId = e.name.replace('audit-', '').replace('.json', '');
          const parts = runId.split('-');
          // Extract approximate timestamp from runId
          const timestamp = parts.slice(0, 2).join('-');

          return {
            runId,
            timestamp: timestamp || new Date().toISOString(),
            scope: 'unknown'
          };
        });

      return reports;
    } catch (error) {
      console.error('StorageAdapter.listReports failed:', error);
      return [];
    }
  }

  /**
   * Save schedule configuration
   */
  async saveScheduleConfig(config: ScheduleConfig): Promise<void> {
    const path = '.claude/Framework/config/mais-audit-schedule.json';

    try {
      const response = await fetchWithCsrf(`${this.baseUrl}/api/fs/write`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path,
          content: JSON.stringify(config, null, 2)
        })
      });

      if (!response.ok) {
        console.warn(`StorageAdapter.saveScheduleConfig: API returned ${response.status}`);
      }
    } catch (error) {
      console.error('StorageAdapter.saveScheduleConfig failed:', error);
    }
  }

  /**
   * Load schedule configuration
   */
  async loadScheduleConfig(): Promise<ScheduleConfig | null> {
    const path = '.claude/Framework/config/mais-audit-schedule.json';

    try {
      const response = await fetchWithCsrf(
        `${this.baseUrl}/api/fs/read?path=${encodeURIComponent(path)}`,
        { headers: { 'Content-Type': 'application/json' } }
      );

      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Read failed: ${response.status}`);
      }

      const data: FSReadResponse = await response.json();
      const content = data.content ?? data.data;

      if (!content) return null;

      if (typeof content === 'string') {
        return JSON.parse(content) as ScheduleConfig;
      }

      return content as ScheduleConfig;
    } catch (error) {
      console.error('StorageAdapter.loadScheduleConfig failed:', error);
      return null;
    }
  }
}
