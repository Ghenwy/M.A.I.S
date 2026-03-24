import type { StorageAdapter, FSResult, FSEntry } from './types';

interface StoredFile {
  path: string;
  data: Uint8Array;
  meta: FSEntry;
}

const DB_NAME = 'WebOS-VFS';
const DB_VERSION = 1;
const STORE_NAME = 'vfs-files';

export class IDBAdapter implements StorageAdapter {
  private db: IDBDatabase | null = null;

  private getDatabase(): IDBDatabase {
    if (!this.db) {
      throw new Error('IDB database is not initialized');
    }
    return this.db;
  }

  async initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onblocked = () => console.warn('IDB upgrade blocked');

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'path' });
        }
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };
    });
  }

  async read(path: string): Promise<FSResult<Uint8Array>> {
    try {
      if (!this.db) await this.initialize();

      const result = await this.idbGet<StoredFile>(path);
      if (!result) {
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
        data: result.data,
      };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: 'UNKNOWN',
          message: `IDB read error: ${String(error)}`,
          path,
        },
      };
    }
  }

  async write(path: string, data: Uint8Array): Promise<FSResult<void>> {
    try {
      if (!this.db) await this.initialize();

      const entry: FSEntry = {
        name: path.split('/').pop() || path,
        path,
        type: 'file',
        size: data.length,
        mtime: Date.now(),
      };

      const stored: StoredFile = {
        path,
        data,
        meta: entry,
      };

      await this.idbPut(stored);
      return { ok: true };
    } catch (error) {
      const message = String(error);
      if (message.includes('QuotaExceededError')) {
        return {
          ok: false,
          error: {
            code: 'QUOTA_EXCEEDED',
            message: 'IDB quota exceeded',
            path,
          },
        };
      }

      return {
        ok: false,
        error: {
          code: 'UNKNOWN',
          message: `IDB write error: ${message}`,
          path,
        },
      };
    }
  }

  async delete(path: string): Promise<FSResult<void>> {
    try {
      if (!this.db) await this.initialize();

      await this.idbDelete(path);
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: 'UNKNOWN',
          message: `IDB delete error: ${String(error)}`,
          path,
        },
      };
    }
  }

  async list(path: string): Promise<FSResult<FSEntry[]>> {
    try {
      if (!this.db) await this.initialize();

      const entries = await this.idbGetAll<StoredFile>();
      const filtered = entries
        .filter((f) => f.meta.path.startsWith(path))
        .map((f) => f.meta);

      return {
        ok: true,
        data: filtered,
      };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: 'UNKNOWN',
          message: `IDB list error: ${String(error)}`,
          path,
        },
      };
    }
  }

  async exists(path: string): Promise<boolean> {
    try {
      if (!this.db) await this.initialize();
      const result = await this.idbGet<StoredFile>(path);
      return !!result;
    } catch {
      return false;
    }
  }

  async probe(): Promise<boolean> {
    try {
      if (!this.db) await this.initialize();

      const testPath = '/.probe-test';
      const testData = new Uint8Array([1, 2, 3]);

      // Write test file
      await this.write(testPath, testData);

      // Read it back
      const readResult = await this.read(testPath);
      if (!readResult.ok || !readResult.data) {
        return false;
      }

      // Verify data matches
      const match = readResult.data.every((v, i) => v === testData[i]);

      // Clean up
      await this.delete(testPath);

      return match;
    } catch {
      return false;
    }
  }

  private idbGet<T>(key: string): Promise<T | undefined> {
    return new Promise((resolve, reject) => {
      const transaction = this.getDatabase().transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(key);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  private idbGetAll<T>(): Promise<T[]> {
    return new Promise((resolve, reject) => {
      const transaction = this.getDatabase().transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  private idbPut<T extends { path: string }>(item: T): Promise<void> {
    return new Promise((resolve, reject) => {
      const transaction = this.getDatabase().transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(item);

      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  private idbDelete(key: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const transaction = this.getDatabase().transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(key);

      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }
}
