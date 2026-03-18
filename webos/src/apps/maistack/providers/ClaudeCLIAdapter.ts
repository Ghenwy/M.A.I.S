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
import { CliStreamParser } from '../domain/providers/CliStreamParser';
import { CliBackgroundWatcher, type SessionLogRecord } from '../domain/providers/CliBackgroundWatcher';
import { getCliFlags, getDefaultMode } from '../domain/permissions/PermissionMode';
import { extractContextUsage } from '../domain/context/ContextUsageExtractor';

// SSE streaming endpoint (real-time output, no timeout needed)
const SHELL_STREAM_ENDPOINT = '/api/shell/stream';
// Fallback: batch exec endpoint (kept for health check)
const SHELL_EXEC_ENDPOINT = '/api/shell/exec';
const FS_READ_ENDPOINT = '/api/fs/read';

// Health check timeout only (not for main send — SSE has no fixed timeout)
const CONNECT_TIMEOUT_MS = 5_000;
// Safety abort for long-running agent orchestrations.
const MAX_SESSION_MS = 1_200_000;
const BACKGROUND_POLL_MS = 1_500;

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
    const parser = new CliStreamParser();

    // Build claude CLI args — permission flags are dynamic (backward compat: default = bypass)
    const permFlags = getCliFlags(opts?.permissionMode ?? getDefaultMode());
    const args: string[] = [
      ...permFlags,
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
      let streamEndedAt: number | undefined;

      streamLoop: while (true) {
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
            // Malformed SSE JSON: skip line (graceful degradation)
            continue;
          }

          if (sseEvent.type === 'stdout' && sseEvent.data) {
            for (const parsed of parser.consumeStdoutObjects(sseEvent.data)) {
              const sessionId = parser.extractSessionId(parsed);
              if (sessionId && !extractedSessionId) {
                extractedSessionId = sessionId;
              }
              const chunks = parser.parseChunks(parsed);
              for (const chunk of chunks) {
                if (chunk.type === 'done') continue;
                yield chunk;
              }
            }
          } else if (sseEvent.type === 'stderr' && sseEvent.data) {
            // Log server-side stderr but don't surface unless no stdout came through
            console.debug('[ClaudeCLI] stderr:', sseEvent.data);
          } else if (sseEvent.type === 'exit') {
            streamEndedAt = Date.now();
            break streamLoop;
          } else if (sseEvent.type === 'error') {
            yield { type: 'error', error: sseEvent.error ?? 'Stream error' };
            yield { type: 'done' };
            return;
          }
        }
      }

      for (const parsed of parser.flushStdoutObjects()) {
        const sessionId = parser.extractSessionId(parsed);
        if (sessionId && !extractedSessionId) {
          extractedSessionId = sessionId;
        }
        const chunks = parser.parseChunks(parsed);
        for (const chunk of chunks) {
          if (chunk.type === 'done') continue;
          yield chunk;
        }
      }

      if (
        extractedSessionId &&
        parser.getState().pendingAsyncAgentToolIds.size > 0 &&
        !abortController.signal.aborted
      ) {
        for await (const chunk of this.watchBackgroundSession(
          extractedSessionId,
          parser.getState(),
          streamEndedAt ?? Date.now(),
          abortController.signal,
        )) {
          yield chunk;
        }
      }

      // ── Real context usage from session JSONL ──────────────────────────
      // The stream-json format does NOT include sessionId in its events, so
      // extractedSessionId is typically undefined. Fallback chain:
      // 1. extractedSessionId (from stream — future CLI versions may include it)
      // 2. opts.resumeId (stored claudeSessionId from previous turn)
      // 3. Discover newest JSONL in project directory (first-turn fallback)
      const jsonlSessionId = extractedSessionId
        ?? opts?.resumeId
        ?? await this.discoverNewestSessionId();

      if (jsonlSessionId) {
        const records = await this.readSessionLogRecords(jsonlSessionId);
        const usage = extractContextUsage(records);
        if (usage) {
          // Context bar shows "X / 200K" — only the input side counts toward
          // the context window limit. outputTokens is set to 0 because
          // MaiStack.svelte sums inputTokens + outputTokens for realTokenCount,
          // and we want the bar to reflect totalContext only (matching CLI status).
          yield {
            type: 'usage',
            usage: {
              inputTokens: usage.totalContext,
              outputTokens: 0,
            },
          };
        }
      }

      yield { type: 'done', sessionId: extractedSessionId ?? jsonlSessionId };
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

  private async *watchBackgroundSession(
    sessionId: string,
    parserState: ReturnType<CliStreamParser['getState']>,
    watchStartedAt: number,
    signal: AbortSignal,
  ): AsyncIterable<StreamChunk> {
    const watcher = new CliBackgroundWatcher(parserState, watchStartedAt);

    while (!signal.aborted && watcher.shouldContinue()) {
      const records = await this.readSessionLogRecords(sessionId);

      for (const chunk of watcher.parseSessionLogRecords(records)) {
        yield chunk;
      }

      await this.sleep(BACKGROUND_POLL_MS, signal);
    }
  }

  /**
   * Discover the most recently modified session JSONL in the Claude project directory.
   * Used as first-turn fallback when the stream doesn't provide sessionId.
   */
  private async discoverNewestSessionId(): Promise<string | undefined> {
    const slug = this.sessionProjectSlug();
    const segments = this.cwd.split('/').filter(Boolean);
    const userHome =
      segments.length >= 2
        ? `/${segments[0]}/${segments[1]}`
        : '/home/eco-user';
    const projectDir = `${userHome}/.claude/projects/${slug}`;

    try {
      const res = await fetchWithCsrf(SHELL_EXEC_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'ls',
          args: ['-t', projectDir].join('\x00'),
          cwd: this.cwd,
        }),
      });

      if (!res.ok) return undefined;
      const json = (await res.json()) as { ok?: boolean; stdout?: string };
      if (!json.ok || typeof json.stdout !== 'string') return undefined;

      const firstJsonl = json.stdout
        .split('\n')
        .map((f) => f.trim())
        .find((f) => f.endsWith('.jsonl'));

      return firstJsonl ? firstJsonl.replace(/\.jsonl$/, '') : undefined;
    } catch {
      // Directory listing failed: graceful degradation (no real usage data)
      return undefined;
    }
  }

  private async readSessionLogRecords(sessionId: string): Promise<SessionLogRecord[]> {
    const path = this.resolveSessionLogPath(sessionId);
    try {
      const res = await fetch(`${FS_READ_ENDPOINT}?path=${encodeURIComponent(path)}`);
      if (!res.ok) return [];
      const json = await res.json() as { ok?: boolean; data?: string };
      if (!json.ok || typeof json.data !== 'string') return [];

      return json.data
        .split('\n')
        .filter((line) => line.trim().length > 0)
        .flatMap((line) => {
          try {
            return [JSON.parse(line) as SessionLogRecord];
          } catch {
            // Malformed log line: skip (partial log degradation)
            return [];
          }
        });
    } catch {
      // Session read failed: return empty log (graceful degradation)
      return [];
    }
  }

  private resolveSessionLogPath(sessionId: string): string {
    const segments = this.cwd.split('/').filter(Boolean);
    const userHome =
      segments.length >= 2
        ? `/${segments[0]}/${segments[1]}`
        : '/home/eco-user';
    return `${userHome}/.claude/projects/${this.sessionProjectSlug()}/${sessionId}.jsonl`;
  }

  private sessionProjectSlug(): string {
    return this.cwd.replace(/[^A-Za-z0-9]/g, '-');
  }

  private async sleep(ms: number, signal: AbortSignal): Promise<void> {
    if (signal.aborted) return;
    await new Promise<void>((resolve) => {
      const timeoutId = window.setTimeout(() => {
        signal.removeEventListener('abort', onAbort);
        resolve();
      }, ms);

      const onAbort = (): void => {
        clearTimeout(timeoutId);
        signal.removeEventListener('abort', onAbort);
        resolve();
      };

      signal.addEventListener('abort', onAbort, { once: true });
    });
  }
}
