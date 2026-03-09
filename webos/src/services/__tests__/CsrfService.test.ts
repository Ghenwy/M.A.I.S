/**
 * CsrfService.test.ts
 * Unit tests for CSRF token fetch, caching, dedup, and fetchWithCsrf wrapper.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeFetchMock(
  responses: Array<{ ok?: boolean; status?: number; json?: object }>,
): ReturnType<typeof vi.fn> {
  let call = 0;
  return vi.fn(async () => {
    const r = responses[call] ?? responses[responses.length - 1];
    call++;
    return {
      ok: r.ok ?? true,
      status: r.status ?? 200,
      json: async () => r.json ?? {},
      clone: () => ({
        json: async () => r.json ?? {},
      }),
      headers: new Headers(),
    } as unknown as Response;
  });
}

// ---------------------------------------------------------------------------

describe('CsrfService', () => {
  beforeEach(() => {
    // Each test gets a fresh module with cleared module-level state
    vi.resetModules();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  // -------------------------------------------------------------------------
  // getCsrfToken
  // -------------------------------------------------------------------------

  describe('getCsrfToken()', () => {
    it('should fetch from /api/csrf-token and return the token', async () => {
      // Arrange
      const fetchMock = makeFetchMock([{ json: { ok: true, token: 'abc123' } }]);
      vi.stubGlobal('fetch', fetchMock);
      const { getCsrfToken } = await import('../CsrfService');

      // Act
      const token = await getCsrfToken();

      // Assert
      expect(token).toBe('abc123');
      expect(fetchMock).toHaveBeenCalledWith('/api/csrf-token');
    });

    it('should cache the token on second call (no second fetch)', async () => {
      // Arrange
      const fetchMock = makeFetchMock([{ json: { ok: true, token: 'cached-token' } }]);
      vi.stubGlobal('fetch', fetchMock);
      const { getCsrfToken } = await import('../CsrfService');

      // Act
      await getCsrfToken();
      await getCsrfToken();

      // Assert — only one fetch despite two calls
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should throw when server returns ok=false', async () => {
      // Arrange
      const fetchMock = makeFetchMock([{ json: { ok: false } }]);
      vi.stubGlobal('fetch', fetchMock);
      const { getCsrfToken } = await import('../CsrfService');

      // Act + Assert
      await expect(getCsrfToken()).rejects.toThrow('Failed to get CSRF token');
    });

    it('should throw when fetch itself fails', async () => {
      // Arrange
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network error')));
      const { getCsrfToken } = await import('../CsrfService');

      // Act + Assert
      await expect(getCsrfToken()).rejects.toThrow('network error');
    });
  });

  // -------------------------------------------------------------------------
  // dedup: concurrent calls return same promise
  // -------------------------------------------------------------------------

  describe('getCsrfToken() dedup', () => {
    it('should not issue two fetches for concurrent calls', async () => {
      // Arrange
      let resolveToken!: (value: Response) => void;
      const pendingFetch = new Promise<Response>(resolve => {
        resolveToken = resolve;
      });
      const fetchMock = vi.fn().mockReturnValue(pendingFetch);
      vi.stubGlobal('fetch', fetchMock);
      const { getCsrfToken } = await import('../CsrfService');

      // Act — fire two concurrent calls
      const p1 = getCsrfToken();
      const p2 = getCsrfToken();

      // Resolve the pending fetch
      resolveToken({
        json: async () => ({ ok: true, token: 'shared-token' }),
      } as unknown as Response);

      const [r1, r2] = await Promise.all([p1, p2]);

      // Assert — only one fetch was made
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(r1).toBe('shared-token');
      expect(r2).toBe('shared-token');
    });
  });

  // -------------------------------------------------------------------------
  // clearCsrfToken
  // -------------------------------------------------------------------------

  describe('clearCsrfToken()', () => {
    it('should force a new fetch after cache is cleared', async () => {
      // Arrange
      const fetchMock = makeFetchMock([
        { json: { ok: true, token: 'first-token' } },
        { json: { ok: true, token: 'second-token' } },
      ]);
      vi.stubGlobal('fetch', fetchMock);
      const { getCsrfToken, clearCsrfToken } = await import('../CsrfService');

      // Act
      await getCsrfToken();
      clearCsrfToken();
      const second = await getCsrfToken();

      // Assert
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(second).toBe('second-token');
    });
  });

  // -------------------------------------------------------------------------
  // fetchWithCsrf
  // -------------------------------------------------------------------------

  describe('fetchWithCsrf() POST', () => {
    it('should add x-csrf-token header on POST requests', async () => {
      // Arrange
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true, status: 200, json: async () => ({ ok: true, token: 'tok' }),
        clone: () => ({ json: async () => ({}) }),
        headers: new Headers(),
      } as unknown as Response);
      vi.stubGlobal('fetch', fetchMock);
      const { fetchWithCsrf } = await import('../CsrfService');

      // Act
      await fetchWithCsrf('/api/data', { method: 'POST', body: '{}' });

      // Assert — second call is the actual request with CSRF header
      const calls = fetchMock.mock.calls;
      const postCall = calls.find(c => c[0] === '/api/data');
      expect(postCall).toBeDefined();
      const headers = postCall![1]?.headers as Record<string, string>;
      expect(headers['x-csrf-token']).toBeDefined();
    });
  });

  describe('fetchWithCsrf() GET', () => {
    it('should NOT add CSRF header on GET requests', async () => {
      // Arrange
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true, status: 200, json: async () => ({}),
        clone: () => ({ json: async () => ({}) }),
        headers: new Headers(),
      } as unknown as Response);
      vi.stubGlobal('fetch', fetchMock);
      const { fetchWithCsrf } = await import('../CsrfService');

      // Act
      await fetchWithCsrf('/api/read', { method: 'GET' });

      // Assert — fetch called once, no token fetch was triggered
      const getCall = fetchMock.mock.calls.find(c => c[0] === '/api/read');
      expect(getCall).toBeDefined();
      const headers = (getCall![1]?.headers ?? {}) as Record<string, string>;
      expect(headers['x-csrf-token']).toBeUndefined();
    });
  });

  describe('fetchWithCsrf() 403 retry', () => {
    it('should refetch token and retry on 403 with CSRF_INVALID error', async () => {
      // Arrange
      let callCount = 0;
      const fetchMock = vi.fn().mockImplementation(async (url: string) => {
        callCount++;
        if (url === '/api/csrf-token') {
          return {
            ok: true,
            json: async () => ({ ok: true, token: `token-${callCount}` }),
          } as unknown as Response;
        }
        // First POST attempt: 403 with CSRF error
        if (callCount === 2) {
          return {
            ok: false,
            status: 403,
            json: async () => ({ error: { code: 'CSRF_INVALID' } }),
            clone() { return this; },
            headers: new Headers(),
          } as unknown as Response;
        }
        // Retry succeeds
        return {
          ok: true,
          status: 200,
          json: async () => ({}),
          clone: () => ({ json: async () => ({}) }),
          headers: new Headers(),
        } as unknown as Response;
      });
      vi.stubGlobal('fetch', fetchMock);
      const { fetchWithCsrf } = await import('../CsrfService');

      // Act
      const res = await fetchWithCsrf('/api/data', { method: 'POST' });

      // Assert — should have retried and succeeded
      expect(res.status).toBe(200);
    });
  });
});
