// @vitest-environment node
/**
 * Unit tests for filesystem-read policy (post C-02 + C-03 hardening).
 *
 * path.resolve is still mocked for the lexical-resolution tests but
 * node:fs is NOT mocked — fs.realpathSync runs against real paths.
 * Non-existent paths fall back to path.resolve (the mock), preserving
 * the existing behavior for relative-path edge cases.
 *
 * C-02: `|| resolved === '/'` removed — root filesystem is BLOCKED.
 * C-03: resolveCanonical uses fs.realpathSync before ALLOWED_ROOTS check.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isPathAllowed, ensurePathAllowed, ALLOWED_ROOTS } from '../policy.ts';

// Mock path.resolve for the non-existent-path fallback branch only.
// fs.realpathSync is NOT mocked: it must exercise real symlink resolution.
vi.mock('node:path');
import * as pathModule from 'node:path';

const mockResolve = vi.mocked(pathModule.resolve);

function expectCapabilityError(
  result: ReturnType<typeof ensurePathAllowed>
): Exclude<ReturnType<typeof ensurePathAllowed>, null> {
  expect(result).not.toBeNull();
  if (result === null) {
    throw new Error('Expected capability error');
  }
  return result;
}

describe('filesystem-read policy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('isPathAllowed', () => {
    it('allows paths in allowed roots', () => {
      // These paths do not exist on disk, so the fallback (path.resolve mock)
      // is used. The mock returns the input unchanged (absolute paths only).
      mockResolve.mockImplementation((p: string) => p);

      expect(isPathAllowed('/home/user/file.txt')).toBe(true);
      expect(isPathAllowed('/tmp/tempfile')).toBe(true);
      // C-02: root filesystem must be BLOCKED (regression guard)
      expect(isPathAllowed('/')).toBe(false);
      // System directories excluded from allowed roots (security boundary)
      expect(isPathAllowed('/etc/config.json')).toBe(false);
      expect(isPathAllowed('/var/log/app.log')).toBe(false);
      expect(isPathAllowed('/usr/bin/ls')).toBe(false);
      expect(isPathAllowed('/opt/app/data')).toBe(false);
      expect(isPathAllowed('/root/config')).toBe(false);
    });

    it('denies paths outside allowed roots', () => {
      mockResolve.mockImplementation((p: string) => p);

      expect(isPathAllowed('/outside/path/file.txt')).toBe(false);
      expect(isPathAllowed('/home/user/.ssh/id_rsa')).toBe(true);
      expect(isPathAllowed('/var/www/html/index.html')).toBe(false);
      expect(isPathAllowed('/usr/local/bin/app')).toBe(false);
      expect(isPathAllowed('/opt/local/data')).toBe(false);
      expect(isPathAllowed('/dev/tty0')).toBe(false);
      expect(isPathAllowed('/proc/version')).toBe(false);
      expect(isPathAllowed('/sys/kernel/version')).toBe(false);
    });

    it('prefix-bypass protection: /homeuser/evil is NOT allowed', () => {
      // Regression: old startsWith('/home') would wrongly allow /homeuser/evil.
      mockResolve.mockImplementation((p: string) => p);
      expect(isPathAllowed('/homeuser/evil')).toBe(false);
      expect(isPathAllowed('/tmpX/evil')).toBe(false);
    });

    it('handles relative paths and resolves them (fallback branch)', () => {
      mockResolve.mockImplementation((p: string) => {
        if (p === 'relative/path') return '/home/user/current/relative/path';
        if (p === '../outside') return '/outside';
        if (p === './relative/file') return '/home/user/current/relative/file';
        return p;
      });

      expect(isPathAllowed('relative/path')).toBe(true);
      expect(isPathAllowed('../outside')).toBe(false);
      expect(isPathAllowed('./relative/file')).toBe(true);
    });

    it('handles path normalization correctly (fallback branch)', () => {
      mockResolve.mockImplementation((p: string) => {
        if (p === '/home/user/../user/file') return '/home/user/file';
        if (p === '/home/user/./file') return '/home/user/file';
        if (p === '/home//user/file') return '/home/user/file';
        if (p === '/home/user//file') return '/home/user/file';
        return p;
      });

      expect(isPathAllowed('/home/user/../user/file')).toBe(true);
      expect(isPathAllowed('/home/user/./file')).toBe(true);
      expect(isPathAllowed('/home//user/file')).toBe(true);
      expect(isPathAllowed('/home/user//file')).toBe(true);
    });
  });

  describe('ensurePathAllowed', () => {
    it('returns null for allowed paths', () => {
      mockResolve.mockImplementation((p: string) => p);

      const result = ensurePathAllowed('/home/user/file.txt');
      expect(result).toBeNull();
    });

    it('returns CapabilityError for disallowed paths', () => {
      mockResolve.mockImplementation((p: string) => p);

      const result = expectCapabilityError(ensurePathAllowed('/outside/path/file.txt'));

      expect(result).toBeInstanceOf(Object);
      expect(result.code).toBe('FS_PATH_FORBIDDEN');
      expect(result.http_status).toBe(403);
      expect(result.message).toBe('Path not allowed');
      expect(result.details).toEqual({ path: '/outside/path/file.txt' });
    });

    it('C-02: ensurePathAllowed("/") returns 403 — root is forbidden', () => {
      mockResolve.mockImplementation((p: string) => p);

      const result = expectCapabilityError(ensurePathAllowed('/'));
      expect(result.code).toBe('FS_PATH_FORBIDDEN');
      expect(result.http_status).toBe(403);
    });

    it('handles edge cases with path resolution (fallback branch)', () => {
      mockResolve.mockImplementation((p: string) => {
        if (p === '../outside') return '/outside';
        if (p === 'relative/file') return '/home/relative/file';
        return p;
      });

      const result1 = ensurePathAllowed('../outside');
      expect(result1).not.toBeNull();
      expect(expectCapabilityError(result1).code).toBe('FS_PATH_FORBIDDEN');

      const result2 = ensurePathAllowed('relative/file');
      expect(result2).toBeNull();
    });
  });

  describe('ALLOWED_ROOTS constant', () => {
    it('contains expected allowed roots', () => {
      expect(ALLOWED_ROOTS).toEqual([
        '/home',
        '/tmp',
      ]);
    });

    it('does not contain forbidden roots', () => {
      const forbiddenRoots = ['/dev', '/proc', '/sys', '/tmp-outside', '/etc', '/var', '/usr', '/opt', '/root'];
      forbiddenRoots.forEach(root => {
        expect(ALLOWED_ROOTS).not.toContain(root);
      });
    });
  });
});
