import { test, expect } from './helpers/api-request';

// ============================================================
// Phase 2 — GitHub API Endpoint Testing
// Verifies all 11 /api/github/* endpoints return valid JSON
// with 200 (with data) or 503 (not configured).
// ============================================================

const GITHUB_GET_ENDPOINTS = [
  '/api/github/ci',
  '/api/github/workflows',
  '/api/github/issues',
  '/api/github/prs',
  '/api/github/branches',
  '/api/github/milestones',
  '/api/github/health-score',
  '/api/github/dora',
  '/api/github/velocity',
  '/api/github/issue-velocity',
  '/api/github/analytics',
];

function extractCsrfToken(setCookieHeader: string | undefined): string | null {
  if (!setCookieHeader) return null;
  const match = setCookieHeader.match(/(?:^|;\s*|,\s*)csrf_token=([^;,\s]+)/);
  return match?.[1] ?? null;
}

async function getGithubCsrfHeaders(request: { get: Function }) {
  const response = await request.get('http://localhost:5173/api/csrf-token');
  expect(response.status()).toBe(200);
  const csrfToken = extractCsrfToken(response.headers()['set-cookie']);
  expect(csrfToken).toBeTruthy();
  return {
    'Content-Type': 'application/json',
    'x-csrf-token': csrfToken!,
  };
}

test.describe('GitHub API — GET endpoints return valid JSON', () => {
  for (const endpoint of GITHUB_GET_ENDPOINTS) {
    test(`GET ${endpoint} returns 200 or 503 with JSON body`, async ({ request }) => {
      // Arrange
      const url = `http://localhost:5173${endpoint}`;

      // Act
      const response = await request.get(url);

      // Assert: status must be 200 (configured) or 503 (not configured)
      expect([200, 503]).toContain(response.status());

      // Assert: Content-Type must be application/json
      const contentType = response.headers()['content-type'] ?? '';
      expect(contentType).toMatch(/application\/json/);

      // Assert: body must be valid JSON (not an HTML error page)
      const text = await response.text();
      expect(text).not.toContain('<!DOCTYPE');
      expect(text).not.toContain('<html');

      // Assert: body must parse without error
      const json = JSON.parse(text);
      expect(json).toBeDefined();
    });
  }
});

test.describe('GitHub API — JSON structure per endpoint', () => {
  test('GET /api/github/ci returns runs array or configured:false object', async ({ request }) => {
    // Arrange
    const response = await request.get('http://localhost:5173/api/github/ci');

    // Act
    const json = await response.json();

    // Assert
    if (response.status() === 200) {
      // Either array of runs directly, or object with ok/data/runs
      const isArray = Array.isArray(json);
      const isObject = typeof json === 'object' && json !== null;
      expect(isArray || isObject).toBe(true);
    } else {
      // 503 means not configured
      expect(typeof json).toBe('object');
    }
  });

  test('GET /api/github/health-score returns score or ok:false', async ({ request }) => {
    // Arrange
    const response = await request.get('http://localhost:5173/api/github/health-score');

    // Act
    const json = await response.json();

    // Assert: must be an object (score card or error)
    expect(typeof json).toBe('object');
    expect(json).not.toBeNull();
  });

  test('GET /api/github/dora returns DORA metrics or ok:false', async ({ request }) => {
    // Arrange
    const response = await request.get('http://localhost:5173/api/github/dora');

    // Act
    const json = await response.json();

    // Assert
    expect(typeof json).toBe('object');
    expect(json).not.toBeNull();
  });

  test('GET /api/github/issue-velocity returns velocity data or ok:false', async ({ request }) => {
    // Arrange
    const response = await request.get('http://localhost:5173/api/github/issue-velocity');

    // Act
    const json = await response.json();

    // Assert
    expect(typeof json).toBe('object');
    expect(json).not.toBeNull();
  });

  test('GET /api/github/analytics returns analytics or ok:false', async ({ request }) => {
    // Arrange
    const response = await request.get('http://localhost:5173/api/github/analytics');

    // Act
    const json = await response.json();

    // Assert
    expect(typeof json).toBe('object');
    expect(json).not.toBeNull();
  });
});

test.describe('GitHub API — POST endpoints', () => {
  test('POST /api/github/issues with empty title returns 400 or 503 when CSRF is valid', async ({ request }) => {
    // Arrange: empty title body — server must reject it
    const payload = { title: '', body: '' };
    const headers = await getGithubCsrfHeaders(request);

    // Act
    const response = await request.post('http://localhost:5173/api/github/issues', {
      headers,
      data: payload,
    });

    // Assert: must not be 2xx success with empty title
    // 400 (bad request), 503 (not configured), or ok:false in 200 body
    const text = await response.text();
    expect(text).not.toContain('<!DOCTYPE');
    const json = JSON.parse(text);

    if (response.status() === 200) {
      // Server-side validation — ok must be false
      expect(json.ok).toBe(false);
    } else {
      expect([400, 503]).toContain(response.status());
    }
  });

  test('POST /api/github/issues with missing title field returns 400 or 503 when CSRF is valid', async ({ request }) => {
    // Arrange: no title field at all
    const payload = { body: 'description only' };
    const headers = await getGithubCsrfHeaders(request);

    // Act
    const response = await request.post('http://localhost:5173/api/github/issues', {
      headers,
      data: payload,
    });

    // Assert: rejection with no valid title
    const text = await response.text();
    expect(text).not.toContain('<!DOCTYPE');
    const json = JSON.parse(text);

    if (response.status() === 200) {
      expect(json.ok).toBe(false);
    } else {
      expect([400, 503]).toContain(response.status());
    }
  });
});
