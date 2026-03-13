// Domain types for chat messages.
// Pure types - no framework or infrastructure imports.

export type Role = 'user' | 'assistant' | 'system';

export interface ToolUse {
  id: string;
  name: string;
  input: unknown;
  result?: unknown;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  conversationId: string;
  toolUses?: ToolUse[];
}
