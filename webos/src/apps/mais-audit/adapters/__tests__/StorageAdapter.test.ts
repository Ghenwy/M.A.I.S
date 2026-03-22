// @vitest-environment jsdom
// Unit tests for StorageAdapter VFS adapter
// BDD/AAA pattern: Arrange/Act/Assert
// Mocks fetchWithCsrf to test file operations

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { StorageAdapter } from '../StorageAdapter';
import type { AuditReport, ScheduleConfig } from '../../domain/types';

// Mock fetchWithCsrf
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn()
}));

import { fetchWithCsrf } from '../../../../services/CsrfService';

const mockFetchWithCsrf = vi.mocked(fetchWithCsrf);

describe('StorageAdapter', () => {
  let adapter: StorageAdapter;

  beforeEach(() => {
    vi.clearAllMocks();
    adapter = new StorageAdapter('http://localhost:5173');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with baseUrl and default reportsPath', () => {
      // Arrange
      const baseUrl = 'http://localhost:5173';

      // Act
      const instance = new StorageAdapter(baseUrl);

      // Assert
      expect(instance).toBeDefined();
    });

    it('should initialize with custom reportsPath', () => {
      // Arrange
      const baseUrl = 'http://localhost:5173';
      const reportsPath = '/custom/path/reports';

      // Act
      const instance = new StorageAdapter(baseUrl, reportsPath);

      // Assert
      expect(instance).toBeDefined();
    });

    it('should use default values when not provided', () => {
      // Arrange & Act
      const instance = new StorageAdapter();

      // Assert
      expect(instance).toBeDefined();
    });
  });

  describe('saveReport', () => {
    it('should save audit report and return path', async () => {
      // Arrange
      const report: AuditReport = {
        runId: 'run-123',
        timestamp: '2026-03-20T10:00:00Z',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' },
        duration: 1000,
        progress: 100,
        status: 'completed',
        findings: [],
        summary: { totalFindings: 0, bySeverity: { critical: 0, high: 0, medium: 0, low: 0 }, byCategory: { token: 0, cleancode: 0, quality: 0, security: 0, gap: 0, drift: 0 } },
        remediation: [],
        generatedAt: '2026-03-20T10:00:00Z'
      };

      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ ok: true })
      } as unknown as Response);

      // Act
      const result = await adapter.saveReport(report);

      // Assert
      expect(result).toBe('.claude/Framework/reports/mais-audit/audit-run-123.json');
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        expect.stringContaining('/api/fs/write'),
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        })
      );
    });

    it('should return path even if API call fails', async () => {
      // Arrange
      const report: AuditReport = {
        runId: 'run-456',
        timestamp: '2026-03-20T10:00:00Z',
        scope: { type: 'mvp' as any, paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' },
        duration: 1000,
        progress: 100,
        status: 'completed',
        findings: [],
        summary: { totalFindings: 0, bySeverity: { critical: 0, high: 0, medium: 0, low: 0 }, byCategory: { token: 0, cleancode: 0, quality: 0, security: 0, gap: 0, drift: 0 } },
        remediation: [],
        generatedAt: '2026-03-20T10:00:00Z'
      };

      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: false,
        status: 500
      } as unknown as Response);

      // Act
      const result = await adapter.saveReport(report);

      // Assert
      expect(result).toBe('.claude/Framework/reports/mais-audit/audit-run-456.json');
    });

    it('should return path on network error', async () => {
      // Arrange
      const report: AuditReport = {
        runId: 'run-789',
        timestamp: '2026-03-20T10:00:00Z',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' },
        duration: 1000,
        progress: 100,
        status: 'completed',
        findings: [],
        summary: { totalFindings: 0, bySeverity: { critical: 0, high: 0, medium: 0, low: 0 }, byCategory: { token: 0, cleancode: 0, quality: 0, security: 0, gap: 0, drift: 0 } },
        remediation: [],
        generatedAt: '2026-03-20T10:00:00Z'
      };

      mockFetchWithCsrf.mockRejectedValueOnce(new Error('Network error'));

      // Act
      const result = await adapter.saveReport(report);

      // Assert
      expect(result).toBe('.claude/Framework/reports/mais-audit/audit-run-789.json');
    });

    it('should serialize report to JSON in request body', async () => {
      // Arrange
      const report: AuditReport = {
        runId: 'run-detail',
        timestamp: '2026-03-20T10:00:00Z',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' },
        duration: 1000,
        progress: 100,
        status: 'completed',
        findings: [{ id: 'f1', severity: 'high', message: 'Test finding', category: 'quality', type: 'test', source: 'adapter' }],
        summary: { totalFindings: 1, bySeverity: { high: 1, critical: 0, medium: 0, low: 0 }, byCategory: { quality: 1, token: 0, cleancode: 0, security: 0, gap: 0, drift: 0 } },
        remediation: [],
        generatedAt: '2026-03-20T10:00:00Z'
      };

      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200
      } as unknown as Response);

      // Act
      await adapter.saveReport(report);

      // Assert
      const callArgs = mockFetchWithCsrf.mock.calls[0][1];
      const body = callArgs?.body as string;
      expect(body).toContain('run-detail');
      expect(body).toContain('webos');
    });

    it('should use custom reportsPath when provided', async () => {
      // Arrange
      const customReportsPath = '/my/custom/reports';
      const adapter2 = new StorageAdapter('http://localhost:5173', customReportsPath);
      const report: AuditReport = {
        runId: 'run-custom',
        timestamp: '2026-03-20T10:00:00Z',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' },
        duration: 1000,
        progress: 100,
        status: 'completed',
        findings: [],
        summary: { totalFindings: 0, bySeverity: { critical: 0, high: 0, medium: 0, low: 0 }, byCategory: { token: 0, cleancode: 0, quality: 0, security: 0, gap: 0, drift: 0 } },
        remediation: [],
        generatedAt: '2026-03-20T10:00:00Z'
      };

      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200
      } as unknown as Response);

      // Act
      const result = await adapter2.saveReport(report);

      // Assert
      expect(result).toBe('/my/custom/reports/audit-run-custom.json');
    });
  });

  describe('loadReport', () => {
    it('should load and return audit report by runId', async () => {
      // Arrange
      const runId = 'run-123';
      const report: AuditReport = {
        runId,
        timestamp: '2026-03-20T10:00:00Z',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' },
        duration: 1000,
        progress: 100,
        status: 'completed',
        findings: [],
        summary: { totalFindings: 0, bySeverity: { critical: 0, high: 0, medium: 0, low: 0 }, byCategory: { token: 0, cleancode: 0, quality: 0, security: 0, gap: 0, drift: 0 } },
        remediation: [],
        generatedAt: '2026-03-20T10:00:00Z'
      };

      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: JSON.stringify(report)
        })
      } as unknown as Response);

      // Act
      const result = await adapter.loadReport(runId);

      // Assert
      expect(result).toEqual(report);
      expect(mockFetchWithCsrf).toHaveBeenCalledWith(
        expect.stringContaining('audit-run-123.json'),
        expect.any(Object)
      );
    });

    it('should handle report with string content in data object', async () => {
      // Arrange
      const runId = 'run-456';
      const report: AuditReport = {
        runId,
        timestamp: '2026-03-20T10:00:00Z',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' },
        duration: 1000,
        progress: 100,
        status: 'completed',
        findings: [],
        summary: { totalFindings: 0, bySeverity: { critical: 0, high: 0, medium: 0, low: 0 }, byCategory: { token: 0, cleancode: 0, quality: 0, security: 0, gap: 0, drift: 0 } },
        remediation: [],
        generatedAt: '2026-03-20T10:00:00Z'
      };

      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: JSON.stringify(report)  // data is the string directly
        })
      } as unknown as Response);

      // Act
      const result = await adapter.loadReport(runId);

      // Assert
      expect(result).toEqual(report);
    });

    it('should return null when report not found (404)', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: false,
        status: 404
      } as unknown as Response);

      // Act
      const result = await adapter.loadReport('nonexistent');

      // Assert
      expect(result).toBeNull();
    });

    it('should return null when API returns error', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: false,
        status: 500
      } as unknown as Response);

      // Act
      const result = await adapter.loadReport('run-123');

      // Assert
      expect(result).toBeNull();
    });

    it('should return null on network error', async () => {
      // Arrange
      mockFetchWithCsrf.mockRejectedValueOnce(new Error('Network error'));

      // Act
      const result = await adapter.loadReport('run-123');

      // Assert
      expect(result).toBeNull();
    });

    it('should cast empty object to report when no string content', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: {}  // empty object - not a string, returned as-is
        })
      } as unknown as Response);

      // Act
      const result = await adapter.loadReport('run-123');

      // Assert
      // When data is {} (not a string), it's returned as the AuditReport type
      expect(result).toEqual({});
    });

    it('should return null when data is null', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: null
        })
      } as unknown as Response);

      // Act
      const result = await adapter.loadReport('run-123');

      // Assert
      expect(result).toBeNull();
    });

    it('should parse JSON string content correctly', async () => {
      // Arrange
      const runId = 'run-string';
      const report: AuditReport = {
        runId,
        timestamp: '2026-03-20T10:00:00Z',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' },
        duration: 1000,
        progress: 50,
        status: 'failed',
        findings: [{ id: 'f1', severity: 'critical', message: 'Error', category: 'quality', type: 'error', source: 'adapter' }],
        summary: { totalFindings: 1, bySeverity: { critical: 1, high: 0, medium: 0, low: 0 }, byCategory: { quality: 1, token: 0, cleancode: 0, security: 0, gap: 0, drift: 0 } },
        remediation: [],
        generatedAt: '2026-03-20T10:00:00Z'
      };

      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: JSON.stringify(report)
        })
      } as unknown as Response);

      // Act
      const result = await adapter.loadReport(runId);

      // Assert
      expect(result?.runId).toBe(runId);
      expect(result?.findings).toHaveLength(1);
    });
  });

  describe('listReports', () => {
    it('should list audit reports with default limit', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: {
            entries: [
              { name: 'audit-2026-03-20-abc123.json', type: 'file', size: 1024, mtime: '2026-03-20' },
              { name: 'audit-2026-03-19-def456.json', type: 'file', size: 2048, mtime: '2026-03-19' }
            ]
          }
        })
      } as unknown as Response);

      // Act
      const result = await adapter.listReports();

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0].runId).toBe('2026-03-20-abc123');
    });

    it('should list reports with custom limit', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: {
            entries: [
              { name: 'audit-2026-03-20-abc.json', type: 'file' },
              { name: 'audit-2026-03-19-def.json', type: 'file' },
              { name: 'audit-2026-03-18-ghi.json', type: 'file' }
            ]
          }
        })
      } as unknown as Response);

      // Act
      const result = await adapter.listReports(2);

      // Assert
      expect(result).toHaveLength(2);
    });

    it('should filter only audit json files', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: {
            entries: [
              { name: 'audit-2026-03-20.json', type: 'file' },
              { name: 'other-file.txt', type: 'file' },
              { name: 'audit-2026-03-19.json', type: 'file' },
              { name: 'readme.md', type: 'file' }
            ]
          }
        })
      } as unknown as Response);

      // Act
      const result = await adapter.listReports();

      // Assert
      expect(result).toHaveLength(2);
      expect(result.every(r => r.runId.includes('2026-03'))).toBe(true);
    });

    it('should return empty array on API error', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: false,
        status: 500
      } as unknown as Response);

      // Act
      const result = await adapter.listReports();

      // Assert
      expect(result).toEqual([]);
    });

    it('should return empty array on network error', async () => {
      // Arrange
      mockFetchWithCsrf.mockRejectedValueOnce(new Error('Network error'));

      // Act
      const result = await adapter.listReports();

      // Assert
      expect(result).toEqual([]);
    });

    it('should use files fallback when entries not present', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: {
            files: [
              { name: 'audit-2026-03-20.json', type: 'file' },
              { name: 'audit-2026-03-19.json', type: 'file' }
            ]
          }
        })
      } as unknown as Response);

      // Act
      const result = await adapter.listReports();

      // Assert
      expect(result).toHaveLength(2);
    });

    it('should sort by filename descending', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: {
            entries: [
              { name: 'audit-2026-03-15.json', type: 'file' },
              { name: 'audit-2026-03-20.json', type: 'file' },
              { name: 'audit-2026-03-10.json', type: 'file' }
            ]
          }
        })
      } as unknown as Response);

      // Act
      const result = await adapter.listReports();

      // Assert
      expect(result[0].runId).toContain('2026-03-20');
      expect(result[result.length - 1].runId).toContain('2026-03-10');
    });

    it('should parse timestamp from filename', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: {
            entries: [
              { name: 'audit-2026-03-20-extra.json', type: 'file' }
            ]
          }
        })
      } as unknown as Response);

      // Act
      const result = await adapter.listReports();

      // Assert
      expect(result[0].timestamp).toContain('2026-03');
    });
  });

  describe('saveScheduleConfig', () => {
    it('should save schedule configuration', async () => {
      // Arrange
      const config: ScheduleConfig = {
        enabled: true,
        interval: 'daily',
        time: '09:00',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' }
      };

      vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({
        ok: true,
        status: 200
      } as unknown as Response));

      // Act
      await adapter.saveScheduleConfig(config);

      // Assert
      expect(vi.mocked(global.fetch)).toHaveBeenCalledWith(
        expect.stringContaining('/api/fs/write'),
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        })
      );
    });

    it('should handle API error gracefully', async () => {
      // Arrange
      const config: ScheduleConfig = {
        enabled: false,
        interval: 'weekly',
        time: '10:00',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' }
      };

      vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 500
      } as unknown as Response));

      // Act & Assert - should not throw
      await expect(adapter.saveScheduleConfig(config)).resolves.toBeUndefined();
    });

    it('should handle network error gracefully', async () => {
      // Arrange
      const config: ScheduleConfig = {
        enabled: true,
        interval: 'daily',
        time: '09:00',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' }
      };

      vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('Network error')));

      // Act & Assert - should not throw
      await expect(adapter.saveScheduleConfig(config)).resolves.toBeUndefined();
    });
  });

  describe('loadScheduleConfig', () => {
    it('should load schedule configuration', async () => {
      // Arrange
      const config: ScheduleConfig = {
        enabled: true,
        interval: 'daily',
        time: '09:00',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' }
      };

      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: JSON.stringify(config)
        })
      } as unknown as Response);

      // Act
      const result = await adapter.loadScheduleConfig();

      // Assert
      expect(result).toEqual(config);
    });

    it('should handle string content in data directly', async () => {
      // Arrange
      const config: ScheduleConfig = {
        enabled: false,
        interval: 'weekly',
        time: '10:00',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' }
      };

      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: JSON.stringify(config)  // data is the string directly
        })
      } as unknown as Response);

      // Act
      const result = await adapter.loadScheduleConfig();

      // Assert
      expect(result).toEqual(config);
    });

    it('should return null when config not found (404)', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: false,
        status: 404
      } as unknown as Response);

      // Act
      const result = await adapter.loadScheduleConfig();

      // Assert
      expect(result).toBeNull();
    });

    it('should return null on API error', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: false,
        status: 500
      } as unknown as Response);

      // Act
      const result = await adapter.loadScheduleConfig();

      // Assert
      expect(result).toBeNull();
    });

    it('should return null on network error', async () => {
      // Arrange
      mockFetchWithCsrf.mockRejectedValueOnce(new Error('Network error'));

      // Act
      const result = await adapter.loadScheduleConfig();

      // Assert
      expect(result).toBeNull();
    });

    it('should return null when no data in response', async () => {
      // Arrange
      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: undefined
        })
      } as unknown as Response);

      // Act
      const result = await adapter.loadScheduleConfig();

      // Assert
      expect(result).toBeNull();
    });

    it('should parse JSON string content', async () => {
      // Arrange
      const config: ScheduleConfig = {
        enabled: true,
        interval: 'daily',
        time: '00:00',
        scope: { type: 'webos', paths: ['webos/src'] },
        options: { deepAnalysis: false, llmAnalysis: false, generateReport: true, format: 'json' }
      };

      mockFetchWithCsrf.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          data: JSON.stringify(config)
        })
      } as unknown as Response);

      // Act
      const result = await adapter.loadScheduleConfig();

      // Assert
      expect(result?.interval).toBe('daily');
      expect(result?.enabled).toBe(true);
    });
  });
});
