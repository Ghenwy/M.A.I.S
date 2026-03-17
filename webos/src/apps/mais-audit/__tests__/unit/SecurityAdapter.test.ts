/**
 * MAIS Audit - SecurityAdapter Unit Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ── Mock CsrfService ────────────────────────────────────────────────────────
vi.mock('../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn()
}));

import { fetchWithCsrf } from '../../../../services/CsrfService';
import { SecurityAdapter } from '../../adapters/SecurityAdapter';

const mockFetch = fetchWithCsrf as ReturnType<typeof vi.fn>;

function makeResponse(body: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => body
  } as unknown as Response;
}

describe('SecurityAdapter', () => {
  let adapter: SecurityAdapter;

  beforeEach(() => {
    adapter = new SecurityAdapter('');
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ── Path sanitization ──────────────────────────────────────────────────────

  describe('sanitizePaths (via scan)', () => {
    it('should reject paths with directory traversal (../etc/passwd)', async () => {
      // If the path is rejected, runOwaspGrep/runSecretsGrep return early []
      // so mockFetch is only called for npm audit (once)
      mockFetch.mockResolvedValue(makeResponse({ ok: true, stdout: '' }));

      const result = await adapter.scan({ type: 'mais', paths: ['../etc/passwd'] });

      // Path sanitization dropped the traversal path — only npm audit ran (1 call)
      const shellCalls = mockFetch.mock.calls.filter((c: unknown[]) =>
        typeof c[0] === 'string' && (c[0] as string).includes('/api/shell/exec')
      );
      expect(shellCalls.length).toBe(1); // only npm audit
      expect(result.findings).toHaveLength(0);
    });

    it('should reject paths with shell injection (; rm -rf /)', async () => {
      mockFetch.mockResolvedValue(makeResponse({ ok: true, stdout: '' }));

      const result = await adapter.scan({ type: 'mais', paths: ['; rm -rf /'] });

      const shellCalls = mockFetch.mock.calls.filter((c: unknown[]) =>
        typeof c[0] === 'string' && (c[0] as string).includes('/api/shell/exec')
      );
      expect(shellCalls.length).toBe(1); // only npm audit
      expect(result.findings).toHaveLength(0);
    });

    it('should accept clean relative paths', async () => {
      // 3 calls: owasp grep + secrets grep + npm audit
      mockFetch.mockResolvedValue(makeResponse({ ok: true, stdout: '' }));

      await adapter.scan({ type: 'mais', paths: ['webos/src', '.claude/'] });

      expect(mockFetch).toHaveBeenCalledTimes(3);
    });
  });

  // ── OWASP grep parsing ─────────────────────────────────────────────────────

  describe('OWASP grep output parsing', () => {
    it('should create one finding per matched file', async () => {
      const owaspStdout = [
        'webos/src/apps/foo/Foo.ts',
        'webos/src/apps/bar/Bar.ts'
      ].join('\n');

      // call order: owasp grep, secrets grep, npm audit
      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: owaspStdout }))  // owasp
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))           // secrets
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }));          // npm audit

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      expect(result.findings).toHaveLength(2);
      expect(result.findings[0].category).toBe('security');
      expect(result.findings[0].severity).toBe('high');
      expect(result.findings[0].type).toBe('owasp_pattern');
      expect(result.findings[0].message).toContain('webos/src/apps/foo/Foo.ts');
    });

    it('should return no findings when grep stdout is empty', async () => {
      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }));

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      expect(result.findings.filter(f => f.type === 'owasp_pattern')).toHaveLength(0);
    });

    it('should deduct score per high OWASP finding (8 points each)', async () => {
      const owaspStdout = 'webos/src/util.ts\nwebos/src/helper.ts';

      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: owaspStdout }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }));

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      // 2 high findings -> 100 - 8 - 8 = 84
      expect(result.score).toBe(84);
    });
  });

  // ── Secrets grep parsing ───────────────────────────────────────────────────

  describe('Secrets grep output parsing', () => {
    it('should create secret_detected findings for matched files', async () => {
      const secretsStdout = 'webos/src/config.ts';

      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))           // owasp
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: secretsStdout })) // secrets
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }));           // npm audit

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      expect(result.secretsDetected).toBe(1);
      const secretFinding = result.findings.find(f => f.type === 'secret_detected');
      expect(secretFinding).toBeDefined();
      expect(secretFinding?.severity).toBe('critical');
      expect(secretFinding?.message).toContain('webos/src/config.ts');
    });

    it('should deduct 15 points per detected secret', async () => {
      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: 'file1.ts\nfile2.ts' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }));

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      // 2 secrets -> 100 - 15 - 15 = 70
      expect(result.score).toBe(70);
      expect(result.secretsDetected).toBe(2);
    });
  });

  // ── npm audit JSON parsing ─────────────────────────────────────────────────

  describe('npm audit JSON parsing', () => {
    it('should parse npm audit v7+ metadata.vulnerabilities', async () => {
      const auditJson = JSON.stringify({
        metadata: {
          vulnerabilities: { critical: 1, high: 2, moderate: 3, low: 4, info: 1 }
        }
      });

      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: auditJson }));

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      expect(result.depVulnerabilities.critical).toBe(1);
      expect(result.depVulnerabilities.high).toBe(2);
      expect(result.depVulnerabilities.medium).toBe(3);
      // low + info
      expect(result.depVulnerabilities.low).toBe(5);
    });

    it('should parse legacy npm audit vulnerabilities (top-level)', async () => {
      const auditJson = JSON.stringify({
        vulnerabilities: { critical: 0, high: 1, moderate: 0, low: 2, info: 0 }
      });

      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: auditJson }));

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      expect(result.depVulnerabilities.high).toBe(1);
      expect(result.depVulnerabilities.low).toBe(2);
    });

    it('should deduct score for critical dep vulnerabilities (25 points each)', async () => {
      const auditJson = JSON.stringify({
        metadata: {
          vulnerabilities: { critical: 2, high: 0, moderate: 0, low: 0, info: 0 }
        }
      });

      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: auditJson }));

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      // 2 critical -> 100 - 25 - 25 = 50
      expect(result.score).toBe(50);
    });

    it('should clamp score to 0 on extreme findings', async () => {
      const auditJson = JSON.stringify({
        metadata: {
          vulnerabilities: { critical: 10, high: 10, moderate: 0, low: 0, info: 0 }
        }
      });

      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: auditJson }));

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      expect(result.score).toBe(0);
    });

    it('should return zero vulnerabilities when npm audit stdout is empty', async () => {
      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }));

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      expect(result.depVulnerabilities).toEqual({ critical: 0, high: 0, medium: 0, low: 0 });
    });

    it('should return zero vulnerabilities when npm audit throws', async () => {
      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }))
        .mockRejectedValueOnce(new Error('exec failed'));

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      expect(result.depVulnerabilities).toEqual({ critical: 0, high: 0, medium: 0, low: 0 });
    });
  });

  // ── Graceful degradation ───────────────────────────────────────────────────

  describe('graceful degradation', () => {
    it('should still return score 100 when all 3 scans return no findings', async () => {
      mockFetch.mockResolvedValue(makeResponse({ ok: true, stdout: '' }));

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      expect(result.score).toBe(100);
      expect(result.findings).toHaveLength(0);
      expect(result.owaspPatterns).toHaveLength(0);
    });

    it('should return partial results when one scan rejects (Promise.allSettled)', async () => {
      const owaspStdout = 'webos/src/bad.ts';

      mockFetch
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: owaspStdout }))
        .mockRejectedValueOnce(new Error('grep secrets timeout'))
        .mockResolvedValueOnce(makeResponse({ ok: true, stdout: '' }));

      const result = await adapter.scan({ type: 'webos', paths: ['webos/src'] });

      // OWASP finding should still be present despite secrets scan failure
      expect(result.findings.filter(f => f.type === 'owasp_pattern')).toHaveLength(1);
      expect(result.secretsDetected).toBe(0);
    });
  });
});
