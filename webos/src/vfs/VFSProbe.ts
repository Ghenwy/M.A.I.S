import type { StorageBackendLevel, StorageAdapter } from './types';
import { IDBAdapter } from './IDBAdapter';
import { LocalStorageAdapter } from './LocalStorageAdapter';
import { MemoryAdapter } from './MemoryAdapter';
import { ServerAdapter } from './ServerAdapter';

const PROBE_TIMEOUT_MS = 500;
const SERVER_PROBE_TIMEOUT_MS = 2000;

export class VFSProbe {
  private serverAdapter: ServerAdapter;
  private idbAdapter: IDBAdapter;
  private localStorageAdapter: LocalStorageAdapter;
  private memoryAdapter: MemoryAdapter;
  private useServer: boolean = false;

  constructor() {
    this.serverAdapter = new ServerAdapter();
    this.idbAdapter = new IDBAdapter();
    this.localStorageAdapter = new LocalStorageAdapter();
    this.memoryAdapter = new MemoryAdapter();
  }

  async detectBackend(): Promise<StorageBackendLevel> {
    // Try server backend first (real filesystem)
    if (await this.probeWithTimeout(() => ServerAdapter.isAvailable(), SERVER_PROBE_TIMEOUT_MS)) {
      console.debug('[VFSProbe] Server API available - using real filesystem');
      this.useServer = true;
      return 0; // Reuse level 0 but return server adapter
    }

    // Try IDB (level 0)
    if (await this.probeWithTimeout(() => this.idbAdapter.probe())) {
      console.debug('[VFSProbe] IndexedDB available - using level 0');
      return 0;
    }

    // Fallback to localStorage (level 1)
    if (await this.probeWithTimeout(() => this.localStorageAdapter.probe())) {
      console.debug('[VFSProbe] localStorage available - using level 1');
      return 1;
    }

    // Fallback to memory (level 2)
    console.debug('[VFSProbe] Using in-memory storage - level 2');
    return 2;
  }

  getAdapter(level: StorageBackendLevel): StorageAdapter {
    // Server adapter takes priority when available
    if (this.useServer) {
      return this.serverAdapter;
    }

    switch (level) {
      case 0:
        return this.idbAdapter;
      case 1:
        return this.localStorageAdapter;
      case 2:
        return this.memoryAdapter;
      default:
        throw new Error(`Invalid storage backend level: ${level}`);
    }
  }

  isServerMode(): boolean {
    return this.useServer;
  }

  private probeWithTimeout(probeFunc: () => Promise<boolean>, timeout = PROBE_TIMEOUT_MS): Promise<boolean> {
    return Promise.race([
      probeFunc(),
      new Promise<boolean>((resolve) => {
        setTimeout(() => {
          resolve(false);
        }, timeout);
      }),
    ]).catch(() => false);
  }
}
