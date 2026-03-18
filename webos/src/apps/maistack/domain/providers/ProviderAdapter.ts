// PORT-001: ProviderAdapter - hexagonal port for AI provider adapters.
// Pure domain interface - no infrastructure imports.

import type { ToolKind, ToolStatus } from '../chat/Message';

export interface SendOptions {
  model?: string;
  systemPrompt?: string;
  temperature?: number;
  resumeId?: string;        // Claude CLI --resume <session-id>
  permissionMode?: string;  // Claude CLI permission mode (bypass|plan|ask|deny)
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface StreamChunk {
  type: 'text' | 'tool_use' | 'tool_result' | 'error' | 'done' | 'heartbeat' | 'usage';
  usage?: { inputTokens: number; outputTokens: number };
  text?: string;
  toolName?: string;
  toolKind?: ToolKind;
  toolDisplayName?: string;
  toolSummary?: string;
  toolInput?: unknown;
  toolId?: string;       // id to match tool_use with tool_result
  toolResult?: unknown;  // payload for tool_result type
  groupKey?: string;
  dispatchId?: string;
  toolStatus?: ToolStatus;
  startedAt?: number;
  completedAt?: number;
  dispatchedAt?: number; // Unix ms: when send() was called — propagates real elapsed time
  error?: string;
  sessionId?: string;  // Only for type: 'done' -- Claude CLI session ID
}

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
