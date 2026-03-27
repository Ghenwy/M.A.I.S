// ChatEngine: pure domain service for chat operations.
// No framework deps, no I/O. ProviderAdapter injected via constructor.

import type { ProviderAdapter, SendOptions, StreamChunk } from '../providers/ProviderAdapter';
import type {
  DispatchRenderBlock,
  Message,
  MessageRenderBlock,
  ToolGroup,
  ToolKind,
  ToolStatus,
  ToolUse,
} from './Message';
import { randomUUID } from '../../utils/uuid';
import {
  inferToolKind,
  deriveToolDisplayName,
  deriveToolSummary,
  normalizeGroupKey,
} from '../shared/ToolMetaNormalizer';

export type ChatEventType =
  | 'message:start'
  | 'message:update'
  | 'message:chunk'
  | 'message:done'
  | 'message:error'
  | 'message:usage'
  | 'history:clear';

export interface ChatEvent {
  type: ChatEventType;
  message?: Message;
  chunk?: StreamChunk;
  conversationId?: string;
  error?: string;
  sessionId?: string;  // Claude CLI session ID, present on message:done
  metrics?: { tokensSoFar: number; tokensPerSecond: number };  // Token metrics during streaming
  usage?: { inputTokens: number; outputTokens: number };  // Real token counts from CLI stream
}

export type ChatEventCallback = (event: ChatEvent) => void;

interface StreamingMetrics {
  startTime: number;
  lastChunkTime: number;
  totalTokens: number;
  speeds: number[];  // últimas 5 muestras
}

const TERMINAL_TOOL_STATUSES: ToolStatus[] = ['done', 'error', 'cancelled'];

export class ChatEngine {
  private history: Map<string, Message[]> = new Map();
  private listeners: ChatEventCallback[] = [];
  private cancelledConversationIds: Set<string> = new Set();

  constructor(private provider: ProviderAdapter) {}

  // Register a provider as active for a given conversation.
  setProvider(provider: ProviderAdapter): void {
    this.provider = provider;
  }

  replaceHistory(conversationId: string, messages: readonly Message[]): void {
    this.history.set(conversationId, this.cloneMessages(messages));
  }

  // Subscribe to chat events (streaming chunks, errors, completion).
  onEvent(cb: ChatEventCallback): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }

  private emit(event: ChatEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  async sendMessage(
    content: string,
    conversationId: string,
    opts?: SendOptions,
  ): Promise<Message> {
    const userMessage: Message = {
      id: randomUUID(),
      role: 'user',
      content,
      timestamp: Date.now(),
      conversationId,
    };

    const history = this.cloneMessages(this.history.get(conversationId) ?? []);
    history.push(userMessage);
    this.history.set(conversationId, history);

    const historyForProvider = history
      .slice(0, -1)
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));
    const mergedOpts: SendOptions = { ...opts, history: historyForProvider };

    const assistantMessage: Message = {
      id: randomUUID(),
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      conversationId,
      toolUses: [],
      renderBlocks: [],
    };

    this.emit({ type: 'message:start', message: this.cloneMessage(assistantMessage), conversationId });

    // Initialize token metrics tracking
    const metrics: StreamingMetrics = {
      startTime: Date.now(),
      lastChunkTime: Date.now(),
      totalTokens: 0,
      speeds: []
    };

    let doneSessionId: string | undefined;

    try {
      for await (const chunk of this.provider.send(content, conversationId, mergedOpts)) {
        const result = await this.processStreamChunk(chunk, assistantMessage, conversationId, metrics);
        if (result === 'done' && chunk.type === 'done') {
          doneSessionId = chunk.sessionId;
          break;
        }
      }
    } catch (err: unknown) {
      const cancelled = this.cancelledConversationIds.has(conversationId);
      this.finalizeRunningTools(assistantMessage, cancelled ? 'cancelled' : 'error');
      this.ensureFallbackContent(assistantMessage);
      this.emitUpdate(assistantMessage, conversationId);

      const errorMsg = err instanceof Error ? err.message : String(err);
      this.emit({ type: 'message:error', error: errorMsg, conversationId });

      this.cancelledConversationIds.delete(conversationId);
      throw err;
    }

    if (this.cancelledConversationIds.has(conversationId)) {
      this.finalizeRunningTools(assistantMessage, 'cancelled');
    } else {
      this.finalizeRunningTools(assistantMessage, 'error');
    }
    this.ensureFallbackContent(assistantMessage);

    history.push(this.cloneMessage(assistantMessage));
    this.history.set(conversationId, history);

    this.emitUpdate(assistantMessage, conversationId);
    this.emit({
      type: 'message:done',
      message: this.cloneMessage(assistantMessage),
      conversationId,
      sessionId: doneSessionId,
    });

    this.cancelledConversationIds.delete(conversationId);
    return this.cloneMessage(assistantMessage);
  }

  private async processStreamChunk(
    chunk: StreamChunk,
    assistantMessage: Message,
    conversationId: string,
    metrics: StreamingMetrics,
  ): Promise<'done' | 'continue'> {
    if (chunk.type === 'heartbeat') {
      this.emit({ type: 'message:chunk', chunk, conversationId });
      return 'continue';
    }

    if (chunk.type === 'usage') {
      this.handleUsageChunk(chunk, conversationId);
      return 'continue';
    }

    if (chunk.type === 'text' && chunk.text !== undefined) {
      this.handleTextChunk(chunk, assistantMessage, conversationId, metrics);
      return 'continue';
    }

    if (chunk.type === 'tool_use' || chunk.type === 'tool_result') {
      await this.handleToolChunk(chunk, assistantMessage, conversationId);
      return 'continue';
    }

    if (chunk.type === 'error') {
      this.handleErrorChunk(chunk);
      return 'continue';
    }

    if (chunk.type === 'done') {
      return 'done';
    }

    return 'continue';
  }

  private handleTextChunk(
    chunk: StreamChunk,
    assistantMessage: Message,
    conversationId: string,
    metrics: StreamingMetrics,
  ): void {
    if (chunk.type === 'text') {
      this.appendTextChunk(assistantMessage, chunk.text);
      this.updateTokenMetrics(chunk.text, metrics);
      this.emitTextChunkEvent(chunk, conversationId, metrics);
      this.emitUpdate(assistantMessage, conversationId);
    }
  }

  private handleUsageChunk(chunk: StreamChunk, conversationId: string): void {
    if (chunk.type === 'usage') {
      this.emit({ type: 'message:usage', chunk, conversationId, usage: chunk.usage });
    }
  }

  private async handleToolChunk(
    chunk: StreamChunk,
    assistantMessage: Message,
    conversationId: string,
  ): Promise<void> {
    this.upsertTool(assistantMessage, chunk);
    this.emit({ type: 'message:chunk', chunk, conversationId });
    this.emitUpdate(assistantMessage, conversationId);
    if (chunk.type === 'tool_use') {
      await this.waitForPaint();
    }
  }

  private handleErrorChunk(chunk: StreamChunk): void {
    if (chunk.type === 'error') {
      throw new Error(chunk.error);
    }
  }

  private updateTokenMetrics(text: string, metrics: StreamingMetrics): void {
    const now = Date.now();
    const chunkTokens = this.estimateTokens(text);
    metrics.totalTokens += chunkTokens;

    const elapsed = (now - metrics.lastChunkTime) / 1000;
    if (elapsed > 0.1) {
      const instantSpeed = chunkTokens / elapsed;
      metrics.speeds.push(instantSpeed);
      if (metrics.speeds.length > 5) {
        metrics.speeds.shift();
      }
      metrics.lastChunkTime = now;
    }
  }

  private emitTextChunkEvent(
    chunk: StreamChunk,
    conversationId: string,
    metrics: StreamingMetrics,
  ): void {
    const avgSpeed = this.calculateSpeedFromMetrics(metrics);
    this.emit({
      type: 'message:chunk',
      chunk,
      conversationId,
      metrics: {
        tokensSoFar: metrics.totalTokens,
        tokensPerSecond: avgSpeed
      }
    });
  }

  private calculateSpeedFromMetrics(metrics: StreamingMetrics): number {
    if (metrics.speeds.length === 0) return 0;
    const sum = metrics.speeds.reduce((a, b) => a + b, 0);
    return Math.round(sum / metrics.speeds.length);
  }

  cancelMessage(conversationId: string): void {
    this.cancelledConversationIds.add(conversationId);
    this.provider.cancel(conversationId);
  }

  getHistory(conversationId: string): readonly Message[] {
    return this.history.get(conversationId) ?? [];
  }

  clearHistory(conversationId: string): void {
    this.history.delete(conversationId);
    this.cancelledConversationIds.delete(conversationId);
    this.emit({ type: 'history:clear', conversationId });
  }

  private emitUpdate(message: Message, conversationId: string): void {
    this.emit({ type: 'message:update', message: this.cloneMessage(message), conversationId });
  }

  private appendTextChunk(message: Message, text: string): void {
    if (!text) return;

    message.content += text;
    const renderBlocks = this.ensureRenderBlocks(message);
    const lastBlock = renderBlocks[renderBlocks.length - 1];

    if (lastBlock?.type === 'text') {
      lastBlock.content += text;
    } else {
      renderBlocks.push({
        type: 'text',
        id: randomUUID(),
        content: text,
      });
    }
  }

  private resolveToolFields(
    chunk: StreamChunk & { type: 'tool_use' | 'tool_result' },
    existing: ToolUse | undefined,
  ): {
    input: unknown;
    rawName: string;
    kind: ToolKind;
    displayName: string;
    groupKey: string;
    summary: string | undefined;
    chunkStartedAt: number | undefined;
  } {
    if (chunk.type === 'tool_use') {
      const input = chunk.toolInput ?? existing?.input ?? {};
      const rawName = chunk.toolName;
      const kind = chunk.toolKind;
      const displayName = chunk.toolDisplayName;
      const groupKey = chunk.groupKey;
      const summary = chunk.toolSummary ?? existing?.summary ?? deriveToolSummary(input);
      const chunkStartedAt = chunk.startedAt ?? chunk.dispatchedAt;
      return { input, rawName, kind, displayName, groupKey, summary, chunkStartedAt };
    }

    const input = existing?.input ?? {};
    const rawName = chunk.toolName ?? existing?.rawName ?? existing?.name ?? 'tool';
    const kind = chunk.toolKind ?? existing?.kind ?? inferToolKind(rawName, input);
    const displayName = chunk.toolDisplayName ?? existing?.displayName ?? deriveToolDisplayName(kind, rawName, input, chunk.toolId);
    const groupKey = chunk.groupKey ?? existing?.groupKey ?? normalizeGroupKey(rawName);
    const summary = chunk.toolSummary ?? existing?.summary ?? deriveToolSummary(input);
    const chunkStartedAt = undefined;
    return { input, rawName, kind, displayName, groupKey, summary, chunkStartedAt };
  }

  private resolveStartedAt(
    existing: ToolUse | undefined,
    chunkStartedAt: number | undefined,
    chunk: StreamChunk & { type: 'tool_use' | 'tool_result' },
  ): number {
    if (existing?.startedAt !== undefined && chunkStartedAt !== undefined) {
      return Math.min(existing.startedAt, chunkStartedAt);
    }
    if (existing?.startedAt !== undefined) {
      return existing.startedAt;
    }
    if (chunkStartedAt !== undefined) {
      return chunkStartedAt;
    }
    const fallbackFromResult = chunk.type === 'tool_result' ? chunk.completedAt : undefined;
    return fallbackFromResult ?? Date.now();
  }

  private upsertTool(message: Message, chunk: StreamChunk): void {
    if (chunk.type !== 'tool_use' && chunk.type !== 'tool_result') return;

    const toolId = chunk.toolId;
    const tools = message.toolUses ?? [];
    const existing = tools.find((tool) => tool.id === toolId);
    const typedChunk = chunk as StreamChunk & { type: 'tool_use' | 'tool_result' };

    const fields = this.resolveToolFields(typedChunk, existing);
    const startedAt = this.resolveStartedAt(existing, fields.chunkStartedAt, typedChunk);
    const nextStatus = this.resolveToolStatus(existing, chunk);
    const completedAt = chunk.type === 'tool_result' ? chunk.completedAt : existing?.completedAt;

    const baseTool: ToolUse = {
      id: toolId,
      name: fields.rawName,
      rawName: fields.rawName,
      displayName: fields.displayName,
      kind: fields.kind,
      status: nextStatus,
      input: fields.input,
      result: chunk.type === 'tool_result' ? chunk.toolResult : existing?.result,
      startedAt,
      completedAt,
      groupKey: fields.groupKey,
      dispatchId: existing?.dispatchId,
      summary: fields.summary,
    };

    if (!baseTool.dispatchId) {
      baseTool.dispatchId = this.resolveDispatchId(message, baseTool);
    } else {
      this.ensureDispatchBlock(message, baseTool.dispatchId, baseTool.startedAt ?? Date.now());
    }

    if (existing) {
      Object.assign(existing, baseTool);
    } else {
      tools.push(baseTool);
      message.toolUses = tools;
    }

    this.syncDispatchBlocks(message);
  }

  private resolveDispatchId(message: Message, tool: ToolUse): string {
    const renderBlocks = this.ensureRenderBlocks(message);
    const openDispatch = [...renderBlocks]
      .reverse()
      .find((block): block is DispatchRenderBlock => block.type === 'dispatch' && block.status === 'running');

    if (openDispatch) {
      return openDispatch.dispatchId;
    }

    // For non-agent tools: merge into the most recent tool-only dispatch
    // when no text block has been interleaved since the last tool call.
    // This groups consecutive Read/Grep/Bash calls into one visual block
    // instead of creating a separate dispatch per sequential tool call.
    if ((tool.kind ?? 'tool') !== 'agent') {
      const lastBlock = renderBlocks[renderBlocks.length - 1];
      if (lastBlock?.type === 'dispatch' && lastBlock.agents.length === 0) {
        return lastBlock.dispatchId;
      }
    }

    const dispatchId = randomUUID();
    this.ensureDispatchBlock(message, dispatchId, tool.startedAt ?? Date.now());
    return dispatchId;
  }

  private ensureDispatchBlock(message: Message, dispatchId: string, startedAt: number): DispatchRenderBlock {
    const renderBlocks = this.ensureRenderBlocks(message);
    const existing = renderBlocks.find(
      (block): block is DispatchRenderBlock => block.type === 'dispatch' && block.dispatchId === dispatchId,
    );
    if (existing) return existing;

    const block: DispatchRenderBlock = {
      type: 'dispatch',
      dispatchId,
      status: 'running',
      startedAt,
      collapsed: false,
      agents: [],
      toolGroups: [],
    };
    renderBlocks.push(block);
    return block;
  }

  private syncDispatchBlocks(message: Message): void {
    const renderBlocks = this.ensureRenderBlocks(message);
    const tools = message.toolUses ?? [];

    for (const block of renderBlocks) {
      if (block.type !== 'dispatch') continue;

      const blockTools = tools.filter((tool) => tool.dispatchId === block.dispatchId);
      if (blockTools.length === 0) continue;

      const agents = blockTools.filter((tool) => (tool.kind ?? 'tool') === 'agent');
      const nonAgentTools = blockTools.filter((tool) => (tool.kind ?? 'tool') !== 'agent');
      const startedAt = Math.min(...blockTools.map((tool) => tool.startedAt ?? block.startedAt));
      const completedAt = this.resolveCompletedAt(agents.length > 0 ? agents : blockTools);
      const dispatchStatus = this.deriveDispatchStatus(agents.length > 0 ? agents : blockTools);

      block.startedAt = startedAt;
      block.completedAt = completedAt;
      block.status = dispatchStatus;
      block.collapsed = agents.length > 0 && dispatchStatus !== 'running';
      block.agents = agents.map((tool) => ({ ...tool }));
      block.toolGroups = this.buildToolGroups(nonAgentTools);
    }
  }

  private buildToolGroups(tools: ToolUse[]): ToolGroup[] {
    const groups = new Map<string, ToolGroup>();

    for (const tool of tools) {
      const key = tool.groupKey ?? normalizeGroupKey(tool.rawName ?? tool.name);
      const existing = groups.get(key);
      const status = tool.status ?? 'running';
      const displayName = tool.displayName ?? tool.rawName ?? tool.name;

      if (!existing) {
        groups.set(key, {
          groupKey: key,
          displayName,
          count: 1,
          runningCount: status === 'running' ? 1 : 0,
          doneCount: status === 'done' ? 1 : 0,
          errorCount: status === 'error' ? 1 : 0,
          cancelledCount: status === 'cancelled' ? 1 : 0,
          status,
          toolIds: [tool.id],
          toolKind: tool.kind,
        });
        continue;
      }

      existing.count += 1;
      existing.runningCount += status === 'running' ? 1 : 0;
      existing.doneCount += status === 'done' ? 1 : 0;
      existing.errorCount += status === 'error' ? 1 : 0;
      existing.cancelledCount += status === 'cancelled' ? 1 : 0;
      existing.toolIds.push(tool.id);
      existing.status = this.deriveGroupStatus(existing);
    }

    return Array.from(groups.values());
  }

  private deriveGroupStatus(group: ToolGroup): ToolStatus {
    if (group.runningCount > 0) return 'running';
    if (group.errorCount > 0) return 'error';
    if (group.cancelledCount > 0) return 'cancelled';
    return 'done';
  }

  private deriveDispatchStatus(tools: ToolUse[]): ToolStatus {
    if (tools.some((tool) => !this.isTerminalStatus(tool.status))) {
      return 'running';
    }
    if (tools.some((tool) => tool.status === 'error')) {
      return 'error';
    }
    if (tools.some((tool) => tool.status === 'cancelled')) {
      return 'cancelled';
    }
    return 'done';
  }

  private finalizeRunningTools(message: Message, status: ToolStatus): void {
    const now = Date.now();
    const tools = message.toolUses ?? [];
    let changed = false;

    for (const tool of tools) {
      if (this.isTerminalStatus(tool.status)) continue;
      tool.status = status;
      tool.completedAt = now;
      changed = true;
    }

    if (changed) {
      this.syncDispatchBlocks(message);
    }
  }

  private ensureFallbackContent(message: Message): void {
    if (message.content.trim().length > 0) return;

    const agents = (message.toolUses ?? []).filter((tool) => (tool.kind ?? 'tool') === 'agent');
    if (agents.length > 0) {
      message.content = `[${agents.map((tool) => tool.displayName ?? tool.name).join(', ')}]`;
      return;
    }

    const tools = (message.toolUses ?? []).filter((tool) => (tool.kind ?? 'tool') !== 'agent');
    if (tools.length > 0) {
      message.content = `[${tools.map((tool) => tool.displayName ?? tool.name).join(', ')}]`;
    }
  }

  private resolveCompletedAt(tools: ToolUse[]): number | undefined {
    if (tools.length === 0 || tools.some((tool) => !this.isTerminalStatus(tool.status))) {
      return undefined;
    }
    return Math.max(...tools.map((tool) => tool.completedAt ?? tool.startedAt ?? Date.now()));
  }

  private resolveToolStatus(existing: ToolUse | undefined, chunk: StreamChunk): ToolStatus {
    if (chunk.type === 'tool_result') {
      return chunk.toolStatus;
    }

    const existingStatus = existing?.status;
    if (existingStatus && this.isTerminalStatus(existingStatus)) {
      return existingStatus;
    }

    return 'running';
  }

  private isTerminalStatus(status: ToolStatus | undefined): boolean {
    return status !== undefined && TERMINAL_TOOL_STATUSES.includes(status);
  }

  private ensureRenderBlocks(message: Message): MessageRenderBlock[] {
    if (!message.renderBlocks) {
      message.renderBlocks = [];
    }
    return message.renderBlocks;
  }

  private estimateTokens(text: string): number {
    // Aproximación: 4 caracteres = 1 token
    return Math.ceil(text.length / 4);
  }

  private cloneMessages(messages: readonly Message[]): Message[] {
    return messages.map((message) => this.cloneMessage(message));
  }

  private cloneMessage(message: Message): Message {
    if (typeof structuredClone === 'function') {
      return structuredClone(message);
    }
    return JSON.parse(JSON.stringify(message)) as Message;
  }

  private async waitForPaint(): Promise<void> {
    if (typeof requestAnimationFrame === 'function') {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });
      return;
    }
    await Promise.resolve();
  }
}
