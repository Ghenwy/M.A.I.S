import type { RegistryEntry } from '../../domain/schemas/registry.js';

export interface RegisterRagInput {
  readonly ragPath: string;
  readonly ragName: string;
}

export interface RegisterRagOutput {
  readonly entry: RegistryEntry;
  readonly created: boolean;
}

export interface RegisterRagPort {
  register(input: RegisterRagInput): Promise<RegisterRagOutput>;
  unregister(ragName: string): Promise<boolean>;
  list(): Promise<readonly RegistryEntry[]>;
}
