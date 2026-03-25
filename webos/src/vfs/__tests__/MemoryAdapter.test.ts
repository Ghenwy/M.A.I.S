import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryAdapter } from '../MemoryAdapter';
import type { FSEntry, FSError, FSResult } from '../types';

function expectSuccessData<T>(result: FSResult<T>): T {
  expect(result.ok).toBe(true);
  expect(result.data).toBeDefined();
  return result.data as T;
}

function expectFailureError(result: FSResult<unknown>): FSError {
  expect(result.ok).toBe(false);
  expect(result.error).toBeDefined();
  return result.error as FSError;
}

function expectSingleEntry(result: FSResult<FSEntry[]>): FSEntry {
  const entries = expectSuccessData(result);
  expect(entries.length).toBeGreaterThan(0);
  return entries[0];
}

describe('MemoryAdapter', () => {
  let adapter: MemoryAdapter;

  beforeEach(() => {
    adapter = new MemoryAdapter();
  });

  describe('write + read - CRUD lifecycle', () => {
    it('should write a file and read it back with ok:true', async () => {
      const data = new Uint8Array([10, 20, 30]);
      const writeResult = await adapter.write('/test/file.bin', data);
      expect(writeResult.ok).toBe(true);

      const readResult = await adapter.read('/test/file.bin');
      const readData = expectSuccessData(readResult);
      expect(readData).toBeInstanceOf(Uint8Array);
      expect(Array.from(readData)).toEqual([10, 20, 30]);
    });

    it('should overwrite an existing file', async () => {
      await adapter.write('/file.txt', new Uint8Array([1, 2, 3]));
      await adapter.write('/file.txt', new Uint8Array([9, 8, 7]));

      const result = await adapter.read('/file.txt');
      const readData = expectSuccessData(result);
      expect(Array.from(readData)).toEqual([9, 8, 7]);
    });

    it('should store correct FSEntry metadata on write', async () => {
      const data = new Uint8Array([0, 1, 2, 3, 4]);
      const before = Date.now();
      await adapter.write('/docs/readme.md', data);
      const after = Date.now();

      const listResult = await adapter.list('/docs/readme.md');
      const entry = expectSingleEntry(listResult);

      expect(entry.name).toBe('readme.md');
      expect(entry.path).toBe('/docs/readme.md');
      expect(entry.type).toBe('file');
      expect(entry.size).toBe(5);
      expect(entry.mtime).toBeGreaterThanOrEqual(before);
      expect(entry.mtime).toBeLessThanOrEqual(after);
    });
  });

  describe('read - non-existent path', () => {
    it('should return ok:false with NOT_FOUND code for missing path', async () => {
      const result = await adapter.read('/does/not/exist.txt');
      const error = expectFailureError(result);
      expect(error.code).toBe('NOT_FOUND');
      expect(error.path).toBe('/does/not/exist.txt');
    });

    it('should include the requested path in the error message', async () => {
      const result = await adapter.read('/missing.bin');
      const error = expectFailureError(result);
      expect(error.message).toContain('/missing.bin');
    });
  });

  describe('delete', () => {
    it('should remove a stored file and return ok:true', async () => {
      await adapter.write('/tmp/removeme.txt', new Uint8Array([5]));
      const deleteResult = await adapter.delete('/tmp/removeme.txt');
      expect(deleteResult.ok).toBe(true);

      const readResult = await adapter.read('/tmp/removeme.txt');
      expect(readResult.ok).toBe(false);
    });

    it('should return ok:true even when deleting a non-existent path', async () => {
      const result = await adapter.delete('/ghost/file.txt');
      expect(result.ok).toBe(true);
    });

    it('should not affect other files when a sibling is deleted', async () => {
      await adapter.write('/a.txt', new Uint8Array([1]));
      await adapter.write('/b.txt', new Uint8Array([2]));
      await adapter.delete('/a.txt');

      const bResult = await adapter.read('/b.txt');
      const readData = expectSuccessData(bResult);
      expect(Array.from(readData)).toEqual([2]);
    });
  });

  describe('list - filtering', () => {
    it('should list only entries whose path starts with the given prefix', async () => {
      await adapter.write('/home/user/doc.txt', new Uint8Array([1]));
      await adapter.write('/home/user/image.png', new Uint8Array([2]));
      await adapter.write('/etc/config.cfg', new Uint8Array([3]));

      const result = await adapter.list('/home/user/');
      const paths = expectSuccessData(result).map((entry) => entry.path);
      expect(paths).toContain('/home/user/doc.txt');
      expect(paths).toContain('/home/user/image.png');
      expect(paths).not.toContain('/etc/config.cfg');
    });

    it('should return empty array when no files match the prefix', async () => {
      await adapter.write('/var/log/app.log', new Uint8Array([1]));
      const result = await adapter.list('/tmp/');
      expect(result.ok).toBe(true);
      expect(result.data).toEqual([]);
    });

    it('should return all stored files when listing root', async () => {
      await adapter.write('/a.txt', new Uint8Array([1]));
      await adapter.write('/b/c.txt', new Uint8Array([2]));

      const result = await adapter.list('/');
      expect(expectSuccessData(result).length).toBe(2);
    });

    it('should not match paths that share a prefix but are different directories', async () => {
      await adapter.write('/home/file.txt', new Uint8Array([1]));
      await adapter.write('/home-backup/file.txt', new Uint8Array([2]));

      const result = await adapter.list('/home');
      const paths = expectSuccessData(result).map((entry) => entry.path);
      expect(paths).toContain('/home/file.txt');
      expect(paths).not.toContain('/home-backup/file.txt');
    });
  });

  describe('exists', () => {
    it('should return true for a written path', async () => {
      await adapter.write('/check/me.txt', new Uint8Array([0]));
      expect(await adapter.exists('/check/me.txt')).toBe(true);
    });

    it('should return false for a path that was never written', async () => {
      expect(await adapter.exists('/no/such/file.txt')).toBe(false);
    });

    it('should return false after the file has been deleted', async () => {
      await adapter.write('/gone.txt', new Uint8Array([0]));
      await adapter.delete('/gone.txt');
      expect(await adapter.exists('/gone.txt')).toBe(false);
    });
  });

  describe('data isolation - copies not references', () => {
    it('should return a copy: mutating the returned buffer does not affect stored data', async () => {
      const original = new Uint8Array([1, 2, 3]);
      await adapter.write('/iso.bin', original);

      const first = await adapter.read('/iso.bin');
      const firstData = expectSuccessData(first);
      firstData[0] = 99;

      const second = await adapter.read('/iso.bin');
      expect(expectSuccessData(second)[0]).toBe(1);
    });

    it('should store a copy: mutating the source buffer after write does not affect stored data', async () => {
      const source = new Uint8Array([10, 20, 30]);
      await adapter.write('/copy.bin', source);
      source[0] = 255;

      const result = await adapter.read('/copy.bin');
      expect(expectSuccessData(result)[0]).toBe(10);
    });
  });

  describe('probe - data integrity check', () => {
    it('should return true when write/read/delete cycle succeeds', async () => {
      const result = await adapter.probe();
      expect(result).toBe(true);
    });

    it('should not leave the probe test file in the store after probing', async () => {
      await adapter.probe();
      expect(await adapter.exists('/.probe-test')).toBe(false);
    });
  });
});
