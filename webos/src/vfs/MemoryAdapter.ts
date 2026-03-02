import type { StorageAdapter, FSResult, FSEntry } from './types';

interface StoredFile {
  path: string;
  data: Uint8Array;
  meta: FSEntry;
}

export class MemoryAdapter implements StorageAdapter {
  private store: Map<string, StoredFile> = new Map();

  async read(path: string): Promise<FSResult<Uint8Array>> {
    const stored = this.store.get(path);
    if (!stored) {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: `File not found: ${path}`,
          path,
        },
      };
    }

    return {
      ok: true,
      data: new Uint8Array(stored.data), // Return copy
    };
  }

  async write(path: string, data: Uint8Array): Promise<FSResult<void>> {
    const entry: FSEntry = {
      name: path.split('/').pop() || path,
      path,
      type: 'file',
      size: data.length,
      mtime: Date.now(),
    };

    this.store.set(path, {
      path,
      data: new Uint8Array(data), // Store copy
      meta: entry,
    });

    return { ok: true };
  }

  async delete(path: string): Promise<FSResult<void>> {
    this.store.delete(path);
    return { ok: true };
  }

  async list(path: string): Promise<FSResult<FSEntry[]>> {
    const entries: FSEntry[] = [];

    const normalizedPath = path === '/' ? '/' : (path.endsWith('/') ? path : path + '/');
    for (const [, stored] of this.store) {
      if (stored.meta.path === path || stored.meta.path.startsWith(normalizedPath)) {
        entries.push(stored.meta);
      }
    }

    return {
      ok: true,
      data: entries,
    };
  }

  async exists(path: string): Promise<boolean> {
    return this.store.has(path);
  }

  async probe(): Promise<boolean> {
    const testPath = '/.probe-test';
    const testData = new Uint8Array([1, 2, 3]);

    await this.write(testPath, testData);
    const result = await this.read(testPath);
    await this.delete(testPath);

    if (!result.ok || !result.data) {
      return false;
    }

    return result.data.every((v, i) => v === testData[i]);
  }
}
