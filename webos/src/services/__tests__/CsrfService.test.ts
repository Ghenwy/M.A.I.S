/**
 * CsrfService.test.ts
 * Unit tests for CSRF token fetch, caching, dedup, and fetchWithCsrf wrapper.
 *
 * H-01/H-02: server delivers the token via Set-Cookie header (double-submit cookie).
 * The JSON response body only contains { ok: true } — no token field.
 * Tests stub document.cookie getter to simulate the server-issued csrf_token cookie.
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

/** Stub document.cookie getter to expose a csrf_token cookie with the given value. */
function stubCsrfCookie(value: string): void {
  vi.spyOn(document, 'cookie', 'get').mockReturnValue(`csrf_token=${value}`);
}

function expectCall<T>(value: T | undefined): T {
  expect(value).toBeDefined();
  if (value === undefined) {
    throw new Error('Expected fetch call to be present');
  }
  return value;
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
    it('should fetch from /api/csrf-token and return the token from cookie', async () => {
      // Arrange — cookie holds the token; JSON body only confirms ok=true
      stubCsrfCookie('abc123');
      const fetchMock = makeFetchMock([{ json: { ok: true } }]);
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
      stubCsrfCookie('cached-token');
      const fetchMock = makeFetchMock([{ json: { ok: true } }]);
      vi.stubGlobal('fetch', fetchMock);
      const { getCsrfToken } = await import('../CsrfService');

      // Act
      await getCsrfToken();
      await getCsrfToken();

      // Assert — only one fetch despite two calls
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should throw when server returns ok=false', async () => {
      // Arrange — no cookie needed: throws before readCsrfCookie() is reached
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
      stubCsrfCookie('shared-token');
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

      // Resolve the pending fetch — token comes from cookie, not JSON body
      resolveToken({
        json: async () => ({ ok: true }),
      } as unknown as Response);

      const [r1, r2] = await Promise.all([p1, p2]);

      // Assert — only one fetch was made, both callers get the cookie value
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
      // Arrange — cookie returns different value on each getCsrfToken() invocation
      vi.spyOn(document, 'cookie', 'get')
        .mockReturnValueOnce('csrf_token=first-token')
        .mockReturnValue('csrf_token=second-token');
      const fetchMock = makeFetchMock([
        { json: { ok: true } },
        { json: { ok: true } },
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
      stubCsrfCookie('tok');
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true, status: 200, json: async () => ({ ok: true }),
        clone: () => ({ json: async () => ({}) }),
        headers: new Headers(),
      } as unknown as Response);
      vi.stubGlobal('fetch', fetchMock);
      const { fetchWithCsrf } = await import('../CsrfService');

      // Act
      await fetchWithCsrf('/api/data', { method: 'POST', body: '{}' });

      // Assert — the actual request carries the CSRF header
      const calls = fetchMock.mock.calls;
      const postCall = expectCall(calls.find(c => c[0] === '/api/data'));
      const headers = postCall[1]?.headers as Record<string, string>;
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

      // Assert — fetch called once, no token fetch triggered
      const getCall = expectCall(fetchMock.mock.calls.find(c => c[0] === '/api/read'));
      const headers = (getCall[1]?.headers ?? {}) as Record<string, string>;
      expect(headers['x-csrf-token']).toBeUndefined();
    });
  });

  describe('fetchWithCsrf() 403 retry', () => {
    it('should refetch token and retry on 403 with CSRF_INVALID error', async () => {
      // Arrange — cookie provides the token for both CSRF endpoint calls
      stubCsrfCookie('test-token');
      let callCount = 0;
      const fetchMock = vi.fn().mockImplementation(async (url: string) => {
        callCount++;
        if (url === '/api/csrf-token') {
          // token comes from cookie, body only needs ok:true
          return {
            ok: true,
            json: async () => ({ ok: true }),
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
