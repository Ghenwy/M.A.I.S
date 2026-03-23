// CliBackgroundWatcher: Domain service for polling background session logs.
// Pure TypeScript — NO Svelte imports, NO $state, NO I/O.
// Hexagonal architecture: domain layer — isolated, testable, framework-agnostic.

import type { StreamChunk } from '../providers/ProviderAdapter';
import type { CliStreamState } from './CliStreamParser';
import { normalizeToolMeta } from '../shared/ToolMetaNormalizer';

export interface SessionLogRecord {
  type: string;
  subtype?: string;
  uuid?: string;
  requestId?: string;
  sessionId?: string;   // Claude CLI session ID (camelCase in JSONL)
  timestamp?: string;
  message?: {
    content?: unknown;
    usage?: {
      input_tokens?: number;
      cache_creation_input_tokens?: number;
      cache_read_input_tokens?: number;
      output_tokens?: number;
    };
  };
  content?: unknown;
  task_id?: string;
  tool_use_id?: string;
  status?: string;
  summary?: unknown;
  output_file?: unknown;
}

export class CliBackgroundWatcher {
  private readonly state: CliStreamState;
  private readonly watchStartedAt: number;
  private readonly postCompletionTimeoutMs: number;
  private allTasksCompletedAt: number | undefined;
  private receivedBackgroundAssistantText = false;
  private timedOut = false;

  constructor(
    state: CliStreamState,
    watchStartedAt: number,
    opts?: { postCompletionTimeoutMs?: number },
  ) {
    this.state = state;
    this.watchStartedAt = watchStartedAt;
    this.postCompletionTimeoutMs = opts?.postCompletionTimeoutMs ?? 120_000;
  }

  shouldContinue(): boolean {
    if (this.state.pendingAsyncAgentToolIds.size === 0) {
      // All async agents completed. Stop immediately if we already
      // received the final assistant text from the background log.
      if (this.receivedBackgroundAssistantText) {
        return false;
      }
      this.allTasksCompletedAt ??= Date.now();
      const elapsed = Date.now() - this.allTasksCompletedAt;
      if (elapsed >= this.postCompletionTimeoutMs) {
        console.debug('[CliBackgroundWatcher] post-completion timeout after', elapsed, 'ms — stopping poll');
        this.timedOut = true;
        return false;
      }
      return true;
    }
    this.allTasksCompletedAt = undefined;
    return true;
  }

  didTimeout(): boolean {
    return this.timedOut;
  }

  parseSessionLogRecords(records: SessionLogRecord[]): StreamChunk[] {
    const chunks: StreamChunk[] = [];

    for (const record of records) {
      const recordChunks = this.parseSessionLogRecord(record);
      for (const chunk of recordChunks) {
        chunks.push(chunk);
      }
    }

    return chunks;
  }

  hasPendingAsyncAgents(): boolean {
    return this.state.pendingAsyncAgentToolIds.size > 0;
  }

  private parseSessionLogRecord(parsed: SessionLogRecord): StreamChunk[] {
    // Guard: validate input record exists and has required type field
    if (!parsed || typeof parsed.type !== 'string') {
      return [];
    }

    const recordKey = this.buildSessionLogRecordKey(parsed);
    if (this.state.seenSessionLogRecordKeys.has(recordKey)) {
      return [];
    }

    const observedAt = this.recordTimestampMs(parsed) ?? Date.now();
    const chunks: StreamChunk[] = [];
    const type = parsed.type;

    if (type === 'assistant') {
      chunks.push(...this.parseAssistantRecord(parsed, observedAt));
    }

    if (
      observedAt > this.watchStartedAt &&
      this.extractTagContent(parsed, 'task-notification')?.includes('<task-notification>')
    ) {
      const rawContent = this.extractTagContent(parsed, 'task-notification') ?? '';
      chunks.push(...this.createTaskNotificationChunks(rawContent, observedAt));
    }

    this.state.seenSessionLogRecordKeys.add(recordKey);
    return chunks;
  }

  private parseAssistantRecord(parsed: SessionLogRecord, observedAt: number): StreamChunk[] {
    const chunks: StreamChunk[] = [];
    const content = parsed.message?.content;

    if (Array.isArray(content) && observedAt > this.watchStartedAt) {
      for (const block of content) {
        if (!block || typeof block !== 'object') continue;
        const toolChunk = this.createToolUseChunk(block as Record<string, unknown>, observedAt);
        if (toolChunk) {
          chunks.push(toolChunk);
        }
      }

      const text = content
        .filter((block) => block && typeof block === 'object' && (block as Record<string, unknown>)['type'] === 'text')
        .map((block) => String((block as Record<string, unknown>)['text'] ?? ''))
        .join('');

      if (text) {
        this.state.lastAssistantText += text;
        this.receivedBackgroundAssistantText = true;
        chunks.push({ type: 'text', text });
      }
    } else if (typeof content === 'string' && observedAt > this.watchStartedAt && content) {
      this.state.lastAssistantText += content;
      this.receivedBackgroundAssistantText = true;
      chunks.push({ type: 'text', text: content });
    }

    return chunks;
  }

  private createTaskNotificationChunks(rawContent: string, completedAt: number): StreamChunk[] {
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

    const taskState = taskId ? this.state.taskStateByTaskId.get(taskId) : undefined;
    const meta = this.state.toolMetaById.get(toolUseId);
    const chunks: StreamChunk[] = [];

    if (!this.state.seenToolResultIds.has(toolUseId)) {
      this.state.seenToolResultIds.add(toolUseId);
      this.state.pendingAsyncAgentToolIds.delete(toolUseId);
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
          summary,
        },
      });
    }

    if (taskId) {
      this.state.taskStateByTaskId.delete(taskId);
    }

    return chunks;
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
    const meta = normalizeToolMeta(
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

  private buildSessionLogRecordKey(parsed: SessionLogRecord): string {
    if (typeof parsed.uuid === 'string' && parsed.uuid.trim().length > 0) {
      return parsed.uuid;
    }
    if (typeof parsed.requestId === 'string' && parsed.requestId.trim().length > 0) {
      return `${parsed.type ?? 'record'}:${parsed.requestId}`;
    }
    return JSON.stringify(parsed);
  }

  private recordTimestampMs(parsed: SessionLogRecord): number | undefined {
    const raw = parsed.timestamp;
    if (typeof raw !== 'string') return undefined;
    const timestamp = Date.parse(raw);
    return Number.isNaN(timestamp) ? undefined : timestamp;
  }

  private extractTag(content: string, tag: string): string | undefined {
    const match = content.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
    return match?.[1]?.trim() || undefined;
  }

  private extractTagContent(parsed: SessionLogRecord, tag: string): string | undefined {
    const content =
      parsed.type === 'queue-operation'
        ? parsed.content
        : parsed.message?.content;

    if (typeof content === 'string' && content.includes(`<${tag}>`)) {
      return content;
    }
    return undefined;
  }

  private mapTaskNotificationStatus(status: string): 'done' | 'error' | 'cancelled' | null {
    if (status === 'completed') return 'done';
    if (status === 'failed' || status === 'error') return 'error';
    if (status === 'cancelled' || status === 'canceled') return 'cancelled';
    return null;
  }
}
