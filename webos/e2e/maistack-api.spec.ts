import { test, expect } from '@playwright/test';

// ============================================================
// MaiStack API E2E — CSRF and Shell endpoints (T-01 to T-05)
// Tests the backend API surface without opening the full UI.
// ============================================================

test.describe('MaiStack API — CSRF and Shell endpoints', () => {

  test('T-01: /api/csrf-token returns valid token', async ({ page }) => {
    // Arrange
    await page.goto('/');

    // Act
    const res = await page.evaluate(() =>
      fetch('/api/csrf-token').then(r => r.json())
    );

    // Assert
    expect(res.ok).toBe(true);
    expect(typeof res.token).toBe('string');
    expect(res.token.length).toBeGreaterThan(10);
  });

  test('T-02: /api/shell/exec with CSRF returns stdout for echo', async ({ page }) => {
    // Arrange
    await page.goto('/');

    // Act: fetch CSRF token then execute echo hello
    const result = await page.evaluate(async () => {
      const csrf = await fetch('/api/csrf-token').then(r => r.json());
      const res = await fetch('/api/shell/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf.token },
        body: JSON.stringify({ cmd: 'echo', args: 'hello' }),
      });
      return res.json();
    });

    // Assert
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

  test('T-04: /api/shell/stream returns text/event-stream with stdout and exit event', async ({ page }) => {
    // Arrange
    await page.goto('/');

    // Act: stream echo command and collect full SSE buffer
    const result = await page.evaluate(async () => {
      const csrf = await fetch('/api/csrf-token').then(r => r.json());
      const res = await fetch('/api/shell/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf.token },
        body: JSON.stringify({ cmd: 'echo', args: 'streaming-test' }),
      });
      const contentType = res.headers.get('content-type') ?? '';
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let done = false;
      while (!done) {
        const chunk = await reader.read();
        done = chunk.done;
        if (chunk.value) buffer += decoder.decode(chunk.value, { stream: true });
        if (buffer.includes('"type":"exit"')) break;
      }
      return { contentType, buffer };
    });

    // Assert: must be SSE, contain the echoed word, and include exit event
    expect(result.contentType).toContain('text/event-stream');
    expect(result.buffer).toContain('streaming-test');
    expect(result.buffer).toContain('"type":"exit"');
  });

  test('T-05: /api/shell/exec with claude --version returns non-empty stdout', async ({ page }) => {
    // This test verifies claude CLI is reachable from the server process.
    test.setTimeout(30_000);

    // Arrange
    await page.goto('/');

    // Act
    const result = await page.evaluate(async () => {
      const csrf = await fetch('/api/csrf-token').then(r => r.json());
      const res = await fetch('/api/shell/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf.token },
        body: JSON.stringify({ cmd: 'claude', args: '--version' }),
      });
      return res.json();
    });

    // Assert: command must succeed and stdout must contain version information
    expect(result.ok).toBe(true);
    expect(typeof result.stdout).toBe('string');
    expect(result.stdout.length).toBeGreaterThan(0);
  });

});
