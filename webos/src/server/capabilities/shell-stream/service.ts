import * as childProcess from 'node:child_process';
import type { ServerResponse, IncomingMessage } from 'node:http';

/**
 * Stream shell command output as SSE events.
 * Uses spawn (not execFile) for real-time output.
 * Returns a Promise that resolves when the child process exits.
 */
export function streamShell(
  cmd: string,
  rawArgs: string,
  cwd: string,
  res: ServerResponse,
  req: IncomingMessage
): Promise<void> {
  return new Promise((resolve) => {
    const args = rawArgs.split('\x00').filter(Boolean);
    const { CLAUDECODE, ...cleanEnv } = process.env;

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    // Flush headers immediately
    (res as { flushHeaders?: () => void }).flushHeaders?.();

    const child = childProcess.spawn(cmd, args, {
      cwd,
      env: { ...cleanEnv, TERM: 'dumb' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');

    const safeWrite = (payload: string): void => {
      try {
        res.write(`data: ${payload}\n\n`);
      } catch {
        // client disconnected mid-stream, kill child
        if (!child.killed) child.kill();
      }
    };

    const cleanup = (): void => {
      if (!child.killed) child.kill('SIGTERM');
    };

    // Kill child if client disconnects
    req.on('close', cleanup);

    child.stdout.on('data', (chunk: string) => {
      safeWrite(JSON.stringify({ type: 'stdout', data: chunk }));
    });

    child.stderr.on('data', (chunk: string) => {
      safeWrite(JSON.stringify({ type: 'stderr', data: chunk }));
    });

    child.on('close', (code: number | null) => {
      req.removeListener('close', cleanup);
      safeWrite(JSON.stringify({ type: 'exit', code: code ?? 0 }));
      try { res.end(); } catch { /* already closed */ }
      resolve();
    });

    child.on('error', (err: Error) => {
      req.removeListener('close', cleanup);
      safeWrite(JSON.stringify({ type: 'error', error: err.message }));
      try { res.end(); } catch { /* already closed */ }
      resolve();
    });
  });
}
