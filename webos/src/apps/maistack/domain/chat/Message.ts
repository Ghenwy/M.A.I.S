// Domain types for chat messages.
// Pure types - no framework or infrastructure imports.

export type Role = 'user' | 'assistant' | 'system';
export type ToolKind = 'agent' | 'tool' | 'skill';
export type ToolStatus = 'running' | 'done' | 'error' | 'cancelled';

export interface ToolGroup {
  groupKey: string;
  displayName: string;
  count: number;
  runningCount: number;
  doneCount: number;
  errorCount: number;
  cancelledCount: number;
  status: ToolStatus;
  toolIds: string[];
  toolKind?: ToolKind;
}

export interface ToolUse {
  id: string;
  name: string;
  rawName?: string;
  displayName?: string;
  kind?: ToolKind;
  status?: ToolStatus;
  input: unknown;
  result?: unknown;
  startedAt?: number;
  completedAt?: number;
  groupKey?: string;
  dispatchId?: string;
  summary?: string;
}

export interface TextRenderBlock {
  type: 'text';
  id: string;
  content: string;
}

export interface DispatchRenderBlock {
  type: 'dispatch';
  dispatchId: string;
  status: ToolStatus;
  startedAt: number;
  completedAt?: number;
  collapsed: boolean;
  agents: ToolUse[];
  toolGroups: ToolGroup[];
}

export type MessageRenderBlock = TextRenderBlock | DispatchRenderBlock;

export interface CompactMeta {
  tokensBefore: number;
  tokensAfter: number;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  conversationId: string;
  toolUses?: ToolUse[];
  renderBlocks?: MessageRenderBlock[];
  isCompactNotice?: boolean;
  compactMeta?: CompactMeta;
}
