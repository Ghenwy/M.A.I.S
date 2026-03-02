import type { StorageAdapter, FSResult, FSEntry } from './types';

const PREFIX = 'vfs:';
const METADATA_KEY = 'vfs:__metadata__';

interface StoredFile {
  path: string;
  data: string; // Base64 encoded
  meta: FSEntry;
}

export class LocalStorageAdapter implements StorageAdapter {
  async read(path: string): Promise<FSResult<Uint8Array>> {
    try {
      const stored = localStorage.getItem(PREFIX + path);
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

      const parsed: StoredFile = JSON.parse(stored);
      const data = this.base64ToUint8Array(parsed.data);

      return {
        ok: true,
        data,
      };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: 'UNKNOWN',
          message: `localStorage read error: ${String(error)}`,
          path,
        },
      };
    }
  }

  async write(path: string, data: Uint8Array): Promise<FSResult<void>> {
    try {
      const entry: FSEntry = {
        name: path.split('/').pop() || path,
        path,
        type: 'file',
        size: data.length,
        mtime: Date.now(),
      };

      const stored: StoredFile = {
        path,
        data: this.uint8ArrayToBase64(data),
        meta: entry,
      };

      localStorage.setItem(PREFIX + path, JSON.stringify(stored));
      return { ok: true };
    } catch (error) {
      const message = String(error);
      if (message.includes('QuotaExceededError')) {
        return {
          ok: false,
          error: {
            code: 'QUOTA_EXCEEDED',
            message: 'localStorage quota exceeded (5MB limit)',
            path,
          },
        };
      }

      return {
        ok: false,
        error: {
          code: 'UNKNOWN',
          message: `localStorage write error: ${message}`,
          path,
        },
      };
    }
  }

  async delete(path: string): Promise<FSResult<void>> {
    try {
      localStorage.removeItem(PREFIX + path);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: 'UNKNOWN',
          message: `localStorage delete error: ${String(error)}`,
          path,
        },
      };
    }
  }

  async list(path: string): Promise<FSResult<FSEntry[]>> {
    try {
      const entries: FSEntry[] = [];

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(PREFIX) || key === METADATA_KEY) {
          continue;
        }

        const stored = localStorage.getItem(key);
        if (stored) {
          try {
            const parsed: StoredFile = JSON.parse(stored);
            if (parsed.meta.path.startsWith(path)) {
              entries.push(parsed.meta);
            }
          } catch {
            // Skip malformed entries
          }
        }
      }

      return {
        ok: true,
        data: entries,
      };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: 'UNKNOWN',
          message: `localStorage list error: ${String(error)}`,
          path,
        },
      };
    }
  }

  async exists(path: string): Promise<boolean> {
    try {
      return localStorage.getItem(PREFIX + path) !== null;
    } catch {
      return false;
    }
  }

  async probe(): Promise<boolean> {
    try {
      const testKey = PREFIX + '.probe-test';
      const testData = JSON.stringify({ test: 'data' });

      localStorage.setItem(testKey, testData);
      const retrieved = localStorage.getItem(testKey);
      localStorage.removeItem(testKey);

      return retrieved === testData;
    } catch {
      return false;
    }
  }

  private uint8ArrayToBase64(data: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < data.length; i++) {
      binary += String.fromCharCode(data[i]);
    }
    return btoa(binary);
  }

  private base64ToUint8Array(base64: string): Uint8Array {
    const binary = atob(base64);
    const array = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      array[i] = binary.charCodeAt(i);
    }
    return array;
  }
}
