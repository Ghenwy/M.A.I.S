// SessionIdRecovery: multi-source fallback for missing Claude CLI session ID.
// Pure TypeScript — no framework deps (hexagonal domain layer).
//
// Recovery chain:
//   1. tab.claudeSessionId (in-memory, most current)
//   2. sessionMeta.claudeSessionId (disk-persisted, current session)
//   3. null (no recovery possible)

import type { SessionMeta } from './SessionManager';

export interface SessionIdRecoveryContext {
  /** In-memory sessionId from the active ConversationTab */
  tabClaudeSessionId: string | null | undefined;
  /** Disk-persisted metadata for the active session */
  sessionMeta: SessionMeta | undefined;
}

/**
 * Attempts to recover a Claude CLI sessionId from fallback sources.
 * Returns the recovered ID or null if no recovery is possible.
 */
export function recoverSessionId(ctx: SessionIdRecoveryContext): string | null {
  // Priority 1: in-memory tab value (most current, set after last successful send)
  if (ctx.tabClaudeSessionId) {
    return ctx.tabClaudeSessionId;
  }

  // Priority 2: disk-persisted meta (survives page reload)
  if (ctx.sessionMeta?.claudeSessionId) {
    return ctx.sessionMeta.claudeSessionId;
  }

  return null;
}
