import type {
  VirtualFileSystem,
  FSResult,
  FSEntry,
  FSError,
  StorageBackendLevel,
  StorageAdapter,
} from './types';
import { VFSProbe } from './VFSProbe';

export class VFS implements VirtualFileSystem {
  private prober: VFSProbe;
  private backendLevel: StorageBackendLevel = 2;
  private adapter: StorageAdapter | null = null;
  private changeListeners: Set<(entry: FSEntry) => void> = new Set();
  private errorListeners: Set<(error: FSError) => void> = new Set();
  private initialized: boolean = false;
  private initPromise: Promise<void> | null = null;

  constructor() {
    this.prober = new VFSProbe();
  }

  async ensureInitialized(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }

    if (this.initialized) {
      return;
    }

    this.initPromise = this.doInitialize();
    return this.initPromise;
  }

  private async doInitialize(): Promise<void> {
    this.backendLevel = await this.prober.detectBackend();
    this.adapter = this.prober.getAdapter(this.backendLevel);
    this.initialized = true;
  }

  async list(path: string): Promise<FSResult<FSEntry[]>> {
    await this.ensureInitialized();
    if (!this.adapter) {
      return this.errorResult('STORAGE_UNAVAILABLE', 'Storage not initialized', path);
    }

    return this.adapter.list(path);
  }

  async read(path: string): Promise<FSResult<Uint8Array>> {
    await this.ensureInitialized();
    if (!this.adapter) {
      return this.errorResult('STORAGE_UNAVAILABLE', 'Storage not initialized', path);
    }

    const result = await this.adapter.read(path);
    if (!result.ok) {
      if (result.error) {
        this.emitError(result.error);
      }
    }
    return result;
  }

  async readText(path: string): Promise<FSResult<string>> {
    await this.ensureInitialized();
    if (!this.adapter) {
      return this.errorResult('STORAGE_UNAVAILABLE', 'Storage not initialized', path);
    }

    const result = await this.adapter.read(path);
    if (!result.ok) {
      if (result.error) {
        this.emitError(result.error);
      }
      const error = result.error || {
        code: 'UNKNOWN' as const,
        message: 'Unknown error reading file',
        path,
      };
      return {
        ok: false,
        error,
      } as FSResult<string>;
    }

    try {
      const text = new TextDecoder().decode(result.data);
      return {
        ok: true,
        data: text,
      };
    } catch (error) {
      const fsError: FSError = {
        code: 'UNKNOWN',
        message: `Failed to decode text: ${String(error)}`,
        path,
      };
      this.emitError(fsError);
      return {
        ok: false,
        error: fsError,
      };
    }
  }

  async stat(path: string): Promise<FSResult<FSEntry>> {
    await this.ensureInitialized();
    if (!this.adapter) {
      return this.errorResult('STORAGE_UNAVAILABLE', 'Storage not initialized', path);
    }

    // Use adapter stat directly if available (ServerAdapter)
    if (this.adapter.stat) {
      return this.adapter.stat(path);
    }

    const exists = await this.adapter.exists(path);
    if (!exists) {
      return this.errorResult('NOT_FOUND', `Path not found: ${path}`, path);
    }

    // Try to read metadata from listing
    const parentPath = path.substring(0, path.lastIndexOf('/')) || '/';
    const listResult = await this.adapter.list(parentPath);

    if (listResult.ok && listResult.data) {
      const entry = listResult.data.find((e) => e.path === path);
      if (entry) {
        return {
          ok: true,
          data: entry,
        };
      }
    }

    // Fallback: create minimal entry
    const name = path.split('/').pop() || path;
    const entry: FSEntry = {
      name,
      path,
      type: 'file',
      size: 0,
      mtime: Date.now(),
    };

    return {
      ok: true,
      data: entry,
    };
  }

  async exists(path: string): Promise<boolean> {
    await this.ensureInitialized();
    if (!this.adapter) {
      return false;
    }

    return this.adapter.exists(path);
  }

  async write(path: string, data: Uint8Array | string): Promise<FSResult<void>> {
    await this.ensureInitialized();
    if (!this.adapter) {
      return this.errorResult('STORAGE_UNAVAILABLE', 'Storage not initialized', path);
    }

    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;

    const result = await this.adapter.write(path, bytes);
    if (result.ok) {
      const entry: FSEntry = {
        name: path.split('/').pop() || path,
        path,
        type: 'file',
        size: bytes.length,
        mtime: Date.now(),
      };
      this.emitChange(entry);
    } else if (result.error) {
      this.emitError(result.error);
    }

    return result;
  }

  async mkdir(path: string, _recursive?: boolean): Promise<FSResult<void>> {
    await this.ensureInitialized();
    if (!this.adapter) {
      return this.errorResult('STORAGE_UNAVAILABLE', 'Storage not initialized', path);
    }

    // Use adapter mkdir if available (ServerAdapter creates real directories)
    if (this.adapter.mkdir) {
      const result = await this.adapter.mkdir(path);
      if (result.ok) {
        const entry: FSEntry = {
          name: path.split('/').pop() || path,
          path,
          type: 'directory',
          size: 0,
          mtime: Date.now(),
        };
        this.emitChange(entry);
      }
      return result;
    }

    // In-memory/IDB: directories are implicit from file paths
    const entry: FSEntry = {
      name: path.split('/').pop() || path,
      path,
      type: 'directory',
      size: 0,
      mtime: Date.now(),
    };

    this.emitChange(entry);
    return { ok: true };
  }

  async delete(path: string, _recursive?: boolean): Promise<FSResult<void>> {
    await this.ensureInitialized();
    if (!this.adapter) {
      return this.errorResult('STORAGE_UNAVAILABLE', 'Storage not initialized', path);
    }

    const exists = await this.adapter.exists(path);
    if (!exists) {
      return this.errorResult('NOT_FOUND', `Path not found: ${path}`, path);
    }

    const result = await this.adapter.delete(path);
    if (result.ok) {
      const entry: FSEntry = {
        name: path.split('/').pop() || path,
        path,
        type: 'file',
        size: 0,
        mtime: Date.now(),
      };
      this.emitChange(entry);
    } else if (result.error) {
      this.emitError(result.error);
    }

    return result;
  }

  async move(src: string, dst: string): Promise<FSResult<void>> {
    await this.ensureInitialized();
    if (!this.adapter) {
      return this.errorResult('STORAGE_UNAVAILABLE', 'Storage not initialized', src);
    }

    const srcExists = await this.adapter.exists(src);
    if (!srcExists) {
      return this.errorResult('NOT_FOUND', `Source not found: ${src}`, src);
    }

    const dstExists = await this.adapter.exists(dst);
    if (dstExists) {
      return this.errorResult(
        'ALREADY_EXISTS',
        `Destination already exists: ${dst}`,
        dst,
      );
    }

    // Read source, write to destination, delete source
    const readResult = await this.adapter.read(src);
    if (!readResult.ok || !readResult.data) {
      return readResult as unknown as FSResult<void>;
    }

    const writeResult = await this.adapter.write(dst, readResult.data);
    if (!writeResult.ok) {
      return writeResult;
    }

    await this.adapter.delete(src);

    const entry: FSEntry = {
      name: dst.split('/').pop() || dst,
      path: dst,
      type: 'file',
      size: readResult.data.length,
      mtime: Date.now(),
    };
    this.emitChange(entry);

    return { ok: true };
  }

  async copy(src: string, dst: string): Promise<FSResult<void>> {
    await this.ensureInitialized();
    if (!this.adapter) {
      return this.errorResult('STORAGE_UNAVAILABLE', 'Storage not initialized', src);
    }

    const srcExists = await this.adapter.exists(src);
    if (!srcExists) {
      return this.errorResult('NOT_FOUND', `Source not found: ${src}`, src);
    }

    const dstExists = await this.adapter.exists(dst);
    if (dstExists) {
      return this.errorResult(
        'ALREADY_EXISTS',
        `Destination already exists: ${dst}`,
        dst,
      );
    }

    const readResult = await this.adapter.read(src);
    if (!readResult.ok || !readResult.data) {
      return readResult as unknown as FSResult<void>;
    }

    const writeResult = await this.adapter.write(dst, readResult.data);
    if (writeResult.ok) {
      const entry: FSEntry = {
        name: dst.split('/').pop() || dst,
        path: dst,
        type: 'file',
        size: readResult.data.length,
        mtime: Date.now(),
      };
      this.emitChange(entry);
    }

    return writeResult;
  }

  async rename(path: string, newName: string): Promise<FSResult<void>> {
    const parentPath = path.substring(0, path.lastIndexOf('/')) || '/';
    const dst = parentPath === '/' ? `/${newName}` : `${parentPath}/${newName}`;
    return this.move(path, dst);
  }

  on(event: 'vfs:change', handler: (entry: FSEntry) => void): () => void;
  on(event: 'vfs:error', handler: (error: FSError) => void): () => void;
  on(
    event: 'vfs:change' | 'vfs:error',
    handler: ((entry: FSEntry) => void) | ((error: FSError) => void),
  ): () => void {
    if (event === 'vfs:change') {
      const changeHandler = handler as (entry: FSEntry) => void;
      this.changeListeners.add(changeHandler);

      return () => {
        this.changeListeners.delete(changeHandler);
      };
    } else if (event === 'vfs:error') {
      const errorHandler = handler as (error: FSError) => void;
      this.errorListeners.add(errorHandler);

      return () => {
        this.errorListeners.delete(errorHandler);
      };
    }

    return () => {};
  }

  public async probe(): Promise<boolean> {
    try {
      if (!this.initialized) {
        await this.ensureInitialized();
      }
      return this.adapter?.probe() ?? false;
    } catch {
      return false;
    }
  }

  getBackendLevel(): StorageBackendLevel {
    return this.backendLevel;
  }

  private emitChange(entry: FSEntry): void {
    this.changeListeners.forEach((listener) => {
      try {
        listener(entry);
      } catch (error) {
        console.error('[VFS] Change listener error:', error);
      }
    });
  }

  private emitError(error: FSError): void {
    this.errorListeners.forEach((listener) => {
      try {
        listener(error);
      } catch (error) {
        console.error('[VFS] Error listener error:', error);
      }
    });
  }

  private errorResult<T>(
    code: FSError['code'],
    message: string,
    path: string,
  ): FSResult<T> {
    return {
      ok: false,
      error: {
        code,
        message,
        path,
      },
    };
  }
}

export const VFSInstance = new VFS();
