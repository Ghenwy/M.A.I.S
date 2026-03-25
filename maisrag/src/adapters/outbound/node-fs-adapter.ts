import fs from 'fs';
import fsPromises from 'fs/promises';
import nodePath from 'path';
import type { FileSystemPort, FileStat } from '../../ports/outbound/FileSystemPort.js';

export class NodeFsAdapter implements FileSystemPort {
  async readdir(dirPath: string): Promise<readonly string[]> {
    const entries = await fsPromises.readdir(dirPath);
    return entries;
  }

  async stat(filePath: string): Promise<FileStat> {
    const stats = await fsPromises.stat(filePath);
    return {
      name: nodePath.basename(filePath),
      path: filePath,
      size: stats.size,
      mtimeMs: stats.mtimeMs,
      isDirectory: stats.isDirectory(),
    };
  }

  existsSync(filePath: string): boolean {
    return fs.existsSync(filePath);
  }

  async readFile(filePath: string, encoding: BufferEncoding): Promise<string> {
    return fsPromises.readFile(filePath, { encoding });
  }

  async writeFile(filePath: string, content: string): Promise<void> {
    await fsPromises.writeFile(filePath, content, 'utf8');
  }

  async mkdir(dirPath: string, options?: { recursive?: boolean }): Promise<void> {
    await fsPromises.mkdir(dirPath, options);
  }
}
