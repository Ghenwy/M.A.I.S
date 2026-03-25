// Fake SettingsService.ts for testing -- 45 lines
export type SettingsKey = 'theme' | 'fontSize' | 'dockPosition' | 'wallpaper';
export type SettingsValue = string | number | boolean;

export class SettingsService {
  private static instance: SettingsService | null = null;
  private store: Map<SettingsKey, SettingsValue> = new Map();
  private subscribers: Map<SettingsKey, Array<(v: SettingsValue) => void>> = new Map();

  static getInstance(): SettingsService {
    if (!SettingsService.instance) {
      SettingsService.instance = new SettingsService();
    }
    return SettingsService.instance;
  }

  getSync(key: SettingsKey): SettingsValue | undefined {
    return this.store.get(key);
  }

  set(key: SettingsKey, value: SettingsValue): void {
    this.store.set(key, value);
    const subs = this.subscribers.get(key) ?? [];
    for (const sub of subs) {
      sub(value);
    }
  }

  subscribe(key: SettingsKey, callback: (v: SettingsValue) => void): () => void {
    const existing = this.subscribers.get(key) ?? [];
    existing.push(callback);
    this.subscribers.set(key, existing);
    return () => {
      const current = this.subscribers.get(key) ?? [];
      this.subscribers.set(key, current.filter(c => c !== callback));
    };
  }
}
// line 43
// line 44
