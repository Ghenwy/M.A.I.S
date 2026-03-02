export type FSNodeType = 'file' | 'directory' | 'symlink';

export interface FSEntry {
  name: string;
  path: string;
  type: FSNodeType;
  size: number;
  mtime: number;
  mime?: string;
}

export interface FSResult<T> {
  ok: boolean;
  data?: T;
  error?: FSError;
}

export interface FSError {
  code: FSErrorCode;
  message: string;
  path?: string;
}

export type FSErrorCode =
  | 'NOT_FOUND'
  | 'ALREADY_EXISTS'
  | 'PERMISSION_DENIED'
  | 'NOT_A_DIRECTORY'
  | 'NOT_A_FILE'
  | 'STORAGE_UNAVAILABLE'
  | 'QUOTA_EXCEEDED'
  | 'UNKNOWN';

export type StorageBackendLevel = 0 | 1 | 2; // 0=IDB, 1=localStorage, 2=memory

export interface StorageAdapter {
  read(path: string): Promise<FSResult<Uint8Array>>;
  write(path: string, data: Uint8Array): Promise<FSResult<void>>;
  delete(path: string): Promise<FSResult<void>>;
  list(path: string): Promise<FSResult<FSEntry[]>>;
  exists(path: string): Promise<boolean>;
  probe(): Promise<boolean>;
  stat?(path: string): Promise<FSResult<FSEntry>>;
  mkdir?(path: string): Promise<FSResult<void>>;
}

export interface VirtualFileSystem {
  list(path: string): Promise<FSResult<FSEntry[]>>;
  read(path: string): Promise<FSResult<Uint8Array>>;
  readText(path: string): Promise<FSResult<string>>;
  stat(path: string): Promise<FSResult<FSEntry>>;
  exists(path: string): Promise<boolean>;

  write(path: string, data: Uint8Array | string): Promise<FSResult<void>>;
  mkdir(path: string, recursive?: boolean): Promise<FSResult<void>>;
  delete(path: string, recursive?: boolean): Promise<FSResult<void>>;
  move(src: string, dst: string): Promise<FSResult<void>>;
  copy(src: string, dst: string): Promise<FSResult<void>>;
  rename(path: string, newName: string): Promise<FSResult<void>>;

  on(event: 'vfs:change', handler: (entry: FSEntry) => void): () => void;
  on(event: 'vfs:error', handler: (error: FSError) => void): () => void;

  probe(): Promise<boolean>;
  getBackendLevel(): StorageBackendLevel;
}
