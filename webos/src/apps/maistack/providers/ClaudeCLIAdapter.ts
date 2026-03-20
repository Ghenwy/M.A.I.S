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

  // Cache of session IDs whose JSONL files are confirmed missing on disk.
  // Prevents repeated 404 fetches for stale/garbage-collected Claude CLI sessions.
  private missingSessionIds: Set<string> = new Set();

  async *send(
    message: string,
    conversationId: string,
    opts?: SendOptions,
  ): AsyncIterable<StreamChunk> {
    const abortController = new AbortController();
    this.abortControllers.set(conversationId, abortController);
    const parser = new CliStreamParser();
    const args = this.buildCliArgs(message, opts);

    // Safety timeout — abort after session max
    const timeoutId = setTimeout(() => abortController.abort(), MAX_SESSION_MS);

    try {
      const res = await fetchWithCsrf(SHELL_STREAM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cmd: 'claude', args: args.join('\x00'), cwd: this.cwd }),
        signal: abortController.signal,
      });

      if (!res.ok || !res.body) {
        yield { type: 'error', error: `HTTP ${res.status}: ${res.statusText}` };
        yield { type: 'done' };
        return;
      }

      // Parse SSE stream — results written into the meta holder
      const meta: { sessionId?: string; endedAt?: number } = {};
      for await (const chunk of this.parseSseStream(res.body, parser, meta)) {
        yield chunk;
      }

      const { sessionId: extractedSessionId, endedAt: streamEndedAt } = meta;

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

      // Optional JSONL enrichment: secondary override for context usage
      const jsonlSessionId = extractedSessionId ?? opts?.resumeId;
      yield* this.enrichWithJsonl(jsonlSessionId);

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

  /**
   * Build claude CLI argument array from send options.
   * Permission flags are dynamic (backward compat: default = bypass).
   */
  private buildCliArgs(message: string, opts?: SendOptions): string[] {
    const permFlags = getCliFlags(opts?.permissionMode ?? getDefaultMode());
    const args: string[] = [
      ...permFlags,
      '--agent', 'mais_cto',
      '--output-format', 'stream-json',
      '--verbose',
      '--print',
    ];
    if (opts?.model) args.push('--model', opts.model);
    if (opts?.resumeId) {
      args.push('--resume', opts.resumeId);
      if (opts?.forkSession) args.push('--fork-session');
    }
    args.push('--', message);
    return args;
  }

  /**
   * Parse the SSE ReadableStream from the shell/stream endpoint.
   * Yields StreamChunks and writes sessionId + endedAt into the meta holder.
   * Returns early with error+done chunks on stream-level errors.
   */
  private async *parseSseStream(
    body: ReadableStream<Uint8Array>,
    parser: CliStreamParser,
    meta: { sessionId?: string; endedAt?: number },
  ): AsyncIterable<StreamChunk> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    streamLoop: while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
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
            if (sessionId && !meta.sessionId) meta.sessionId = sessionId;
            for (const chunk of parser.parseChunks(parsed)) {
              if (chunk.type === 'done') continue;
              yield chunk;
            }
          }
        } else if (sseEvent.type === 'exit') {
          meta.endedAt = Date.now();
          break streamLoop;
        } else if (sseEvent.type === 'error') {
          yield { type: 'error', error: sseEvent.error ?? 'Stream error' };
          yield { type: 'done' };
          return;
        }
        // sseEvent.type === 'stderr': intentionally suppressed (non-blocking)
      }
    }

    // Flush remaining buffered objects after stream ends
    for (const parsed of parser.flushStdoutObjects()) {
      const sessionId = parser.extractSessionId(parsed);
      if (sessionId && !meta.sessionId) meta.sessionId = sessionId;
      for (const chunk of parser.parseChunks(parsed)) {
        if (chunk.type === 'done') continue;
        yield chunk;
      }
    }
  }

  /**
   * Optional JSONL enrichment: read session log records and emit usage chunk.
   * Primary context comes from parseAssistantEvent() (stream); this is a secondary override.
   */
  private async *enrichWithJsonl(sessionId: string | undefined): AsyncIterable<StreamChunk> {
    if (!sessionId) return;
    const records = await this.readSessionLogRecords(sessionId);
    const usage = extractContextUsage(records);
    if (usage) {
      yield { type: 'usage', usage: { inputTokens: usage.totalContext, outputTokens: 0 } };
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
      // Stop polling if the session's JSONL file was confirmed missing
      if (this.missingSessionIds.has(sessionId)) {
        break;
      }

      const records = await this.readSessionLogRecords(sessionId);

      for (const chunk of watcher.parseSessionLogRecords(records)) {
        yield chunk;
      }

      await this.sleep(BACKGROUND_POLL_MS, signal);
    }
  }

  private async readSessionLogRecords(sessionId: string): Promise<SessionLogRecord[]> {
    // Short-circuit for sessions already known to be missing on disk.
    // Once a JSONL file is gone (GC'd by Claude Code), it will not reappear.
    if (this.missingSessionIds.has(sessionId)) {
      return [];
    }

    const path = this.resolveSessionLogPath(sessionId);

    // Pre-check existence to avoid fetch() 404 (browser logs network errors for non-2xx).
    const fileExists = await this.checkFileExists(path);
    if (!fileExists) {
      this.missingSessionIds.add(sessionId);
      return [];
    }

    try {
      const res = await fetch(`${FS_READ_ENDPOINT}?path=${encodeURIComponent(path)}`);
      if (!res.ok) {
        // Mark as missing on 404 to prevent future attempts
        if (res.status === 404) {
          this.missingSessionIds.add(sessionId);
        }
        return [];
      }
      const json = await res.json() as { ok?: boolean; data?: string };
      if (!json.ok || typeof json.data !== 'string') {
        return [];
      }

      const records = json.data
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
      return records;
    } catch (err) {
      return [];
    }
  }

  /**
   * Check if a file exists on disk via /api/fs/exists (returns JSON, no 404 on miss).
   * Used to avoid fetch() calls that would produce browser-visible 404 network errors.
   */
  private async checkFileExists(path: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/fs/exists?path=${encodeURIComponent(path)}`);
      if (!res.ok) return false;
      const json = await res.json() as { ok: boolean; data?: boolean };
      return json.ok === true && json.data === true;
    } catch {
      // Network error on existence check: assume file might exist, let read attempt proceed.
      return true;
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
