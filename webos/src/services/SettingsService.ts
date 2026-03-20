import type { VirtualFileSystem } from '../vfs/types';

const FALLBACK_USER_DATA_DIR = '/tmp/.mais-webos';

export type ThemeMode = 'light' | 'dark';
export type DockPosition = 'bottom' | 'left' | 'right';

export interface OSSettings {
  theme: ThemeMode;
  dockPosition: DockPosition;
  fontSize: number;
  wallpaper: string;
  soundEnabled: boolean;
  soundVolume: number;
  [key: string]: unknown;
}

const DEFAULT_SETTINGS: OSSettings = {
  theme: 'light',
  dockPosition: 'right',
  fontSize: 13,
  wallpaper: '',
  soundEnabled: true,
  soundVolume: 50,
};

type SettingsListener = (settings: OSSettings) => void;

// Module-level resolved user-data dir — set during SettingsService.init().
// Safe to call getUserDataDir() any time after boot completes.
let resolvedUserDataDir = FALLBACK_USER_DATA_DIR;

export function getUserDataDir(): string {
  return resolvedUserDataDir;
}

class SettingsServiceImpl {
  private settings: OSSettings = { ...DEFAULT_SETTINGS };
  private vfs: VirtualFileSystem | null = null;
  private listeners: Set<SettingsListener> = new Set();
  private initPromise: Promise<void> | null = null;

  async init(vfs: VirtualFileSystem): Promise<void> {
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      this.vfs = vfs;
      resolvedUserDataDir = await this.resolveUserDataDir();
      await this.load();
    })();

    return this.initPromise;
  }

  async get<K extends keyof OSSettings>(key: K): Promise<OSSettings[K]> {
    if (this.initPromise) await this.initPromise;
    return this.settings[key];
  }

  getSync<K extends keyof OSSettings>(key: K): OSSettings[K] {
    return this.settings[key];
  }

  async set<K extends keyof OSSettings>(key: K, value: OSSettings[K]): Promise<void> {
    this.settings = { ...this.settings, [key]: value };
    this.notify();
    await this.persist();
  }

  async getAll(): Promise<OSSettings> {
    if (this.initPromise) await this.initPromise;
    return { ...this.settings };
  }

  getAllSync(): OSSettings {
    return { ...this.settings };
  }

  subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    listener({ ...this.settings });
    return () => this.listeners.delete(listener);
  }

  private async resolveUserDataDir(): Promise<string> {
    try {
      // M-06 fix: add 5s timeout to prevent indefinite hang.
      const res = await fetch('/api/system/info', { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const json = await res.json() as { ok: boolean; data?: { userDataDir?: string } };
        if (json.ok && json.data?.userDataDir) {
          return json.data.userDataDir;
        }
      }
    } catch (err) {
      console.warn('[SettingsService] resolveUserDataDir failed:', err instanceof Error ? err.message : String(err));
    }
    return FALLBACK_USER_DATA_DIR;
  }

  private get settingsPath(): string {
    return `${resolvedUserDataDir}/settings.json`;
  }

  private async load(): Promise<void> {
    if (!this.vfs) {
      return;
    }
    const result = await this.vfs.readText(this.settingsPath);
    if (result.ok && result.data) {
      try {
        const parsed = JSON.parse(result.data) as Partial<OSSettings>;
        this.settings = { ...DEFAULT_SETTINGS, ...parsed };
      } catch (err) {
        console.warn('[SettingsService] JSON parse failed, using defaults:', err instanceof Error ? err.message : String(err));
        this.settings = { ...DEFAULT_SETTINGS };
      }
    } else {
      this.settings = { ...DEFAULT_SETTINGS };
      await this.persist();
    }
  }

  private async persist(): Promise<void> {
    if (!this.vfs) return;
    const json = JSON.stringify(this.settings, null, 2);
    await this.vfs.write(this.settingsPath, json);
  }

  private notify(): void {
    const snapshot = { ...this.settings };
    this.listeners.forEach((l) => l(snapshot));
  }
}

export const SettingsService = new SettingsServiceImpl();
