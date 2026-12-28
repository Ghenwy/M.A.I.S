// @vitest-environment node
/**
 * `pnpm start` UI layer: files from dist/, SPA fallback to index.html with
 * WEBOS_ROOT injected at serve time, 404 for other methods, nothing outside dist/.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as http from 'node:http';
import type { AddressInfo } from 'node:net';
import * as os from 'node:os';
import * as path from 'node:path';
import { createDistApp, MissingBuildError } from '../dist-app.ts';

const MAIS_ROOT = '/srv/mais';
const INDEX_HTML = '<!doctype html><html><head><title>WebOS</title></head><body></body></html>';

let tmpDir: string;
let distDir: string;
let server: http.Server;
let baseUrl: string;

interface Reply {
  status: number;
  type: string | undefined;
  body: string;
}

async function request(method: string, target: string): Promise<Reply> {
  const url = `${baseUrl}${target}`;
  const response = await fetch(url, { method });
  const body = await response.text();
  const type = response.headers.get('content-type') ?? undefined;
  return { status: response.status, type, body };
}

beforeAll(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'webos-dist-'));
  distDir = path.join(tmpDir, 'dist');
  fs.mkdirSync(path.join(distDir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(distDir, 'index.html'), INDEX_HTML);
  fs.writeFileSync(path.join(distDir, 'assets', 'app.js'), 'console.log(1);');
  fs.writeFileSync(path.join(tmpDir, 'secret.txt'), 'outside dist');

  const middleware = createDistApp({ distDir, maisRoot: MAIS_ROOT });
  server = http.createServer((req, res) => {
    middleware(req, res, () => {
      res.statusCode = 500;
      res.end('next called');
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('createDistApp', () => {
  it('should serve a built asset as it is', async () => {
    const reply = await request('GET', '/assets/app.js');

    expect(reply.status).toBe(200);
    expect(reply.type).toMatch(/javascript/);
    expect(reply.body).toBe('console.log(1);');
  });

  it.each(['/', '/index.html', '/apps/terminal', '/api/nope'])(
    'should answer GET %s with index.html and WEBOS_ROOT injected',
    async (target) => {
      const reply = await request('GET', target);

      expect(reply.status).toBe(200);
      expect(reply.type).toMatch(/text\/html/);
      expect(reply.body).toContain(`<script>window.WEBOS_ROOT=${JSON.stringify(MAIS_ROOT)};</script>`);
      expect(reply.body).toContain('<title>WebOS</title>');
    },
  );

  it('should answer a missing built asset with 404, not with index.html', async () => {
    const reply = await request('GET', '/assets/gone.js');

    expect(reply.status).toBe(404);
    expect(reply.body).not.toContain('<title>');
  });

  it('should answer HEAD with index.html headers and no body', async () => {
    const reply = await request('HEAD', '/apps/terminal');

    expect(reply.status).toBe(200);
    expect(reply.type).toMatch(/text\/html/);
    expect(reply.body).toBe('');
  });

  it.each(['POST', 'PUT', 'DELETE'])('should answer %s on a non-file path with 404', async (method) => {
    const reply = await request(method, '/apps/terminal');

    expect(reply.status).toBe(404);
  });

  it.each(['/../secret.txt', '/%2e%2e/secret.txt', '/assets/..%2f..%2fsecret.txt'])(
    'should never serve a file outside dist/ (%s)',
    async (target) => {
      const reply = await request('GET', target);

      expect(reply.body).not.toContain('outside dist');
    },
  );

  it('should fail fast with MissingBuildError when dist/ has no index.html', () => {
    const emptyDir = path.join(tmpDir, 'empty');
    fs.mkdirSync(emptyDir);

    const build = () => createDistApp({ distDir: emptyDir, maisRoot: MAIS_ROOT });

    expect(build).toThrow(MissingBuildError);
    expect(build).toThrow(/pnpm build/);
  });
});
