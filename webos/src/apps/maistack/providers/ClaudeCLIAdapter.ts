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
import type { ToolKind } from '../domain/chat/Message';
import { fetchWithCsrf } from '../../../services/CsrfService';

// SSE streaming endpoint (real-time output, no timeout needed)
const SHELL_STREAM_ENDPOINT = '/api/shell/stream';
// Fallback: batch exec endpoint (kept for health check)
const SHELL_EXEC_ENDPOINT = '/api/shell/exec';

// Health check timeout only (not for main send — SSE has no fixed timeout)
const CONNECT_TIMEOUT_MS = 5_000;
// Safety abort for very long sessions (5 minutes)
const MAX_SESSION_MS = 300_000;

interface CliToolMeta {
  rawName: string;
  kind: ToolKind;
  displayName: string;
  summary?: string;
  groupKey: string;
  startedAt: number;
}

interface CliStreamState {
  seenToolUseIds: Set<string>;
  seenToolResultIds: Set<string>;
  lastAssistantText: string;
  toolMetaById: Map<string, CliToolMeta>;
  taskStateByTaskId: Map<string, CliTaskState>;
}

interface CliTaskState {
  toolUseId: string;
  progressEventIds: string[];
}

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
    const streamState: CliStreamState = {
      seenToolUseIds: new Set(),
      seenToolResultIds: new Set(),
      lastAssistantText: '',
      toolMetaById: new Map(),
      taskStateByTaskId: new Map(),
    };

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
                const chunks = this.parseCliChunks(parsed, streamState);
                for (const chunk of chunks) {
                  if (chunk.type === 'done') continue;
                  yield chunk;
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

  private parseCliChunks(parsed: Record<string, unknown>, state: CliStreamState): StreamChunk[] {
    const type = parsed['type'];
    const chunks: StreamChunk[] = [];

    // Claude CLI --output-format stream-json emits 'assistant' events with full content snapshots.
    if (type === 'assistant') {
      const msg = parsed['message'] as Record<string, unknown> | undefined;
      const content = msg?.['content'] as Array<Record<string, unknown>> | undefined;
      if (Array.isArray(content)) {
        const observedAt = Date.now();
        for (const block of content) {
          if (block['type'] === 'tool_use') {
            const toolId = String(block['id'] ?? '');
            if (!toolId || state.seenToolUseIds.has(toolId)) continue;
            state.seenToolUseIds.add(toolId);
            const meta = this.normalizeToolMeta(
              String(block['name'] ?? ''),
              block['input'],
              toolId,
              observedAt,
            );
            state.toolMetaById.set(toolId, meta);
            chunks.push({
              type: 'tool_use',
              toolName: meta.rawName,
              toolKind: meta.kind,
              toolDisplayName: meta.displayName,
              toolSummary: meta.summary,
              toolInput: block['input'],
              toolId,
              groupKey: meta.groupKey,
              startedAt: meta.startedAt,
              dispatchedAt: meta.startedAt,
            });
          }
        }

        const assistantText = content
          .filter((b) => b['type'] === 'text' && typeof b['text'] === 'string')
          .map((b) => String(b['text']));
        const joined = assistantText.join('');
        const delta = joined.startsWith(state.lastAssistantText)
          ? joined.slice(state.lastAssistantText.length)
          : joined;
        state.lastAssistantText = joined;

        if (delta) {
          chunks.push({ type: 'text', text: delta });
        }
      }
      return chunks;
    }

    // 'user' events carry tool_result blocks (one per completed agent dispatch).
    if (type === 'user') {
      const toolUseResult = parsed['tool_use_result'] as Record<string, unknown> | undefined;
      if (toolUseResult?.['status'] === 'async_launched') {
        return [];
      }

      const msg = parsed['message'] as Record<string, unknown> | undefined;
      const content = msg?.['content'] as Array<Record<string, unknown>> | undefined;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block['type'] === 'tool_result') {
            const toolId = String(block['tool_use_id'] ?? '');
            if (!toolId || state.seenToolResultIds.has(toolId)) continue;
            state.seenToolResultIds.add(toolId);
            const meta = state.toolMetaById.get(toolId);
            const completedAt = Date.now();
            chunks.push({
              type: 'tool_result',
              toolId,
              toolName: meta?.rawName,
              toolKind: meta?.kind,
              toolDisplayName: meta?.displayName,
              toolSummary: meta?.summary,
              toolResult: block['content'],
              groupKey: meta?.groupKey,
              completedAt,
              toolStatus: block['is_error'] === true ? 'error' : 'done',
            });
          }
        }
      }
      return chunks;
    }

    if (type === 'system') {
      const subtype = parsed['subtype'];

      if (subtype === 'task_started') {
        const taskId = String(parsed['task_id'] ?? '');
        const toolUseId = String(parsed['tool_use_id'] ?? '');
        if (!taskId || !toolUseId) {
          return [];
        }
        const taskState = this.ensureTaskState(state, taskId, toolUseId);
        taskState.toolUseId = toolUseId;
        return [];
      }

      if (subtype === 'task_progress') {
        const taskId = String(parsed['task_id'] ?? '');
        const toolUseId = String(parsed['tool_use_id'] ?? '');
        const lastToolName = String(parsed['last_tool_name'] ?? '').trim();
        const description = typeof parsed['description'] === 'string' ? parsed['description'] : undefined;
        if (!taskId || !toolUseId || !lastToolName) {
          return [];
        }

        const taskState = this.ensureTaskState(state, taskId, toolUseId);
        const progressId = `${taskId}:progress:${taskState.progressEventIds.length + 1}`;
        taskState.progressEventIds.push(progressId);

        return [{
          type: 'tool_use',
          toolId: progressId,
          toolName: lastToolName,
          toolKind: 'tool',
          toolDisplayName: lastToolName,
          toolSummary: description,
          toolInput: {
            taskId,
            toolUseId,
            description,
          },
          groupKey: this.normalizeGroupKey(lastToolName),
          startedAt: Date.now(),
        }];
      }

      if (subtype === 'task_notification') {
        const taskId = String(parsed['task_id'] ?? '');
        const status = String(parsed['status'] ?? '');
        const mappedStatus = this.mapTaskNotificationStatus(status);
        if (!taskId || !mappedStatus) {
          return [];
        }

        const taskState = state.taskStateByTaskId.get(taskId);
        if (!taskState) {
          return [];
        }

        const completedAt = Date.now();
        const meta = state.toolMetaById.get(taskState.toolUseId);
        const completionChunks: StreamChunk[] = [];

        if (!state.seenToolResultIds.has(taskState.toolUseId)) {
          state.seenToolResultIds.add(taskState.toolUseId);
          completionChunks.push({
            type: 'tool_result',
            toolId: taskState.toolUseId,
            toolName: meta?.rawName,
            toolKind: meta?.kind,
            toolDisplayName: meta?.displayName,
            toolSummary: meta?.summary,
            toolResult: {
              status,
              summary: parsed['summary'],
              outputFile: parsed['output_file'],
            },
            groupKey: meta?.groupKey,
            completedAt,
            toolStatus: mappedStatus,
          });
        }

        for (const progressId of taskState.progressEventIds) {
          if (state.seenToolResultIds.has(progressId)) continue;
          state.seenToolResultIds.add(progressId);
          completionChunks.push({
            type: 'tool_result',
            toolId: progressId,
            completedAt,
            toolStatus: mappedStatus,
            toolResult: {
              taskId,
              status,
            },
          });
        }

        state.taskStateByTaskId.delete(taskId);
        return completionChunks;
      }

      return [];
    }

    // 'result' is a completion signal; text is already yielded by 'assistant' events above.
    if (type === 'result') {
      return [];
    }

    if (type === 'ping') {
      return [{ type: 'heartbeat' }];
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
        const toolId = String(block['id'] ?? '');
        if (!toolId || state.seenToolUseIds.has(toolId)) {
          return [];
        }
        state.seenToolUseIds.add(toolId);
        const meta = this.normalizeToolMeta(
          String(block['name'] ?? ''),
          block['input'],
          toolId,
          Date.now(),
        );
        state.toolMetaById.set(toolId, meta);
        return [{
          type: 'tool_use',
          toolName: meta.rawName,
          toolKind: meta.kind,
          toolDisplayName: meta.displayName,
          toolSummary: meta.summary,
          toolInput: block['input'],
          toolId,
          groupKey: meta.groupKey,
          startedAt: meta.startedAt,
          dispatchedAt: meta.startedAt,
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

  private normalizeToolMeta(
    rawName: string,
    input: unknown,
    toolId: string,
    observedAt: number,
  ): CliToolMeta {
    const kind = this.inferToolKind(rawName, input);
    const displayName = this.deriveToolDisplayName(kind, rawName, input, toolId);
    const summary = this.deriveToolSummary(input);

    return {
      rawName,
      kind,
      displayName,
      summary,
      groupKey: this.normalizeGroupKey(rawName),
      startedAt: observedAt,
    };
  }

  private inferToolKind(rawName: string, input: unknown): ToolKind {
    if (rawName === 'Agent' || rawName === 'Task' || rawName.startsWith('Task')) {
      return 'agent';
    }

    if (input && typeof input === 'object') {
      const record = input as Record<string, unknown>;
      if (
        typeof record['subagent_type'] === 'string' ||
        typeof record['subject'] === 'string'
      ) {
        return 'agent';
      }
    }

    return 'tool';
  }

  private deriveToolDisplayName(
    kind: ToolKind,
    rawName: string,
    input: unknown,
    toolId: string,
  ): string {
    if (input && typeof input === 'object') {
      const record = input as Record<string, unknown>;
      const preferred =
        record['subagent_type'] ??
        record['name'] ??
        record['subject'];
      if (typeof preferred === 'string' && preferred.trim().length > 0) {
        return preferred;
      }
    }

    if (kind === 'agent') {
      return `agent:${toolId.slice(0, 8)}`;
    }

    return rawName;
  }

  private deriveToolSummary(input: unknown): string | undefined {
    if (!input || typeof input !== 'object') return undefined;
    const record = input as Record<string, unknown>;
    const raw = record['description'] ?? record['prompt'] ?? record['subject'];
    if (typeof raw !== 'string' || raw.trim().length === 0) {
      return undefined;
    }
    return raw.length > 90 ? `${raw.slice(0, 87)}...` : raw;
  }

  private normalizeGroupKey(rawName: string): string {
    return rawName.trim().toLowerCase().replace(/\s+/g, '-');
  }

  private ensureTaskState(state: CliStreamState, taskId: string, toolUseId: string): CliTaskState {
    const existing = state.taskStateByTaskId.get(taskId);
    if (existing) {
      if (!existing.toolUseId) {
        existing.toolUseId = toolUseId;
      }
      return existing;
    }

    const taskState: CliTaskState = {
      toolUseId,
      progressEventIds: [],
    };
    state.taskStateByTaskId.set(taskId, taskState);
    return taskState;
  }

  private mapTaskNotificationStatus(status: string): 'done' | 'error' | 'cancelled' | null {
    if (status === 'completed') return 'done';
    if (status === 'failed' || status === 'error') return 'error';
    if (status === 'cancelled' || status === 'canceled') return 'cancelled';
    return null;
  }
}
