/**
 * ATDD Integration Tests: MaiStack 10x Animation/Motion Plan
 * Build verification and type-check validation.
 * These tests execute actual build commands and require extended timeouts.
 */
import { execSync } from 'child_process';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const WEBOS_ROOT = resolve(__dirname, '../../../../..');

describe('Integration: Build Verification', () => {
  it('AT-INTEGRATION-001: npm run build should pass (exit code 0)', { timeout: 120_000 }, () => {
    let exitCode = 0;
    try {
      execSync('npm run build', {
        cwd: WEBOS_ROOT,
        stdio: 'pipe',
        timeout: 110_000,
      });
    } catch (err: unknown) {
      const e = err as { status?: number; stderr?: Buffer };
      exitCode = e.status ?? 1;
      const stderr = e.stderr?.toString() ?? '';
      expect.fail(`Build failed with exit code ${exitCode}:\n${stderr.slice(0, 2000)}`);
    }
    expect(exitCode).toBe(0);
  });

  it('AT-INTEGRATION-002: npm run check should pass for maistack files (no maistack-scoped errors)', { timeout: 120_000 }, () => {
    let output = '';
    try {
      output = execSync('npm run check', {
        cwd: WEBOS_ROOT,
        stdio: 'pipe',
        timeout: 110_000,
      }).toString();
    } catch (err: unknown) {
      const e = err as { status?: number; stderr?: Buffer; stdout?: Buffer };
      output = (e.stdout?.toString() ?? '') + (e.stderr?.toString() ?? '');
    }
    // Filter for maistack-specific errors only, excluding test files
    const maistackErrors = output
      .split('\n')
      .filter((line) =>
        line.includes('maistack') &&
        line.includes('ERROR') &&
        !line.includes('.test.ts') &&
        !line.includes('__tests__'),
      );
    expect(
      maistackErrors.length,
      `Type check found maistack errors:\n${maistackErrors.join('\n')}`,
    ).toBe(0);
  });
});
