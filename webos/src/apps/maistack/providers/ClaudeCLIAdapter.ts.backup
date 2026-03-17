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
const FS_READ_ENDPOINT = '/api/fs/read';

// Health check timeout only (not for main send — SSE has no fixed timeout)
const CONNECT_TIMEOUT_MS = 5_000;
// Safety abort for long-running agent orchestrations.
const MAX_SESSION_MS = 1_200_000;
const BACKGROUND_POLL_MS = 1_500;
const BACKGROUND_POST_COMPLETION_GRACE_MS = 60_000;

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
  pendingAsyncAgentToolIds: Set<string>;
  stdoutBuffer: string;
  seenSessionLogRecordKeys: Set<string>;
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
      pendingAsyncAgentToolIds: new Set(),
      stdoutBuffer: '',
      seenSessionLogRecordKeys: new Set(),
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
            continue;
          }

          if (sseEvent.type === 'stdout' && sseEvent.data) {
            for (const parsed of this.consumeStdoutObjects(sseEvent.data, streamState)) {
              const sessionId = this.extractSessionId(parsed);
              if (sessionId && !extractedSessionId) {
                extractedSessionId = sessionId;
              }
              const chunks = this.parseCliChunks(parsed, streamState);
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

      for (const parsed of this.flushStdoutObjects(streamState)) {
        const sessionId = this.extractSessionId(parsed);
        if (sessionId && !extractedSessionId) {
          extractedSessionId = sessionId;
        }
        const chunks = this.parseCliChunks(parsed, streamState);
        for (const chunk of chunks) {
          if (chunk.type === 'done') continue;
          yield chunk;
        }
      }

      if (
        extractedSessionId &&
        streamState.pendingAsyncAgentToolIds.size > 0 &&
        !abortController.signal.aborted
      ) {
        for await (const chunk of this.watchBackgroundSession(
          extractedSessionId,
          streamState,
          streamEndedAt ?? Date.now(),
          abortController.signal,
        )) {
          yield chunk;
        }
      }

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

  private consumeStdoutObjects(data: string, state: CliStreamState): Record<string, unknown>[] {
    state.stdoutBuffer += data.replace(/\r/g, '');
    const lines = state.stdoutBuffer.split('\n');
    state.stdoutBuffer = lines.pop() ?? '';
    return this.parseNdjsonLines(lines);
  }

  private flushStdoutObjects(state: CliStreamState): Record<string, unknown>[] {
    if (!state.stdoutBuffer.trim()) {
      state.stdoutBuffer = '';
      return [];
    }

    const lines = [state.stdoutBuffer];
    state.stdoutBuffer = '';
    return this.parseNdjsonLines(lines);
  }

  private parseNdjsonLines(lines: string[]): Record<string, unknown>[] {
    const objects: Record<string, unknown>[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      try {
        objects.push(JSON.parse(trimmed) as Record<string, unknown>);
      } catch {
        // PTY chunk boundaries can split NDJSON arbitrarily. Invalid partial lines are retried
        // via the rolling stdout buffer; anything still invalid here is discarded.
      }
    }

    return objects;
  }

  private extractSessionId(parsed: Record<string, unknown>): string | undefined {
    return typeof parsed['session_id'] === 'string' ? parsed['session_id'] : undefined;
  }

  private async *watchBackgroundSession(
    sessionId: string,
    state: CliStreamState,
    watchStartedAt: number,
    signal: AbortSignal,
  ): AsyncIterable<StreamChunk> {
    let allTasksCompletedAt: number | undefined;

    while (!signal.aborted) {
      const records = await this.readSessionLogRecords(sessionId);
      let emittedAssistantText = false;

      for (const record of records) {
        const chunks = this.parseSessionLogRecord(record, state, watchStartedAt);
        for (const chunk of chunks) {
          if (chunk.type === 'text' && chunk.text) {
            emittedAssistantText = true;
          }
          yield chunk;
        }
      }

      if (state.pendingAsyncAgentToolIds.size === 0) {
        allTasksCompletedAt ??= Date.now();
        if (emittedAssistantText) {
          return;
        }
        if (Date.now() - allTasksCompletedAt >= BACKGROUND_POST_COMPLETION_GRACE_MS) {
          return;
        }
      } else {
        allTasksCompletedAt = undefined;
      }

      await this.sleep(BACKGROUND_POLL_MS, signal);
    }
  }

  private async readSessionLogRecords(sessionId: string): Promise<Record<string, unknown>[]> {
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
            return [JSON.parse(line) as Record<string, unknown>];
          } catch {
            return [];
          }
        });
    } catch {
      return [];
    }
  }

  private parseSessionLogRecord(
    parsed: Record<string, unknown>,
    state: CliStreamState,
    watchStartedAt: number,
  ): StreamChunk[] {
    const recordKey = this.buildSessionLogRecordKey(parsed);
    if (state.seenSessionLogRecordKeys.has(recordKey)) {
      return [];
    }

    const observedAt = this.recordTimestampMs(parsed) ?? Date.now();
    const chunks: StreamChunk[] = [];
    const type = String(parsed['type'] ?? '');

    if (type === 'assistant') {
      const message = parsed['message'] as Record<string, unknown> | undefined;
      const content = message?.['content'];

      if (Array.isArray(content)) {
        for (const block of content) {
          if (!block || typeof block !== 'object') continue;
          const toolChunk = this.createToolUseChunk(block as Record<string, unknown>, state, observedAt);
          if (toolChunk) {
            chunks.push(toolChunk);
          }
        }

        if (observedAt > watchStartedAt) {
          const text = content
            .filter((block) => block && typeof block === 'object' && (block as Record<string, unknown>)['type'] === 'text')
            .map((block) => String((block as Record<string, unknown>)['text'] ?? ''))
            .join('');

          if (text) {
            state.lastAssistantText += text;
            chunks.push({ type: 'text', text });
          }
        }
      } else if (typeof content === 'string' && observedAt > watchStartedAt && content) {
        state.lastAssistantText += content;
        chunks.push({ type: 'text', text: content });
      }
    }

    const taskNotificationContent =
      type === 'queue-operation'
        ? parsed['content']
        : ((parsed['message'] as Record<string, unknown> | undefined)?.['content']);

    if (
      observedAt > watchStartedAt &&
      typeof taskNotificationContent === 'string' &&
      taskNotificationContent.includes('<task-notification>')
    ) {
      chunks.push(...this.createTaskNotificationChunks(taskNotificationContent, state, observedAt));
    }

    state.seenSessionLogRecordKeys.add(recordKey);
    return chunks;
  }

  private createTaskNotificationChunks(
    rawContent: string,
    state: CliStreamState,
    completedAt: number,
  ): StreamChunk[] {
    const taskId = this.extractTag(rawContent, 'task-id');
    const toolUseId = this.extractTag(rawContent, 'tool-use-id');
    const status = this.extractTag(rawContent, 'status');
    const summary = this.extractTag(rawContent, 'summary');
    const outputFile = this.extractTag(rawContent, 'output-file');
    const result = this.extractTag(rawContent, 'result');
    const mappedStatus = this.mapTaskNotificationStatus(status ?? '');

    if (!toolUseId || !mappedStatus) {
      return [];
    }

    const taskState = taskId ? state.taskStateByTaskId.get(taskId) : undefined;
    const meta = state.toolMetaById.get(toolUseId);
    const chunks: StreamChunk[] = [];

    if (!state.seenToolResultIds.has(toolUseId)) {
      state.seenToolResultIds.add(toolUseId);
      state.pendingAsyncAgentToolIds.delete(toolUseId);
      chunks.push({
        type: 'tool_result',
        toolId: toolUseId,
        toolName: meta?.rawName,
        toolKind: meta?.kind,
        toolDisplayName: meta?.displayName,
        toolSummary: meta?.summary,
        groupKey: meta?.groupKey,
        completedAt,
        toolStatus: mappedStatus,
        toolResult: {
          status,
          summary,
          outputFile,
          result,
        },
      });
    }

    for (const progressId of taskState?.progressEventIds ?? []) {
      if (state.seenToolResultIds.has(progressId)) continue;
      state.seenToolResultIds.add(progressId);
      chunks.push({
        type: 'tool_result',
        toolId: progressId,
        completedAt,
        toolStatus: mappedStatus,
        toolResult: {
          taskId,
          status,
          summary,
        },
      });
    }

    if (taskId) {
      state.taskStateByTaskId.delete(taskId);
    }

    return chunks;
  }

  private createToolUseChunk(
    block: Record<string, unknown>,
    state: CliStreamState,
    observedAt: number,
  ): StreamChunk | null {
    if (block['type'] !== 'tool_use') {
      return null;
    }

    const toolId = String(block['id'] ?? '');
    if (!toolId || state.seenToolUseIds.has(toolId)) {
      return null;
    }

    state.seenToolUseIds.add(toolId);
    const meta = this.normalizeToolMeta(
      String(block['name'] ?? ''),
      block['input'],
      toolId,
      observedAt,
    );
    state.toolMetaById.set(toolId, meta);

    return {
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
    };
  }

  private buildSessionLogRecordKey(parsed: Record<string, unknown>): string {
    if (typeof parsed['uuid'] === 'string' && parsed['uuid'].trim().length > 0) {
      return parsed['uuid'];
    }
    if (typeof parsed['requestId'] === 'string' && parsed['requestId'].trim().length > 0) {
      return `${String(parsed['type'] ?? 'record')}:${parsed['requestId']}`;
    }
    return JSON.stringify(parsed);
  }

  private recordTimestampMs(parsed: Record<string, unknown>): number | undefined {
    const raw = parsed['timestamp'];
    if (typeof raw !== 'string') return undefined;
    const timestamp = Date.parse(raw);
    return Number.isNaN(timestamp) ? undefined : timestamp;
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

  private extractTag(content: string, tag: string): string | undefined {
    const match = content.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
    return match?.[1]?.trim() || undefined;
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
          const toolChunk = this.createToolUseChunk(block, state, observedAt);
          if (toolChunk) {
            chunks.push(toolChunk);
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
      const isAsyncLaunch = toolUseResult?.['status'] === 'async_launched';

      const msg = parsed['message'] as Record<string, unknown> | undefined;
      const content = msg?.['content'] as Array<Record<string, unknown>> | undefined;
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block['type'] === 'tool_result') {
            const toolId = String(block['tool_use_id'] ?? '');
            if (!toolId) continue;

            if (isAsyncLaunch) {
              state.pendingAsyncAgentToolIds.add(toolId);
              continue;
            }

            if (state.seenToolResultIds.has(toolId)) continue;
            state.seenToolResultIds.add(toolId);
            const meta = state.toolMetaById.get(toolId);
            const completedAt = Date.now();
            if (meta?.kind === 'agent') {
              state.pendingAsyncAgentToolIds.delete(toolId);
            }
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
          state.pendingAsyncAgentToolIds.delete(taskState.toolUseId);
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
