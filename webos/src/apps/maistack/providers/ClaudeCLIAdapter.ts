// ClaudeCLIAdapter: PORT-001 adapter for Claude CLI OAuth session.
// Uses `claude --output-format stream-json` via the WebOS server shell exec API.
// Strips CLAUDECODE env var from child process to use the OAuth session (not API key).
// Health check: `claude --version`.

import type {
  ProviderAdapter,
  SendOptions,
  StreamChunk,
  HealthStatus,
} from '../domain/providers/ProviderAdapter';

// WebSocket or SSE endpoint on the WebOS Express server for streaming claude CLI output.
const SHELL_STREAM_ENDPOINT = '/api/shell/stream';
const SHELL_EXEC_ENDPOINT = '/api/shell/exec';

// Connect + read timeouts (milliseconds) -- configurable via server env vars,
// but these are client-side abort fallbacks.
const CONNECT_TIMEOUT_MS = 5_000;
const READ_TIMEOUT_MS = 60_000;

export class ClaudeCLIAdapter implements ProviderAdapter {
  readonly id = 'claude-cli';
  readonly name = 'Claude CLI (OAuth)';

  private abortControllers: Map<string, AbortController> = new Map();

  async *send(
    message: string,
    conversationId: string,
    opts?: SendOptions,
  ): AsyncIterable<StreamChunk> {
    const abortController = new AbortController();
    this.abortControllers.set(conversationId, abortController);

    // Build claude CLI args
    const args: string[] = ['--output-format', 'stream-json', '--print'];
    if (opts?.model) {
      args.push('--model', opts.model);
    }
    args.push('--', message);

    // Set a combined timeout
    const timeoutId = setTimeout(() => abortController.abort(), READ_TIMEOUT_MS);

    try {
      const res = await fetch(SHELL_STREAM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'claude',
          args,
          // Server must strip CLAUDECODE from child process env to use OAuth session.
          stripEnv: ['CLAUDECODE'],
          conversationId,
        }),
        signal: abortController.signal,
      });

      if (!res.ok) {
        yield { type: 'error', error: `HTTP ${res.status}: ${res.statusText}` };
        yield { type: 'done' };
        return;
      }

      if (!res.body) {
        yield { type: 'error', error: 'No response body from shell stream' };
        yield { type: 'done' };
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          // Each line from `claude --output-format stream-json` is a JSON object.
          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(trimmed) as Record<string, unknown>;
          } catch {
            // Non-JSON line from CLI (e.g., stderr warning) — skip silently.
            continue;
          }

          const chunk = this.parseCliChunk(parsed);
          if (chunk) yield chunk;
        }
      }

      // Flush remaining buffer
      if (buffer.trim()) {
        try {
          const parsed = JSON.parse(buffer.trim()) as Record<string, unknown>;
          const chunk = this.parseCliChunk(parsed);
          if (chunk) yield chunk;
        } catch { /* partial JSON at end — discard */ }
      }

      yield { type: 'done' };
    } catch (err: unknown) {
      if ((err as { name?: string }).name === 'AbortError') {
        yield { type: 'done' };
      } else {
        const msg = err instanceof Error ? err.message : String(err);
        yield { type: 'error', error: msg };
        yield { type: 'done' };
      }
    } finally {
      clearTimeout(timeoutId);
      this.abortControllers.delete(conversationId);
    }
  }

  async healthCheck(): Promise<HealthStatus> {
    const start = Date.now();
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), CONNECT_TIMEOUT_MS);

      const res = await fetch(SHELL_EXEC_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'claude',
          args: ['--version'],
          stripEnv: ['CLAUDECODE'],
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const latencyMs = Date.now() - start;

      if (!res.ok) {
        return { ok: false, latencyMs, error: `HTTP ${res.status}` };
      }

      const json = await res.json() as { ok?: boolean; exitCode?: number };
      if (json.exitCode !== 0 && json.exitCode !== undefined) {
        return { ok: false, latencyMs, error: 'claude CLI not available' };
      }

      return { ok: true, latencyMs };
    } catch (err: unknown) {
      const latencyMs = Date.now() - start;
      const msg = err instanceof Error ? err.message : String(err);
      return { ok: false, latencyMs, error: msg };
    }
  }

  cancel(conversationId: string): void {
    const controller = this.abortControllers.get(conversationId);
    if (controller) {
      controller.abort();
      this.abortControllers.delete(conversationId);
    }
  }

  private parseCliChunk(parsed: Record<string, unknown>): StreamChunk | null {
    // `claude --output-format stream-json` emits objects with a `type` field.
    const type = parsed['type'];

    if (type === 'content_block_delta') {
      const delta = parsed['delta'] as Record<string, unknown> | undefined;
      if (delta?.['type'] === 'text_delta') {
        return { type: 'text', text: String(delta['text'] ?? '') };
      }
    }

    if (type === 'content_block_start') {
      const block = parsed['content_block'] as Record<string, unknown> | undefined;
      if (block?.['type'] === 'tool_use') {
        return {
          type: 'tool_use',
          toolName: String(block['name'] ?? ''),
          toolInput: block['input'],
        };
      }
    }

    if (type === 'message_stop' || type === 'done') {
      return { type: 'done' };
    }

    if (type === 'error') {
      const errObj = parsed['error'] as Record<string, unknown> | undefined;
      return { type: 'error', error: String(errObj?.['message'] ?? 'Unknown error') };
    }

    return null;
  }
}
