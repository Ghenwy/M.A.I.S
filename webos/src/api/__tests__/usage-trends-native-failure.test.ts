// @vitest-environment node
/**
 * Consumidor real: handleUsageTrends (webos) carga trends-store de forma
 * perezosa en la operación, no al importar. Si falta el .node o está
 * corrupto, la operación debe fallar de forma visible (error HTTP),
 * nunca como datos vacíos.
 */
import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import Module from 'node:module';
import os from 'node:os';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleUsageTrends } from '../token-capabilities/usage-trends';

const MARKER = 'MARCADOR_TRENDS_CORRUPTO_NO_DEBE_APARECER_EN_EL_ERROR';
const storePath = path.resolve(
  process.cwd(),
  '..',
  '.claude/core/scripts/token-audit/trends/trends-store.js',
);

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

function assertVisibleFailure(statusCode: number, body: Record<string, unknown> | null) {
  expect(body).not.toBeNull();
  const payload = body as Record<string, unknown>;
  expect(statusCode).toBeGreaterThanOrEqual(400);
  expect(payload.ok).toBe(false);
  expect(typeof payload.error).toBe('string');
  expect(String(payload.error).length).toBeGreaterThan(0);
  // Nunca un éxito con datos vacíos.
  expect(payload.ok === true && Array.isArray(payload.data) && (payload.data as unknown[]).length === 0).toBe(false);
  if (payload.data && typeof payload.data === 'object' && payload.data !== null && 'data' in (payload.data as object)) {
    throw new Error('no se esperaba un payload de tendencias en un fallo');
  }
}

function clearStoreCache() {
  delete require.cache[storePath];
}

function hookPackageRoot(pkgRoot: string) {
  const origResolve = Module._resolveFilename;
  Module._resolveFilename = function resolve(request: string, parent: NodeModule, isMain: boolean, options: unknown) {
    if (request === 'better-sqlite3/package.json') {
      return path.join(pkgRoot, 'package.json');
    }
    return origResolve.call(this, request, parent, isMain, options as never);
  };
  return () => {
    Module._resolveFilename = origResolve;
  };
}

function makeTempPkg(withNode: 'missing' | 'corrupt') {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'trends-consumer-'));
  const pkgRoot = path.join(work, 'better-sqlite3');
  const nodePath = path.join(pkgRoot, 'build', 'Release', 'better_sqlite3.node');
  fs.mkdirSync(path.dirname(nodePath), { recursive: true });
  fs.writeFileSync(
    path.join(pkgRoot, 'package.json'),
    JSON.stringify({ name: 'better-sqlite3', version: '12.11.1', main: 'lib/index.js' }),
  );
  const officialPkg = path.dirname(require.resolve('better-sqlite3/package.json'));
  fs.cpSync(path.join(officialPkg, 'lib'), path.join(pkgRoot, 'lib'), { recursive: true, dereference: true });
  if (withNode === 'corrupt') {
    fs.writeFileSync(
      nodePath,
      Buffer.concat([Buffer.from('not-an-elf-binary\n'), Buffer.from(MARKER), Buffer.from('\n'), Buffer.alloc(32, 0x41)]),
    );
  }
  return { work, pkgRoot, nodePath };
}

describe('handleUsageTrends — fallo visible si el addon nativo no carga', () => {
  const cleanups: Array<() => void> = [];

  afterEach(() => {
    while (cleanups.length) cleanups.pop()?.();
    clearStoreCache();
  });

  it('binario ausente: la operación de tendencias falla como error, no como datos vacíos', async () => {
    const { work, pkgRoot, nodePath } = makeTempPkg('missing');
    cleanups.push(() => fs.rmSync(work, { recursive: true, force: true }));
    cleanups.push(hookPackageRoot(pkgRoot));
    clearStoreCache();

    const { res, read } = createRes();
    await handleUsageTrends(createReq(), res);
    const { statusCode, body } = read();
    assertVisibleFailure(statusCode, body);
    expect(String(body?.error)).toMatch(/better_sqlite3\.node|better-sqlite3/);
    expect(String(body?.error)).toContain('no está');
    expect(fs.existsSync(nodePath)).toBe(false);
  });

  it('.node corrupto: la operación de tendencias falla como error, no como datos vacíos', async () => {
    const { work, pkgRoot, nodePath } = makeTempPkg('corrupt');
    cleanups.push(() => fs.rmSync(work, { recursive: true, force: true }));
    cleanups.push(hookPackageRoot(pkgRoot));
    clearStoreCache();

    const { res, read } = createRes();
    await handleUsageTrends(createReq(), res);
    const { statusCode, body } = read();
    assertVisibleFailure(statusCode, body);
    const err = String(body?.error ?? '');
    expect(err).toContain(nodePath);
    expect(err).toMatch(/dlopen|invalid|ELF|MODULE_|cannot open|not a valid|failed|wrong|ABI|compiled|error|no se pudo cargar/i);
    expect(err).not.toContain(MARKER);
    expect(JSON.stringify(body)).not.toContain(MARKER);
  });
});
