import fsPromises from 'fs/promises';
import nodePath from 'path';
import type { RegistryPort } from '../../ports/outbound/RegistryPort.js';
import type { RegistryEntry } from '../../domain/schemas/registry.js';

const DEFAULT_SETTINGS_PATH = nodePath.join(process.cwd(), '.claude', 'settings.local.json');

type RawSettings = Record<string, unknown>;
type MaisRagSection = { registrations?: unknown[] };

export class SettingsJsonRegistryAdapter implements RegistryPort {
  private readonly settingsPath: string;

  constructor(settingsPath?: string) {
    this.settingsPath = settingsPath ?? DEFAULT_SETTINGS_PATH;
  }

  async register(entry: Omit<RegistryEntry, 'registered_at'>): Promise<RegistryEntry> {
    const settings = await this.readSettings();
    const registrations = this.getRegistrations(settings);
    const registered_at = new Date().toISOString();
    const newEntry: RegistryEntry = { ...entry, registered_at };

    const existingIndex = registrations.findIndex(r => r.name === entry.name);
    if (existingIndex >= 0) {
      registrations[existingIndex] = newEntry;
    } else {
      registrations.push(newEntry);
    }

    settings.mais_rag = { registrations };
    await this.writeSettings(settings);
    return newEntry;
  }

  async unregister(name: string): Promise<boolean> {
    const settings = await this.readSettings();
    const registrations = this.getRegistrations(settings);
    const filtered = registrations.filter(r => r.name !== name);
    const removed = filtered.length < registrations.length;
    settings.mais_rag = { registrations: filtered };
    await this.writeSettings(settings);
    return removed;
  }

  async findByName(name: string): Promise<RegistryEntry | undefined> {
    const settings = await this.readSettings();
    const registrations = this.getRegistrations(settings);
    return registrations.find(r => r.name === name);
  }

  async findAll(): Promise<readonly RegistryEntry[]> {
    const settings = await this.readSettings();
    return this.getRegistrations(settings);
  }

  async getDefault(): Promise<RegistryEntry | undefined> {
    const all = await this.findAll();
    return all.find(r => r.active);
  }

  private getRegistrations(settings: RawSettings): RegistryEntry[] {
    const maisRag = settings.mais_rag as MaisRagSection | undefined;
    if (!maisRag?.registrations) return [];
    if (!Array.isArray(maisRag.registrations)) return [];
    return maisRag.registrations as RegistryEntry[];
  }

  private async readSettings(): Promise<RawSettings> {
    try {
      const raw = await fsPromises.readFile(this.settingsPath, 'utf8');
      return JSON.parse(raw) as RawSettings;
    } catch {
      return {};
    }
  }

  private async writeSettings(data: RawSettings): Promise<void> {
    const dir = nodePath.dirname(this.settingsPath);
    await fsPromises.mkdir(dir, { recursive: true });
    const tmpPath = this.settingsPath + '.tmp';
    await fsPromises.writeFile(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
    await fsPromises.rename(tmpPath, this.settingsPath);
  }
}
