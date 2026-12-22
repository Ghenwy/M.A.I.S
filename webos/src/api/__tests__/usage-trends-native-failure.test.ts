// @vitest-environment node
/**
 * Consumidor real: handleUsageTrends (webos) carga trends-store de forma
 * perezosa en la operación, no al importar. Si falta el .node o está
 * corrupto, la operación debe fallar de forma visible (error HTTP),
 * nunca como datos vacíos. El cuerpo 500 es genérico (C17): sin rutas
 * absolutas ni el mensaje interno.
 */
import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import type { IncomingMessage, ServerResponse } from 'node:http';

const require = createRequire(import.meta.url);
const repoRoot = path.resolve(process.cwd(), '..');
const { makePinnedRepo } = require(
  path.join(repoRoot, '.claude/core/test/hardening/trends-pinned-fixture.js'),
) as {
  makePinnedRepo: (opts?: Record<string, unknown>) => {
    work: string;
    pkgRoot: string;
    nodePath: string;
    storePath: string;
  };
};

const MARKER = 'MARCADOR_TRENDS_CORRUPTO_NO_DEBE_APARECER_EN_EL_ERROR';

function createRes() {
  let statusCode = 200;
  const chunks: string[] = [];
  return {
    res: {
      writeHead(code: number) {
        statusCode = code;
      },
      setHeader() {},
      end(data?: string) {
        if (data) chunks.push(data);
      },
      statusCode: 200,
    } as unknown as ServerResponse,
    read() {
      return {
        statusCode,
        body: chunks.join('') ? (JSON.parse(chunks.join('')) as Record<string, unknown>) : null,
      };
    },
  };
}

function createReq(url = '/api/token/usage-trends?period=7d'): IncomingMessage {
  return { method: 'GET', url, headers: { host: '127.0.0.1' } } as unknown as IncomingMessage;
}

function assertVisibleGenericFailure(statusCode: number, body: Record<string, unknown> | null, nodePath: string) {
  expect(body).not.toBeNull();
  const payload = body as Record<string, unknown>;
  expect(statusCode).toBeGreaterThanOrEqual(400);
  expect(payload.ok).toBe(false);
  expect(payload.error).toBe('almacén de tendencias no disponible');
  expect(payload.code).toBe('TRENDS_STORE_UNAVAILABLE');
  expect(payload.ok === true && Array.isArray(payload.data) && (payload.data as unknown[]).length === 0).toBe(false);
  if (payload.data && typeof payload.data === 'object' && payload.data !== null && 'data' in (payload.data as object)) {
    throw new Error('no se esperaba un payload de tendencias en un fallo');
  }
  const serialized = JSON.stringify(payload);
  expect(serialized).not.toContain(nodePath);
  expect(serialized).not.toMatch(/\/tmp\/|\/home\/|\/workspace\//);
}

async function withChdirToFixture(fx: { work: string; storePath: string }, fn: () => Promise<void>) {
  const webosDir = path.join(fx.work, 'webos');
  fs.mkdirSync(webosDir, { recursive: true });
  const prev = process.cwd();
  process.chdir(webosDir);
  delete require.cache[fx.storePath];
  try {
    await fn();
  } finally {
    process.chdir(prev);
    delete require.cache[fx.storePath];
  }
}

describe('handleUsageTrends — fallo visible si el addon nativo no carga', () => {
  const cleanups: Array<() => void> = [];

  afterEach(() => {
    while (cleanups.length) cleanups.pop()?.();
  });

  it('binario ausente: la operación de tendencias falla como error, no como datos vacíos', async () => {
    const fx = makePinnedRepo({ omitNode: true });
    cleanups.push(() => fs.rmSync(fx.work, { recursive: true, force: true }));
    await withChdirToFixture(fx, async () => {
      const { handleUsageTrends } = await import('../token-capabilities/usage-trends.ts');
      const { res, read } = createRes();
      await handleUsageTrends(createReq(), res);
      const { statusCode, body } = read();
      assertVisibleGenericFailure(statusCode, body, fx.nodePath);
    });
  });

  it('.node corrupto: la operación de tendencias falla como error, no como datos vacíos', async () => {
    const fx = makePinnedRepo({
      mutate({ nodePath }: { nodePath: string }) {
        fs.writeFileSync(
          nodePath,
          Buffer.concat([
            Buffer.from('not-an-elf-binary\n'),
            Buffer.from(MARKER),
            Buffer.from('\n'),
            Buffer.alloc(32, 0x41),
          ]),
        );
      },
    });
    cleanups.push(() => fs.rmSync(fx.work, { recursive: true, force: true }));
    await withChdirToFixture(fx, async () => {
      const { handleUsageTrends } = await import('../token-capabilities/usage-trends.ts');
      const { res, read } = createRes();
      await handleUsageTrends(createReq(), res);
      const { statusCode, body } = read();
      assertVisibleGenericFailure(statusCode, body, fx.nodePath);
      expect(JSON.stringify(body)).not.toContain(MARKER);
    });
  });
});
