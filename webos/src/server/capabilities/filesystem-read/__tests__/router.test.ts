// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { handleFsRead } from '../router.ts';
import type { RequestContext } from '../../_shared/context.ts';

interface CapturedResponse {
  status: number;
  body: { ok: boolean; data?: string; error?: { code: string } };
}

function createContext(search: string): { ctx: RequestContext; read: () => CapturedResponse } {
  let status = 0;
  let payload = '';
  const res = {
    writeHead(code: number) {
      status = code;
    },
    end(chunk?: string) {
      payload = chunk ?? '';
    },
  };
  const ctx = {
    req: { method: 'GET', headers: {} },
    res,
    url: new URL(`http://localhost/api/fs/read?${search}`),
    capability: {
      request_id: 'req-fs-read',
      correlation_id: 'corr-fs-read',
      actor: 'test',
      scope: ['test'],
      workspace_root: '/tmp',
      policy_verdict: 'allow',
    },
  } as unknown as RequestContext;
  const read = (): CapturedResponse => ({ status, body: JSON.parse(payload) });
  return { ctx, read };
}

describe('handleFsRead', () => {
  let workDir = '';
  let existingFile = '';
  let missingFile = '';

  beforeAll(() => {
    const prefix = path.join(os.tmpdir(), 'fs-read-router-');
    workDir = fs.mkdtempSync(prefix);
    existingFile = path.join(workDir, 'present.json');
    missingFile = path.join(workDir, 'absent.json');
    fs.writeFileSync(existingFile, '{"present":true}', 'utf-8');
  });

  afterAll(() => {
    fs.rmSync(workDir, { recursive: true, force: true });
  });

  it('should answer 404 FS_NOT_FOUND for a missing file by default', async () => {
    const search = `path=${encodeURIComponent(missingFile)}`;
    const { ctx, read } = createContext(search);

    await handleFsRead(ctx);

    const response = read();
    expect(response.status).toBe(404);
    expect(response.body.ok).toBe(false);
    expect(response.body.error?.code).toBe('FS_NOT_FOUND');
  });

  it('should answer 200 with the FS_NOT_FOUND envelope when the read is optional', async () => {
    const search = `path=${encodeURIComponent(missingFile)}&optional=1`;
    const { ctx, read } = createContext(search);

    await handleFsRead(ctx);

    const response = read();
    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(false);
    expect(response.body.error?.code).toBe('FS_NOT_FOUND');
  });

  it('should return the content of an existing file when the read is optional', async () => {
    const search = `path=${encodeURIComponent(existingFile)}&optional=1`;
    const { ctx, read } = createContext(search);

    await handleFsRead(ctx);

    const response = read();
    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(response.body.data).toBe('{"present":true}');
  });

  it('should keep rejecting a forbidden path with 403 when the read is optional', async () => {
    const search = `path=${encodeURIComponent('/etc/hostname')}&optional=1`;
    const { ctx, read } = createContext(search);

    await handleFsRead(ctx);

    const response = read();
    expect(response.status).toBe(403);
    expect(response.body.error?.code).toBe('FS_PATH_FORBIDDEN');
  });

  it('should treat any optional value other than 1 as a normal read', async () => {
    const search = `path=${encodeURIComponent(missingFile)}&optional=true`;
    const { ctx, read } = createContext(search);

    await handleFsRead(ctx);

    const response = read();
    expect(response.status).toBe(404);
  });
});
