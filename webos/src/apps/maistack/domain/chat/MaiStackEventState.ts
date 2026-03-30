import type { ChatEvent } from './ChatEngine';
import type { Message } from './Message';
import type { SessionMeta } from '../sessions/SessionManager';
import { recoverSessionId } from '../sessions/SessionIdRecovery';
import type { ConversationTab } from '../tabs/ConversationTab';
import {
  buildCompactNotice,
  computeTokenSpeed,
  syncSessionOnMessageDone,
} from '../useMaiStackEffects';

export interface TokenSpeedState {
  streamStartTime: number;
  tokenSpeed: number | null;
  compactPending: boolean;
  realTokenCount: number | null;
}

export interface TokenSpeedResult extends TokenSpeedState {
  extraMessages?: Message[];
  shouldProcessNextQueued: boolean;
}

export function handleTokenSpeedSideEffects(
  event: ChatEvent,
  state: TokenSpeedState,
  messages: Message[],
  tokensBefore: number,
  activeSessionId: string | null,
  tab: ConversationTab | undefined,
): TokenSpeedResult {
  const result: TokenSpeedResult = { ...state, shouldProcessNextQueued: false };

  if (event.type === 'message:error') {
    result.compactPending = false;
  } else if (event.type === 'message:start') {
    result.streamStartTime = Date.now();
    result.tokenSpeed = null;
  } else if (event.type === 'message:chunk' && event.chunk?.type === 'text' && state.streamStartTime > 0) {
    const speed = computeTokenSpeed(messages, event.chunk.text?.length ?? 0, state.streamStartTime);
    if (speed !== null) result.tokenSpeed = speed;
  } else if (event.type === 'message:done') {
    result.tokenSpeed = null;
    if (state.compactPending) {
      result.compactPending = false;
      result.extraMessages = [
        buildCompactNotice(tokensBefore, messages, state.realTokenCount ?? 0, activeSessionId ?? null),
      ];
    }
    result.shouldProcessNextQueued = true;
  } else if (event.type === 'message:usage' && event.usage) {
    result.realTokenCount = event.usage.inputTokens + event.usage.outputTokens;
    if (tab) {
      tab.state.realTokenCount = result.realTokenCount;
    }
  }

  return result;
}

export interface SessionSyncResult {
  sessions: SessionMeta[];
  tabs: ConversationTab[];
  chatError: string | null;
}

export function handleSessionSync(
  event: ChatEvent,
  tab: ConversationTab | undefined,
  tabs: ConversationTab[],
  sessions: SessionMeta[],
  activeSessionId: string | null,
  permissionMode: string,
): SessionSyncResult | null {
  if (event.type !== 'message:done') return null;

  if (event.sessionId && activeSessionId) {
    const synced = syncSessionOnMessageDone(event, tab, tabs, sessions, activeSessionId, permissionMode);
    return { sessions: synced.sessions, tabs: synced.tabs, chatError: null };
  }

  if (!event.sessionId && activeSessionId) {
    const recoveredId = recoverSessionId({
      tabClaudeSessionId: tab?.claudeSessionId ?? undefined,
      sessionMeta: sessions.find((session) => session.id === activeSessionId),
    });
    if (recoveredId) {
      const recoveredEvent = { ...event, sessionId: recoveredId };
      const synced = syncSessionOnMessageDone(
        recoveredEvent,
        tab,
        tabs,
        sessions,
        activeSessionId,
        permissionMode,
      );
      console.debug(
        '[MaiStack] P0-2: recovered claudeSessionId from fallback:',
        recoveredId,
        'convId:',
        event.conversationId,
      );
      return { sessions: synced.sessions, tabs: synced.tabs, chatError: null };
    }
    console.warn(
      '[MaiStack] P0-2: could not recover claudeSessionId — next send will start fresh. convId:',
      event.conversationId,
    );
    return {
      sessions,
      tabs,
      chatError:
        'Session context lost — the next message may start a fresh conversation. Please check server status.',
    };
  }

  return null;
}
