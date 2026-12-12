/**
 * The path the mais-rag skill really runs: build.js writes the index from an
 * analysis, health-scanner.js checks it against the files on disk.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import * as yaml from 'js-yaml';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCRIPTS = resolve(__dirname, '../../../.claude/skills/mais-rag/scripts');

type Rejected = { domain: string; path: string; reason: string };
type BuildResult = {
  written: boolean;
  ragRoot: string;
  domains: Array<{ name: string; index: string; files: number }>;
  filesIndexed: number;
  rejected: Rejected[];
  removed: string[];
  registered?: boolean;
};
type BuildFn = (options: Record<string, unknown>) => Promise<BuildResult>;
type HealthIssue = { type: string; entryKey: string };
type ScanFn = (input: { ragRootPath: string; projectRoot?: string }) => Promise<{ issues: HealthIssue[] }>;
type Level2Doc = { children: Array<{ name: string; location: string; lines: { start: number; end: number } }> };
type Level0Doc = { domains: Array<{ name: string; index: string }> };

const NOW = '2099-01-01T00:00:00.000Z';
const TEN_LINES = Array.from({ length: 10 }, (_, index) => `export const value${index} = ${index};`).join('\n') + '\n';

function shellDomain(files: Array<Record<string, unknown>>): Record<string, unknown> {
  return {
    name: 'shell',
    source_path: 'src/shell',
    summary: 'Window manager and dock of the desktop shell.',
    files,
  };
}

const DOCK_FILE = {
  path: 'src/shell/dock.ts',
  summary: 'Dock autohide timer and the launcher of pinned applications.',
  importance: 'high',
  lines: { start: 1, end: 500 },
};

describe('mais-rag build.js + health-scanner.js', () => {
  let projectRoot: string;
  let settingsPath: string;
  let build: BuildFn;
  let scanHealth: ScanFn;

  beforeEach(async () => {
    projectRoot = await mkdtemp(join(tmpdir(), 'mais-rag-build-'));
    settingsPath = join(projectRoot, 'settings.json');
    await mkdir(join(projectRoot, 'src/shell'), { recursive: true });
    await writeFile(join(projectRoot, 'src/shell/dock.ts'), TEN_LINES, 'utf8');
    await writeFile(join(projectRoot, 'src/shell/empty.ts'), '', 'utf8');
    const buildModule = await import(join(SCRIPTS, 'build.js'));
    const healthModule = await import(join(SCRIPTS, 'health-scanner.js'));
    build = buildModule.build;
    scanHealth = healthModule.scanHealth;
  });

  afterEach(async () => {
    await rm(projectRoot, { recursive: true, force: true });
  });

  function runBuild(domains: Array<Record<string, unknown>>, remove: string[] = []): Promise<BuildResult> {
    return build({
      name: 'test-rag',
      output: 'rag-out',
      analysis: { domains, remove },
      projectRoot,
      settings: settingsPath,
      now: NOW,
    });
  }

  it('writes both index levels with project-relative locations and real line counts', async () => {
    const result = await runBuild([shellDomain([DOCK_FILE])]);

    expect(result.written).toBe(true);
    expect(result.filesIndexed).toBe(1);
    const rootRaw = await readFile(join(projectRoot, 'rag-out/_index.yaml'), 'utf8');
    const rootDoc = yaml.load(rootRaw) as Level0Doc;
    expect(rootDoc.domains[0].index).toBe('shell/_index.yaml');
    const domainRaw = await readFile(join(projectRoot, 'rag-out/shell/_index.yaml'), 'utf8');
    const domainDoc = yaml.load(domainRaw) as Level2Doc;
    expect(domainDoc.children[0].location).toBe('src/shell/dock.ts');
    expect(domainDoc.children[0].lines).toEqual({ start: 1, end: 10 });
  });

  it('registers the index with the fields the MCP adapter reads', async () => {
    await runBuild([shellDomain([DOCK_FILE])]);

    const settingsRaw = await readFile(settingsPath, 'utf8');
    const settings = JSON.parse(settingsRaw);
    const registration = settings.mais_rag.registrations[0];
    expect(registration.name).toBe('test-rag');
    expect(registration.path).toBe('rag-out');
    expect(registration.index).toBe('rag-out/_index.yaml');
  });

  it('rejects missing, empty, outside and weakly summarised files with a reason each', async () => {
    const result = await runBuild([shellDomain([
      DOCK_FILE,
      { path: 'src/shell/ghost.ts', summary: 'This file is not on disk and has to be rejected.', importance: 'low' },
      { path: 'src/shell/empty.ts', summary: 'This file has no content at all and has to be rejected.', importance: 'low' },
      { path: '../outside.ts', summary: 'This file lives outside the project root and has to be rejected.', importance: 'low' },
      { path: 'src/shell/dock.ts', summary: 'dock.ts', importance: 'low' },
    ])]);

    const reasons = result.rejected.map(entry => entry.reason).sort();
    expect(reasons).toEqual(['EMPTY_FILE', 'FILE_NOT_FOUND', 'OUTSIDE_PROJECT', 'WEAK_SUMMARY']);
    expect(result.filesIndexed).toBe(1);
  });

  it('writes nothing when every file is rejected', async () => {
    const result = await runBuild([shellDomain([
      { path: 'src/shell/ghost.ts', summary: 'This file is not on disk and has to be rejected.', importance: 'low' },
    ])]);

    expect(result.written).toBe(false);
    await expect(readFile(join(projectRoot, 'rag-out/_index.yaml'), 'utf8')).rejects.toThrow();
  });

  it('keeps existing domains and replaces the one with the same name on a second run', async () => {
    await mkdir(join(projectRoot, 'src/services'), { recursive: true });
    await writeFile(join(projectRoot, 'src/services/api.ts'), TEN_LINES, 'utf8');
    await runBuild([shellDomain([DOCK_FILE])]);

    await runBuild([{
      name: 'services',
      source_path: 'src/services',
      summary: 'HTTP services used by the shell.',
      files: [{ path: 'src/services/api.ts', summary: 'Typed client for the backend HTTP API with retries.', importance: 'medium' }],
    }]);

    const rootRaw = await readFile(join(projectRoot, 'rag-out/_index.yaml'), 'utf8');
    const rootDoc = yaml.load(rootRaw) as Level0Doc;
    const names = rootDoc.domains.map(domain => domain.name);
    expect(names).toEqual(['shell', 'services']);
  });

  it('drops a domain named in remove: index file deleted, root reference gone, other domains kept', async () => {
    await mkdir(join(projectRoot, 'src/services'), { recursive: true });
    await writeFile(join(projectRoot, 'src/services/api.ts'), TEN_LINES, 'utf8');
    const servicesDomain = {
      name: 'services',
      source_path: 'src/services',
      summary: 'HTTP services used by the shell.',
      files: [{ path: 'src/services/api.ts', summary: 'Typed client for the backend HTTP API with retries.', importance: 'medium' }],
    };
    await runBuild([shellDomain([DOCK_FILE]), servicesDomain]);
    await rm(join(projectRoot, 'src/shell/dock.ts'));

    const result = await runBuild([], ['shell', 'never-indexed']);

    expect(result.written).toBe(true);
    expect(result.removed).toEqual(['shell']);
    const rootRaw = await readFile(join(projectRoot, 'rag-out/_index.yaml'), 'utf8');
    const rootDoc = yaml.load(rootRaw) as Level0Doc;
    const names = rootDoc.domains.map(domain => domain.name);
    expect(names).toEqual(['services']);
    await expect(readFile(join(projectRoot, 'rag-out/shell/_index.yaml'), 'utf8')).rejects.toThrow();
    const health = await scanHealth({ ragRootPath: join(projectRoot, 'rag-out'), projectRoot });
    expect(health.issues).toEqual([]);
  });

  it('leaves an existing domain untouched when a regeneration rejects all of its files', async () => {
    await runBuild([shellDomain([DOCK_FILE])]);

    const result = await runBuild([shellDomain([
      { path: 'src/shell/typo.ts', summary: 'A wrong path must not wipe the domain that is already indexed.', importance: 'low' },
    ])]);

    expect(result.written).toBe(false);
    const domainRaw = await readFile(join(projectRoot, 'rag-out/shell/_index.yaml'), 'utf8');
    const domainDoc = yaml.load(domainRaw) as Level2Doc;
    expect(domainDoc.children[0].location).toBe('src/shell/dock.ts');
  });

  it('reports a freshly built index as healthy, then LINE_DRIFT and ORPHAN as files change', async () => {
    await runBuild([shellDomain([DOCK_FILE])]);
    const ragRootPath = join(projectRoot, 'rag-out');

    const healthy = await scanHealth({ ragRootPath, projectRoot });
    expect(healthy.issues).toEqual([]);

    await writeFile(join(projectRoot, 'src/shell/dock.ts'), 'export const only = 1;\n', 'utf8');
    const drifted = await scanHealth({ ragRootPath, projectRoot });
    const driftTypes = drifted.issues.map(issue => issue.type);
    expect(driftTypes).toContain('LINE_DRIFT');

    await rm(join(projectRoot, 'src/shell/dock.ts'));
    const orphaned = await scanHealth({ ragRootPath, projectRoot });
    const orphanTypes = orphaned.issues.map(issue => issue.type);
    expect(orphanTypes).toEqual(['ORPHAN']);
  });
});
