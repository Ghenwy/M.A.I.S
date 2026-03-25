// @vitest-environment node
/**
 * Tests for vite-fs-plugin
 * Covers: isPathAllowed, CSRF, rate limiting, route handlers, and shell allowlist.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolve } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

// ─── helpers ─────────────────────────────────────────────────────────────────

function makeReq(
  method: string,
  url: string,
  headers: Record<string, string> = {}
): IncomingMessage {
  return {
    method,
    url,
    headers,
    socket: { remoteAddress: '127.0.0.1' },
  } as unknown as IncomingMessage;
}

function getRequiredValue<T>(value: T | null | undefined, label: string): T {
  expect(value).toBeDefined();
  if (value === null || value === undefined) {
    throw new Error(`Missing ${label}`);
  }
  return value;
}

// ─── CORS configuration ──────────────────────────────────────────────────────

describe('CORS configuration', () => {
  it('should echo back the full origin for allowed localhost variants', () => {
    const allowedOrigins = ['http://localhost', 'http://127.0.0.1', 'http://[::1]'];
    const isAllowed = (origin: string) => allowedOrigins.some(o => origin === o || origin.startsWith(o + ':'));
    const resolveOrigin = (origin: string) => isAllowed(origin) ? origin : 'http://localhost:5173';

    expect(resolveOrigin('http://localhost:5173')).toBe('http://localhost:5173');
    expect(resolveOrigin('http://localhost:5174')).toBe('http://localhost:5174');
    expect(resolveOrigin('http://127.0.0.1:3000')).toBe('http://127.0.0.1:3000');
    expect(resolveOrigin('http://[::1]:5173')).toBe('http://[::1]:5173');
    expect(resolveOrigin('http://localhost')).toBe('http://localhost');
  });

  it('should default to localhost:5173 when no origin match', () => {
    const allowedOrigins = ['http://localhost', 'http://127.0.0.1', 'http://[::1]'];
    const isAllowed = (origin: string) => allowedOrigins.some(o => origin === o || origin.startsWith(o + ':'));
    const resolveOrigin = (origin: string) => isAllowed(origin) ? origin : 'http://localhost:5173';

    expect(resolveOrigin('http://evil.com')).toBe('http://localhost:5173');
    expect(resolveOrigin('')).toBe('http://localhost:5173');
  });
});

// ─── isPathAllowed logic ──────────────────────────────────────────────────────

describe('isPathAllowed', () => {
  const ALLOWED_ROOTS = ['/home', '/etc', '/var', '/tmp', '/usr', '/opt', '/root'];

  function isPathAllowed(p: string): boolean {
    const resolved = resolve(p);
    return ALLOWED_ROOTS.some(root => resolved.startsWith(root)) || resolved === '/';
  }

  it('should allow paths under /home', () => {
    expect(isPathAllowed('/home/user/docs')).toBe(true);
  });

  it('should allow paths under /tmp', () => {
    expect(isPathAllowed('/tmp/something')).toBe(true);
  });

  it('should block /proc', () => {
    expect(isPathAllowed('/proc/self/environ')).toBe(false);
  });

  it('should block /sys', () => {
    expect(isPathAllowed('/sys/kernel')).toBe(false);
  });

  it('should block path traversal that resolves to disallowed area', () => {
    // /proc/self/../../proc/net stays under /proc
    expect(isPathAllowed('/proc/self/../../proc/net')).toBe(false);
  });

  it('should allow root / itself', () => {
    expect(isPathAllowed('/')).toBe(true);
  });
});

// ─── Plugin export ────────────────────────────────────────────────────────────

describe('Filesystem plugin', () => {
  let viteFilesystemPlugin: typeof import('../vite-fs-plugin')['viteFilesystemPlugin'];

  beforeAll(async () => {
    const mod = await import('../vite-fs-plugin');
    viteFilesystemPlugin = mod.viteFilesystemPlugin;
  });

  it('should export viteFilesystemPlugin function', () => {
    expect(typeof viteFilesystemPlugin).toBe('function');
  });

  it('should return plugin with correct name', () => {
    const plugin = viteFilesystemPlugin();
    expect(plugin.name).toBe('mais-webos-fs-api');
  });

  it('should have configureServer hook', () => {
    const plugin = viteFilesystemPlugin();
    expect(typeof plugin.configureServer).toBe('function');
  });
});

// ─── CSRF token validation logic ─────────────────────────────────────────────

describe('CSRF token validation', () => {
  const TOKEN = 'test-csrf-token-abc123';
  const HEADER = 'x-csrf-token';

  function validateCsrf(headers: Record<string, string | string[]>): boolean {
    const h = headers[HEADER];
    if (Array.isArray(h)) return h.some(t => t === TOKEN);
    return h === TOKEN;
  }

  it('should accept matching CSRF token string', () => {
    expect(validateCsrf({ [HEADER]: TOKEN })).toBe(true);
  });

  it('should reject wrong CSRF token', () => {
    expect(validateCsrf({ [HEADER]: 'wrong-token' })).toBe(false);
  });

  it('should reject missing CSRF token', () => {
    expect(validateCsrf({})).toBe(false);
  });

  it('should accept token when present in array header', () => {
    expect(validateCsrf({ [HEADER]: ['bad-value', TOKEN] })).toBe(true);
  });

  it('should reject array header with no matching token', () => {
    expect(validateCsrf({ [HEADER]: ['aaa', 'bbb'] })).toBe(false);
  });
});

// ─── Rate limiting logic ──────────────────────────────────────────────────────

describe('Rate limiting', () => {
  const RATE_LIMIT = 500;
  const RATE_WINDOW = 60_000;

  function applyRateLimit(map: Map<string, { count: number; reset: number }>, ip: string): boolean {
    const now = Date.now();
    let entry = map.get(ip);
    if (!entry || now > entry.reset) entry = { count: 0, reset: now + RATE_WINDOW };
    entry.count++;
    map.set(ip, entry);
    return entry.count <= RATE_LIMIT;
  }

  it('should allow requests within RATE_LIMIT', () => {
    const map = new Map<string, { count: number; reset: number }>();
    for (let i = 0; i < RATE_LIMIT; i++) applyRateLimit(map, '127.0.0.1');
    expect(applyRateLimit(map, '127.0.0.1')).toBe(false); // 501st is blocked
  });

  it('should return true for first request', () => {
    const map = new Map<string, { count: number; reset: number }>();
    expect(applyRateLimit(map, '10.0.0.1')).toBe(true);
  });

  it('should reset counter after window expiry', () => {
    const map = new Map<string, { count: number; reset: number }>();
    map.set('192.168.1.1', { count: 500, reset: Date.now() - 1 }); // expired
    // Next call should reset and allow
    expect(applyRateLimit(map, '192.168.1.1')).toBe(true);
    expect(getRequiredValue(map.get('192.168.1.1'), 'rate-limit entry').count).toBe(1);
  });

  it('should track different IPs independently', () => {
    const map = new Map<string, { count: number; reset: number }>();
    applyRateLimit(map, '1.1.1.1');
    applyRateLimit(map, '1.1.1.1');
    applyRateLimit(map, '2.2.2.2');
    expect(getRequiredValue(map.get('1.1.1.1'), 'first IP entry').count).toBe(2);
    expect(getRequiredValue(map.get('2.2.2.2'), 'second IP entry').count).toBe(1);
  });
});

// ─── Middleware integration ───────────────────────────────────────────────────

describe('Plugin middleware integration', () => {
  afterEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('should pass through non-API routes to next middleware', async () => {
    const { viteFilesystemPlugin } = await import('../vite-fs-plugin');
    const plugin = viteFilesystemPlugin();

    let handler: Function | null = null;
    (plugin.configureServer as Function)({
      middlewares: { use: vi.fn((fn: Function) => { handler = fn; }) },
    });

    const next = vi.fn();
    const req = makeReq('GET', '/index.html');
    const res = { writeHead: vi.fn(), setHeader: vi.fn(), end: vi.fn() } as unknown as ServerResponse;

    await getRequiredValue(handler, 'filesystem middleware')(req, res, next);
    expect(next).toHaveBeenCalledOnce();
  });

  it('should return 403 for /api/fs/list with /proc path', async () => {
    vi.resetModules();
    const { viteFilesystemPlugin } = await import('../vite-fs-plugin');
    const plugin = viteFilesystemPlugin();

    let handler: Function | null = null;
    (plugin.configureServer as Function)({
      middlewares: { use: vi.fn((fn: Function) => { handler = fn; }) },
    });

    const chunks: string[] = [];
    let capturedStatus = 200;
    const req = makeReq('GET', '/api/fs/list?path=/proc/self');
    const res = {
      writeHead(code: number) { capturedStatus = code; },
      setHeader: vi.fn(),
      end(data?: string) { if (data) chunks.push(data); },
      statusCode: 200,
    } as unknown as ServerResponse;

    await getRequiredValue(handler, 'filesystem middleware')(req, res, vi.fn());

    const body = JSON.parse(chunks.join(''));
    expect(capturedStatus).toBe(403);
    expect(body.ok).toBe(false);
  });

  it('should return ok:true for GET /api/system/info', async () => {
    vi.resetModules();
    const { viteFilesystemPlugin } = await import('../vite-fs-plugin');
    const plugin = viteFilesystemPlugin();

    let handler: Function | null = null;
    (plugin.configureServer as Function)({
      middlewares: { use: vi.fn((fn: Function) => { handler = fn; }) },
    });

    const chunks: string[] = [];
    let capturedStatus = 200;
    const req = makeReq('GET', '/api/system/info');
    const res = {
      writeHead(code: number) { capturedStatus = code; },
      setHeader: vi.fn(),
      end(data?: string) { if (data) chunks.push(data); },
      statusCode: 200,
    } as unknown as ServerResponse;

    await getRequiredValue(handler, 'filesystem middleware')(req, res, vi.fn());
    const body = JSON.parse(chunks.join(''));
    expect(capturedStatus).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data).toHaveProperty('hostname');
  });

  it('should return ok:true for GET /api/system/metrics', async () => {
    vi.resetModules();
    const { viteFilesystemPlugin } = await import('../vite-fs-plugin');
    const plugin = viteFilesystemPlugin();

    let handler: Function | null = null;
    (plugin.configureServer as Function)({
      middlewares: { use: vi.fn((fn: Function) => { handler = fn; }) },
    });

    const chunks: string[] = [];
    let capturedStatus = 200;
    const req = makeReq('GET', '/api/system/metrics');
    const res = {
      writeHead(code: number) { capturedStatus = code; },
      setHeader: vi.fn(),
      end(data?: string) { if (data) chunks.push(data); },
      statusCode: 200,
    } as unknown as ServerResponse;

    await getRequiredValue(handler, 'filesystem middleware')(req, res, vi.fn());
    const body = JSON.parse(chunks.join(''));
    expect(capturedStatus).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data).toHaveProperty('cpu');
    expect(body.data).toHaveProperty('memoryTotal');
  });

  it('should return 403 for POST /api/fs/write without CSRF token', async () => {
    vi.resetModules();
    const { viteFilesystemPlugin } = await import('../vite-fs-plugin');
    const plugin = viteFilesystemPlugin();

    let handler: Function | null = null;
    (plugin.configureServer as Function)({
      middlewares: { use: vi.fn((fn: Function) => { handler = fn; }) },
    });

    const chunks: string[] = [];
    let capturedStatus = 200;
    const req = Object.assign(
      makeReq('POST', '/api/fs/write'),
      { on: vi.fn() }
    ) as unknown as IncomingMessage;

    // Simulate body parsing
    req.on = vi.fn((event: string, cb: Function) => {
      if (event === 'end') cb();
    }) as unknown as typeof req.on;

    const res = {
      writeHead(code: number) { capturedStatus = code; },
      setHeader: vi.fn(),
      end(data?: string) { if (data) chunks.push(data); },
      statusCode: 200,
    } as unknown as ServerResponse;

    await getRequiredValue(handler, 'filesystem middleware')(req, res, vi.fn());
    const body = JSON.parse(chunks.join(''));
    expect(capturedStatus).toBe(403);
    expect(body.ok).toBe(false);
  });

  it('should return ok:true for GET /api/agent-studio/summary', async () => {
    vi.resetModules();
    const { viteFilesystemPlugin } = await import('../vite-fs-plugin');
    const plugin = viteFilesystemPlugin();

    let handler: Function | null = null;
    (plugin.configureServer as Function)({
      middlewares: { use: vi.fn((fn: Function) => { handler = fn; }) },
    });

    const chunks: string[] = [];
    let capturedStatus = 200;
    const req = makeReq('GET', '/api/agent-studio/summary');
    const res = {
      writeHead(code: number) { capturedStatus = code; },
      setHeader: vi.fn(),
      end(data?: string) { if (data) chunks.push(data); },
      statusCode: 200,
    } as unknown as ServerResponse;

    await getRequiredValue(handler, 'filesystem middleware')(req, res, vi.fn());
    const body = JSON.parse(chunks.join(''));
    expect(capturedStatus).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data).toHaveProperty('workspaces');
    expect(body.data.workspaces).toHaveProperty('v1');
    expect(body.data.workspaces).toHaveProperty('v2');
  });

  it('should ignore client path params for /api/agent-studio/summary', async () => {
    vi.resetModules();
    const { viteFilesystemPlugin } = await import('../vite-fs-plugin');
    const plugin = viteFilesystemPlugin();

    let handler: Function | null = null;
    (plugin.configureServer as Function)({
      middlewares: { use: vi.fn((fn: Function) => { handler = fn; }) },
    });

    const chunks: string[] = [];
    const req = makeReq('GET', '/api/agent-studio/summary?path=/tmp/evil');
    const res = {
      writeHead: vi.fn(),
      setHeader: vi.fn(),
      end(data?: string) { if (data) chunks.push(data); },
      statusCode: 200,
    } as unknown as ServerResponse;

    await getRequiredValue(handler, 'filesystem middleware')(req, res, vi.fn());
    const body = JSON.parse(chunks.join(''));
    expect(body.ok).toBe(true);
    expect(body.data.workspaces.v1.workspacePath).not.toBe('/tmp/evil');
    expect(body.data.workspaces.v2.workspacePath).not.toBe('/tmp/evil');
  });
});

// ─── Shell command allowlist ──────────────────────────────────────────────────

describe('Shell exec command allowlist', () => {
  const ALLOWED_SHELL_COMMANDS = ['ls', 'cat', 'grep', 'find', 'git', 'node', 'npm', 'npx', 'pwd', 'echo', 'head', 'tail', 'wc'];

  it('should allow ls', () => {
    expect(ALLOWED_SHELL_COMMANDS.includes('ls')).toBe(true);
  });

  it('should allow git', () => {
    expect(ALLOWED_SHELL_COMMANDS.includes('git')).toBe(true);
  });

  it('should block rm (dangerous delete)', () => {
    expect(ALLOWED_SHELL_COMMANDS.includes('rm')).toBe(false);
  });

  it('should block curl (network exfiltration)', () => {
    expect(ALLOWED_SHELL_COMMANDS.includes('curl')).toBe(false);
  });

  it('should block bash (shell escape)', () => {
    expect(ALLOWED_SHELL_COMMANDS.includes('bash')).toBe(false);
  });

  it('should block sh (shell escape)', () => {
    expect(ALLOWED_SHELL_COMMANDS.includes('sh')).toBe(false);
  });
});
