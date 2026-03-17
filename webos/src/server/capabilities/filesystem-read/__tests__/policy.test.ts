// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { isPathAllowed, ensurePathAllowed, ALLOWED_ROOTS } from '../policy';
import { CapabilityError } from '../_shared/errors';

// Mock path.resolve to avoid actual file system operations
vi.mock('node:path');
import * as pathModule from 'node:path';

const path = pathModule as any;

describe('filesystem-read policy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('isPathAllowed', () => {
    it('allows paths in allowed roots', () => {
      path.resolve.mockImplementation((p: string) => p);

      expect(isPathAllowed('/home/user/file.txt')).toBe(true);
      expect(isPathAllowed('/etc/config.json')).toBe(true);
      expect(isPathAllowed('/var/log/app.log')).toBe(true);
      expect(isPathAllowed('/tmp/tempfile')).toBe(true);
      expect(isPathAllowed('/usr/bin/ls')).toBe(true);
      expect(isPathAllowed('/opt/app/data')).toBe(true);
      expect(isPathAllowed('/root/config')).toBe(true);
      expect(isPathAllowed('/')).toBe(true);
    });

    it('denies paths outside allowed roots', () => {
      path.resolve.mockImplementation((p: string) => p);

      expect(isPathAllowed('/outside/path/file.txt')).toBe(false); // Resolves to /outside/path... doesn't start with allowed root
      expect(isPathAllowed('/home/user/.ssh/id_rsa')).toBe(true); // Resolves to /home/user/.ssh... starts with /home
      expect(isPathAllowed('/var/www/html/index.html')).toBe(true); // Resolves to /var/www/html... starts with /var
      expect(isPathAllowed('/usr/local/bin/app')).toBe(true); // Resolves to /usr/local/bin... starts with /usr
      expect(isPathAllowed('/opt/local/data')).toBe(true); // Resolves to /opt/local/data... starts with /opt
      expect(isPathAllowed('/dev/tty0')).toBe(false); // Resolves to /dev/tty0... doesn't start with allowed root
      expect(isPathAllowed('/proc/version')).toBe(false); // Resolves to /proc/version... doesn't start with allowed root
      expect(isPathAllowed('/sys/kernel/version')).toBe(false); // Resolves to /sys/kernel/version... doesn't start with allowed root
    });

    it('handles relative paths and resolves them', () => {
      path.resolve.mockImplementation((p: string) => {
        if (p === 'relative/path') return '/home/user/current/relative/path';
        if (p === '../outside') return '/outside';
        if (p === './relative/file') return '/home/user/current/relative/file';
        return p;
      });

      expect(isPathAllowed('relative/path')).toBe(true); // Resolves to /home/user/current/relative/path... starts with /home
      expect(isPathAllowed('../outside')).toBe(false); // Resolves to /outside... doesn't start with allowed root
      expect(isPathAllowed('./relative/file')).toBe(true); // Resolves to /home/user/current/relative/file... starts with /home
    });

    it('handles path normalization correctly', () => {
      path.resolve.mockImplementation((p: string) => {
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
      path.resolve.mockImplementation((p: string) => p);

      const result = ensurePathAllowed('/home/user/file.txt');
      expect(result).toBeNull();
    });

    it('returns CapabilityError for disallowed paths', () => {
      path.resolve.mockImplementation((p: string) => p);

      const result = ensurePathAllowed('/outside/path/file.txt');

      expect(result).toBeDefined();
      expect(result).toBeInstanceOf(Object);
      expect(result.code).toBe('FS_PATH_FORBIDDEN');
      expect(result.http_status).toBe(403);
      expect(result.message).toBe('Path not allowed');
      expect(result.details).toEqual({ path: '/outside/path/file.txt' });
    });

    it('handles edge cases with path resolution', () => {
      path.resolve.mockImplementation((p: string) => {
        if (p === '../outside') return '/outside';
        if (p === 'relative/file') return '/home/relative/file';
        return p;
      });

      const result1 = ensurePathAllowed('../outside');
      expect(result1).not.toBeNull();
      expect(result1.code).toBe('FS_PATH_FORBIDDEN');

      const result2 = ensurePathAllowed('relative/file');
      expect(result2).toBeNull(); // Should be allowed if resolved path is in allowed root
    });
  });

  describe('ALLOWED_ROOTS constant', () => {
    it('contains expected allowed roots', () => {
      expect(ALLOWED_ROOTS).toEqual([
        '/home',
        '/etc',
        '/var',
        '/tmp',
        '/usr',
        '/opt',
        '/root',
      ]);
    });

    it('does not contain forbidden roots', () => {
      const forbiddenRoots = ['/dev', '/proc', '/sys', '/tmp-outside'];
      forbiddenRoots.forEach(root => {
        expect(ALLOWED_ROOTS).not.toContain(root);
      });
    });
  });
});