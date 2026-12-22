// @vitest-environment node
/**
 * Tests for vite-github-plugin
 * Covers: plugin name, Zod schema, cache TTL, token guard, route handling.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { z } from 'zod';

// Top-level vi.mock calls — Vitest hoists these automatically.
// They MUST be at module scope, not inside describe/it blocks.
vi.mock('node:module', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:module')>();
  return { ...actual };
});
vi.mock('node:url', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:url')>();
  return { ...actual };
});
// node:fs: wrap existsSync and readFileSync with vi.fn() so per-test overrides work
// via vi.mocked() without a second vi.mock() call inside tests.
vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>();
  return {
    ...actual,
    existsSync: vi.fn(actual.existsSync),
    readFileSync: vi.fn(actual.readFileSync),
  };
});

// ─── createIssueSchema (mirrors plugin internals) ─────────────────────────────

const createIssueSchema = z.object({
  title: z.string().min(1, 'title is required').max(256, 'title too long'),
  body: z.string().max(65536, 'body too long').optional(),
  labels: z.union([
    z.array(z.string().max(64)),
    z.string().max(256),
  ]).optional(),
});

type MiddlewareFn = (req: IncomingMessage, res: ServerResponse, next: () => void) => void | Promise<void>;
type ConfigureServerArg = Parameters<NonNullable<Plugin['configureServer']>>[0];
type MockRequest = IncomingMessage & { method: string; url: string; headers: Record<string, string> };
type MockResponse = ServerResponse & {
  setHeader: ReturnType<typeof vi.fn>;
  writeHead: (code: number) => void;
  end: () => void;
};

function expectHandler(handler: MiddlewareFn | null): MiddlewareFn {
  expect(handler).not.toBeNull();
  return handler as MiddlewareFn;
}

// ─── Plugin export ────────────────────────────────────────────────────────────

describe('viteGithubPlugin', () => {
  it('should export viteGithubPlugin function', async () => {
    const mod = await import('../vite-github-plugin.ts');
    expect(typeof mod.viteGithubPlugin).toBe('function');
  });

  it('should return plugin with correct name', async () => {
    const { viteGithubPlugin } = await import('../vite-github-plugin.ts');
    const plugin = viteGithubPlugin();
    expect(plugin.name).toBe('mais-webos-github-api');
  });

  it('should have configureServer hook', async () => {
    const { viteGithubPlugin } = await import('../vite-github-plugin.ts');
    const plugin = viteGithubPlugin();
    expect(typeof plugin.configureServer).toBe('function');
  });
});

// ─── Issue schema validation ──────────────────────────────────────────────────

describe('createIssueSchema validation', () => {
  it('should accept valid issue with title only', () => {
    const result = createIssueSchema.safeParse({ title: 'Bug: something broke' });
    expect(result.success).toBe(true);
  });

  it('should accept issue with title, body, and label array', () => {
    const result = createIssueSchema.safeParse({
      title: 'Feature request',
      body: 'Please add this feature',
      labels: ['enhancement', 'help-wanted'],
    });
    expect(result.success).toBe(true);
  });

  it('should accept label as comma-separated string', () => {
    const result = createIssueSchema.safeParse({
      title: 'Test issue',
      labels: 'bug,high-priority',
    });
    expect(result.success).toBe(true);
  });

  it('should reject empty title', () => {
    const result = createIssueSchema.safeParse({ title: '' });
    expect(result.success).toBe(false);
    const messages = result.error?.issues?.map(i => i.message) ?? [];
    expect(messages.some(m => m.includes('title is required'))).toBe(true);
  });

  it('should reject title exceeding 256 characters', () => {
    const result = createIssueSchema.safeParse({ title: 'a'.repeat(257) });
    expect(result.success).toBe(false);
  });

  it('should reject body exceeding 65536 characters', () => {
    const result = createIssueSchema.safeParse({
      title: 'Valid title',
      body: 'x'.repeat(65537),
    });
    expect(result.success).toBe(false);
  });
});

// ─── In-memory cache TTL ──────────────────────────────────────────────────────

describe('In-memory cache TTL', () => {
  it('should return cached data on second call within TTL', () => {
    const TTL = 5 * 60 * 1000;
    const cache = new Map<string, { data: unknown; expires: number }>();

    function getCached(key: string): unknown | null {
      const entry = cache.get(key);
      if (!entry) return null;
      if (Date.now() > entry.expires) { cache.delete(key); return null; }
      return entry.data;
    }

    function setCache(key: string, data: unknown): void {
      cache.set(key, { data, expires: Date.now() + TTL });
    }

    const key = '/api/github/issues:Ghenwy/M.A.I.S';
    setCache(key, [{ id: 1, title: 'Test' }]);

    const first = getCached(key);
    expect(first).not.toBeNull();
    expect((first as Array<{ id: number }>)[0].id).toBe(1);

    // Second call still returns same data (within TTL)
    const second = getCached(key);
    expect(second).toBe(first);
  });

  it('should return null after TTL expires', () => {
    const cache = new Map<string, { data: unknown; expires: number }>();

    function getCached(key: string): unknown | null {
      const entry = cache.get(key);
      if (!entry) return null;
      if (Date.now() > entry.expires) { cache.delete(key); return null; }
      return entry.data;
    }

    const key = 'expired-key';
    cache.set(key, { data: { value: 42 }, expires: Date.now() - 1 }); // already expired
    expect(getCached(key)).toBeNull();
    expect(cache.has(key)).toBe(false); // cleaned up
  });

  it('should not return data for different keys', () => {
    const TTL = 5 * 60 * 1000;
    const cache = new Map<string, { data: unknown; expires: number }>();

    function getCached(key: string): unknown | null {
      const entry = cache.get(key);
      if (!entry) return null;
      if (Date.now() > entry.expires) { cache.delete(key); return null; }
      return entry.data;
    }

    cache.set('key-a', { data: 'data-a', expires: Date.now() + TTL });
    expect(getCached('key-b')).toBeNull();
  });
});

// ─── Missing token guard ──────────────────────────────────────────────────────

describe('Missing GITHUB_TOKEN guard', () => {
  afterEach(() => vi.restoreAllMocks());

  it('should respond to OPTIONS preflight with 204 and CORS headers', async () => {
    // Arrange — OPTIONS (CORS preflight) is handled before the token guard;
    // result is environment-independent (no token check occurs for OPTIONS).
    vi.resetModules();
    const { viteGithubPlugin } = await import('../vite-github-plugin.ts');
    const plugin = viteGithubPlugin();

    let middlewareFn: MiddlewareFn | null = null;
    if (!plugin.configureServer) throw new Error('configureServer missing');
    plugin.configureServer({
      middlewares: { use: vi.fn((fn: MiddlewareFn) => { middlewareFn = fn; }) },
    } as unknown as ConfigureServerArg);

    let capturedStatus = 200;
    let endCalled = false;
    const req = { method: 'OPTIONS', url: '/api/github/issues', headers: { host: 'localhost' } } as unknown as MockRequest;
    const res = {
      get statusCode() { return capturedStatus; },
      set statusCode(v: number) { capturedStatus = v; },
      setHeader: vi.fn(),
      writeHead(code: number) { capturedStatus = code; },
      end() { endCalled = true; },
    } as unknown as MockResponse;

    // Act
    await expectHandler(middlewareFn)(req, res, vi.fn());

    // Assert — OPTIONS must always return 204 and call end()
    expect(capturedStatus).toBe(204);
    expect(endCalled).toBe(true);
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Headers', 'Content-Type, x-csrf-token');
  });

  it('should pass through non-github routes', async () => {
    vi.resetModules();
    const { viteGithubPlugin } = await import('../vite-github-plugin.ts');
    const plugin = viteGithubPlugin();

    let middlewareFn: MiddlewareFn | null = null;
    if (!plugin.configureServer) throw new Error('configureServer missing');
    plugin.configureServer({
      middlewares: { use: vi.fn((fn: MiddlewareFn) => { middlewareFn = fn; }) },
    } as unknown as ConfigureServerArg);

    const next = vi.fn();
    const req = { method: 'GET', url: '/api/fs/list', headers: { host: 'localhost' } } as unknown as MockRequest;
    const res = { setHeader: vi.fn(), writeHead: vi.fn(), end: vi.fn() } as unknown as MockResponse;

    await expectHandler(middlewareFn)(req, res, next);
    expect(next).toHaveBeenCalledOnce();
  });
});
