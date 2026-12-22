// @vitest-environment node
/**
 * W.1.0a — handshake de los WebSocket de terminal y audit (AM-52, AM-53; R10).
 *
 * Reglas del entorno (R10.1): node-pty y child_process.spawn están simulados,
 * así que este test NUNCA crea una shell real. El servidor HTTP escucha solo en
 * 127.0.0.1:0 y se cierra al final. No se arranca Vite.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as http from 'node:http';
import * as fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import WebSocket from 'ws';

const ptySpawn = vi.hoisted(() => vi.fn());
const cpSpawn = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error('child_process.spawn bloqueado en los tests de W.1.0a');
  })
);

vi.mock('node-pty', () => ({ spawn: ptySpawn, default: { spawn: ptySpawn } }));
vi.mock('node:child_process', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:child_process')>();
  return { ...actual, spawn: cpSpawn, default: { ...actual, spawn: cpSpawn } };
});

function fakePty() {
  return { pid: -1, write: vi.fn(), resize: vi.fn(), kill: vi.fn(), onData: vi.fn(), onExit: vi.fn() };
}

/** Procesos bash hijos directos de este proceso (solo Linux; 0 en otros SO). */
function countChildBash(): number {
  if (process.platform !== 'linux') return 0;
  let count = 0;
  for (const entry of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(entry)) continue;
    try {
      const stat = fs.readFileSync(`/proc/${entry}/stat`, 'utf8');
      const match = stat.match(/^\d+ \((.*)\) \S+ (\d+)/);
      if (match && match[2] === String(process.pid) && /^(ba|da|z)?sh$/.test(match[1])) count += 1;
    } catch {
      // el proceso terminó mientras se leía
    }
  }
  return count;
}

function spawnCount(): number {
  return ptySpawn.mock.calls.length + cpSpawn.mock.calls.length;
}

type HandshakeResult = { status: number; ws?: WebSocket };

function handshake(port: number, path: string, headers: Record<string, string> = {}): Promise<HandshakeResult> {
  return new Promise((resolve) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`, { headers, handshakeTimeout: 3000 });
    let settled = false;
    const done = (result: HandshakeResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    ws.on('open', () => done({ status: 101, ws }));
    ws.on('unexpected-response', (_req, res) => {
      res.resume();
      done({ status: res.statusCode ?? 0 });
      ws.terminate();
    });
    ws.on('error', () => done({ status: -1 }));
  });
}

async function closeWs(ws?: WebSocket): Promise<void> {
  if (!ws || ws.readyState === ws.CLOSED) return;
  await new Promise<void>((resolve) => {
    ws.once('close', () => resolve());
    ws.terminate();
  });
}

const TOKEN_ENV = 'WEBOS_API_KEY';
const previousToken = process.env[TOKEN_ENV];
const localToken = randomBytes(32).toString('hex');

let httpServer: http.Server;
let port = 0;
const openSockets = new Set<import('node:net').Socket>();

beforeAll(async () => {
  process.env[TOKEN_ENV] = localToken;
  ptySpawn.mockImplementation(() => fakePty());

  httpServer = http.createServer((_req, res) => {
    res.statusCode = 404;
    res.end();
  });
  httpServer.on('connection', (socket) => {
    openSockets.add(socket);
    socket.on('close', () => openSockets.delete(socket));
  });
  await new Promise<void>((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  port = (httpServer.address() as AddressInfo).port;

  type UseArgs = [string | ((...args: unknown[]) => void), ((...args: unknown[]) => void)?];
  const mounted: UseArgs[] = [];
  const fakeServer = {
    httpServer,
    middlewares: { use: (...args: UseArgs) => { mounted.push(args); } },
  };

  const { vitePtyPlugin } = await import('../vite-pty-plugin.ts');
  const { viteAuditPlugin } = await import('../vite-audit-plugin.ts');
  (vitePtyPlugin().configureServer as (s: unknown) => void)(fakeServer);
  (viteAuditPlugin().configureServer as (s: unknown) => void)(fakeServer);

  // El WS de audit se registra con la primera petición HTTP a /api/audit
  // (vite-audit-plugin.ts, AM-56): se dispara aquí antes de los handshakes.
  const lazy = mounted.find(([route]) => route === '/api/audit');
  expect(lazy).toBeDefined();
  (lazy?.[1] as (req: unknown, res: unknown, next: () => void) => void)({}, {}, () => {});
});

afterEach(async () => {
  // Deja que se resuelvan conexiones aceptadas antes de pasar al siguiente caso.
  await new Promise((resolve) => setTimeout(resolve, 20));
});

afterAll(async () => {
  if (previousToken === undefined) delete process.env[TOKEN_ENV];
  else process.env[TOKEN_ENV] = previousToken;
  // Cierra también los sockets ya promovidos a WebSocket (sin Vite no hay quien lo haga).
  for (const socket of openSockets) socket.destroy();
  await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  expect(countChildBash()).toBe(0);
});

describe('W.1.0a · terminal por WebSocket (/api/terminal/ws)', () => {
  const PATH = '/api/terminal/ws';

  it('AM-52: Origin http://localhost:9999 (otro puerto) → 403 y 0 shells', async () => {
    const before = spawnCount();
    const result = await handshake(port, PATH, { Origin: 'http://localhost:9999' });
    expect(result.status).toBe(403);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(spawnCount() - before).toBe(0);
    expect(countChildBash()).toBe(0);
  });

  it.each([
    'http://127.0.0.1:9999',
    'http://[::1]:9999',
    'http://evil.example',
    'null',
  ])('Origin %s → 403 y 0 shells', async (origin) => {
    const before = spawnCount();
    const result = await handshake(port, PATH, { Origin: origin });
    expect(result.status).toBe(403);
    expect(spawnCount() - before).toBe(0);
  });

  it('Origin http://0.0.0.0:<puerto> (antes permitido) → 403', async () => {
    const before = spawnCount();
    const result = await handshake(port, PATH, { Origin: `http://0.0.0.0:${port}` });
    expect(result.status).toBe(403);
    expect(spawnCount() - before).toBe(0);
  });

  it('AM-53: sin Origin y sin credencial → 403 y 0 shells', async () => {
    const before = spawnCount();
    const result = await handshake(port, PATH);
    expect(result.status).toBe(403);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(spawnCount() - before).toBe(0);
    expect(countChildBash()).toBe(0);
  });

  it('sin Origin y con un token incorrecto → 403 y 0 shells', async () => {
    const before = spawnCount();
    const result = await handshake(port, PATH, { 'X-API-Key': randomBytes(32).toString('hex') });
    expect(result.status).toBe(403);
    expect(spawnCount() - before).toBe(0);
  });

  it('token válido pero con Origin ajeno → 403 (el token no salva un Origin ajeno)', async () => {
    const before = spawnCount();
    const result = await handshake(port, PATH, { Origin: 'http://localhost:9999', 'X-API-Key': localToken });
    expect(result.status).toBe(403);
    expect(spawnCount() - before).toBe(0);
  });

  it('Host ajeno con Origin a juego (DNS rebinding) → 403', async () => {
    const before = spawnCount();
    const result = await handshake(port, PATH, {
      Host: `evil.example:${port}`,
      Origin: `http://evil.example:${port}`,
    });
    expect(result.status).toBe(403);
    expect(spawnCount() - before).toBe(0);
  });

  it('Origin exacto del servidor → 101 y una shell simulada', async () => {
    const before = ptySpawn.mock.calls.length;
    const result = await handshake(port, PATH, { Origin: `http://127.0.0.1:${port}` });
    expect(result.status).toBe(101);
    await vi.waitFor(() => expect(ptySpawn.mock.calls.length - before).toBe(1));
    expect(cpSpawn).not.toHaveBeenCalled();
    await closeWs(result.ws);
  });

  it('Origin exacto con localhost y el mismo puerto → 101', async () => {
    const before = ptySpawn.mock.calls.length;
    const result = await handshake(port, PATH, { Origin: `http://localhost:${port}` });
    expect(result.status).toBe(101);
    await vi.waitFor(() => expect(ptySpawn.mock.calls.length - before).toBe(1));
    await closeWs(result.ws);
  });

  it('sin Origin y con el token local válido → 101, shell simulada y sin el token en su entorno', async () => {
    const before = ptySpawn.mock.calls.length;
    const result = await handshake(port, PATH, { 'X-API-Key': localToken });
    expect(result.status).toBe(101);
    await vi.waitFor(() => expect(ptySpawn.mock.calls.length - before).toBe(1));
    const call = ptySpawn.mock.calls[ptySpawn.mock.calls.length - 1];
    expect(call[0]).toBe('bash');
    expect(call[2].env).not.toHaveProperty(TOKEN_ENV);
    expect(cpSpawn).not.toHaveBeenCalled();
    await closeWs(result.ws);
  });
});

describe('W.1.0a · audit por WebSocket (/api/audit/progress)', () => {
  const PATH = '/api/audit/progress';

  it('Origin http://localhost:9999 → 403', async () => {
    expect((await handshake(port, PATH, { Origin: 'http://localhost:9999' })).status).toBe(403);
  });

  it('Origin http://evil.example → 403', async () => {
    expect((await handshake(port, PATH, { Origin: 'http://evil.example' })).status).toBe(403);
  });

  it('sin Origin y sin credencial → 403 (antes 101)', async () => {
    expect((await handshake(port, PATH)).status).toBe(403);
  });

  it('Origin exacto del servidor → 101', async () => {
    const result = await handshake(port, PATH, { Origin: `http://127.0.0.1:${port}` });
    expect(result.status).toBe(101);
    await closeWs(result.ws);
  });

  it('sin Origin y con el token local válido → 101', async () => {
    const result = await handshake(port, PATH, { 'X-API-Key': localToken });
    expect(result.status).toBe(101);
    await closeWs(result.ws);
  });

  it('ninguna conexión de audit crea procesos', () => {
    expect(cpSpawn).not.toHaveBeenCalled();
    expect(countChildBash()).toBe(0);
  });
});
