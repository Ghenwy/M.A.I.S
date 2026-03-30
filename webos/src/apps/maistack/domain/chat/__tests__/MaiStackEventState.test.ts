import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { ChatEvent } from '../ChatEngine';
import type { Message } from '../Message';
import { handleSessionSync, handleTokenSpeedSideEffects } from '../MaiStackEventState';
import { ConversationTab } from '../../tabs/ConversationTab';
import type { ChatEngine } from '../ChatEngine';
import type { EngineEventProcessor } from '../EngineEventProcessor';
import type { SessionMeta } from '../../sessions/SessionManager';

function makeMockEngine(): ChatEngine {
  return {
    onEvent: vi.fn().mockReturnValue(() => {}),
    sendMessage: vi.fn(),
    cancelMessage: vi.fn(),
    clearHistory: vi.fn(),
    replaceHistory: vi.fn(),
    setProvider: vi.fn(),
  } as unknown as ChatEngine;
}

function makeMockProcessor(): EngineEventProcessor {
  return {
    processEvent: vi.fn(),
    clearError: vi.fn(),
    setError: vi.fn(),
  } as unknown as EngineEventProcessor;
}

function makeTab(overrides: Partial<ConversationTab> = {}): ConversationTab {
  const tab = new ConversationTab({
    type: 'root',
    label: 'Root',
    engine: makeMockEngine(),
    eventProcessor: makeMockProcessor(),
    sessionId: 'session-1',
  });
  return Object.assign(tab, overrides);
}

function makeMessage(content: string, role: Message['role'] = 'assistant'): Message {
  return {
    id: `${role}-${content}`,
    role,
    content,
    timestamp: 1,
    conversationId: 'session-1',
  };
}

function makeSessionMeta(overrides: Partial<SessionMeta> = {}): SessionMeta {
  return {
    id: 'session-1',
    title: 'Session',
    providerId: 'claude-cli',
    createdAt: 1,
    updatedAt: 1,
    claudeSessionId: 'cli-123',
    permissionMode: 'default',
    messageCount: 1,
    ...overrides,
  };
}

describe('MaiStackEventState', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-30T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('handleTokenSpeedSideEffects', () => {
    it('should reset timing state on message:start', () => {
      const result = handleTokenSpeedSideEffects(
        { type: 'message:start' },
        { streamStartTime: 10, tokenSpeed: 5, compactPending: false, realTokenCount: null },
        [],
        0,
        null,
        undefined,
      );

      expect(result.streamStartTime).toBe(Date.now());
      expect(result.tokenSpeed).toBeNull();
    });

    it('should write real token count into tab state on message:usage', () => {
      const tab = makeTab();

      const result = handleTokenSpeedSideEffects(
        { type: 'message:usage', usage: { inputTokens: 40, outputTokens: 2 } },
        { streamStartTime: 1, tokenSpeed: null, compactPending: false, realTokenCount: null },
        [],
        0,
        'session-1',
        tab,
      );

      expect(result.realTokenCount).toBe(42);
      expect(tab.state.realTokenCount).toBe(42);
    });

    it('should enqueue a compact notice only after message:done', () => {
      const messages = [makeMessage('assistant reply')];

      const result = handleTokenSpeedSideEffects(
        { type: 'message:done' },
        { streamStartTime: 1, tokenSpeed: 12, compactPending: true, realTokenCount: 24 },
        messages,
        100,
        'session-1',
        undefined,
      );

      expect(result.compactPending).toBe(false);
      expect(result.shouldProcessNextQueued).toBe(true);
      expect(result.extraMessages).toHaveLength(1);
      expect(result.extraMessages?.[0].isCompactNotice).toBe(true);
    });
  });

  describe('handleSessionSync', () => {
    it('should recover missing session ids from tab metadata', () => {
      const tab = makeTab({ claudeSessionId: 'cli-recovered' });
      const sessions = [makeSessionMeta({ claudeSessionId: undefined })];
      const event: ChatEvent = { type: 'message:done', conversationId: 'session-1' };

      const result = handleSessionSync(event, tab, [tab], sessions, 'session-1', 'acceptEdits');

      expect(result).not.toBeNull();
      expect(result?.chatError).toBeNull();
      expect(result?.sessions[0].claudeSessionId).toBe('cli-recovered');
      expect(result?.sessions[0].permissionMode).toBe('acceptEdits');
    });

    it('should surface an explicit chat error when recovery is impossible', () => {
      const tab = makeTab({ claudeSessionId: null });
      const sessions = [makeSessionMeta({ claudeSessionId: undefined })];
      const event: ChatEvent = { type: 'message:done', conversationId: 'session-1' };

      const result = handleSessionSync(event, tab, [tab], sessions, 'session-1', 'default');

      expect(result?.chatError).toContain('Session context lost');
      expect(result?.sessions).toEqual(sessions);
    });
  });
});
