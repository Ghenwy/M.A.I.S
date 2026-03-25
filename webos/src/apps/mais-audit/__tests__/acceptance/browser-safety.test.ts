/**
 * MAIS Audit - P0-1 Acceptance Tests: Browser Safety
 *
 * ATDD RED phase: process.cwd() must never be called in browser context.
 * Domain layer must not reference Node.js APIs.
 * Adapter layer must receive projectRoot from caller, not derive it.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { AuditScope, AuditOptions } from '../../domain/types';
import type { TokenPort, CleanCodePort, LLMPort, SchedulerPort, StoragePort } from '../../domain/ports';
import { AuditOrchestrator } from '../../domain/AuditOrchestrator';
import { resolveProjectRoot } from '../../domain/resolveProjectRoot';

// Mock CsrfService at top level so LLMAdapter picks it up
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn()
}));

import { fetchWithCsrf } from '../../../../services/CsrfService';
const mockFetch = fetchWithCsrf as ReturnType<typeof vi.fn>;

// ── Minimal mock ports ───────────────────────────────────────────────────────

const createMockTokenPort = (): TokenPort => ({
  getHealth: vi.fn().mockResolvedValue({
    score: 80, grade: 'B',
    cascade: { totalTokens: 40000, filesCount: 10 },
    memory: { totalSize: 500000, totalTokens: 10000 },
    sessions: { totalCount: 10, byAge: {} }
  }),
  getFileAges: vi.fn().mockResolvedValue({ categories: {} }),
  getUsageTrends: vi.fn().mockResolvedValue({ data: [] }),
  createSnapshot: vi.fn().mockResolvedValue({ ok: true, path: '' })
});

const createMockCleanCodePort = (): CleanCodePort => ({
  getHealth: vi.fn().mockResolvedValue({
    score: 75, grade: 'C',
    dimensions: { profileCoverage: 80, enrichmentLevel: 60, violationRate: 10, agentCompliance: 90 },
    profileCount: 5, enrichedCount: 3, violationsCount: 2, generated: ''
  }),
  getViolations: vi.fn().mockResolvedValue({ violations: [], summary: { total: 0 } }),
  getProfiles: vi.fn().mockResolvedValue([]),
  getTrend: vi.fn().mockResolvedValue({ available: false })
});

const createMockLLMPort = (): LLMPort => ({
  analyzeGaps: vi.fn().mockResolvedValue({
    gaps: [], drifts: [], recommendations: [], summary: ''
  }),
  generateRemediation: vi.fn().mockResolvedValue([])
});

const createMockSchedulerPort = (): SchedulerPort => ({
  getStatus: vi.fn().mockResolvedValue({ enabled: false, mode: 'disabled' }),
  configure: vi.fn().mockResolvedValue({ ok: true }),
  runNow: vi.fn().mockResolvedValue({ runId: 'run-test' })
});

const createMockStoragePort = (): StoragePort => ({
  saveReport: vi.fn().mockResolvedValue('/reports/test.json'),
  loadReport: vi.fn().mockResolvedValue(null),
  listReports: vi.fn().mockResolvedValue([]),
  saveScheduleConfig: vi.fn().mockResolvedValue(undefined),
  loadScheduleConfig: vi.fn().mockResolvedValue(null)
});

// ── Tests ────────────────────────────────────────────────────────────────────

describe('P0-1: Browser safety - no process.cwd()', () => {

  describe('AuditOrchestrator domain layer', () => {
    let orchestrator: AuditOrchestrator;
    let llmPort: LLMPort;

    beforeEach(() => {
      llmPort = createMockLLMPort();
      orchestrator = new AuditOrchestrator(
        createMockTokenPort(),
        createMockCleanCodePort(),
        llmPort,
        createMockSchedulerPort(),
        createMockStoragePort()
      );
    });

    it('should NOT throw ReferenceError for process when running with LLM analysis', async () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src'] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: true,
        generateReport: false,
        format: 'json'
      };

      // In browser, `process` is undefined. This must not throw.
      const result = await orchestrator.runAudit(scope, options);
      expect(result.status).toBe('completed');
    });

    it('should use a sensible default when scope.paths is empty', async () => {
      const scope: AuditScope = { type: 'webos', paths: [] };
      const options: AuditOptions = {
        deepAnalysis: false,
        llmAnalysis: true,
        generateReport: false,
        format: 'json'
      };

      const result = await orchestrator.runAudit(scope, options);
      expect(result.status).toBe('completed');

      // LLM port should have been called with a projectRoot that is NOT process.cwd()
      const call = (llmPort.analyzeGaps as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(call).toBeDefined();
      const request = call[0] as { projectRoot: string };
      expect(request.projectRoot).toBe('.');
    });
  });

  describe('LLMAdapter adapter layer', () => {
    it('should receive projectRoot from caller, never call process.cwd() internally', async () => {
      const { LLMAdapter } = await import('../../adapters/LLMAdapter');
      const adapter = new LLMAdapter('', 1000);

      // Mock fetchWithCsrf to prevent real network call
      mockFetch.mockRejectedValueOnce(new Error('test'));

      const result = await adapter.generateRemediation({
        findings: [],
        gaps: { gaps: [], drifts: [], recommendations: [], summary: '' }
      });

      // Should gracefully return empty array, not throw ReferenceError
      expect(result).toEqual([]);
    });
  });

  describe('resolveProjectRoot pure function', () => {
    it('should return first path when scope.paths is non-empty', () => {
      const scope: AuditScope = { type: 'webos', paths: ['webos/src', 'other'] };
      expect(resolveProjectRoot(scope)).toBe('webos/src');
    });

    it('should return "." when scope.paths is empty', () => {
      const scope: AuditScope = { type: 'webos', paths: [] };
      expect(resolveProjectRoot(scope)).toBe('.');
    });

    it('should return "." when scope.paths[0] is empty string', () => {
      const scope: AuditScope = { type: 'webos', paths: [''] };
      expect(resolveProjectRoot(scope)).toBe('.');
    });
  });
});
