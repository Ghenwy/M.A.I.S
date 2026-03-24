// PORT-001: ProviderAdapter - hexagonal port for AI provider adapters.
// Pure domain interface - no infrastructure imports.

import type { ToolKind, ToolStatus } from '../chat/Message';

export interface SendOptions {
  model?: string;
  systemPrompt?: string;
  temperature?: number;
  resumeId?: string;            // Claude CLI --resume <session-id>
  forkSession?: boolean;        // Claude CLI --fork-session: new session ID on resume (tab-fork feature)
  permissionMode?: string;      // Claude CLI permission mode (bypass|acceptEdits|plan|default)
  appendSystemPrompt?: string;  // Claude CLI --append-system-prompt: injected once for plan mode transitions
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export type StreamChunk =
  | { type: 'text'; text: string }
  | {
      type: 'tool_use';
      toolId: string;
      toolName: string;
      toolKind: ToolKind;
      toolDisplayName: string;
      toolSummary?: string;
      toolInput?: unknown;
      groupKey: string;
      startedAt: number;
      dispatchedAt?: number;
    }
  | {
      type: 'tool_result';
      toolId: string;
      toolName?: string;
      toolKind?: ToolKind;
      toolDisplayName?: string;
      toolSummary?: string;
      toolResult: unknown;
      groupKey?: string;
      completedAt: number;
      toolStatus: ToolStatus;
    }
  | { type: 'error'; error: string }
  | { type: 'done'; sessionId?: string }
  | { type: 'heartbeat' }
  | {
      type: 'usage';
      usage: { inputTokens: number; outputTokens: number };
    };

export interface HealthStatus {
  ok: boolean;
  latencyMs?: number;
  error?: string;
}

export interface ProviderAdapter {
  readonly id: string;
  readonly name: string;
  send(message: string, conversationId: string, opts?: SendOptions): AsyncIterable<StreamChunk>;
  healthCheck(): Promise<HealthStatus>;
  cancel(conversationId: string): void;
}
