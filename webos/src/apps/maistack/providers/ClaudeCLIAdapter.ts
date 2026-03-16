// ClaudeCLIAdapter: PORT-001 adapter for Claude CLI OAuth session.
// Uses `claude --output-format stream-json` via WebOS server SSE streaming API.
// Strips CLAUDECODE env var from child process to use the OAuth session (not API key).
// Health check: `claude --version`.

import type {
  ProviderAdapter,
  SendOptions,
  StreamChunk,
  HealthStatus,
} from '../domain/providers/ProviderAdapter';
import { fetchWithCsrf } from '../../../services/CsrfService';

// SSE streaming endpoint (real-time output, no timeout needed)
const SHELL_STREAM_ENDPOINT = '/api/shell/stream';
// Fallback: batch exec endpoint (kept for health check)
const SHELL_EXEC_ENDPOINT = '/api/shell/exec';

// Health check timeout only (not for main send — SSE has no fixed timeout)
const CONNECT_TIMEOUT_MS = 5_000;
// Safety abort for very long sessions (5 minutes)
const MAX_SESSION_MS = 300_000;

export class ClaudeCLIAdapter implements ProviderAdapter {
  readonly id = 'claude-cli';
  readonly name = 'Claude CLI (OAuth)';

  // Claude CLI must run from the project root so it can find .claude/ (agents, commands, skills).
  // window.WEBOS_ROOT is injected by vite-fs-plugin at dev-server start.
  private readonly cwd: string =
    (window as unknown as { WEBOS_ROOT?: string }).WEBOS_ROOT ??
    '/home/eco-user/projects/M.A.I.S';

  private abortControllers: Map<string, AbortController> = new Map();

  async *send(
    message: string,
    conversationId: string,
    opts?: SendOptions,
  ): AsyncIterable<StreamChunk> {
    const abortController = new AbortController();
    this.abortControllers.set(conversationId, abortController);

    // Build claude CLI args
    const args: string[] = [
      '--dangerously-skip-permissions',
      '--agent', 'mais_cto',
      '--output-format', 'stream-json',
      '--verbose',
      '--print',
    ];
    if (opts?.model) {
      args.push('--model', opts.model);
    }
    if (opts?.resumeId) {
      args.push('--resume', opts.resumeId);
    }
    args.push('--', message);

    // Safety timeout — abort after 5 minutes max
    const timeoutId = setTimeout(() => abortController.abort(), MAX_SESSION_MS);

    try {
      const res = await fetchWithCsrf(SHELL_STREAM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'claude',
          args: args.join('\x00'),
          cwd: this.cwd,
        }),
        signal: abortController.signal,
      });

      if (!res.ok || !res.body) {
        yield { type: 'error', error: `HTTP ${res.status}: ${res.statusText}` };
        yield { type: 'done' };
        return;
      }

      // Parse SSE stream
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let extractedSessionId: string | undefined;
      // Stagger counter: delays tool_result chunks so spinner state renders
      // before the green-tick state in AgentDispatch.
      let toolResultCount = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Split on double-newline (SSE event separator)
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const event of events) {
          const dataLine = event.split('\n').find((l) => l.startsWith('data: '));
          if (!dataLine) continue;

          const rawData = dataLine.slice(6).trim();
          if (!rawData) continue;

          let sseEvent: { type: string; data?: string; code?: number; error?: string };
          try {
            sseEvent = JSON.parse(rawData) as typeof sseEvent;
          } catch {
            continue;
          }

          if (sseEvent.type === 'stdout' && sseEvent.data) {
            // stdout chunk may contain multiple NDJSON lines
            const ndjsonLines = sseEvent.data.split('\n').filter((l) => l.trim().length > 0);
            for (const ndjsonLine of ndjsonLines) {
              try {
                const parsed = JSON.parse(ndjsonLine.trim()) as Record<string, unknown>;
                if (typeof parsed['session_id'] === 'string' && !extractedSessionId) {
                  extractedSessionId = parsed['session_id'] as string;
                }
                const chunks = this.parseCliChunks(parsed);
                for (const chunk of chunks) {
                  if (chunk.type === 'text' && chunk.text) {
                    // Simulate token-by-token streaming (~70 tokens/sec).
                    // CLI delivers the full response in one shot; we drip it word-by-word
                    // so the UI shows a live typewriter effect.
                    yield* this.simulateStream(chunk.text, abortController.signal);
                  } else if (chunk.type === 'tool_result') {
                    // Stagger agent completions: base 400 ms + 600 ms per additional agent.
                    // Guarantees spinner state renders in the browser before the green-tick.
                    const delay = 400 + toolResultCount * 600;
                    toolResultCount++;
                    await new Promise<void>((r) => setTimeout(r, delay));
                    yield chunk;
                  } else if (chunk.type !== 'done') {
                    // Non-text chunks (tool_use, error) pass through immediately.
                    // 'done' is suppressed here — the SSE 'exit' event triggers it.
                    yield chunk;
                  }
                }
              } catch {
                // Non-JSON line (e.g. stderr warning mixed in) — skip
                continue;
              }
            }
          } else if (sseEvent.type === 'stderr' && sseEvent.data) {
            // Log server-side stderr but don't surface unless no stdout came through
            console.debug('[ClaudeCLI] stderr:', sseEvent.data);
          } else if (sseEvent.type === 'exit') {
            // Process exited — emit done and return
            yield { type: 'done', sessionId: extractedSessionId };
            return;
          } else if (sseEvent.type === 'error') {
            yield { type: 'error', error: sseEvent.error ?? 'Stream error' };
            yield { type: 'done' };
            return;
          }
        }
      }

      // Stream ended without explicit exit event
      yield { type: 'done', sessionId: extractedSessionId };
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

      const res = await fetchWithCsrf(SHELL_EXEC_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'claude',
          args: '--version',
          cwd: this.cwd,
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

  /**
   * Drip-feeds `text` word-by-word at ~70 tokens/sec to simulate real-time streaming.
   * 1 word ≈ 5 chars ≈ 1.25 tokens → delay = 1000/(70/1.25) ≈ 18 ms per word.
   * Respects abort signal: stops immediately when the conversation is cancelled.
   */
  private async *simulateStream(
    text: string,
    signal: AbortSignal,
  ): AsyncGenerator<StreamChunk> {
    // Match each word plus its trailing whitespace/newlines as one unit.
    const words = text.match(/\S+[\s\u200b]*/gu) ?? [text];
    for (const word of words) {
      if (signal.aborted) return;
      yield { type: 'text', text: word };
      await new Promise<void>((resolve) => setTimeout(resolve, 18));
    }
  }

  private parseCliChunks(parsed: Record<string, unknown>): StreamChunk[] {
    const type = parsed['type'];
    const chunks: StreamChunk[] = [];

    // Claude CLI --output-format stream-json emits 'assistant' events with full content snapshots.
    if (type === 'assistant') {
      const msg = parsed['message'] as Record<string, unknown> | undefined;
      const content = msg?.['content'] as Array<Record<string, unknown>> | undefined;
      if (Array.isArray(content)) {
        // tool_use blocks FIRST (dispatch cards appear before text simulation)
        for (const block of content) {
          if (block['type'] === 'tool_use') {
            chunks.push({
              type: 'tool_use',
              toolName: String(block['name'] ?? ''),
              toolInput: block['input'],
              toolId: String(block['id'] ?? ''),
            });
          }
        }
        // text blocks after
        const texts = content
          .filter((b) => b['type'] === 'text' && typeof b['text'] === 'string')
          .map((b) => String(b['text']));
        const joined = texts.join('');
        if (joined) chunks.push({ type: 'text', text: joined });
      }
      return chunks;
    }

    // 'user' events carry tool_result blocks (one per completed agent dispatch).
    if (type === 'user') {
      const msg = parsed['message'] as Record<string, unknown> | undefined;
      const content = msg?.['content'] as Array<Record<string, unknown>> | undefined;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block['type'] === 'tool_result') {
            chunks.push({
              type: 'tool_result',
              toolId: String(block['tool_use_id'] ?? ''),
              toolResult: block['content'],
            });
          }
        }
      }
      return chunks;
    }

    // 'result' is a completion signal; text is already yielded by 'assistant' events above.
    if (type === 'result') {
      return [];
    }

    // Anthropic API SSE format (kept for forward-compat / mixed-mode adapters)
    if (type === 'content_block_delta') {
      const delta = parsed['delta'] as Record<string, unknown> | undefined;
      if (delta?.['type'] === 'text_delta') {
        return [{ type: 'text', text: String(delta['text'] ?? '') }];
      }
      return [];
    }

    if (type === 'content_block_start') {
      const block = parsed['content_block'] as Record<string, unknown> | undefined;
      if (block?.['type'] === 'tool_use') {
        return [{
          type: 'tool_use',
          toolName: String(block['name'] ?? ''),
          toolInput: block['input'],
          toolId: String(block['id'] ?? ''),
        }];
      }
      return [];
    }

    if (type === 'message_stop' || type === 'done') {
      return [{ type: 'done' }];
    }

    if (type === 'error') {
      const errObj = parsed['error'] as Record<string, unknown> | undefined;
      return [{ type: 'error', error: String(errObj?.['message'] ?? 'Unknown error') }];
    }

    return [];
  }
}
