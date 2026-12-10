import { test, expect } from './helpers/api-request';

// ============================================================
// MaiStack API E2E — CSRF and Shell endpoints (T-01 to T-05)
// Tests the backend API surface without opening the full UI.
// ============================================================

test.describe('MaiStack API — CSRF and Shell endpoints', () => {
  function extractCsrfToken(setCookieHeader: string | undefined): string | null {
    if (!setCookieHeader) return null;
    const match = setCookieHeader.match(/(?:^|;\s*|,\s*)csrf_token=([^;,\s]+)/);
    return match?.[1] ?? null;
  }

  async function getCsrfHeaders(request: { get: Function }) {
    const response = await request.get('http://localhost:5173/api/csrf-token');
    expect(response.status()).toBe(200);
    const csrfToken = extractCsrfToken(response.headers()['set-cookie']);
    expect(csrfToken).toBeTruthy();
    return {
      'Content-Type': 'application/json',
      'x-csrf-token': csrfToken!,
    };
  }

  test('T-01: /api/csrf-token returns valid token cookie bootstrap', async ({ request }) => {
    const res = await request.get('http://localhost:5173/api/csrf-token');
    const json = await res.json();
    const csrfToken = extractCsrfToken(res.headers()['set-cookie']);

    expect(res.status()).toBe(200);
    expect(json.ok).toBe(true);
    expect(typeof csrfToken).toBe('string');
    expect(csrfToken!.length).toBeGreaterThan(10);
  });

  test('T-02: /api/shell/exec with CSRF returns stdout for echo', async ({ request, page }) => {
    await page.goto('/');
    const headers = await getCsrfHeaders(request);
    const res = await request.post('http://localhost:5173/api/shell/exec', {
      headers,
      data: { cmd: 'echo', args: ['hello'] },
    });
    const result = await res.json();

    expect(res.status()).toBe(200);
    expect(result.ok).toBe(true);
    expect(result.stdout).toContain('hello');
    expect(result.exitCode).toBe(0);
  });

  test('T-03: /api/shell/exec without CSRF token returns 403', async ({ page }) => {
    // Arrange
    await page.goto('/');

    // Act: POST without x-csrf-token header
    const status = await page.evaluate(async () => {
      const res = await fetch('/api/shell/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cmd: 'echo', args: 'hello' }),
      });
      return res.status;
    });

    // Assert: CSRF middleware must block unauthenticated requests
    expect(status).toBe(403);
  });

  test('T-04: /api/shell/stream returns text/event-stream with stdout and exit event', async ({ request, page }) => {
    await page.goto('/');
    const headers = await getCsrfHeaders(request);
    const res = await request.post('http://localhost:5173/api/shell/stream', {
      headers,
      data: { cmd: 'echo', args: ['streaming-test'] },
    });
    const result = {
      contentType: res.headers()['content-type'] ?? '',
      buffer: await res.text(),
    };

    expect(result.contentType).toContain('text/event-stream');
    expect(result.buffer).toContain('streaming-test');
    expect(result.buffer).toContain('"type":"exit"');
  });

  test('T-05: /api/shell/exec with claude --version returns its version, or a typed error when the CLI is not installed', async ({ request, page }) => {
    // This test verifies claude CLI is reachable from the server process.
    // CI runners have no CLI, and installing one there would make the chat
    // tests spawn a real agent. In that case the contract is a typed error.
    test.setTimeout(30_000);

    await page.goto('/');
    const headers = await getCsrfHeaders(request);
    const res = await request.post('http://localhost:5173/api/shell/exec', {
      headers,
      data: { cmd: 'claude', args: ['--version'] },
    });
    const result = await res.json();

    const cliNotInstalled = result.error?.code === 'SHELL_COMMAND_NOT_FOUND';
    if (cliNotInstalled) {
      test.info().annotations.push({
        type: 'claude-cli',
        description: 'not installed on this server: asserted the typed error instead of the version',
      });
      expect(res.status()).toBe(500);
      expect(result.ok).toBe(false);
      return;
    }

    expect(res.status()).toBe(200);
    expect(result.ok).toBe(true);
    expect(typeof result.stdout).toBe('string');
    expect(result.stdout.length).toBeGreaterThan(0);
  });

});
