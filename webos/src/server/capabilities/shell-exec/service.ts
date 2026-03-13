import { capabilityError } from '../_shared/errors';
import { err, ok, type Result } from '../_shared/result';

export async function executeShell(
  cmd: string,
  rawArgs: string,
  cwd: string
): Promise<Result<{ stdout: string; stderr: string; exitCode: number }>> {
  try {
    const { execFile } = await import('node:child_process');
    const result = await new Promise<{ stdout: string; stderr: string; exitCode: number }>((resolve, reject) => {
      const args = rawArgs.split('\x00').filter(Boolean);
      const { CLAUDECODE, ...cleanEnv } = process.env;
      execFile(
        cmd,
        args,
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
          resolve({ stdout: stdout || '', stderr: stderr || '', exitCode: error?.code ?? 0 });
        }
      );
    });
    return ok(result);
  } catch (error) {
    return err(capabilityError('SHELL_TIMEOUT', 500, String(error), { cmd, cwd }));
  }
}
