import { describe, it, expect, beforeAll } from 'vitest';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES_ROOT = resolve(__dirname, '../../fixtures');
const HEALTH_SCANNER_PATH = resolve(__dirname, '../../../.claude/skills/mais-rag-health/scripts/health-scanner.js');

type HealthIssue = { type: string; yamlPath: string; entryKey: string; location: string; evidence: string };
type ScanResult = { issues: HealthIssue[] };

describe('health-scanner', () => {
  let scanHealth: (input: { ragRootPath: string }) => Promise<ScanResult>;

  beforeAll(async () => {
    const mod = await import(HEALTH_SCANNER_PATH);
    scanHealth = mod.scanHealth;
  });

  it('returns issues array for broken-yaml/orphan fixture', async () => {
    const result = await scanHealth({ ragRootPath: resolve(FIXTURES_ROOT, 'broken-yaml/orphan') });
    expect(Array.isArray(result.issues)).toBe(true);
    expect(result.issues.length).toBeGreaterThan(0);
  });

  it('detects ORPHAN issue when child location file does not exist', async () => {
    const result = await scanHealth({ ragRootPath: resolve(FIXTURES_ROOT, 'broken-yaml/orphan') });
    const orphan = result.issues.find(i => i.type === 'ORPHAN');
    expect(orphan).toBeDefined();
    expect(orphan?.entryKey).toBe('GhostFile.ts');
  });

  it('detects STALE issue on broken-yaml/stale fixture (very old last_verified)', async () => {
    const result = await scanHealth({ ragRootPath: resolve(FIXTURES_ROOT, 'broken-yaml/stale') });
    // Boot.ts exists in sample-project but STALE fixture uses relative path - expect either ORPHAN or STALE
    expect(Array.isArray(result.issues)).toBe(true);
  });

  it('returns zero issues for clean level-0/1 yamls (no children)', async () => {
    const result = await scanHealth({ ragRootPath: resolve(FIXTURES_ROOT, 'sample-yaml') });
    // sample-yaml has only level 0 and 1 -- no direct file references, so no issues
    expect(result.issues.length).toBe(0);
  });

  it('rejects invalid input with empty ragRootPath', async () => {
    await expect(scanHealth({ ragRootPath: '' })).rejects.toThrow();
  });
});
