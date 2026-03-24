import { describe, it, expect, vi } from 'vitest';
import { TabManager } from '../TabManager';
import type { ChatEngine } from '../../chat/ChatEngine';
import type { EngineEventProcessor } from '../../chat/EngineEventProcessor';
import type { Message } from '../../chat/Message';

const makeMessage = (id: string): Message => ({
  id, role: 'user', content: 'msg', timestamp: Date.now(), conversationId: 'c',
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

function makeTabManager(): TabManager {
  return new TabManager({
    createEngine: () => makeMockEngine(),
    createEventProcessor: () => makeMockProcessor(),
  });
}

function expectPresent<T>(value: T | undefined | null): T {
  expect(value).toBeDefined();
  if (value == null) {
    throw new Error('Expected value to be present');
  }
  return value;
}

describe('TabManager', () => {
  describe('createRootTab', () => {
    it('should create a tab with type root', () => {
      const mgr = makeTabManager();
      const tab = mgr.createRootTab('session-1');

      expect(tab.type).toBe('root');
      expect(tab.sessionId).toBe('session-1');
    });

    it('should set as active tab', () => {
      const mgr = makeTabManager();
      const tab = mgr.createRootTab();

      expect(mgr.getActiveTab()?.id).toBe(tab.id);
    });

    it('should appear in tabs list', () => {
      const mgr = makeTabManager();
      mgr.createRootTab();

      expect(mgr.tabs).toHaveLength(1);
    });
  });

  describe('createForkTab', () => {
    it('should create a fork tab from the root tab', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.claudeSessionId = 'cli-session-1';

      const { tab } = mgr.createForkTab();

      expect(tab.type).toBe('fork');
      expect(tab.parentClaudeSessionId).toBe('cli-session-1');
    });

    it('should snapshot parent messages', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.state.messages = [makeMessage('m1'), makeMessage('m2')];

      const { tab } = mgr.createForkTab();

      expect(tab.state.messages).toHaveLength(2);
      expect(tab.state.messages[0].id).toBe('m1');
    });

    it('should set forkPending true on fork tab', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');

      const { tab } = mgr.createForkTab();

      expect(tab.forkPending).toBe(true);
    });

    it('should auto-increment labels: Fork 1, Fork 2', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.claudeSessionId = 'cli-1';

      const { tab: fork1 } = mgr.createForkTab();
      // Close fork1 to make room, then create fork2
      mgr.closeTab(fork1.id);
      const root2 = expectPresent(mgr.getActiveTab());
      root2.sessionId = 'session-1'; // Re-ensure sessionId after potential tab revert

      const { tab: fork2 } = mgr.createForkTab();

      expect(fork1.label).toBe('Fork 1');
      expect(fork2.label).toBe('Fork 2');
    });

    it('should fail when tabs.length >= MAX_TABS', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');
      mgr.createForkTab(); // Fork 1 (total = 2)
      mgr.createForkTab(); // Fork 2 (total = 3)

      expect(() => mgr.createForkTab()).toThrow('MAX_TABS_REACHED');
    });

    it('should fail when parent has no session', () => {
      const mgr = makeTabManager();
      mgr.createRootTab(); // no sessionId

      expect(() => mgr.createForkTab()).toThrow('NO_SESSION_TO_FORK');
    });

    it('should return warning when parent has >30 messages', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.state.messages = Array.from({ length: 31 }, (_, i) => makeMessage(`m${i}`));

      const { warning } = mgr.createForkTab();

      expect(warning).toBeTruthy();
      expect(warning).toMatch('31');
    });

    it('should return no warning when parent has <=30 messages', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.state.messages = Array.from({ length: 5 }, (_, i) => makeMessage(`m${i}`));

      const { warning } = mgr.createForkTab();

      expect(warning).toBeUndefined();
    });

    it('should set fork tab as active', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');

      const { tab } = mgr.createForkTab();

      expect(mgr.getActiveTab()?.id).toBe(tab.id);
    });
  });

  describe('closeTab', () => {
    it('should remove fork tab from tabs list', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');
      const { tab: fork } = mgr.createForkTab();

      mgr.closeTab(fork.id);

      expect(mgr.tabs).toHaveLength(1);
      expect(mgr.tabs[0].type).toBe('root');
    });

    it('should block closing root tab', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');

      mgr.closeTab(root.id);

      expect(mgr.tabs).toHaveLength(1); // Root still present
    });

    it('should revert activeTab to root when closing active fork', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');
      const { tab: fork } = mgr.createForkTab();

      expect(mgr.getActiveTab()?.id).toBe(fork.id);
      mgr.closeTab(fork.id);

      expect(mgr.getActiveTab()?.type).toBe('root');
    });

    it('should call destroy on the closed tab — state is cleared', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');
      const { tab: fork } = mgr.createForkTab();
      fork.sessionId = 'fork-session';

      mgr.closeTab(fork.id);

      // destroy() was called: state cleared is the observable evidence
      expect(fork.state.messages).toEqual([]);
      expect(fork.state.chatError).toBeNull();
    });

    it('should be a no-op for unknown tabId', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');

      expect(() => mgr.closeTab('unknown-id')).not.toThrow();
      expect(mgr.tabs).toHaveLength(1);
    });
  });

  describe('setActiveTab / getActiveTab', () => {
    it('should switch active tab by id', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      const { tab: fork } = mgr.createForkTab();

      expect(mgr.getActiveTab()?.id).toBe(fork.id);
      mgr.setActiveTab(root.id);
      expect(mgr.getActiveTab()?.id).toBe(root.id);
    });

    it('should ignore unknown tabId in setActiveTab', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');

      mgr.setActiveTab('nonexistent');
      expect(mgr.getActiveTab()?.id).toBe(root.id);
    });
  });

  describe('canCreateFork', () => {
    it('should return true when tabs < MAX_TABS', () => {
      const mgr = makeTabManager();
      mgr.createRootTab();

      expect(mgr.canCreateFork()).toBe(true);
    });

    it('should return false when tabs === MAX_TABS', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');
      mgr.createForkTab();
      mgr.createForkTab();

      expect(mgr.canCreateFork()).toBe(false);
    });
  });
});
