// @vitest-environment node
import { describe, expect, it } from 'vitest';
import os from 'node:os';
import path from 'node:path';
import { executeShell } from '../service.ts';

describe('executeShell', () => {
  const existingCwd = os.tmpdir();

  it('should return stdout and exit code 0 for an installed command', async () => {
    const result = await executeShell(process.execPath, ['--version'], existingCwd);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.exitCode).toBe(0);
    expect(result.value.stdout.trim()).toBe(process.version);
  });

  it('should answer SHELL_COMMAND_NOT_FOUND when the binary is not installed', async () => {
    const result = await executeShell('mais-binary-that-does-not-exist', [], existingCwd);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('SHELL_COMMAND_NOT_FOUND');
    expect(result.error.http_status).toBe(500);
  });

  it('should not blame the binary when the working directory does not exist', async () => {
    const missingCwd = path.join(existingCwd, 'mais-cwd-that-does-not-exist');

    const result = await executeShell(process.execPath, ['--version'], missingCwd);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('SHELL_TIMEOUT');
  });
});
