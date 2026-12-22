// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fs from 'node:fs';
import * as fsp from 'node:fs/promises';
import { exists, listDirectory, readRawFile, readTextFile, statFile, type FilesystemEntry } from '../service.ts';
import type { CapabilityError } from '../../_shared/errors.ts';
import type { Result } from '../../_shared/result.ts';

// Mock fs modules
vi.mock('node:fs');
vi.mock('node:fs/promises');

const mockFs = {
  existsSync: vi.mocked(fs.existsSync),
  createReadStream: vi.mocked(fs.createReadStream),
};
const mockFsp = {
  readdir: vi.mocked(fsp.readdir),
  stat: vi.mocked(fsp.stat),
  readFile: vi.mocked(fsp.readFile),
};

function expectOk<T>(result: Result<T>): asserts result is { ok: true; value: T } {
  expect(result.ok).toBe(true);
}

function expectErr<T>(result: Result<T>): asserts result is { ok: false; error: CapabilityError } {
  expect(result.ok).toBe(false);
}

function getEntryAt(result: Result<FilesystemEntry[]>, index: number): FilesystemEntry {
  expectOk(result);
  const entry = result.value[index];
  expect(entry).toBeDefined();
  return entry as FilesystemEntry;
}

function createFsNodeError(message: string, code: string): Error & { code: string } {
  const error = new Error(message) as Error & { code: string };
  error.code = code;
  return error;
}

describe('filesystem-read service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset all mocks to their initial state
    mockFsp.readdir.mockClear();
    mockFsp.stat.mockClear();
    mockFsp.readFile.mockClear();
    mockFsp.stat.mockClear();
    mockFs.existsSync.mockClear();
    mockFs.createReadStream.mockClear();
  });

  describe('listDirectory', () => {
    it('returns array on OK', async () => {
      const mockEntries = [
        { name: 'file1.txt', isDirectory: () => false, isFile: () => true },
        { name: 'subdir', isDirectory: () => true, isFile: () => false },
      ];

      mockFsp.readdir.mockResolvedValue(mockEntries);

      // Mock successful stat calls
      mockFsp.stat.mockImplementation((filePath: string) => {
        if (filePath.includes('file1')) {
          return Promise.resolve({ size: 1024, mtimeMs: Date.now() });
        }
        if (filePath.includes('subdir')) {
          return Promise.resolve({ size: 0, mtimeMs: Date.now(), isDirectory: () => true });
        }
        return Promise.reject(new Error('File not found'));
      });

      const result = await listDirectory('/test/path');

      expectOk(result);
      expect(Array.isArray(result.value)).toBe(true);
      expect(result.value).toHaveLength(2);

      expect(result.value[0]).toEqual({
        name: 'file1.txt',
        path: '/test/path/file1.txt',
        type: 'file',
        size: 1024,
        mtime: expect.any(Number),
      });

      expect(result.value[1]).toEqual({
        name: 'subdir',
        path: '/test/path/subdir',
        type: 'directory',
        size: 0,
        mtime: expect.any(Number),
      });

      expect(mockFsp.readdir).toHaveBeenCalledWith('/test/path', { withFileTypes: true });
      expect(mockFsp.stat).toHaveBeenCalledTimes(2);
    });

    it('returns 404 error on invalid path', async () => {
      const error = createFsNodeError('ENOENT: no such file or directory', 'ENOENT');
      mockFsp.readdir.mockRejectedValue(error);

      const result = await listDirectory('/nonexistent/path');

      expectErr(result);
      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('FS_NOT_FOUND');
      expect(result.error.http_status).toBe(404);
      expect(result.error.message).toContain('ENOENT');
      expect(result.error.details).toEqual({ path: '/nonexistent/path' });
    });

    it('handles per-entry stat failures gracefully', async () => {
      const mockEntries = [
        { name: 'file1.txt', isDirectory: () => false, isFile: () => true },
        { name: 'file2.txt', isDirectory: () => false, isFile: () => true },
      ];

      mockFsp.readdir.mockResolvedValue(mockEntries);

      // Mock mixed stat results - one success, one failure
      mockFsp.stat.mockImplementation((filePath: string) => {
        if (filePath.includes('file1')) {
          return Promise.resolve({ size: 1024, mtimeMs: Date.now() });
        }
        return Promise.reject(new Error('Permission denied'));
      });

      const result = await listDirectory('/test/path');

      expectOk(result);
      expect(Array.isArray(result.value)).toBe(true);
      expect(result.value).toHaveLength(2);

      // First file should have stats, second should have defaults
      expect(getEntryAt(result, 0).size).toBe(1024);
      expect(getEntryAt(result, 1).size).toBe(0);
      expect(getEntryAt(result, 1).mtime).toBeLessThanOrEqual(Date.now());

      expect(mockFsp.readdir).toHaveBeenCalledWith('/test/path', { withFileTypes: true });
      expect(mockFsp.stat).toHaveBeenCalledTimes(2);
    });

    it('handles nested directory paths correctly', async () => {
      const mockEntries = [
        { name: 'nested', isDirectory: () => true, isFile: () => false },
        { name: 'document.md', isDirectory: () => false, isFile: () => true },
      ];

      mockFsp.readdir.mockResolvedValue(mockEntries);

      mockFsp.stat.mockResolvedValue({ size: 512, mtimeMs: Date.now() });

      const result = await listDirectory('/home/user/docs');

      expectOk(result);
      expect(result.value).toHaveLength(2);

      expect(result.value[0]).toEqual({
        name: 'nested',
        path: '/home/user/docs/nested',
        type: 'directory',
        size: 512,
        mtime: expect.any(Number),
      });

      expect(result.value[1]).toEqual({
        name: 'document.md',
        path: '/home/user/docs/document.md',
        type: 'file',
        size: 512,
        mtime: expect.any(Number),
      });
    });
  });

  describe('readTextFile', () => {
    it('returns content on OK', async () => {
      const mockContent = 'Hello, World!';
      mockFsp.readFile.mockResolvedValue(mockContent);

      const result = await readTextFile('/test/file.txt');

      expectOk(result);
      expect(result.value).toBe(mockContent);
      expect(mockFsp.readFile).toHaveBeenCalledWith('/test/file.txt', 'utf-8');
    });

    it('returns 404 on not found', async () => {
      const error = createFsNodeError('ENOENT: no such file or directory', 'ENOENT');
      mockFsp.readFile.mockRejectedValue(error);

      const result = await readTextFile('/nonexistent/file.txt');

      expectErr(result);
      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('FS_NOT_FOUND');
      expect(result.error.http_status).toBe(404);
      expect(result.error.message).toContain('ENOENT');
      expect(result.error.details).toEqual({ path: '/nonexistent/file.txt' });
    });

    it('handles permission errors correctly', async () => {
      const error = createFsNodeError('EACCES: permission denied', 'EACCES');
      mockFsp.readFile.mockRejectedValue(error);

      const result = await readTextFile('/protected/file.txt');

      expectErr(result);
      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('FS_NOT_FOUND');
      expect(result.error.http_status).toBe(404);
      expect(result.error.message).toContain('permission denied');
    });
  });

  describe('statFile', () => {
    it('returns {size, mtime} on OK', async () => {
      const mockStat = {
        size: 2048,
        mtimeMs: Date.now(),
        isDirectory: () => false,
      };
      mockFsp.stat.mockResolvedValue(mockStat);

      const result = await statFile('/test/file.txt');

      expectOk(result);
      expect(result.value).toEqual({
        name: 'file.txt',
        path: '/test/file.txt',
        type: 'file',
        size: 2048,
        mtime: mockStat.mtimeMs,
      });

      expect(mockFsp.stat).toHaveBeenCalledWith('/test/file.txt');
    });

    it('returns directory type when path is directory', async () => {
      const mockStat = {
        size: 0,
        mtimeMs: Date.now(),
        isDirectory: () => true,
      };
      mockFsp.stat.mockResolvedValue(mockStat);

      const result = await statFile('/test/directory');

      expectOk(result);
      expect(result.value.type).toBe('directory');
    });

    it('returns 404 on not found', async () => {
      const error = createFsNodeError('ENOENT: no such file or directory', 'ENOENT');
      mockFsp.stat.mockRejectedValue(error);

      const result = await statFile('/nonexistent/file.txt');

      expectErr(result);
      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('FS_NOT_FOUND');
      expect(result.error.http_status).toBe(404);
    });
  });

  describe('exists', () => {
    it('returns true when file exists', () => {
      mockFs.existsSync.mockReturnValue(true);

      const result = exists('/test/file.txt');

      expectOk(result);
      expect(result.value).toBe(true);
      expect(mockFs.existsSync).toHaveBeenCalledWith('/test/file.txt');
    });

    it('returns false when file does not exist', () => {
      mockFs.existsSync.mockReturnValue(false);

      const result = exists('/nonexistent/file.txt');

      expectOk(result);
      expect(result.value).toBe(false);
      expect(mockFs.existsSync).toHaveBeenCalledWith('/nonexistent/file.txt');
    });
  });

  describe('readRawFile', () => {
    it('returns stat, contentType, and stream for files', async () => {
      const mockStat = {
        size: 1024,
        isDirectory: () => false,
      };
      mockFsp.stat.mockResolvedValue(mockStat);
      mockFs.createReadStream.mockReturnValue({});

      const result = await readRawFile('/test/image.png');

      expectOk(result);
      expect(result.value).toEqual({
        stat: mockStat,
        contentType: 'image/png',
        stream: expect.any(Object),
      });

      expect(mockFsp.stat).toHaveBeenCalledWith('/test/image.png');
      expect(mockFs.createReadStream).toHaveBeenCalledWith('/test/image.png');
    });

    it('returns correct content type for different file extensions', async () => {
      const mockStat = {
        size: 1024,
        isDirectory: () => false,
      };

      // Test PDF
      mockFsp.stat.mockResolvedValue(mockStat);
      mockFs.createReadStream.mockReturnValue({});
      let result = await readRawFile('/test/document.pdf');
      expectOk(result);
      expect(result.value.contentType).toBe('application/pdf');

      // Test unknown extension
      mockFsp.stat.mockResolvedValue(mockStat);
      mockFs.createReadStream.mockReturnValue({});
      result = await readRawFile('/test/file.xyz');
      expectOk(result);
      expect(result.value.contentType).toBe('application/octet-stream');
    });

    it('returns error for directory when trying to read raw', async () => {
      const mockStat = {
        size: 0,
        isDirectory: () => true,
      };
      mockFsp.stat.mockResolvedValue(mockStat);

      const result = await readRawFile('/test/directory');

      expectErr(result);
      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('FS_IS_DIRECTORY');
      expect(result.error.http_status).toBe(400);
    });

    it('returns 404 error when file not found', async () => {
      const error = createFsNodeError('ENOENT: no such file or directory', 'ENOENT');
      mockFsp.stat.mockRejectedValue(error);

      const result = await readRawFile('/nonexistent/file.txt');

      expectErr(result);
      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('FS_NOT_FOUND');
      expect(result.error.http_status).toBe(404);
    });
  });

  describe('Error handling - EACCES', () => {
    it('handles EACCES (access denied) errors', async () => {
      const error = createFsNodeError('EACCES: permission denied', 'EACCES');
      mockFsp.readFile.mockRejectedValue(error);

      const result = await readTextFile('/protected/file.txt');

      expectErr(result);
      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('FS_NOT_FOUND');
      expect(result.error.http_status).toBe(404);
    });

    it('handles EACCES for stat operations', async () => {
      const error = createFsNodeError('EACCES: permission denied', 'EACCES');
      mockFsp.stat.mockRejectedValue(error);

      const result = await statFile('/protected/file.txt');

      expectErr(result);
      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('FS_NOT_FOUND');
      expect(result.error.http_status).toBe(404);
    });
  });

  describe('Error handling - EISDIR', () => {
    it('handles EISDIR (is directory) errors for readTextFile', async () => {
      const error = createFsNodeError('EISDIR: illegal operation on a directory', 'EISDIR');
      mockFsp.readFile.mockRejectedValue(error);

      const result = await readTextFile('/directory');

      expectErr(result);
      expect(result.error).toBeDefined();
      expect(result.error.code).toBe('FS_NOT_FOUND');
      expect(result.error.http_status).toBe(404);
    });

    it('handles EISDIR for stat operations correctly', async () => {
      const mockStat = {
        size: 0,
        mtimeMs: Date.now(),
        isDirectory: () => true,
      };
      mockFsp.stat.mockResolvedValue(mockStat);

      const result = await statFile('/directory');

      expectOk(result);
      expect(result.value.type).toBe('directory');
    });
  });
});
