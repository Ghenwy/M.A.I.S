// CliStreamParser: Domain service for parsing Claude CLI SSE stream JSON format.
// Pure TypeScript — NO Svelte imports, NO $state, NO I/O.
// Hexagonal architecture: domain layer — isolated, testable, framework-agnostic.

import type { StreamChunk } from '../providers/ProviderAdapter';
import type { ToolKind } from '../../domain/chat/Message';

interface CliToolMeta {
  rawName: string;
  kind: ToolKind;
  displayName: string;
  summary?: string;
  groupKey: string;
  startedAt: number;
}

interface CliTaskState {
  toolUseId: string;
  progressEventIds: string[];
}

export interface CliStreamState {
  seenToolUseIds: Set<string>;
  seenToolResultIds: Set<string>;
  lastAssistantText: string;
  toolMetaById: Map<string, CliToolMeta>;
  taskStateByTaskId: Map<string, CliTaskState>;
  pendingAsyncAgentToolIds: Set<string>;
  stdoutBuffer: string;
  seenSessionLogRecordKeys: Set<string>;
}

export class CliStreamParser {
  private state: CliStreamState;

  constructor() {
    this.state = {
      seenToolUseIds: new Set(),
      seenToolResultIds: new Set(),
      lastAssistantText: '',
      toolMetaById: new Map(),
      taskStateByTaskId: new Map(),
      pendingAsyncAgentToolIds: new Set(),
      stdoutBuffer: '',
      seenSessionLogRecordKeys: new Set(),
    };
  }

  consumeStdoutObjects(data: string): Record<string, unknown>[] {
    this.state.stdoutBuffer += data.replace(/\r/g, '');
    const lines = this.state.stdoutBuffer.split('\n');
    this.state.stdoutBuffer = lines.pop() ?? '';
    return this.parseNdjsonLines(lines);
  }

  flushStdoutObjects(): Record<string, unknown>[] {
    if (!this.state.stdoutBuffer.trim()) {
      this.state.stdoutBuffer = '';
      return [];
    }

    const lines = [this.state.stdoutBuffer];
    this.state.stdoutBuffer = '';
    return this.parseNdjsonLines(lines);
  }

  parseChunks(parsed: Record<string, unknown>): StreamChunk[] {
    const type = parsed['type'];
    const chunks: StreamChunk[] = [];

    if (type === 'assistant') {
      chunks.push(...this.parseAssistantEvent(parsed));
    } else if (type === 'user') {
      chunks.push(...this.parseUserEvent(parsed));
    } else if (type === 'system') {
      chunks.push(...this.parseSystemEvent(parsed));
    } else if (type === 'ping') {
      chunks.push({ type: 'heartbeat' });
    } else if (type === 'content_block_delta') {
      chunks.push(...this.parseContentBlockDelta(parsed));
    } else if (type === 'content_block_start') {
      chunks.push(...this.parseContentBlockStart(parsed));
    } else if (type === 'message_start') {
      chunks.push(...this.parseMessageStart(parsed));
    } else if (type === 'message_delta') {
      chunks.push(...this.parseMessageDelta(parsed));
    } else if (type === 'message_stop' || type === 'done') {
      chunks.push({ type: 'done' });
    } else if (type === 'error') {
      const errObj = parsed['error'] as Record<string, unknown> | undefined;
      chunks.push({ type: 'error', error: String(errObj?.['message'] ?? 'Unknown error') });
    }

    return chunks;
  }

  extractSessionId(parsed: Record<string, unknown>): string | undefined {
    // Claude CLI JSONL uses camelCase "sessionId"; check both casings for robustness.
    const snake = parsed['session_id'];
    if (typeof snake === 'string' && snake.length > 0) return snake;
    const camel = parsed['sessionId'];
    if (typeof camel === 'string' && camel.length > 0) return camel;
    return undefined;
  }

  getState(): CliStreamState {
    return this.state;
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

  private parseAssistantEvent(parsed: Record<string, unknown>): StreamChunk[] {
    const chunks: StreamChunk[] = [];
    const msg = parsed['message'] as Record<string, unknown> | undefined;

    // Extract real token usage from the assistant event.
    // Claude Code stream-json format includes message.usage on every assistant turn
    // with input_tokens, cache_creation_input_tokens, cache_read_input_tokens, output_tokens.
    // totalContext = input + cache_creation + cache_read (matches CLI status bar).
    const usageChunk = this.extractUsageFromMessage(msg);
    if (usageChunk) {
      chunks.push(usageChunk);
    }

    const content = msg?.['content'] as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(content)) {
      return chunks;
    }

    const observedAt = Date.now();
    for (const block of content) {
      const toolChunk = this.createToolUseChunk(block, observedAt);
      if (toolChunk) {
        chunks.push(toolChunk);
      }
    }

    const assistantText = content
      .filter((b) => b['type'] === 'text' && typeof b['text'] === 'string')
      .map((b) => String(b['text']));
    const joined = assistantText.join('');
    const delta = joined.startsWith(this.state.lastAssistantText)
      ? joined.slice(this.state.lastAssistantText.length)
      : joined;
    this.state.lastAssistantText = joined;

    if (delta) {
      chunks.push({ type: 'text', text: delta });
    }

    return chunks;
  }

  private parseUserEvent(parsed: Record<string, unknown>): StreamChunk[] {
    const chunks: StreamChunk[] = [];
    const toolUseResult = parsed['tool_use_result'] as Record<string, unknown> | undefined;
    const isAsyncLaunch = toolUseResult?.['status'] === 'async_launched';

    const msg = parsed['message'] as Record<string, unknown> | undefined;
    const content = msg?.['content'] as Array<Record<string, unknown>> | undefined;

    if (!Array.isArray(content)) {
      return chunks;
    }

    for (const block of content) {
      if (block['type'] === 'tool_result') {
        const toolId = String(block['tool_use_id'] ?? '');
        if (!toolId) continue;

        if (isAsyncLaunch) {
          this.state.pendingAsyncAgentToolIds.add(toolId);
          continue;
        }

        if (this.state.seenToolResultIds.has(toolId)) continue;
        this.state.seenToolResultIds.add(toolId);

        const meta = this.state.toolMetaById.get(toolId);
        const completedAt = Date.now();

        if (meta?.kind === 'agent') {
          this.state.pendingAsyncAgentToolIds.delete(toolId);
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

    return chunks;
  }

  private parseSystemEvent(parsed: Record<string, unknown>): StreamChunk[] {
    const subtype = parsed['subtype'];

    if (subtype === 'task_started') {
      return this.parseTaskStarted(parsed);
    }

    if (subtype === 'task_progress') {
      return this.parseTaskProgress(parsed);
    }

    if (subtype === 'task_notification') {
      return this.parseTaskNotification(parsed);
    }

    return [];
  }

  private parseTaskStarted(parsed: Record<string, unknown>): StreamChunk[] {
    const taskId = String(parsed['task_id'] ?? '');
    const toolUseId = String(parsed['tool_use_id'] ?? '');
    if (!taskId || !toolUseId) {
      return [];
    }

    const taskState = this.ensureTaskState(taskId, toolUseId);
    taskState.toolUseId = toolUseId;
    return [];
  }

  private parseTaskProgress(parsed: Record<string, unknown>): StreamChunk[] {
    const taskId = String(parsed['task_id'] ?? '');
    const toolUseId = String(parsed['tool_use_id'] ?? '');
    const lastToolName = String(parsed['last_tool_name'] ?? '').trim();
    const description = typeof parsed['description'] === 'string' ? parsed['description'] : undefined;

    if (!taskId || !toolUseId || !lastToolName) {
      return [];
    }

    const taskState = this.ensureTaskState(taskId, toolUseId);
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

  private parseTaskNotification(parsed: Record<string, unknown>): StreamChunk[] {
    const taskId = String(parsed['task_id'] ?? '');
    const status = String(parsed['status'] ?? '');
    const mappedStatus = this.mapTaskNotificationStatus(status);

    if (!taskId || !mappedStatus) {
      return [];
    }

    const taskState = this.state.taskStateByTaskId.get(taskId);
    if (!taskState) {
      return [];
    }

    const completedAt = Date.now();
    const meta = this.state.toolMetaById.get(taskState.toolUseId);
    const chunks: StreamChunk[] = [];

    if (!this.state.seenToolResultIds.has(taskState.toolUseId)) {
      this.state.seenToolResultIds.add(taskState.toolUseId);
      this.state.pendingAsyncAgentToolIds.delete(taskState.toolUseId);
      chunks.push({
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
      if (this.state.seenToolResultIds.has(progressId)) continue;
      this.state.seenToolResultIds.add(progressId);
      chunks.push({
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

    this.state.taskStateByTaskId.delete(taskId);
    return chunks;
  }

  private parseContentBlockDelta(parsed: Record<string, unknown>): StreamChunk[] {
    const delta = parsed['delta'] as Record<string, unknown> | undefined;
    if (delta?.['type'] === 'text_delta') {
      return [{ type: 'text', text: String(delta['text'] ?? '') }];
    }
    return [];
  }

  private parseContentBlockStart(parsed: Record<string, unknown>): StreamChunk[] {
    const block = parsed['content_block'] as Record<string, unknown> | undefined;
    if (block?.['type'] === 'tool_use') {
      const toolId = String(block['id'] ?? '');
      if (!toolId || this.state.seenToolUseIds.has(toolId)) {
        return [];
      }

      this.state.seenToolUseIds.add(toolId);
      const meta = this.normalizeToolMeta(
        String(block['name'] ?? ''),
        block['input'],
        toolId,
        Date.now(),
      );
      this.state.toolMetaById.set(toolId, meta);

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

  private createToolUseChunk(
    block: Record<string, unknown>,
    observedAt: number,
  ): StreamChunk | null {
    if (block['type'] !== 'tool_use') {
      return null;
    }

    const toolId = String(block['id'] ?? '');
    if (!toolId || this.state.seenToolUseIds.has(toolId)) {
      return null;
    }

    this.state.seenToolUseIds.add(toolId);
    const meta = this.normalizeToolMeta(
      String(block['name'] ?? ''),
      block['input'],
      toolId,
      observedAt,
    );
    this.state.toolMetaById.set(toolId, meta);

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

  private ensureTaskState(taskId: string, toolUseId: string): CliTaskState {
    const existing = this.state.taskStateByTaskId.get(taskId);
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
    this.state.taskStateByTaskId.set(taskId, taskState);
    return taskState;
  }

  /**
   * Extract a usage StreamChunk from a message object's usage field.
   * Shared by parseAssistantEvent (Claude Code format) and parseMessageStart (Anthropic API format).
   * totalContext = input_tokens + cache_creation_input_tokens + cache_read_input_tokens.
   */
  private extractUsageFromMessage(msg: Record<string, unknown> | undefined): StreamChunk | null {
    const usage = msg?.['usage'] as Record<string, unknown> | undefined;
    if (!usage) return null;

    const inputTokens = typeof usage['input_tokens'] === 'number' ? usage['input_tokens'] : 0;
    const cacheCreation = typeof usage['cache_creation_input_tokens'] === 'number'
      ? usage['cache_creation_input_tokens'] : 0;
    const cacheRead = typeof usage['cache_read_input_tokens'] === 'number'
      ? usage['cache_read_input_tokens'] : 0;
    const totalContext = inputTokens + cacheCreation + cacheRead;

    // Context bar only needs the input side — output tokens don't count toward the 200K limit.
    return { type: 'usage', usage: { inputTokens: totalContext, outputTokens: 0 } };
  }

  private parseMessageStart(parsed: Record<string, unknown>): StreamChunk[] {
    // Anthropic API streaming format: message_start carries initial usage in message.usage.
    // Delegates to shared extractUsageFromMessage().
    const msg = parsed['message'] as Record<string, unknown> | undefined;
    const chunk = this.extractUsageFromMessage(msg);
    return chunk ? [chunk] : [];
  }

  private parseMessageDelta(_parsed: Record<string, unknown>): StreamChunk[] {
    // message_delta only carries final output_tokens — irrelevant for context bar.
    // Emitting { inputTokens: 0, outputTokens: N } here would overwrite the good
    // totalContext from message_start, so we skip the usage event entirely.
    return [];
  }

  private mapTaskNotificationStatus(status: string): 'done' | 'error' | 'cancelled' | null {
    if (status === 'completed') return 'done';
    if (status === 'failed' || status === 'error') return 'error';
    if (status === 'cancelled' || status === 'canceled') return 'cancelled';
    return null;
  }
}
