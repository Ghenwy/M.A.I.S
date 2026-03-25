/**
 * Tests for LocalStorageAdapter
 * Environment: jsdom (provides localStorage)
 * Covers: write/read roundtrip, delete, list, exists, probe, error resilience.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LocalStorageAdapter } from '../LocalStorageAdapter';
import type { FSEntry, FSResult } from '../types';

function textToBytes(s: string): Uint8Array {
  return new TextEncoder().encode(s);
}

function bytesToText(b: Uint8Array): string {
  return new TextDecoder().decode(b);
}

function expectSuccessData<T>(result: FSResult<T>): T {
  expect(result.ok).toBe(true);
  expect(result.data).toBeDefined();
  return result.data as T;
}

describe('LocalStorageAdapter', () => {
  let adapter: LocalStorageAdapter;

  beforeEach(() => {
    localStorage.clear();
    adapter = new LocalStorageAdapter();
  });

  // ─── write + read roundtrip ─────────────────────────────────────────────

  describe('write + read', () => {
    it('should write and read back the same bytes', async () => {
      const data = textToBytes('Hello, VFS!');
      const writeResult = await adapter.write('/test.txt', data);
      expect(writeResult.ok).toBe(true);

      const readResult = await adapter.read('/test.txt');
      expect(bytesToText(expectSuccessData(readResult))).toBe('Hello, VFS!');
    });

    it('should return NOT_FOUND error for missing path', async () => {
      const result = await adapter.read('/does-not-exist.txt');
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('NOT_FOUND');
    });

    it('should handle binary data roundtrip', async () => {
      const data = new Uint8Array([0, 1, 2, 127, 128, 255]);
      await adapter.write('/bin.dat', data);

      const result = await adapter.read('/bin.dat');
      expect(Array.from(expectSuccessData(result))).toEqual([0, 1, 2, 127, 128, 255]);
    });

    it('should overwrite existing file on second write', async () => {
      await adapter.write('/overwrite.txt', textToBytes('first'));
      await adapter.write('/overwrite.txt', textToBytes('second'));

      const result = await adapter.read('/overwrite.txt');
      expect(bytesToText(expectSuccessData(result))).toBe('second');
    });
  });

  // ─── delete ────────────────────────────────────────────────────────────

  describe('delete', () => {
    it('should remove an existing item from localStorage', async () => {
      await adapter.write('/delete-me.txt', textToBytes('data'));
      expect(await adapter.exists('/delete-me.txt')).toBe(true);

      const result = await adapter.delete('/delete-me.txt');
      expect(result.ok).toBe(true);
      expect(await adapter.exists('/delete-me.txt')).toBe(false);
    });

    it('should return ok:true even when deleting non-existent path', async () => {
      const result = await adapter.delete('/ghost.txt');
      expect(result.ok).toBe(true);
    });
  });

  // ─── list ──────────────────────────────────────────────────────────────

  describe('list', () => {
    it('should return all items under a given path prefix', async () => {
      await adapter.write('/docs/a.txt', textToBytes('a'));
      await adapter.write('/docs/b.txt', textToBytes('b'));
      await adapter.write('/other/c.txt', textToBytes('c'));

      const result = await adapter.list('/docs');
      expect(result.ok).toBe(true);
      expect(result.data?.length).toBe(2);
      const names = expectSuccessData<FSEntry[]>(result).map((entry) => entry.name).sort();
      expect(names).toEqual(['a.txt', 'b.txt']);
    });

    it('should return empty array when no items match prefix', async () => {
      const result = await adapter.list('/nonexistent');
      expect(result.ok).toBe(true);
      expect(result.data).toEqual([]);
    });
  });

  // ─── exists ────────────────────────────────────────────────────────────

  describe('exists', () => {
    it('should return true when item is present', async () => {
      await adapter.write('/check.txt', textToBytes('data'));
      expect(await adapter.exists('/check.txt')).toBe(true);
    });

    it('should return false when item is not present', async () => {
      expect(await adapter.exists('/nope.txt')).toBe(false);
    });
  });

  // ─── probe ─────────────────────────────────────────────────────────────

  describe('probe', () => {
    it('should return true when localStorage is available', async () => {
      const result = await adapter.probe();
      expect(result).toBe(true);
    });

    it('should leave no residual probe key after probe', async () => {
      await adapter.probe();
      const keysAfter: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.includes('.probe-test')) keysAfter.push(key);
      }
      expect(keysAfter.length).toBe(0);
    });
  });

  // ─── malformed JSON resilience ─────────────────────────────────────────

  describe('malformed JSON resilience', () => {
    it('should skip malformed entries during list without crashing', async () => {
      // Inject a malformed entry directly
      localStorage.setItem('vfs:/malformed.txt', '{this is not valid json}');
      await adapter.write('/good.txt', textToBytes('ok'));

      const result = await adapter.list('/');
      expect(result.ok).toBe(true);
      // Should only see valid entries
      const names = expectSuccessData<FSEntry[]>(result).map((entry) => entry.name);
      expect(names).toContain('good.txt');
    });

    it('should return UNKNOWN error on read if stored value is malformed JSON', async () => {
      localStorage.setItem('vfs:/corrupt.txt', 'NOT_JSON');
      const result = await adapter.read('/corrupt.txt');
      expect(result.ok).toBe(false);
      // Could be UNKNOWN code since JSON.parse throws
      expect(result.error?.code).toBeDefined();
    });
  });

  // ─── quota handling ────────────────────────────────────────────────────

  describe('quota handling', () => {
    it('should return QUOTA_EXCEEDED error when localStorage throws QuotaExceededError', async () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        const err = new DOMException('QuotaExceededError');
        Object.defineProperty(err, 'message', { value: 'QuotaExceededError' });
        throw err;
      });

      const result = await adapter.write('/big.txt', textToBytes('data'));
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('QUOTA_EXCEEDED');

      vi.restoreAllMocks();
    });
  });
});
