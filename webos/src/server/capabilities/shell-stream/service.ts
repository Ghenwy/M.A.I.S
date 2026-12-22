import * as childProcess from 'node:child_process';
import type { ServerResponse, IncomingMessage } from 'node:http';
import { normalizeShellArgs } from '../shell-exec/policy.ts';

/**
 * Stream shell command output as SSE events.
 *
 * Primary path: node-pty (pseudo-terminal).
 *   PTY forces line-buffered output so JSON events from `claude --print
 *   --output-format stream-json` flush immediately instead of being held
 *   in a pipe buffer until process exit.  This lets the browser see
 *   tool_use events (agent dispatches) in real time, before tool_result
 *   events arrive minutes later when agents complete.
 *
 * Fallback: child_process.spawn with piped stdio (original behavior).
 *   Used when node-pty is not available.
 */
export async function streamShell(
  cmd: string,
  args: string[] | string,
  cwd: string,
  res: ServerResponse,
  req: IncomingMessage
): Promise<void> {
  const normalizedArgs = normalizeShellArgs(args);
  const { CLAUDECODE: _stripped, ...cleanEnv } = process.env;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  (res as { flushHeaders?: () => void }).flushHeaders?.();

  const safeWrite = (payload: string): void => {
    try {
      res.write(`data: ${payload}\n\n`);
    } catch {
      // client disconnected
    }
  };

  try {
    const nodePty = await import('node-pty');
    return await streamWithPty(nodePty, cmd, normalizedArgs, cleanEnv, cwd, res, req, safeWrite);
  } catch {
    // node-pty unavailable — fall back to piped spawn
    return streamWithSpawn(cmd, normalizedArgs, cleanEnv, cwd, res, req, safeWrite);
  }
}

// ── PTY path (real-time, line-buffered) ──────────────────────────────────────

function streamWithPty(
  nodePty: typeof import('node-pty'),
  cmd: string,
  args: string[],
  env: Record<string, string | undefined>,
  cwd: string,
  res: ServerResponse,
  req: IncomingMessage,
  safeWrite: (p: string) => void,
): Promise<void> {
  return new Promise((resolve) => {
    const ptyProcess = nodePty.spawn(cmd, args, {
      name: 'dumb',
      cols: 250,
      rows: 50,
      cwd,
      env: { ...env, TERM: 'dumb' } as Record<string, string>,
    });

    let alive = true;

    // Heartbeat: keeps connection open and lets client detect silent network drops.
    const heartbeatId = setInterval(() => {
      if (alive) safeWrite(JSON.stringify({ type: 'heartbeat' }));
    }, 15_000);

    const kill = (): void => {
      if (alive) {
        alive = false;
        clearInterval(heartbeatId);
        ptyProcess.kill();
      }
    };

    req.on('close', kill);

    ptyProcess.onData((data: string) => {
      // PTY may inject \r — strip for clean NDJSON lines.
      const cleaned = data.replace(/\r/g, '');
      if (cleaned) {
        safeWrite(JSON.stringify({ type: 'stdout', data: cleaned }));
      }
    });

    ptyProcess.onExit(({ exitCode }) => {
      alive = false;
      clearInterval(heartbeatId);
      req.removeListener('close', kill);
      try {
        safeWrite(JSON.stringify({ type: 'exit', code: exitCode ?? 0 }));
      } finally {
        // Guarantee stream close and promise resolution even if safeWrite throws
        // (e.g., client already disconnected). Without this, the frontend never
        // receives the exit signal and the parseSseStream loop hangs.
        try { res.end(); } catch { /* already closed */ }
        resolve();
      }
    });
  });
}

// ── Spawn fallback (pipe-buffered) ───────────────────────────────────────────

function streamWithSpawn(
  cmd: string,
  args: string[],
  env: Record<string, string | undefined>,
  cwd: string,
  res: ServerResponse,
  req: IncomingMessage,
  safeWrite: (p: string) => void,
): Promise<void> {
  return new Promise((resolve) => {
    const child = childProcess.spawn(cmd, args, {
      cwd,
      env: { ...env, TERM: 'dumb' } as NodeJS.ProcessEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');

    // Heartbeat: keeps connection open and lets client detect silent network drops.
    let heartbeatId: ReturnType<typeof setInterval> | null = setInterval(() => {
      if (!child.killed) safeWrite(JSON.stringify({ type: 'heartbeat' }));
    }, 15_000);

    const clearHeartbeat = (): void => {
      if (heartbeatId !== null) { clearInterval(heartbeatId); heartbeatId = null; }
    };

    const cleanup = (): void => {
      clearHeartbeat();
      if (!child.killed) child.kill('SIGTERM');
    };

    req.on('close', cleanup);

    child.stdout.on('data', (chunk: string) => {
      safeWrite(JSON.stringify({ type: 'stdout', data: chunk }));
    });

    child.stderr.on('data', (chunk: string) => {
      safeWrite(JSON.stringify({ type: 'stderr', data: chunk }));
    });

    child.on('close', (code: number | null) => {
      clearHeartbeat();
      req.removeListener('close', cleanup);
      try {
        safeWrite(JSON.stringify({ type: 'exit', code: code ?? 0 }));
      } finally {
        try { res.end(); } catch { /* already closed */ }
        resolve();
      }
    });

    child.on('error', (err: Error) => {
      clearHeartbeat();
      req.removeListener('close', cleanup);
      safeWrite(JSON.stringify({ type: 'error', error: err.message }));
      try { res.end(); } catch { /* already closed */ }
      resolve();
    });
  });
}
