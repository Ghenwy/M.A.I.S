// PORT-001: ProviderAdapter - hexagonal port for AI provider adapters.
// Pure domain interface - no infrastructure imports.

export interface SendOptions {
  model?: string;
  systemPrompt?: string;
  temperature?: number;
  resumeId?: string;  // Claude CLI --resume <session-id>
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface StreamChunk {
  type: 'text' | 'tool_use' | 'tool_result' | 'error' | 'done';
  text?: string;
  toolName?: string;
  toolInput?: unknown;
  toolId?: string;       // id to match tool_use with tool_result
  toolResult?: unknown;  // payload for tool_result type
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
