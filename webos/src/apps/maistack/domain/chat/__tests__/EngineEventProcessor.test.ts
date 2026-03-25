// @vitest-environment jsdom
// Unit tests for EngineEventProcessor domain service.
// BDD format: describe + it('should...'). AAA pattern.
// Mocks only external I/O (SessionManager methods).
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EngineEventProcessor } from '../EngineEventProcessor';
import type { ProcessorState } from '../EngineEventProcessor';
import type { ChatEvent } from '../ChatEngine';
import type { Message } from '../Message';
import type { SessionManager } from '../../sessions/SessionManager';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeMessage(overrides: Partial<Message> = {}): Message {
  return {
    id: 'msg-1',
    role: 'assistant',
    content: 'hello',
    timestamp: Date.now(),
    conversationId: 'conv-1',
    ...overrides,
  };
}

function makeState(overrides: Partial<ProcessorState> = {}): ProcessorState {
  return {
    messages: [],
    streamingMessageId: null,
    chatError: null,
    ...overrides,
  };
}

function makeSessionManager() {
  return {
    saveMessage: vi.fn().mockResolvedValue(undefined),
    updateMeta: vi.fn().mockResolvedValue(undefined),
    createSession: vi.fn(),
    getSessions: vi.fn(),
    loadMessages: vi.fn(),
    deleteSession: vi.fn(),
  };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('EngineEventProcessor', () => {
  let processor: EngineEventProcessor;
  let sessionManager: ReturnType<typeof makeSessionManager>;

  beforeEach(() => {
    sessionManager = makeSessionManager();
    processor = new EngineEventProcessor({ sessionManager: sessionManager as unknown as SessionManager });
  });

  // ── message:start ───────────────────────────────────────────────────────────

  describe('processEvent() — message:start', () => {
    it('should append the new message to the messages array', () => {
      // Arrange
      const msg = makeMessage({ id: 'new-msg' });
      const event: ChatEvent = { type: 'message:start', message: msg, conversationId: 'conv-1' };
      const state = makeState();
      // Act
      const next = processor.processEvent(event, state, 'session-1', []);
      // Assert
      expect(next.messages).toHaveLength(1);
      expect(next.messages[0].id).toBe('new-msg');
    });

    it('should set streamingMessageId to the new message id', () => {
      // Arrange
      const msg = makeMessage({ id: 'streaming-msg' });
      const event: ChatEvent = { type: 'message:start', message: msg };
      const state = makeState();
      // Act
      const next = processor.processEvent(event, state, null, []);
      // Assert
      expect(next.streamingMessageId).toBe('streaming-msg');
    });

    it('should clear chatError when a new message starts', () => {
      // Arrange
      const msg = makeMessage();
      const event: ChatEvent = { type: 'message:start', message: msg };
      const state = makeState({ chatError: 'previous error' });
      // Act
      const next = processor.processEvent(event, state, null, []);
      // Assert
      expect(next.chatError).toBeNull();
    });

    it('should return unchanged state when message:start has no message', () => {
      // Arrange — null guard path
      const event: ChatEvent = { type: 'message:start', message: undefined };
      const state = makeState({ messages: [makeMessage()] });
      // Act
      const next = processor.processEvent(event, state, null, []);
      // Assert — state unchanged
      expect(next).toBe(state);
      expect(next.messages).toHaveLength(1);
    });
  });

  // ── message:update ──────────────────────────────────────────────────────────

  describe('processEvent() — message:update', () => {
    it('should update an existing message by id', () => {
      // Arrange
      const existing = makeMessage({ id: 'msg-update', content: 'original' });
      const updated = makeMessage({ id: 'msg-update', content: 'updated content' });
      const state = makeState({ messages: [existing] });
      const event: ChatEvent = { type: 'message:update', message: updated };
      // Act
      const next = processor.processEvent(event, state, null, []);
      // Assert
      expect(next.messages[0].content).toBe('updated content');
      expect(next.messages).toHaveLength(1);
    });

    it('should append message if it does not exist yet in messages', () => {
      // Arrange
      const msg = makeMessage({ id: 'brand-new' });
      const state = makeState({ messages: [makeMessage({ id: 'existing' })] });
      const event: ChatEvent = { type: 'message:update', message: msg };
      // Act
      const next = processor.processEvent(event, state, null, []);
      // Assert
      expect(next.messages).toHaveLength(2);
      expect(next.messages.some((m) => m.id === 'brand-new')).toBe(true);
    });

    it('should return unchanged state when message:update has no message (null guard)', () => {
      // Arrange
      const state = makeState({ messages: [makeMessage()] });
      const event: ChatEvent = { type: 'message:update', message: undefined };
      // Act
      const next = processor.processEvent(event, state, null, []);
      // Assert
      expect(next).toBe(state);
    });
  });

  // ── message:done ────────────────────────────────────────────────────────────

  describe('processEvent() — message:done', () => {
    it('should clear streamingMessageId when done event arrives', () => {
      // Arrange
      const msg = makeMessage({ id: 'done-msg' });
      const state = makeState({ messages: [msg], streamingMessageId: 'done-msg' });
      const event: ChatEvent = { type: 'message:done', message: msg, conversationId: 'conv-1' };
      // Act
      const next = processor.processEvent(event, state, 'session-1', []);
      // Assert
      expect(next.streamingMessageId).toBeNull();
    });

    it('should update the message in the list on message:done', () => {
      // Arrange
      const existing = makeMessage({ id: 'final-msg', content: 'partial' });
      const finalMsg = makeMessage({ id: 'final-msg', content: 'final content' });
      const state = makeState({ messages: [existing], streamingMessageId: 'final-msg' });
      const event: ChatEvent = { type: 'message:done', message: finalMsg, conversationId: 'conv-1' };
      // Act
      const next = processor.processEvent(event, state, 'session-1', []);
      // Assert
      expect(next.messages[0].content).toBe('final content');
    });

    it('should call sessionManager.saveMessage fire-and-forget on message:done', async () => {
      // Arrange
      const msg = makeMessage({ id: 'persist-msg' });
      const state = makeState({ messages: [msg] });
      const event: ChatEvent = { type: 'message:done', message: msg, conversationId: 'conv-1', sessionId: undefined };
      // Act
      processor.processEvent(event, state, 'active-session-id', []);
      // Give microtasks a tick
      await Promise.resolve();
      // Assert
      expect(sessionManager.saveMessage).toHaveBeenCalledWith('active-session-id', msg);
    });

    it('should not call saveMessage when activeSessionId is null', async () => {
      // Arrange
      const msg = makeMessage();
      const state = makeState({ messages: [msg] });
      const event: ChatEvent = { type: 'message:done', message: msg };
      // Act
      processor.processEvent(event, state, null, []);
      await Promise.resolve();
      // Assert
      expect(sessionManager.saveMessage).not.toHaveBeenCalled();
    });

    it('should persist permissionMode when it changes on message:done', async () => {
      // Arrange
      const msg = makeMessage({ id: 'perm-msg' });
      const sessions = [
        { id: 'active-session', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0,
          messageCount: 1, claudeSessionId: 'cli-123', permissionMode: 'bypass' },
      ];
      const state = makeState({ messages: [msg] });
      const event: ChatEvent = { type: 'message:done', message: msg, conversationId: 'active-session', sessionId: 'cli-123' };
      // Act — mode changed to 'plan'
      processor.processEvent(event, state, 'active-session', sessions, 'plan');
      await Promise.resolve();
      // Assert
      expect(sessionManager.updateMeta).toHaveBeenCalledWith('active-session',
        expect.objectContaining({ permissionMode: 'plan' })
      );
    });

    it('should NOT persist permissionMode when it has not changed', async () => {
      // Arrange
      const msg = makeMessage({ id: 'no-change-msg' });
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0,
          messageCount: 1, claudeSessionId: 'cli-same', permissionMode: 'bypass' },
      ];
      const state = makeState({ messages: [msg] });
      const event: ChatEvent = { type: 'message:done', message: msg, sessionId: 'cli-same' };
      // Act — same mode
      processor.processEvent(event, state, 's1', sessions, 'bypass');
      await Promise.resolve();
      // Assert — nothing to update
      expect(sessionManager.updateMeta).not.toHaveBeenCalled();
    });

    it('should persist both claudeSessionId and permissionMode when both change', async () => {
      // Arrange
      const msg = makeMessage();
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0,
          messageCount: 1, claudeSessionId: 'old-id', permissionMode: 'bypass' },
      ];
      const state = makeState({ messages: [msg] });
      const event: ChatEvent = { type: 'message:done', message: msg, sessionId: 'new-id' };
      // Act
      processor.processEvent(event, state, 's1', sessions, 'plan');
      await Promise.resolve();
      // Assert — single updateMeta call with both fields
      expect(sessionManager.updateMeta).toHaveBeenCalledWith('s1', {
        claudeSessionId: 'new-id',
        permissionMode: 'plan',
      });
    });

    it('should clear streamingMessageId even when done event has no message (null guard)', () => {
      // Arrange
      const state = makeState({ streamingMessageId: 'some-id' });
      const event: ChatEvent = { type: 'message:done', message: undefined };
      // Act
      const next = processor.processEvent(event, state, null, []);
      // Assert
      expect(next.streamingMessageId).toBeNull();
    });
  });

  // ── message:error ───────────────────────────────────────────────────────────

  describe('processEvent() — message:error', () => {
    it('should set chatError from the event error field', () => {
      // Arrange
      const state = makeState({ streamingMessageId: 'some-id' });
      const event: ChatEvent = { type: 'message:error', error: 'Connection refused' };
      // Act
      const next = processor.processEvent(event, state, null, []);
      // Assert
      expect(next.chatError).toBe('Connection refused');
    });

    it('should clear streamingMessageId on error', () => {
      // Arrange
      const state = makeState({ streamingMessageId: 'streaming-now' });
      const event: ChatEvent = { type: 'message:error', error: 'Timeout' };
      // Act
      const next = processor.processEvent(event, state, null, []);
      // Assert
      expect(next.streamingMessageId).toBeNull();
    });

    it('should fall back to default error message when event.error is undefined', () => {
      // Arrange
      const state = makeState();
      const event: ChatEvent = { type: 'message:error' };
      // Act
      const next = processor.processEvent(event, state, null, []);
      // Assert
      expect(next.chatError).toBe('An error occurred');
    });
  });

  // ── default / unhandled event types ─────────────────────────────────────────

  describe('processEvent() — unhandled event types', () => {
    it('should return unchanged state for unhandled event types', () => {
      // Arrange
      const state = makeState({ messages: [makeMessage()] });
      const event: ChatEvent = { type: 'message:chunk', chunk: { type: 'heartbeat' } };
      // Act
      const next = processor.processEvent(event, state, null, []);
      // Assert
      expect(next).toBe(state);
    });
  });

  // ── clearError / setError ────────────────────────────────────────────────────

  describe('clearError()', () => {
    it('should reset chatError to null', () => {
      // Arrange
      const state = makeState({ chatError: 'some error' });
      // Act
      const next = processor.clearError(state);
      // Assert
      expect(next.chatError).toBeNull();
    });
  });

  describe('setError()', () => {
    it('should set chatError to the provided string', () => {
      // Arrange
      const state = makeState();
      // Act
      const next = processor.setError(state, 'Custom error message');
      // Assert
      expect(next.chatError).toBe('Custom error message');
    });
  });
});
