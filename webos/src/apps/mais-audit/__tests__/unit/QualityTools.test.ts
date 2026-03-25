/**
 * MAIS Audit - Quality Tools Unit Tests (P1-6)
 *
 * ATDD RED: Verifies that invokeQualityTool routes through QualityPort
 * with real commands, not echo stubs.
 *
 * P1-7: TokenAdapter division-by-zero guard tests.
 * P1-8: GapAnalysisSchema tightening tests.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ── Mock CsrfService ────────────────────────────────────────────────────────
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn()
}));

import { fetchWithCsrf } from '../../../../services/CsrfService';
import { QualityAdapter } from '../../adapters/QualityAdapter';
import { TokenAdapter } from '../../adapters/TokenAdapter';
import { GapAnalysisSchema } from '../../domain/types';

const mockFetch = fetchWithCsrf as ReturnType<typeof vi.fn>;

// Helper that creates a Response-like object
function makeResponse(body: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => body
  } as unknown as Response;
}

// ============================================================================
// P1-6: Quality Tools — real commands, not echo stubs
// ============================================================================

describe('P1-6: QualityAdapter.runQualityTool()', () => {
  let adapter: QualityAdapter;

  beforeEach(() => {
    adapter = new QualityAdapter('');
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should send real vitest command for flaky-detection tool, not echo', async () => {
    mockFetch.mockResolvedValueOnce(makeResponse({ ok: true, stdout: '', exitCode: 0 }));

    await adapter.runQualityTool('flaky-detection');

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const callArgs = mockFetch.mock.calls[0];
    const body = JSON.parse(callArgs[1].body as string);

    // Must NOT be echo
    expect(body.cmd).not.toBe('echo');
    // Should invoke npx vitest with retry for flaky detection
    expect(body.cmd).toBe('npx');
    expect(body.args).toContain('vitest');
  });

  it('should send real npx command for mutation-testing tool', async () => {
    mockFetch.mockResolvedValueOnce(makeResponse({ ok: true, stdout: '', exitCode: 0 }));

    await adapter.runQualityTool('mutation-testing');

    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string);
    expect(body.cmd).not.toBe('echo');
    expect(body.cmd).toBe('npx');
  });

  it('should send real find/grep command for duplicate-tests tool', async () => {
    mockFetch.mockResolvedValueOnce(makeResponse({ ok: true, stdout: '', exitCode: 0 }));

    await adapter.runQualityTool('duplicate-tests');

    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string);
    expect(body.cmd).not.toBe('echo');
  });

  it('should send real grep command for bug-patterns tool', async () => {
    mockFetch.mockResolvedValueOnce(makeResponse({ ok: true, stdout: '', exitCode: 0 }));

    await adapter.runQualityTool('bug-patterns');

    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string);
    expect(body.cmd).not.toBe('echo');
  });

  it('should return structured result with stdout and exitCode', async () => {
    mockFetch.mockResolvedValueOnce(makeResponse({
      ok: true,
      stdout: 'Test results here',
      exitCode: 0
    }));

    const result = await adapter.runQualityTool('flaky-detection');

    expect(result).toHaveProperty('ok');
    expect(result).toHaveProperty('output');
    expect(result.ok).toBe(true);
    expect(result.output).toBe('Test results here');
  });

  it('should return ok=false on network error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    const result = await adapter.runQualityTool('flaky-detection');

    expect(result.ok).toBe(false);
  });
});

// ============================================================================
// P1-7: TokenAdapter division-by-zero guard
// ============================================================================

describe('P1-7: TokenAdapter division-by-zero guard', () => {
  let adapter: TokenAdapter;

  beforeEach(() => {
    adapter = new TokenAdapter('');
    vi.resetAllMocks();
    // Mock global fetch for TokenAdapter (it uses raw fetch, not fetchWithCsrf)
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return valid score (not NaN) when file ages total is 0', async () => {
    // All file age categories have count=0
    const emptyFileAges = {
      ok: true,
      data: {
        categories: {
          recent: { count: 0, risk: 'low' },
          old: { count: 0, risk: 'medium' },
          ancient: { count: 0, risk: 'critical' }
        }
      }
    };

    const emptyUsageTrends = {
      ok: true,
      data: { data: [], summary: { avg_tokens: 0, peak_tokens: 0, trend: 'stable' } }
    };

    const emptyAuditStatus = {
      ok: true,
      data: {
        scheduler_enabled: false,
        next_run: null,
        last_run: null,
        last_score: null,
        last_grade: null,
        mode: 'disabled'
      }
    };

    (global.fetch as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce({ ok: true, json: async () => emptyFileAges } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => emptyUsageTrends } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => emptyAuditStatus } as Response);

    const health = await adapter.getHealth();

    // Score must be a valid number, never NaN
    expect(Number.isNaN(health.score)).toBe(false);
    // Score should be 0 or a valid fallback, not NaN
    expect(health.score).toBeGreaterThanOrEqual(0);
    expect(health.score).toBeLessThanOrEqual(100);
  });

  it('should return 0 for cascade score when total file count is 0', async () => {
    const emptyFileAges = {
      ok: true,
      data: {
        categories: {}
      }
    };

    const emptyUsageTrends = {
      ok: true,
      data: { data: [] }
    };

    const auditStatus = {
      ok: true,
      data: {
        scheduler_enabled: false,
        next_run: null,
        last_run: null,
        last_score: null,
        last_grade: null,
        mode: 'disabled'
      }
    };

    (global.fetch as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce({ ok: true, json: async () => emptyFileAges } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => emptyUsageTrends } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => auditStatus } as Response);

    const health = await adapter.getHealth();

    // When no file data, score should not be NaN
    expect(Number.isNaN(health.score)).toBe(false);
    // With empty data, cascade and memory default to 50 each
    expect(health.score).toBeGreaterThanOrEqual(0);
  });
});

// ============================================================================
// P1-8: GapAnalysisSchema tightening
// ============================================================================

describe('P1-8: GapAnalysisSchema tightening', () => {
  it('should REJECT an empty object {}', () => {
    const result = GapAnalysisSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('should REJECT when critical fields are missing', () => {
    // Missing: gaps, recommendations, summary
    const result = GapAnalysisSchema.safeParse({
      drifts: []
    });
    expect(result.success).toBe(false);
  });

  it('should ACCEPT a minimal valid object with all required fields', () => {
    const result = GapAnalysisSchema.safeParse({
      gaps: [],
      recommendations: [],
      summary: 'Analysis complete'
    });
    expect(result.success).toBe(true);
  });

  it('should ACCEPT a full valid object', () => {
    const result = GapAnalysisSchema.safeParse({
      gaps: [
        { id: 'G-001', type: 'missing_test', severity: 'high', description: 'No tests' }
      ],
      drifts: [
        { id: 'D-001', type: 'config_drift', severity: 'medium' }
      ],
      recommendations: [
        { action: 'Add tests', priority: 1 }
      ],
      summary: 'Found issues'
    });
    expect(result.success).toBe(true);
  });

  it('should still allow drifts to be optional', () => {
    const result = GapAnalysisSchema.safeParse({
      gaps: [],
      recommendations: [{ action: 'Fix it' }],
      summary: 'ok'
    });
    expect(result.success).toBe(true);
  });

  it('should require summary to be a non-empty string', () => {
    const result = GapAnalysisSchema.safeParse({
      gaps: [],
      recommendations: [],
      summary: ''
    });
    // Empty string should fail .min(1)
    expect(result.success).toBe(false);
  });
});
