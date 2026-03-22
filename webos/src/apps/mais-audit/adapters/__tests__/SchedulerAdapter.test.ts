/// <reference types="vitest" />
/// <reference types="node" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SchedulerAdapter } from '../SchedulerAdapter';
import type { SchedulerStatusResponse } from '../../domain/types';

// Mock the CsrfService module
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn(),
}));

import { fetchWithCsrf } from '../../../../services/CsrfService';

describe('SchedulerAdapter', () => {
  let adapter: SchedulerAdapter;
  const baseUrl = 'http://localhost:5173';

  beforeEach(() => {
    vi.clearAllMocks();
    adapter = new SchedulerAdapter(baseUrl);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with provided baseUrl', () => {
      // Act
      const testAdapter = new SchedulerAdapter('http://example.com');

      // Assert
      expect(testAdapter).toBeDefined();
    });

    it('should initialize with empty baseUrl by default', () => {
      // Act
      const testAdapter = new SchedulerAdapter();

      // Assert
      expect(testAdapter).toBeDefined();
    });
  });

  describe('getStatus', () => {
    it('should return status from dedicated audit scheduler endpoint when available', async () => {
      // Arrange
      const mockStatus: SchedulerStatusResponse = {
        enabled: true,
        mode: 'active',
        nextRun: '2026-03-21T10:00:00Z',
        lastRun: '2026-03-20T10:00:00Z',
        interval: 'daily',
        scope: { type: 'mais', paths: ['.claude/'] },
      };

      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValueOnce({ ok: true, data: mockStatus }),
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      // Act
      const result = await adapter.getStatus();

      // Assert
      expect(result).toEqual(mockStatus);
      expect(fetchWithCsrf).toHaveBeenCalledWith(
        `${baseUrl}/api/audit/scheduler/status`,
        expect.objectContaining({
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    it('should fall back to token audit-status endpoint when dedicated endpoint fails', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf)
        .mockRejectedValueOnce(new Error('Not found'))
        .mockResolvedValueOnce({
          ok: true,
          json: vi.fn().mockResolvedValueOnce({
            ok: true,
            data: {
              scheduler_enabled: true,
              mode: 'active',
              next_run: '2026-03-21T10:00:00Z',
              last_run: '2026-03-20T10:00:00Z',
              last_score: 85,
              last_grade: 'B',
            },
          }),
        } as unknown as Response);

      // Act
      const result = await adapter.getStatus();

      // Assert
      expect(result.enabled).toBe(true);
      expect(result.mode).toBe('active');
      expect(fetchWithCsrf).toHaveBeenCalledTimes(2);
    });

    it('should return disabled status when both endpoints fail', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf)
        .mockRejectedValueOnce(new Error('Endpoint error'))
        .mockRejectedValueOnce(new Error('Fallback error'));

      // Act
      const result = await adapter.getStatus();

      // Assert
      expect(result.enabled).toBe(false);
      expect(result.mode).toBe('disabled');
    });

    it('should return disabled status when token endpoint returns error response', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf)
        .mockRejectedValueOnce(new Error('Endpoint error'))
        .mockResolvedValueOnce({
          ok: true,
          json: vi.fn().mockResolvedValueOnce({
            ok: false,
            data: null,
          }),
        } as unknown as Response);

      // Act
      const result = await adapter.getStatus();

      // Assert
      expect(result.enabled).toBe(false);
      expect(result.mode).toBe('disabled');
    });

    it('should handle non-200 responses from token endpoint', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf)
        .mockRejectedValueOnce(new Error('Not found'))
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
        } as unknown as Response);

      // Act
      const result = await adapter.getStatus();

      // Assert
      expect(result.enabled).toBe(false);
      expect(result.mode).toBe('disabled');
    });

    it('should map token endpoint response to SchedulerStatusResponse', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf)
        .mockRejectedValueOnce(new Error('Dedicated endpoint not found'))
        .mockResolvedValueOnce({
          ok: true,
          json: vi.fn().mockResolvedValueOnce({
            ok: true,
            data: {
              scheduler_enabled: true,
              mode: 'active',
              next_run: '2026-03-21T10:00:00Z',
              last_run: '2026-03-20T10:00:00Z',
              last_score: 75,
              last_grade: 'C',
            },
          }),
        } as unknown as Response);

      // Act
      const result = await adapter.getStatus();

      // Assert
      expect(result).toMatchObject({
        enabled: true,
        mode: 'active',
        nextRun: '2026-03-21T10:00:00Z',
        lastRun: '2026-03-20T10:00:00Z',
        interval: 'daily',
        scope: expect.objectContaining({
          type: 'mais',
          paths: ['.claude/'],
        }),
      });
    });

    it('should map inactive mode to disabled', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf)
        .mockRejectedValueOnce(new Error('Dedicated endpoint not found'))
        .mockResolvedValueOnce({
          ok: true,
          json: vi.fn().mockResolvedValueOnce({
            ok: true,
            data: {
              scheduler_enabled: false,
              mode: 'inactive',
              next_run: null,
              last_run: null,
              last_score: null,
              last_grade: null,
            },
          }),
        } as unknown as Response);

      // Act
      const result = await adapter.getStatus();

      // Assert
      expect(result.mode).toBe('disabled');
    });

    it('should handle null next_run and last_run values', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf)
        .mockRejectedValueOnce(new Error('Dedicated endpoint not found'))
        .mockResolvedValueOnce({
          ok: true,
          json: vi.fn().mockResolvedValueOnce({
            ok: true,
            data: {
              scheduler_enabled: false,
              mode: 'disabled',
              next_run: null,
              last_run: null,
              last_score: null,
              last_grade: null,
            },
          }),
        } as unknown as Response);

      // Act
      const result = await adapter.getStatus();

      // Assert
      expect(result.nextRun).toBeUndefined();
      expect(result.lastRun).toBeUndefined();
    });
  });

  describe('configure', () => {
    it('should send config to scheduler endpoint and return success', async () => {
      // Arrange
      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValueOnce({ ok: true }),
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      const config = {
        enabled: true,
        interval: 'weekly' as const,
        time: '10:00',
        scope: { type: 'mais' as const, paths: ['.claude/'] },
      };

      // Act
      const result = await adapter.configure(config);

      // Assert
      expect(result.ok).toBe(true);
      expect(fetchWithCsrf).toHaveBeenCalledWith(
        `${baseUrl}/api/audit/scheduler/config`,
        expect.objectContaining({
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(config),
        })
      );
    });

    it('should return error response when configure fails', async () => {
      // Arrange
      const mockResponse = {
        ok: false,
        status: 400,
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      const config = {
        enabled: true,
        interval: 'monthly' as const,
        time: '10:00',
        scope: { type: 'webos' as const, paths: ['.'] },
      };

      // Act
      const result = await adapter.configure(config);

      // Assert
      expect(result.ok).toBe(false);
    });

    it('should handle network errors during configure', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockRejectedValueOnce(new Error('Network error'));

      const config = {
        enabled: false,
        interval: 'daily' as const,
        time: '00:00',
        scope: { type: 'full' as const, paths: [] },
      };

      // Act
      const result = await adapter.configure(config);

      // Assert
      expect(result.ok).toBe(false);
    });

    it('should include optional AuditOptions in config', async () => {
      // Arrange
      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValueOnce({ ok: true }),
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      const config = {
        enabled: true,
        interval: 'daily' as const,
        time: '10:00',
        scope: { type: 'mais' as const, paths: ['.claude/'] },
        options: {
          deepAnalysis: true,
          llmAnalysis: false,
          generateReport: true,
          format: 'json' as const,
        },
      };

      // Act
      await adapter.configure(config);

      // Assert
      expect(fetchWithCsrf).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: JSON.stringify(config),
        })
      );
    });
  });

  describe('runNow', () => {
    it('should trigger immediate run and return runId from dedicated endpoint', async () => {
      // Arrange
      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValueOnce({
          ok: true,
          runId: 'run-2026-03-20-123456',
        }),
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      // Act
      const result = await adapter.runNow();

      // Assert
      expect(result.runId).toBe('run-2026-03-20-123456');
      expect(fetchWithCsrf).toHaveBeenCalledWith(
        `${baseUrl}/api/audit/scheduler/run-now`,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        })
      );
    });

    it('should return runId from nested data field', async () => {
      // Arrange
      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValueOnce({
          ok: true,
          data: { runId: 'nested-run-id-789' },
        }),
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      // Act
      const result = await adapter.runNow();

      // Assert
      expect(result.runId).toBe('nested-run-id-789');
    });

    it('should generate client-side runId when endpoint fails', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf).mockRejectedValueOnce(new Error('Endpoint unavailable'));

      // Act
      const result = await adapter.runNow();

      // Assert
      expect(result.runId).toMatch(/^client-\d+-[a-z0-9]+$/);
    });

    it('should generate client-side runId when response is not ok', async () => {
      // Arrange
      const mockResponse = {
        ok: false,
        status: 500,
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      // Act
      const result = await adapter.runNow();

      // Assert
      expect(result.runId).toMatch(/^client-\d+-[a-z0-9]+$/);
    });

    it('should generate client-side runId when endpoint returns empty response', async () => {
      // Arrange
      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValueOnce({}),
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      // Act
      const result = await adapter.runNow();

      // Assert
      expect(result.runId).toMatch(/^client-\d+-[a-z0-9]+$/);
    });

    it('should generate unique client-side runIds', async () => {
      // Arrange
      vi.mocked(fetchWithCsrf)
        .mockRejectedValueOnce(new Error('Endpoint unavailable'))
        .mockRejectedValueOnce(new Error('Endpoint unavailable'));

      // Act
      const result1 = await adapter.runNow();
      const result2 = await adapter.runNow();

      // Assert
      expect(result1.runId).not.toBe(result2.runId);
      expect(result1.runId).toMatch(/^client-/);
      expect(result2.runId).toMatch(/^client-/);
    });

    it('should prefer top-level runId over nested', async () => {
      // Arrange
      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValueOnce({
          ok: true,
          runId: 'top-level-id',
          data: { runId: 'nested-id' },
        }),
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      // Act
      const result = await adapter.runNow();

      // Assert
      expect(result.runId).toBe('top-level-id');
    });

    it('should use nested runId when top-level is missing', async () => {
      // Arrange
      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValueOnce({
          ok: true,
          data: { runId: 'only-nested-id' },
        }),
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      // Act
      const result = await adapter.runNow();

      // Assert
      expect(result.runId).toBe('only-nested-id');
    });
  });

  describe('baseUrl handling', () => {
    it('should use baseUrl prefix for all API calls', async () => {
      // Arrange
      const customUrl = 'http://custom.example.com:8080';
      const customAdapter = new SchedulerAdapter(customUrl);
      const mockResponse = {
        ok: false,
        status: 404,
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      // Act
      await customAdapter.getStatus();

      // Assert
      expect(fetchWithCsrf).toHaveBeenCalledWith(
        `${customUrl}/api/audit/scheduler/status`,
        expect.any(Object)
      );
    });

    it('should handle empty baseUrl', async () => {
      // Arrange
      const emptyAdapter = new SchedulerAdapter('');
      const mockResponse = {
        ok: false,
        status: 404,
      } as unknown as Response;

      vi.mocked(fetchWithCsrf).mockResolvedValueOnce(mockResponse);

      // Act
      await emptyAdapter.getStatus();

      // Assert
      expect(fetchWithCsrf).toHaveBeenCalledWith(
        '/api/audit/scheduler/status',
        expect.any(Object)
      );
    });
  });

  describe('error logging', () => {
    it('should log errors when getStatus fails', async () => {
      // Arrange
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(fetchWithCsrf)
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Fallback error'));

      // Act
      await adapter.getStatus();

      // Assert
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('should log warnings when runNow falls back to client runId', async () => {
      // Arrange
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.mocked(fetchWithCsrf).mockRejectedValueOnce(new Error('Endpoint unavailable'));

      // Act
      await adapter.runNow();

      // Assert
      expect(consoleWarnSpy).toHaveBeenCalled();
      consoleWarnSpy.mockRestore();
    });

    it('should log errors when configure fails', async () => {
      // Arrange
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(fetchWithCsrf).mockRejectedValueOnce(new Error('Configure failed'));

      const config = {
        enabled: true,
        interval: 'daily' as const,
        time: '10:00',
        scope: { type: 'mais' as const, paths: ['.claude/'] },
      };

      // Act
      await adapter.configure(config);

      // Assert
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('integration scenarios', () => {
    it('should handle a full workflow: get status, configure, run now', async () => {
      // Arrange
      const statusResponse = {
        ok: true,
        json: vi.fn().mockResolvedValueOnce({
          ok: true,
          data: {
            scheduler_enabled: false,
            mode: 'disabled',
            next_run: null,
            last_run: null,
            last_score: null,
            last_grade: null,
          },
        }),
      } as unknown as Response;

      const configResponse = {
        ok: true,
      } as unknown as Response;

      const runResponse = {
        ok: true,
        json: vi.fn().mockResolvedValueOnce({
          ok: true,
          runId: 'manual-run-2026-03-20',
        }),
      } as unknown as Response;

      vi.mocked(fetchWithCsrf)
        .mockRejectedValueOnce(new Error('Dedicated endpoint not found'))
        .mockResolvedValueOnce(statusResponse)
        .mockResolvedValueOnce(configResponse)
        .mockResolvedValueOnce(runResponse);

      // Act
      const status = await adapter.getStatus();
      expect(status.mode).toBe('disabled');

      const config = {
        enabled: true,
        interval: 'daily' as const,
        time: '10:00',
        scope: { type: 'mais' as const, paths: ['.claude/'] },
      };
      const configResult = await adapter.configure(config);
      expect(configResult.ok).toBe(true);

      const runResult = await adapter.runNow();
      expect(runResult.runId).toBe('manual-run-2026-03-20');

      // Assert
      expect(fetchWithCsrf).toHaveBeenCalledTimes(4);
    });
  });
});
