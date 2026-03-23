/**
 * CSRF Compliance Tests - P1-1 to P1-4
 *
 * Validates that ALL source files in mais-audit use fetchWithCsrf
 * instead of raw fetch() for CSRF protection.
 *
 * ATDD: These tests define the acceptance criteria BEFORE the fix.
 */
import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';

const AUDIT_ROOT = path.resolve(__dirname, '../../');
const COMPONENTS_DIR = path.join(AUDIT_ROOT, 'components');
const ADAPTERS_DIR = path.join(AUDIT_ROOT, 'adapters');

/**
 * Read a source file and return its content.
 */
function readSource(filePath: string): string {
  return fs.readFileSync(filePath, 'utf-8');
}

/**
 * Collect all .svelte and .ts files from a directory (non-recursive, excludes tests).
 */
function collectSourceFiles(dir: string, extensions: string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => extensions.some(ext => f.endsWith(ext)))
    .filter(f => !f.includes('.test.') && !f.includes('__tests__'))
    .map(f => path.join(dir, f));
}

/**
 * Find raw fetch( calls that are NOT fetchWithCsrf.
 * Matches 'fetch(' but not 'fetchWithCsrf(' and not inside comments or imports of fetchWithCsrf.
 */
function findRawFetchCalls(content: string): { line: number; text: string }[] {
  const lines = content.split('\n');
  const results: { line: number; text: string }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip comments, imports, and type declarations
    if (line.startsWith('//') || line.startsWith('*') || line.startsWith('/*')) continue;
    if (line.includes('import')) continue;

    // Match raw fetch( but not fetchWithCsrf(
    if (/\bfetch\s*\(/.test(line) && !/fetchWithCsrf\s*\(/.test(line)) {
      results.push({ line: i + 1, text: line });
    }
  }

  return results;
}

describe('CSRF Compliance - AP-SEC CSRF Protection', () => {

  describe('Static Analysis: Zero raw fetch() in source files', () => {
    it('should have zero raw fetch() calls across all components and adapters', () => {
      const svelteFiles = collectSourceFiles(COMPONENTS_DIR, ['.svelte']);
      const adapterFiles = collectSourceFiles(ADAPTERS_DIR, ['.ts']);
      const allFiles = [...svelteFiles, ...adapterFiles];

      const violations: { file: string; line: number; text: string }[] = [];

      for (const file of allFiles) {
        const content = readSource(file);
        const rawCalls = findRawFetchCalls(content);
        for (const call of rawCalls) {
          violations.push({
            file: path.relative(AUDIT_ROOT, file),
            line: call.line,
            text: call.text
          });
        }
      }

      expect(violations, `Found ${violations.length} raw fetch() calls:\n${
        violations.map(v => `  ${v.file}:${v.line} -> ${v.text}`).join('\n')
      }`).toHaveLength(0);
    });
  });

  describe('P1-1: ScheduleConfig.svelte', () => {
    const filePath = path.join(COMPONENTS_DIR, 'ScheduleConfig.svelte');

    it('should import fetchWithCsrf', () => {
      const content = readSource(filePath);
      expect(content).toContain("import { fetchWithCsrf }");
    });

    it('should use fetchWithCsrf for GET /api/audit/scheduler/status', () => {
      const content = readSource(filePath);
      const rawCalls = findRawFetchCalls(content);
      const schedulerStatusRaw = rawCalls.filter(c =>
        c.text.includes('/api/audit/scheduler/status')
      );
      expect(schedulerStatusRaw, 'GET scheduler/status still uses raw fetch').toHaveLength(0);
    });

    it('should use fetchWithCsrf for PATCH /api/audit/scheduler/config', () => {
      const content = readSource(filePath);
      const rawCalls = findRawFetchCalls(content);
      const schedulerConfigRaw = rawCalls.filter(c =>
        c.text.includes('/api/audit/scheduler/config')
      );
      expect(schedulerConfigRaw, 'PATCH scheduler/config still uses raw fetch').toHaveLength(0);
    });
  });

  describe('P1-2: TokenPanel.svelte', () => {
    const filePath = path.join(COMPONENTS_DIR, 'TokenPanel.svelte');

    it('should import fetchWithCsrf', () => {
      const content = readSource(filePath);
      expect(content).toContain("import { fetchWithCsrf }");
    });

    it('should use fetchWithCsrf for all 3 GET calls', () => {
      const content = readSource(filePath);
      const rawCalls = findRawFetchCalls(content);
      const getViolations = rawCalls.filter(c =>
        c.text.includes('/api/token/file-ages') ||
        c.text.includes('/api/token/usage-trends') ||
        c.text.includes('/api/token/audit-status')
      );
      expect(getViolations, 'GET token endpoints still use raw fetch').toHaveLength(0);
    });

    it('should use fetchWithCsrf for POST /api/token/snapshot', () => {
      const content = readSource(filePath);
      const rawCalls = findRawFetchCalls(content);
      const postViolations = rawCalls.filter(c =>
        c.text.includes('/api/token/snapshot')
      );
      expect(postViolations, 'POST token/snapshot still uses raw fetch').toHaveLength(0);
    });
  });

  describe('P1-3: CleanCodePanel.svelte', () => {
    const filePath = path.join(COMPONENTS_DIR, 'CleanCodePanel.svelte');

    it('should import fetchWithCsrf', () => {
      const content = readSource(filePath);
      expect(content).toContain("import { fetchWithCsrf }");
    });

    it('should use fetchWithCsrf for all 3 GET calls', () => {
      const content = readSource(filePath);
      const rawCalls = findRawFetchCalls(content);
      const getViolations = rawCalls.filter(c =>
        c.text.includes('/api/cleancode/health') ||
        c.text.includes('/api/cleancode/violations') ||
        c.text.includes('/api/cleancode/profiles')
      );
      expect(getViolations, 'GET cleancode endpoints still use raw fetch').toHaveLength(0);
    });
  });

  describe('P1-4: StorageAdapter.ts', () => {
    const filePath = path.join(ADAPTERS_DIR, 'StorageAdapter.ts');

    it('should have fetchWithCsrf import', () => {
      const content = readSource(filePath);
      expect(content).toContain("import { fetchWithCsrf }");
    });

    it('should have zero raw fetch() calls (no mixed usage)', () => {
      const content = readSource(filePath);
      const rawCalls = findRawFetchCalls(content);
      expect(rawCalls, `StorageAdapter still has ${rawCalls.length} raw fetch() calls:\n${
        rawCalls.map(c => `  line ${c.line}: ${c.text}`).join('\n')
      }`).toHaveLength(0);
    });
  });
});
