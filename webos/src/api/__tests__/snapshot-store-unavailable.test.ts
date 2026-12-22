// @vitest-environment node
/**
 * C21: el cuerpo 500 de handleSnapshot es genérico (C17): sin rutas
 * absolutas ni el mensaje interno, con code TRENDS_STORE_UNAVAILABLE.
 */
import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createRequire } from 'node:module';
import type { IncomingMessage, ServerResponse } from 'node:http';

const require = createRequire(import.meta.url);
const repoRoot = path.resolve(process.cwd(), '..');
const { makePinnedRepo } = require(
  path.join(repoRoot, '.claude/core/test/hardening/trends-pinned-fixture.js'),
) as {
  makePinnedRepo: (opts?: Record<string, unknown>) => {
    work: string;
    nodePath: string;
    storePath: string;
  };
};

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

function createPostReq(payload: unknown): IncomingMessage {
  const json = JSON.stringify(payload);
  const req = Readable.from([json]) as IncomingMessage;
  req.method = 'POST';
  req.url = '/api/token/snapshot';
  req.headers = { host: '127.0.0.1', 'content-type': 'application/json' };
  return req;
}

describe('handleSnapshot — cuerpo 500 genérico si el almacén falla', () => {
  const cleanups: Array<() => void> = [];

  afterEach(() => {
    while (cleanups.length) cleanups.pop()?.();
  });

  it('binario ausente: 500 TRENDS_STORE_UNAVAILABLE sin rutas absolutas', async () => {
    const fx = makePinnedRepo({ omitNode: true });
    cleanups.push(() => fs.rmSync(fx.work, { recursive: true, force: true }));
    const webosDir = path.join(fx.work, 'webos');
    fs.mkdirSync(webosDir, { recursive: true });
    const prev = process.cwd();
    process.chdir(webosDir);
    delete require.cache[fx.storePath];
    try {
      const { handleSnapshot } = await import('../token-capabilities/snapshot.ts');
      const { res, read } = createRes();
      await handleSnapshot(
        createPostReq({ categories: [{ category: 'cascade', tokens: 1000, files_count: 1 }] }),
        res,
      );
      const { statusCode, body } = read();
      expect(body).not.toBeNull();
      expect(statusCode).toBe(500);
      expect(body?.ok).toBe(false);
      expect(body?.error).toBe('almacén de tendencias no disponible');
      expect(body?.code).toBe('TRENDS_STORE_UNAVAILABLE');
      const serialized = JSON.stringify(body);
      expect(serialized).not.toContain(fx.nodePath);
      expect(serialized).not.toMatch(/\/tmp\/|\/home\/|\/workspace\//);
    } finally {
      process.chdir(prev);
      delete require.cache[fx.storePath];
    }
  });
});
