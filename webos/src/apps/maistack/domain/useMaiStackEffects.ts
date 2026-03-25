// useMaiStackEffects: composable factories and pure helpers for MaiStack side-effects.
// Returns cleanup functions compatible with Svelte 5 $effect return.
// No Svelte imports — pure TS, testable in isolation.

import type { EventBus } from '../../../ipc/types';
import { ShellGitAdapter } from '../providers/ShellGitAdapter';
import type { ThemeMode } from './state/useMaiStackState';
import { applySyntaxTheme, type SyntaxThemeId } from './themes/SyntaxThemes';
import type { Message } from './chat/Message';
import type { SessionMeta } from './sessions/SessionManager';
import { SessionManager } from './sessions/SessionManager';
import { toMarkdown, toJSON, triggerDownload } from './export/SessionExporter';
import { formatTokenCount, estimateConversationTokens } from './state/useContextMetrics';
import type { ChatEvent } from './chat/ChatEngine';
import type { ConversationTab } from './tabs/ConversationTab';

/**
 * Fetch the current git branch name from the shell adapter.
 * Returns empty string on failure (non-blocking, best-effort).
 */
export async function fetchGitBranch(rootPath: string): Promise<string> {
  try {
    const gitAdapter = new ShellGitAdapter(rootPath);
    const status = await gitAdapter.status();
    return status.branch;
  } catch {
    return '';
  }
}

/**
 * Subscribe to theme:change events on the bus and propagate to DOM attributes.
 * Returns an unsubscribe cleanup function for use in $effect.
 */
export function subscribeThemeBus(
  bus: EventBus,
  onThemeChange: (mode: ThemeMode) => void,
): () => void {
  return bus.on('theme:change', (ev: { mode: ThemeMode }) => {
    onThemeChange(ev.mode);
    document.documentElement.classList.toggle('dark', ev.mode === 'dark');
    document.documentElement.setAttribute('data-theme', ev.mode);
  });
}

/**
 * Apply the syntax theme CSS vars to the maistack container element.
 * Called from $effect whenever syntaxTheme or maistackEl changes.
 */
export function applyContainerSyntaxTheme(
  el: HTMLElement | null,
  themeId: SyntaxThemeId,
): void {
  if (el) {
    applySyntaxTheme(el, themeId);
  }
}

/**
 * Compute an estimated token speed from elapsed time and message content.
 * Returns null if not enough time has elapsed for a meaningful estimate.
 */
export function computeTokenSpeed(
  messages: Message[],
  chunkTextLength: number,
  streamStartTime: number,
): number | null {
  const elapsed = (Date.now() - streamStartTime) / 1000;
  if (elapsed <= 0.5) return null;
  // Rough estimate: ~4 chars per token
  const totalChars = messages.reduce((sum: number, m) => {
    if (m.role === 'assistant') return sum + m.content.length;
    return sum;
  }, 0) + chunkTextLength;
  return Math.round(Math.round(totalChars / 4) / elapsed);
}

/**
 * Build a compact-notice Message after a /compact command completes.
 */
export function buildCompactNotice(
  tokensBefore: number,
  messages: Message[],
  realTokenCount: number | null,
  activeSessionId: string | null,
): Message {
  const tokensAfter = realTokenCount ?? estimateConversationTokens(messages);
  return {
    id: `compact-${Date.now()}`,
    role: 'assistant',
    content: `Context compacted: ${formatTokenCount(tokensBefore)} -> ${formatTokenCount(tokensAfter)} tokens`,
    timestamp: Date.now(),
    conversationId: activeSessionId ?? '',
    isCompactNotice: true,
    compactMeta: { tokensBefore, tokensAfter },
  };
}

/**
 * Export a session to a file download.
 * Pure async helper — no Svelte state deps. Returns void (errors are swallowed, caller logs).
 */
export async function exportSession(
  sessionId: string,
  format: 'md' | 'json',
  sessions: SessionMeta[],
  activeSessionId: string | null,
  messages: Message[],
  sessionMgr: SessionManager,
): Promise<void> {
  const meta = sessions.find((s) => s.id === sessionId);
  if (!meta) return;

  let msgs: Message[] = [];
  if (sessionId === activeSessionId) {
    msgs = [...messages];
  } else {
    const fullSession = await sessionMgr.loadSession(sessionId);
    if (fullSession) {
      msgs = fullSession.messages;
    }
  }

  const exportableSession = {
    title: meta.title,
    createdAt: meta.createdAt,
    updatedAt: meta.updatedAt,
    providerId: meta.providerId,
    messages: msgs,
  };

  // Sanitize filename: remove special chars
  const safeTitle = meta.title.replace(/[^a-zA-Z0-9\-_]/g, '_');
  const filename =
    format === 'md'
      ? `${safeTitle}_${Date.now()}.md`
      : `${safeTitle}_${Date.now()}.json`;

  if (format === 'md') {
    triggerDownload(toMarkdown(exportableSession), filename, 'text/markdown');
  } else {
    triggerDownload(toJSON(exportableSession), filename, 'application/json');
  }
}

export interface SessionSyncResult {
  sessions: SessionMeta[];
  tabs: ConversationTab[];
}

/**
 * Sync claudeSessionId and permissionMode into sessions + tabs when message:done fires.
 * Pure transformation — mutates tab via markForkComplete (class method), returns new arrays.
 * Called from the engine $effect after EngineEventProcessor updates are applied.
 */
export function syncSessionOnMessageDone(
  event: ChatEvent,
  tab: ConversationTab | undefined,
  tabs: ConversationTab[],
  sessions: SessionMeta[],
  activeSessionId: string,
  permissionMode: string,
): SessionSyncResult {
  if (event.type !== 'message:done' || !event.sessionId) {
    return { sessions, tabs };
  }

  let nextTabs = tabs;
  if (tab && tab.type === 'fork' && tab.forkPending) {
    tab.markForkComplete(event.sessionId);
    nextTabs = [...tabs]; // Signal Svelte that tab metadata changed
  }

  const idx = sessions.findIndex((s) => s.id === activeSessionId);
  if (idx === -1) return { sessions, tabs: nextTabs };

  const needsUpdate =
    !sessions[idx].claudeSessionId ||
    sessions[idx].claudeSessionId !== event.sessionId ||
    sessions[idx].permissionMode !== permissionMode;

  if (!needsUpdate) return { sessions, tabs: nextTabs };

  const nextSessions = sessions.map((s, i) =>
    i === idx ? { ...s, claudeSessionId: event.sessionId, permissionMode } : s,
  );
  if (tab && !tab.forkPending && event.sessionId) {
    tab.claudeSessionId = event.sessionId;
  }
  return { sessions: nextSessions, tabs: nextTabs };
}
