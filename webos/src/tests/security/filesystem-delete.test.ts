// @vitest-environment node
// AC-SEC-04: filesystem-delete root-protection guard
// ATDD tests — written BEFORE the guard implementation per task spec.
// sec_one implements the guard; these tests define the acceptance criteria.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fsp from 'node:fs/promises';
import * as fs from 'node:fs';
import * as path from 'node:path';

vi.mock('node:fs/promises');
vi.mock('node:fs');
vi.mock('node:path');

const mockFsp = fsp as unknown as Record<string, ReturnType<typeof vi.fn>>;
const mockFs = fs as unknown as Record<string, ReturnType<typeof vi.fn>>;
const mockPath = path as unknown as Record<string, ReturnType<typeof vi.fn>>;

// Lazy import keeps the vi.mock hoisting above the module load.
async function importRemove() {
  const mod = await import(
    '../../server/capabilities/filesystem-write/service'
  );
  return mod.remove;
}

describe('C-04 filesystem-delete root-protection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: path.resolve returns the argument unchanged so tests are explicit.
    mockPath.resolve.mockImplementation((p: string) => p);
    // Default: realpathSync returns the argument (no symlink) with try/catch bypass.
    mockFs.realpathSync.mockImplementation((p: string) => p);
  });

  // AC-SEC-04a: deleting an ALLOWED_ROOT itself must be forbidden (403)
  it('AC-SEC-04a: rejects remove("/home") with FS_DELETE_FORBIDDEN 403', async () => {
    mockPath.resolve.mockImplementation((p: string) => p);
    const remove = await importRemove();

    const result = await remove('/home');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('FS_DELETE_FORBIDDEN');
      expect(result.error.http_status).toBe(403);
    }
    // fsp.rm must never be called
    expect(mockFsp.rm).not.toHaveBeenCalled();
  });

  // AC-SEC-04b: /tmp itself must also be protected
  it('AC-SEC-04b: rejects remove("/tmp") with FS_DELETE_FORBIDDEN 403', async () => {
    mockPath.resolve.mockImplementation((p: string) => p);
    const remove = await importRemove();

    const result = await remove('/tmp');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('FS_DELETE_FORBIDDEN');
      expect(result.error.http_status).toBe(403);
    }
    expect(mockFsp.rm).not.toHaveBeenCalled();
  });

  // AC-SEC-04c: a valid path inside an allowed root must be permitted
  it('AC-SEC-04c: allows remove("/home/validuser/somefile")', async () => {
    mockPath.resolve.mockImplementation((p: string) => p);
    mockFsp.rm.mockResolvedValue(undefined);
    const remove = await importRemove();

    const result = await remove('/home/validuser/somefile');

    expect(result.ok).toBe(true);
    expect(mockFsp.rm).toHaveBeenCalledWith('/home/validuser/somefile', {
      recursive: true,
      force: true,
    });
  });

  // AC-SEC-04d: filesystem root "/" must be rejected even though isPathAllowed currently
  // permits it (resolved === '/'). The delete guard is stricter than the read policy.
  it('AC-SEC-04d: rejects remove("/") with FS_DELETE_FORBIDDEN 403', async () => {
    mockPath.resolve.mockImplementation((p: string) => p);
    const remove = await importRemove();

    const result = await remove('/');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('FS_DELETE_FORBIDDEN');
      expect(result.error.http_status).toBe(403);
    }
    expect(mockFsp.rm).not.toHaveBeenCalled();
  });

  // AC-SEC-04e: minimum-depth check — paths with fewer than 3 segments are rejected.
  // /home/user/file is the minimum valid structure (3 segments beyond root).
  // /home/user resolves to 2 segments — rejected.
  it('AC-SEC-04e: rejects paths with fewer than 3 path segments (depth < 3)', async () => {
    mockPath.resolve.mockImplementation((p: string) => p);
    const remove = await importRemove();

    // 2-segment paths: /home/user, /tmp/session
    const shallowPaths = ['/home/user', '/tmp/session'];

    for (const p of shallowPaths) {
      vi.clearAllMocks();
      mockPath.resolve.mockImplementation((x: string) => x);
      mockFs.realpathSync.mockImplementation((x: string) => x);

      const result = await remove(p);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('FS_DELETE_FORBIDDEN');
        expect(result.error.http_status).toBe(403);
      }
      expect(mockFsp.rm).not.toHaveBeenCalled();
    }
  });

  // Extra: symlink traversal — realpathSync resolves to a protected root
  it('rejects symlink that resolves to an ALLOWED_ROOT', async () => {
    // The input path looks deep but the real target is /home itself
    mockPath.resolve.mockImplementation((p: string) => p);
    mockFs.realpathSync.mockImplementation(() => '/home');
    const remove = await importRemove();

    const result = await remove('/home/user/evil-symlink');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('FS_DELETE_FORBIDDEN');
      expect(result.error.http_status).toBe(403);
    }
    expect(mockFsp.rm).not.toHaveBeenCalled();
  });
});
