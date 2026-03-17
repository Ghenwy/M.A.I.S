/**
 * MAIS Audit - QualityAdapter Unit Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ── Mock CsrfService ────────────────────────────────────────────────────────
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn()
}));

import { fetchWithCsrf } from '../../../../services/CsrfService';
import { QualityAdapter } from '../../adapters/QualityAdapter';

const mockFetch = fetchWithCsrf as ReturnType<typeof vi.fn>;

// Helper that creates a Response-like object
function makeResponse(body: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => body
  } as unknown as Response;
}

describe('QualityAdapter', () => {
  let adapter: QualityAdapter;

  beforeEach(() => {
    adapter = new QualityAdapter('');
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getCoverage()', () => {
    it('should parse vitest JSON stdout and return coverage percentages', async () => {
      const vitestOutput = JSON.stringify({
        coverageMap: {
          total: {
            lines: { pct: 85.5 },
            functions: { pct: 77.0 },
            branches: { pct: 62.3 },
            statements: { pct: 84.1 }
          }
        }
      });

      mockFetch.mockResolvedValueOnce(makeResponse({ ok: true, stdout: vitestOutput }));

      const cov = await adapter.getCoverage();

      expect(cov.lines).toBe(85.5);
      expect(cov.functions).toBe(77.0);
      expect(cov.branches).toBe(62.3);
      expect(cov.statements).toBe(84.1);
    });

    it('should return zero fallback when stdout is empty', async () => {
      mockFetch.mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }));

      const cov = await adapter.getCoverage();

      expect(cov.lines).toBe(0);
      expect(cov.functions).toBe(0);
      expect(cov.branches).toBe(0);
      expect(cov.statements).toBe(0);
    });

    it('should return zero fallback when fetch fails', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const cov = await adapter.getCoverage();

      expect(cov.lines).toBe(0);
      expect(cov.branches).toBe(0);
    });

    it('should return zero fallback on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce(makeResponse({ ok: false }, false));

      const cov = await adapter.getCoverage();

      expect(cov.lines).toBe(0);
    });
  });

  describe('getTestPyramid()', () => {
    it('should classify test files by path into pyramid tiers', async () => {
      const findOutput = [
        'webos/src/apps/foo/__tests__/unit.test.ts',
        'webos/src/apps/foo/__tests__/unit2.test.ts',
        'webos/src/server/capabilities/__tests__/integration.test.ts',
        'webos/src/apps/foo/e2e/foo.spec.ts'
      ].join('\n');

      mockFetch.mockResolvedValueOnce(makeResponse({ ok: true, stdout: findOutput }));

      const pyr = await adapter.getTestPyramid();

      expect(pyr.unit).toBe(2);
      expect(pyr.integration).toBe(1);
      expect(pyr.e2e).toBe(1);
    });

    it('should return zero counts when no test files found', async () => {
      mockFetch.mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }));

      const pyr = await adapter.getTestPyramid();

      expect(pyr.unit).toBe(0);
      expect(pyr.integration).toBe(0);
      expect(pyr.e2e).toBe(0);
    });

    it('should return fallback on network error', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Timeout'));

      const pyr = await adapter.getTestPyramid();

      expect(pyr.unit).toBe(0);
    });
  });

  describe('getFindings()', () => {
    it('should emit high-severity finding when line coverage is below 40%', async () => {
      // First getCoverage call to populate cache
      const vitestOutput = JSON.stringify({
        coverageMap: {
          total: {
            lines: { pct: 35 },
            functions: { pct: 30 },
            branches: { pct: 20 },
            statements: { pct: 33 }
          }
        }
      });
      mockFetch.mockResolvedValueOnce(makeResponse({ ok: true, stdout: vitestOutput }));
      await adapter.getCoverage();

      const findings = await adapter.getFindings();

      const lineFinding = findings.find(f => f.message.includes('Line coverage'));
      expect(lineFinding).toBeDefined();
      expect(lineFinding?.severity).toBe('high');
    });

    it('should emit medium finding when line coverage is between 40% and 80%', async () => {
      const vitestOutput = JSON.stringify({
        coverageMap: {
          total: {
            lines: { pct: 60 },
            functions: { pct: 70 },
            branches: { pct: 55 },
            statements: { pct: 62 }
          }
        }
      });
      mockFetch.mockResolvedValueOnce(makeResponse({ ok: true, stdout: vitestOutput }));
      await adapter.getCoverage();

      const findings = await adapter.getFindings();

      const lineFinding = findings.find(f => f.message.includes('Line coverage'));
      expect(lineFinding?.severity).toBe('medium');
    });

    it('should return no findings when all thresholds are met', async () => {
      const vitestOutput = JSON.stringify({
        coverageMap: {
          total: {
            lines: { pct: 90 },
            functions: { pct: 85 },
            branches: { pct: 60 },
            statements: { pct: 88 }
          }
        }
      });
      mockFetch.mockResolvedValueOnce(makeResponse({ ok: true, stdout: vitestOutput }));
      await adapter.getCoverage();

      const findings = await adapter.getFindings();

      expect(findings.length).toBe(0);
    });
  });
});
