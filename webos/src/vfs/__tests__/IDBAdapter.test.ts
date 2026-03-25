/**
 * Tests for IDBAdapter
 * Uses fake-indexeddb to simulate IndexedDB in test environment.
 * Covers: write/read roundtrip, delete, list, exists, probe, error handling.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import 'fake-indexeddb/auto';
import { IDBAdapter } from '../IDBAdapter';
import type { FSResult, FSEntry } from '../types';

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

type InitializableAdapter = IDBAdapter & {
  initialize(): Promise<void>;
};

type WritableIdbAdapter = {
  idbPut(item: { path: string }): Promise<void>;
};

type ListableIdbAdapter = {
  idbGetAll<T>(): Promise<T[]>;
};

describe('IDBAdapter', () => {
  let adapter: IDBAdapter;

  beforeEach(async () => {
    // Reset indexedDB for isolation: use a fresh adapter each time
    adapter = new IDBAdapter();
    await adapter.initialize();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ─── write + read roundtrip ─────────────────────────────────────────────

  describe('write + read', () => {
    it('should write and read back the same bytes', async () => {
      const data = textToBytes('Hello, IDB!');
      const writeResult = await adapter.write('/idb-test.txt', data);
      expect(writeResult.ok).toBe(true);

      const readResult = await adapter.read('/idb-test.txt');
      expect(bytesToText(expectSuccessData(readResult))).toBe('Hello, IDB!');
    });

    it('should return NOT_FOUND for missing path', async () => {
      const result = await adapter.read('/does-not-exist.bin');
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('NOT_FOUND');
    });

    it('should handle binary data roundtrip', async () => {
      const data = new Uint8Array([10, 20, 30, 200, 255]);
      await adapter.write('/binary.dat', data);

      const result = await adapter.read('/binary.dat');
      expect(Array.from(expectSuccessData(result))).toEqual([10, 20, 30, 200, 255]);
    });

    it('should overwrite existing entry on second write', async () => {
      await adapter.write('/multi-write.txt', textToBytes('first'));
      await adapter.write('/multi-write.txt', textToBytes('second'));

      const result = await adapter.read('/multi-write.txt');
      expect(bytesToText(expectSuccessData(result))).toBe('second');
    });
  });

  // ─── delete ────────────────────────────────────────────────────────────

  describe('delete', () => {
    it('should remove an existing entry', async () => {
      await adapter.write('/to-delete.txt', textToBytes('bye'));
      expect(await adapter.exists('/to-delete.txt')).toBe(true);

      const result = await adapter.delete('/to-delete.txt');
      expect(result.ok).toBe(true);
      expect(await adapter.exists('/to-delete.txt')).toBe(false);
    });

    it('should return ok:true when deleting non-existent path', async () => {
      const result = await adapter.delete('/ghost-idb.txt');
      expect(result.ok).toBe(true);
    });
  });

  // ─── list ──────────────────────────────────────────────────────────────

  describe('list', () => {
    it('should return entries matching path prefix', async () => {
      await adapter.write('/idb-docs/x.txt', textToBytes('x'));
      await adapter.write('/idb-docs/y.txt', textToBytes('y'));
      await adapter.write('/idb-other/z.txt', textToBytes('z'));

      const result = await adapter.list('/idb-docs');
      const names = expectSuccessData<FSEntry[]>(result).map((entry) => entry.name).sort();
      expect(names).toEqual(['x.txt', 'y.txt']);
    });

    it('should return empty array when no entries match prefix', async () => {
      const result = await adapter.list('/no-such-prefix-idb');
      expect(result.ok).toBe(true);
      expect(result.data).toEqual([]);
    });
  });

  // ─── exists ────────────────────────────────────────────────────────────

  describe('exists', () => {
    it('should return true when entry exists', async () => {
      await adapter.write('/idb-exists.txt', textToBytes('data'));
      expect(await adapter.exists('/idb-exists.txt')).toBe(true);
    });

    it('should return false when entry does not exist', async () => {
      expect(await adapter.exists('/idb-missing.txt')).toBe(false);
    });
  });

  // ─── probe ─────────────────────────────────────────────────────────────

  describe('probe', () => {
    it('should return true when IDB is available', async () => {
      const result = await adapter.probe();
      expect(result).toBe(true);
    });

    it('should clean up after probe (no residual test entry)', async () => {
      await adapter.probe();
      const existsAfter = await adapter.exists('/.probe-test');
      expect(existsAfter).toBe(false);
    });
  });

  // ─── error handling ────────────────────────────────────────────────────

  describe('error handling', () => {
    it('should report ok:false when initialize throws', async () => {
      const freshAdapter = new IDBAdapter();
      vi.spyOn(freshAdapter as InitializableAdapter, 'initialize').mockRejectedValue(
        new Error('IDB open failed')
      );

      const result = await freshAdapter.read('/test.txt');
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('UNKNOWN');
    });

    it('should handle write failure gracefully', async () => {
      const writableAdapter = adapter as unknown as WritableIdbAdapter;
      writableAdapter.idbPut = vi.fn(async () => {
        throw new Error('disk full');
      });

      const result = await adapter.write('/fail.txt', textToBytes('data'));
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('UNKNOWN');
    });

    it('should handle list failure gracefully', async () => {
      const listableAdapter = adapter as unknown as ListableIdbAdapter;
      listableAdapter.idbGetAll = vi.fn(async () => {
        throw new Error('IDB corrupted');
      });

      const result = await adapter.list('/');
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('UNKNOWN');
    });
  });
});
