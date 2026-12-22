import { existsSync } from 'node:fs';
import { capabilityError } from '../_shared/errors.ts';
import { err, ok, type Result } from '../_shared/result.ts';
import { normalizeShellArgs } from './policy.ts';

export async function executeShell(
  cmd: string,
  args: string[] | string,
  cwd: string
): Promise<Result<{ stdout: string; stderr: string; exitCode: number }>> {
  try {
    const { execFile } = await import('node:child_process');
    const result = await new Promise<{ stdout: string; stderr: string; exitCode: number }>((resolve, reject) => {
      const normalizedArgs = normalizeShellArgs(args);
      const { CLAUDECODE, ...cleanEnv } = process.env;
      execFile(
        cmd,
        normalizedArgs,
        {
          cwd,
          timeout: 120_000,
          maxBuffer: 4 * 1024 * 1024,
          env: { ...cleanEnv, TERM: 'dumb' },
        },
        (error, stdout, stderr) => {
          if (error && !stdout && !stderr) {
            reject(error);
            return;
          }
          const exitCode = typeof error?.code === 'number' ? error.code : 0;
          resolve({ stdout: stdout || '', stderr: stderr || '', exitCode });
        }
      );
    });
    return ok(result);
  } catch (error) {
    const spawnErrorCode = (error as NodeJS.ErrnoException | null)?.code;
    // spawn reports ENOENT both for a missing binary and for a missing cwd.
    const isMissingBinary = spawnErrorCode === 'ENOENT' && existsSync(cwd);
    if (isMissingBinary) {
      // The command is not installed on this server: say so with its own
      // code instead of reporting it as a timeout.
      return err(capabilityError('SHELL_COMMAND_NOT_FOUND', 500, String(error), { cmd, cwd }));
    }
    return err(capabilityError('SHELL_TIMEOUT', 500, String(error), { cmd, cwd }));
  }
}
