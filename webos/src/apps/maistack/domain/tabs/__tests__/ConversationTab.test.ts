import { describe, it, expect, vi } from 'vitest';
import { ConversationTab } from '../ConversationTab';
import type { ChatEngine } from '../../chat/ChatEngine';
import type { EngineEventProcessor } from '../../chat/EngineEventProcessor';
import type { Message } from '../../chat/Message';

const makeMessage = (id: string, content = 'msg'): Message => ({
  id,
  role: 'user',
  content,
  timestamp: Date.now(),
  conversationId: 'conv-1',
});

function makeMockEngine(): ChatEngine {
  return {
    onEvent: vi.fn().mockReturnValue(() => {}),
    sendMessage: vi.fn().mockResolvedValue(makeMessage('resp')),
    cancelMessage: vi.fn(),
    clearHistory: vi.fn(),
    getHistory: vi.fn().mockReturnValue([]),
    replaceHistory: vi.fn(),
    setProvider: vi.fn(),
  } as unknown as ChatEngine;
}

function makeMockProcessor(): EngineEventProcessor {
  return {
    processEvent: vi.fn().mockReturnValue({ messages: [], streamingMessageId: null, chatError: null }),
    clearError: vi.fn(),
    setError: vi.fn(),
  } as unknown as EngineEventProcessor;
}

describe('ConversationTab', () => {
  describe('root tab creation', () => {
    it('should create root tab with correct type and label', () => {
      const engine = makeMockEngine();
      const processor = makeMockProcessor();
      const tab = new ConversationTab({ type: 'root', label: 'Root', engine, eventProcessor: processor });

      expect(tab.type).toBe('root');
      expect(tab.label).toBe('Root');
    });

    it('should assign a unique id', () => {
      const tab1 = new ConversationTab({ type: 'root', label: 'Root', engine: makeMockEngine(), eventProcessor: makeMockProcessor() });
      const tab2 = new ConversationTab({ type: 'root', label: 'Root', engine: makeMockEngine(), eventProcessor: makeMockProcessor() });
      expect(tab1.id).toBeTruthy();
      expect(tab1.id).not.toBe(tab2.id);
    });

    it('should start with empty state', () => {
      const tab = new ConversationTab({ type: 'root', label: 'Root', engine: makeMockEngine(), eventProcessor: makeMockProcessor() });

      expect(tab.state.messages).toEqual([]);
      expect(tab.state.streamingMessageId).toBeNull();
      expect(tab.state.chatError).toBeNull();
      expect(tab.state.realTokenCount).toBeNull();
    });

    it('should have forkPending false for root tab', () => {
      const tab = new ConversationTab({ type: 'root', label: 'Root', engine: makeMockEngine(), eventProcessor: makeMockProcessor() });
      expect(tab.forkPending).toBe(false);
    });

    it('should store sessionId and engine', () => {
      const engine = makeMockEngine();
      const processor = makeMockProcessor();
      const tab = new ConversationTab({
        type: 'root', label: 'Root', engine, eventProcessor: processor, sessionId: 'session-1',
      });

      expect(tab.sessionId).toBe('session-1');
      expect(tab.engine).toBe(engine);
      expect(tab.eventProcessor).toBe(processor);
    });
  });

  describe('fork tab creation', () => {
    it('should create fork tab with type fork and forkPending true', () => {
      const tab = new ConversationTab({
        type: 'fork', label: 'Fork 1', engine: makeMockEngine(), eventProcessor: makeMockProcessor(),
        parentClaudeSessionId: 'parent-cli-session',
      });

      expect(tab.type).toBe('fork');
      expect(tab.label).toBe('Fork 1');
      expect(tab.forkPending).toBe(true);
    });

    it('should inherit parent CLI session ID', () => {
      const tab = new ConversationTab({
        type: 'fork', label: 'Fork 1', engine: makeMockEngine(), eventProcessor: makeMockProcessor(),
        parentClaudeSessionId: 'parent-cli-123',
      });

      expect(tab.parentClaudeSessionId).toBe('parent-cli-123');
      expect(tab.claudeSessionId).toBeNull(); // Own session not yet established
    });

    it('should snapshot parent messages independently', () => {
      const parentMessages = [makeMessage('m1', 'hello'), makeMessage('m2', 'world')];
      const tab = new ConversationTab({
        type: 'fork', label: 'Fork 1', engine: makeMockEngine(), eventProcessor: makeMockProcessor(),
        initialMessages: parentMessages,
      });

      expect(tab.state.messages).toHaveLength(2);
      expect(tab.state.messages[0].id).toBe('m1');

      // Mutating fork state must NOT affect parent
      tab.state.messages.push(makeMessage('m3', 'fork-only'));
      expect(parentMessages).toHaveLength(2); // Parent unchanged
    });
  });

  describe('markForkComplete', () => {
    it('should set forkPending to false and record new CLI session ID', () => {
      const tab = new ConversationTab({
        type: 'fork', label: 'Fork 1', engine: makeMockEngine(), eventProcessor: makeMockProcessor(),
      });

      expect(tab.forkPending).toBe(true);
      tab.markForkComplete('new-cli-session-xyz');

      expect(tab.forkPending).toBe(false);
      expect(tab.claudeSessionId).toBe('new-cli-session-xyz');
    });
  });

  describe('destroy', () => {
    it('should cancel stream and clear engine history when sessionId is set', () => {
      const engine = makeMockEngine();
      const tab = new ConversationTab({
        type: 'fork', label: 'Fork 1', engine, eventProcessor: makeMockProcessor(), sessionId: 'sess-1',
      });

      tab.destroy();

      expect(engine.cancelMessage).toHaveBeenCalledWith('sess-1');
      expect(engine.clearHistory).toHaveBeenCalledWith('sess-1');
    });

    it('should clear state after destroy', () => {
      const tab = new ConversationTab({
        type: 'fork', label: 'Fork 1', engine: makeMockEngine(), eventProcessor: makeMockProcessor(),
        initialMessages: [makeMessage('m1')],
      });

      tab.destroy();

      expect(tab.state.messages).toEqual([]);
      expect(tab.state.streamingMessageId).toBeNull();
      expect(tab.state.chatError).toBeNull();
    });

    it('should not throw when sessionId is null', () => {
      const engine = makeMockEngine();
      const tab = new ConversationTab({
        type: 'fork', label: 'Fork 1', engine, eventProcessor: makeMockProcessor(),
      });

      expect(() => tab.destroy()).not.toThrow();
      expect(engine.cancelMessage).not.toHaveBeenCalled();
    });
  });
});
