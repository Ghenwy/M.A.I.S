import type { StorageBackendLevel } from './types';
import { IDBAdapter } from './IDBAdapter';
import { LocalStorageAdapter } from './LocalStorageAdapter';
import { MemoryAdapter } from './MemoryAdapter';

const PROBE_TIMEOUT_MS = 500;

export class VFSProbe {
  private idbAdapter: IDBAdapter;
  private localStorageAdapter: LocalStorageAdapter;
  private memoryAdapter: MemoryAdapter;

  constructor() {
    this.idbAdapter = new IDBAdapter();
    this.localStorageAdapter = new LocalStorageAdapter();
    this.memoryAdapter = new MemoryAdapter();
  }

  async detectBackend(): Promise<StorageBackendLevel> {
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

  getAdapter(level: StorageBackendLevel) {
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

  private probeWithTimeout(probeFunc: () => Promise<boolean>): Promise<boolean> {
    return Promise.race([
      probeFunc(),
      new Promise<boolean>((resolve) => {
        setTimeout(() => {
          resolve(false);
        }, PROBE_TIMEOUT_MS);
      }),
    ]).catch(() => false);
  }
}
