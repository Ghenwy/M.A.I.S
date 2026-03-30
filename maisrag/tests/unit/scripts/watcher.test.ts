import { describe, it, expect, beforeAll } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_ROOT = resolve(__dirname, '../../fixtures');
const WATCHER_PATH = resolve(__dirname, '../../../.claude/skills/mais-rag-health/scripts/watcher.js');

describe('watcher', () => {
  let createWatcher: (paths: string[], debounceMs?: number) => { stop: () => Promise<void> };

  beforeAll(async () => {
    const mod = await import(WATCHER_PATH);
    createWatcher = mod.createWatcher;
  });

  it('createWatcher returns an object with stop function', () => {
    const watcher = createWatcher([resolve(FIXTURES_ROOT, 'sample-project')]);
    expect(watcher).toHaveProperty('stop');
    expect(typeof watcher.stop).toBe('function');
    return watcher.stop();
  });

  it('stop() resolves without error', async () => {
    const watcher = createWatcher([resolve(FIXTURES_ROOT, 'sample-project')]);
    await expect(watcher.stop()).resolves.not.toThrow();
  });

  it('can watch multiple paths simultaneously', async () => {
    const watcher = createWatcher([
      resolve(FIXTURES_ROOT, 'sample-project/src/shell'),
      resolve(FIXTURES_ROOT, 'sample-project/src/services'),
    ]);
    expect(watcher).toHaveProperty('stop');
    await watcher.stop();
  });
});
