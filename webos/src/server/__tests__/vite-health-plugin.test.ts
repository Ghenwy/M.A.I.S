// @vitest-environment node
/**
 * Tests for vite-health-plugin
 * Covers: plugin name, /api/health, /api/ready, method validation, pass-through.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

type MiddlewareFn = (req: IncomingMessage, res: ServerResponse, next: () => void) => void | Promise<void>;
type ConfigureServerArg = Parameters<NonNullable<Plugin['configureServer']>>[0];
type MockRequest = IncomingMessage & {
  method: string;
  url: string;
  headers: Record<string, string>;
  socket: { remoteAddress: string };
};

function makeReq(method: string, url: string): MockRequest {
  return { method, url, headers: {}, socket: { remoteAddress: '127.0.0.1' } } as unknown as MockRequest;
}

function expectHandler(handler: MiddlewareFn | undefined, route: string): MiddlewareFn {
  expect(handler, `Missing handler for ${route}`).toBeDefined();
  return handler as MiddlewareFn;
}

function captureRes() {
  const chunks: string[] = [];
  let statusCode = 200;
  const headers: Record<string, string> = {};
  const res = {
    get statusCode() { return statusCode; },
    set statusCode(v: number) { statusCode = v; },
    setHeader(k: string, v: string) { headers[k] = v; },
    end(data?: string) { if (data) chunks.push(data); },
  } as unknown as ServerResponse;
  return { res, chunks, get statusCode() { return statusCode; }, headers };
}

// ─── Plugin ───────────────────────────────────────────────────────────────────

describe('viteHealthPlugin', () => {
  afterEach(() => vi.restoreAllMocks());

  it('should export viteHealthPlugin function', async () => {
    const mod = await import('../vite-health-plugin.ts');
    expect(typeof mod.viteHealthPlugin).toBe('function');
  });

  it('should return plugin with correct name', async () => {
    const { viteHealthPlugin } = await import('../vite-health-plugin.ts');
    const plugin = viteHealthPlugin();
    expect(plugin.name).toBe('vite-plugin-health');
  });
});

// ─── /api/health ─────────────────────────────────────────────────────────────

describe('/api/health endpoint', () => {
  afterEach(() => vi.restoreAllMocks());

  async function callHealth(method = 'GET') {
    const { viteHealthPlugin } = await import('../vite-health-plugin.ts');
    const plugin = viteHealthPlugin();

    const handlers: Map<string, MiddlewareFn> = new Map();
    const fakeServer = {
      middlewares: {
        use: vi.fn((path: string, fn: MiddlewareFn) => { handlers.set(path, fn); }),
      },
    };
    if (!plugin.configureServer) throw new Error('configureServer missing');
    plugin.configureServer(fakeServer as unknown as ConfigureServerArg);

    const { res, chunks, headers } = captureRes();
    const handler = expectHandler(handlers.get('/api/health'), '/api/health');
    handler(makeReq(method, '/api/health'), res, vi.fn());

    return { chunks, headers, res };
  }

  it('should return 200 with status:ok on GET', async () => {
    const { chunks, res } = await callHealth('GET');
    const body = JSON.parse(chunks.join(''));
    expect(res.statusCode).toBe(200);
    expect(body.status).toBe('ok');
  });

  it('should return timestamp in response', async () => {
    const { chunks } = await callHealth('GET');
    const body = JSON.parse(chunks.join(''));
    expect(body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('should return 405 for non-GET method', async () => {
    const { chunks, res } = await callHealth('POST');
    const body = JSON.parse(chunks.join(''));
    expect(res.statusCode).toBe(405);
    expect(body.error).toContain('Method not allowed');
  });

  it('should include uptime in response', async () => {
    const { chunks } = await callHealth('GET');
    const body = JSON.parse(chunks.join(''));
    expect(typeof body.uptime).toBe('number');
    expect(body.uptime).toBeGreaterThanOrEqual(0);
  });
});

// ─── /api/ready ──────────────────────────────────────────────────────────────

describe('/api/ready endpoint', () => {
  afterEach(() => vi.restoreAllMocks());

  async function callReady(method = 'GET') {
    vi.resetModules();
    const { viteHealthPlugin } = await import('../vite-health-plugin.ts');
    const plugin = viteHealthPlugin();

    const handlers: Map<string, MiddlewareFn> = new Map();
    const fakeServer = {
      middlewares: {
        use: vi.fn((path: string, fn: MiddlewareFn) => { handlers.set(path, fn); }),
      },
    };
    if (!plugin.configureServer) throw new Error('configureServer missing');
    plugin.configureServer(fakeServer as unknown as ConfigureServerArg);

    const { res, chunks } = captureRes();
    const handler = expectHandler(handlers.get('/api/ready'), '/api/ready');
    await handler(makeReq(method, '/api/ready'), res, vi.fn());

    return { chunks, res };
  }

  it('should return 200 with ready:true (or status:ready)', async () => {
    const { chunks, res } = await callReady('GET');
    const body = JSON.parse(chunks.join(''));
    // Plugin returns { status: 'ready', checks, timestamp }
    expect(res.statusCode).toBe(200);
    expect(body.status).toBe('ready');
  });

  it('should include checks object', async () => {
    const { chunks } = await callReady('GET');
    const body = JSON.parse(chunks.join(''));
    expect(body.checks).toBeDefined();
    expect(typeof body.checks).toBe('object');
  });
});
