import type { RegistryEntry } from '../../domain/schemas/registry.js';

export interface RegistryPort {
  register(entry: Omit<RegistryEntry, 'registered_at'>): Promise<RegistryEntry>;
  unregister(name: string): Promise<boolean>;
  findByName(name: string): Promise<RegistryEntry | undefined>;
  findAll(): Promise<readonly RegistryEntry[]>;
  getDefault(): Promise<RegistryEntry | undefined>;
}
