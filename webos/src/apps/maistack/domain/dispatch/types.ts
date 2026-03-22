// Domain types for agent dispatch UI
// Pure types - no framework or infrastructure imports

import type { ToolUse } from '../chat/Message';

/**
 * UI tone for visual feedback
 */
export type UITone = 'done' | 'error' | 'running';

/**
 * Agent state for UI rendering
 */
export interface AgentState {
  tool: ToolUse;
  tone: UITone;
  name: string;
  summary: string;
  elapsed: string;
  progressWidth: number;
}

/**
 * Dispatch summary for header display
 */
export interface DispatchSummary {
  kicker: string;
  title: string;
  duration: string;
  tone: UITone;
}
