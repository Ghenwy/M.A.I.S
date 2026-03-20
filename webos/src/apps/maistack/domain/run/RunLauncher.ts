// RunLauncher: spawns and tracks processes via /api/shell/stream WebOS endpoint.
// Each process streams output via SSE. Cleanup on kill or process exit.

import { fetchWithCsrf } from '../../../../services/CsrfService';

const STREAM_API = '/api/shell/stream';
const EXEC_API = '/api/shell/exec';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface RunProcess {
  id: string;
  command: string;
  args: string[];
  cwd?: string;
  status: 'pending' | 'running' | 'done' | 'error';
  output: string[];
  exitCode?: number;
  startedAt: number;
  endedAt?: number;
  abortController?: AbortController;
}

type OutputCallback = (line: string) => void;

// ── RunLauncher ───────────────────────────────────────────────────────────────

export class RunLauncher {
  private processes = new Map<string, RunProcess>();
  private outputCallbacks = new Map<string, OutputCallback[]>();

  getProcesses(): RunProcess[] {
    return Array.from(this.processes.values()).sort((a, b) => b.startedAt - a.startedAt);
  }

  getProcess(id: string): RunProcess | undefined {
    return this.processes.get(id);
  }

  onOutput(processId: string, callback: OutputCallback): () => void {
    const existing = this.outputCallbacks.get(processId) ?? [];
    existing.push(callback);
    this.outputCallbacks.set(processId, existing);
    return () => {
      const cbs = this.outputCallbacks.get(processId);
      if (cbs) {
        const idx = cbs.indexOf(callback);
        if (idx !== -1) cbs.splice(idx, 1);
      }
    };
  }

  private emitOutput(processId: string, line: string): void {
    const cbs = this.outputCallbacks.get(processId);
    if (cbs) {
      for (const cb of cbs) cb(line);
    }
  }

  async launch(command: string, args: string[], cwd?: string): Promise<RunProcess> {
    const id = crypto.randomUUID();
    const process: RunProcess = {
      id,
      command,
      args,
      cwd,
      status: 'pending',
      output: [],
      startedAt: Date.now(),
    };
    this.processes.set(id, process);

    // Try streaming first; fall back to exec if /api/shell/stream is unavailable.
    try {
      await this.launchStream(process);
    } catch (err) {
      console.warn('[RunLauncher] stream launch failed, falling back to exec:', err instanceof Error ? err.message : String(err));
      await this.launchExec(process);
    }

    return process;
  }

  private async launchStream(process: RunProcess): Promise<void> {
    const controller = new AbortController();
    process.abortController = controller;
    process.status = 'running';
    this.processes.set(process.id, { ...process });

    const res = await fetchWithCsrf(STREAM_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cmd: process.command, args: process.args, cwd: process.cwd }),
      signal: controller.signal,
    });

    if (!res.ok || !res.body) {
      throw new Error(`Stream API returned ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    const readLoop = async (): Promise<void> => {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          // SSE format: "data: ..."
          if (trimmed.startsWith('data: ')) {
            const data = trimmed.slice(6);
            try {
              const event = JSON.parse(data) as {
                type: 'stdout' | 'stderr' | 'exit';
                data?: string;
                exitCode?: number;
              };
              if (event.type === 'stdout' || event.type === 'stderr') {
                const outputLine = event.data ?? '';
                const updated = this.processes.get(process.id);
                if (updated) {
                  updated.output = [...updated.output, outputLine];
                  this.processes.set(process.id, { ...updated });
                }
                this.emitOutput(process.id, outputLine);
              } else if (event.type === 'exit') {
                const updated = this.processes.get(process.id);
                if (updated) {
                  updated.status = (event.exitCode ?? 0) === 0 ? 'done' : 'error';
                  updated.exitCode = event.exitCode;
                  updated.endedAt = Date.now();
                  updated.abortController = undefined;
                  this.processes.set(process.id, { ...updated });
                }
                return;
              }
            } catch {
              // Non-JSON SSE data — treat as raw output
              const updated = this.processes.get(process.id);
              if (updated) {
                updated.output = [...updated.output, data];
                this.processes.set(process.id, { ...updated });
              }
              this.emitOutput(process.id, data);
            }
          }
        }
      }

      // Stream ended without exit event
      const updated = this.processes.get(process.id);
      if (updated && updated.status === 'running') {
        updated.status = 'done';
        updated.endedAt = Date.now();
        updated.abortController = undefined;
        this.processes.set(process.id, { ...updated });
      }
    };

    readLoop().catch(() => {
      const updated = this.processes.get(process.id);
      if (updated && updated.status === 'running') {
        updated.status = 'error';
        updated.endedAt = Date.now();
        updated.abortController = undefined;
        this.processes.set(process.id, { ...updated });
      }
    });
  }

  private async launchExec(process: RunProcess): Promise<void> {
    process.status = 'running';
    this.processes.set(process.id, { ...process });

    try {
      const res = await fetchWithCsrf(EXEC_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cmd: process.command, args: process.args, cwd: process.cwd }),
      });

      const json = await res.json() as {
        stdout?: string;
        stderr?: string;
        exitCode?: number;
      };

      const lines = [
        ...(json.stdout ?? '').split('\n').filter((l) => l.length > 0),
        ...(json.stderr ?? '').split('\n').filter((l) => l.length > 0),
      ];

      const updated = this.processes.get(process.id);
      if (updated) {
        updated.output = lines;
        updated.exitCode = json.exitCode ?? 0;
        updated.status = (json.exitCode ?? 0) === 0 ? 'done' : 'error';
        updated.endedAt = Date.now();
        this.processes.set(process.id, { ...updated });
        for (const line of lines) this.emitOutput(process.id, line);
      }
    } catch (err) {
      const updated = this.processes.get(process.id);
      if (updated) {
        updated.status = 'error';
        updated.endedAt = Date.now();
        updated.output = [err instanceof Error ? err.message : 'Launch failed'];
        this.processes.set(process.id, { ...updated });
      }
    }
  }

  kill(processId: string): void {
    const process = this.processes.get(processId);
    if (!process) return;
    process.abortController?.abort();
    process.status = 'error';
    process.endedAt = Date.now();
    process.abortController = undefined;
    this.processes.set(processId, { ...process });
  }

  clearCompleted(): void {
    for (const [id, process] of this.processes) {
      if (process.status === 'done' || process.status === 'error') {
        this.processes.delete(id);
        this.outputCallbacks.delete(id);
      }
    }
  }
}
