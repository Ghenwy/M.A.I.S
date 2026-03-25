import { describe, it, expect, beforeAll } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_ROOT = resolve(__dirname, '../../fixtures');
const FS_SCANNER_PATH = resolve(__dirname, '../../../.claude/skills/mais-rag-gen/scripts/fs-scanner.js');

type FileEntry = { name: string; path: string; size: number; mtime: number; extension: string };
type ScanResult = { files: FileEntry[]; scanned: number };

describe('fs-scanner', () => {
  let scanDir: (input: { dirPath: string; maxDepth?: number }) => Promise<ScanResult>;

  beforeAll(async () => {
    const mod = await import(FS_SCANNER_PATH);
    scanDir = mod.scanDir;
  });

  it('scans fixture directory and returns file array with required fields', async () => {
    const result = await scanDir({ dirPath: resolve(FIXTURES_ROOT, 'sample-project') });
    expect(Array.isArray(result.files)).toBe(true);
    expect(result.files.length).toBeGreaterThan(0);
    const file = result.files[0];
    expect(file).toHaveProperty('name');
    expect(file).toHaveProperty('path');
    expect(file).toHaveProperty('size');
    expect(file).toHaveProperty('mtime');
    expect(file).toHaveProperty('extension');
    expect(result.scanned).toBe(result.files.length);
  });

  it('finds .ts files in fixture sample-project', async () => {
    const result = await scanDir({ dirPath: resolve(FIXTURES_ROOT, 'sample-project') });
    const tsFiles = result.files.filter(f => f.extension === '.ts');
    expect(tsFiles.length).toBeGreaterThan(0);
  });

  it('filters passive directories (node_modules, dist)', async () => {
    const result = await scanDir({ dirPath: resolve(FIXTURES_ROOT, 'sample-project') });
    const hasBadDir = result.files.some(
      f => f.path.includes('node_modules') || f.path.includes('/dist/')
    );
    expect(hasBadDir).toBe(false);
  });

  it('rejects invalid input with empty dirPath', async () => {
    await expect(scanDir({ dirPath: '' })).rejects.toThrow();
  });

  it('respects maxDepth=0 and returns no files from nested dirs', async () => {
    const result = await scanDir({ dirPath: resolve(FIXTURES_ROOT, 'sample-project'), maxDepth: 0 });
    // At depth 0 there are no code files directly in sample-project root (only package.json)
    const tsFiles = result.files.filter(f => f.extension === '.ts');
    expect(tsFiles.length).toBe(0);
  });
});
