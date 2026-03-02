import type { VirtualFileSystem } from '../vfs/types';

const SETTINGS_PATH = '/home/.mais-webos/settings.json';

export type ThemeMode = 'light' | 'dark';
export type DockPosition = 'bottom' | 'left' | 'right';

export interface OSSettings {
  theme: ThemeMode;
  dockPosition: DockPosition;
  fontSize: number;
  wallpaper: string;
  [key: string]: unknown;
}

const DEFAULT_SETTINGS: OSSettings = {
  theme: 'light',
  dockPosition: 'bottom',
  fontSize: 13,
  wallpaper: '',
};

type SettingsListener = (settings: OSSettings) => void;

class SettingsServiceImpl {
  private settings: OSSettings = { ...DEFAULT_SETTINGS };
  private vfs: VirtualFileSystem | null = null;
  private listeners: Set<SettingsListener> = new Set();
  private loaded = false;

  async init(vfs: VirtualFileSystem): Promise<void> {
    this.vfs = vfs;
    await this.load();
  }

  async get<K extends keyof OSSettings>(key: K): Promise<OSSettings[K]> {
    if (!this.loaded) await this.load();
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
    if (!this.loaded) await this.load();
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

  private async load(): Promise<void> {
    if (!this.vfs) {
      this.loaded = true;
      return;
    }
    const result = await this.vfs.readText(SETTINGS_PATH);
    if (result.ok && result.data) {
      try {
        const parsed = JSON.parse(result.data) as Partial<OSSettings>;
        this.settings = { ...DEFAULT_SETTINGS, ...parsed };
      } catch {
        this.settings = { ...DEFAULT_SETTINGS };
      }
    } else {
      this.settings = { ...DEFAULT_SETTINGS };
      await this.persist();
    }
    this.loaded = true;
  }

  private async persist(): Promise<void> {
    if (!this.vfs) return;
    const json = JSON.stringify(this.settings, null, 2);
    await this.vfs.write(SETTINGS_PATH, json);
  }

  private notify(): void {
    const snapshot = { ...this.settings };
    this.listeners.forEach((l) => l(snapshot));
  }
}

export const SettingsService = new SettingsServiceImpl();
