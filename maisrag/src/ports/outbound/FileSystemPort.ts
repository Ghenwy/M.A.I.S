export interface FileStat {
  readonly name: string;
  readonly path: string;
  readonly size: number;
  readonly mtimeMs: number;
  readonly isDirectory: boolean;
}

export interface FileSystemPort {
  readdir(path: string): Promise<readonly string[]>;
  stat(path: string): Promise<FileStat>;
  existsSync(path: string): boolean;
  readFile(path: string, encoding: BufferEncoding): Promise<string>;
  writeFile(path: string, content: string): Promise<void>;
  mkdir(path: string, options?: { recursive?: boolean }): Promise<void>;
}
