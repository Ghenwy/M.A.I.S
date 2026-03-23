import { capabilityError } from '../_shared/errors';
import { err, ok, type Result } from '../_shared/result';
import { normalizeShellArgs } from './policy';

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
    return err(capabilityError('SHELL_TIMEOUT', 500, String(error), { cmd, cwd }));
  }
}
