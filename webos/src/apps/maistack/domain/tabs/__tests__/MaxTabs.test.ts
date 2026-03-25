import { describe, it, expect, vi } from 'vitest';
import { TabManager } from '../TabManager';
import type { ChatEngine } from '../../chat/ChatEngine';
import type { EngineEventProcessor } from '../../chat/EngineEventProcessor';
import type { Message } from '../../chat/Message';

// ---------------------------------------------------------------------------
// Reusable helpers
// ---------------------------------------------------------------------------

const makeMessage = (id: string, content = 'msg'): Message => ({
  id,
  role: 'user',
  content,
  timestamp: Date.now(),
  conversationId: 'c',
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
    processEvent: vi.fn().mockReturnValue({
      messages: [],
      streamingMessageId: null,
      chatError: null,
    }),
    clearError: vi.fn(),
    setError: vi.fn(),
  } as unknown as EngineEventProcessor;
}

/** Fresh TabManager per test -- zero shared mutable state. */
function makeTabManager(): TabManager {
  return new TabManager({
    createEngine: () => makeMockEngine(),
    createEventProcessor: () => makeMockProcessor(),
  });
}

/** Create root + fill to MAX_TABS (root + 2 forks). Returns the manager. */
function fillToMax(mgr: TabManager): TabManager {
  const root = mgr.createRootTab('session-root');
  root.claudeSessionId = 'cli-root';

  const forksNeeded = TabManager.MAX_TABS - 1;
  for (let i = 0; i < forksNeeded; i++) {
    mgr.createForkTab();
  }
  return mgr;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('MaxTabs', () => {
  describe('boundary verification', () => {
    it('should define MAX_TABS as static readonly equal to 3', () => {
      // Arrange / Act
      const maxTabs = TabManager.MAX_TABS;

      // Assert
      expect(maxTabs).toBe(3);
    });

    it('should expose MAX_TABS on the class, not the instance', () => {
      // Arrange
      const mgr = makeTabManager();

      // Act / Assert
      const ctorRef = (mgr as unknown as { constructor: typeof TabManager }).constructor;
      expect(TabManager.MAX_TABS).toBe(ctorRef.MAX_TABS);
    });
  });

  describe('at capacity', () => {
    it('should throw MAX_TABS_REACHED when creating fork beyond limit', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);

      // Act / Assert
      expect(mgr.tabs).toHaveLength(3);
      expect(() => mgr.createForkTab()).toThrow('MAX_TABS_REACHED');
    });

    it('should not alter tab count when the excess fork throws', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      const countBefore = mgr.tabs.length;

      // Act
      try {
        mgr.createForkTab();
      } catch {
        // expected
      }

      // Assert
      expect(mgr.tabs.length).toBe(countBefore);
    });
  });

  describe('close-then-reopen cycle', () => {
    it('should allow creating a new fork after closing one at max capacity', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      const forkToClose = mgr.tabs[1];

      // Act
      mgr.closeTab(forkToClose.id);
      const { tab: newFork } = mgr.createForkTab();

      // Assert
      expect(mgr.tabs).toHaveLength(3);
      expect(newFork.type).toBe('fork');
      expect(newFork.id).not.toBe(forkToClose.id);
    });
  });

  describe('multiple close-reopen cycles', () => {
    it('should maintain consistency across 3 consecutive close-and-reopen cycles', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);

      for (let cycle = 0; cycle < 3; cycle++) {
        // Act
        const lastFork = mgr.tabs[mgr.tabs.length - 1];
        mgr.closeTab(lastFork.id);

        expect(mgr.tabs).toHaveLength(2);
        expect(mgr.canCreateFork()).toBe(true);

        mgr.createForkTab();

        // Assert
        expect(mgr.tabs).toHaveLength(3);
        expect(mgr.canCreateFork()).toBe(false);
      }
    });
  });

  describe('canCreateFork boundary', () => {
    it('should return true when tab count is 2 (root + 1 fork)', () => {
      // Arrange
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.claudeSessionId = 'cli-1';
      mgr.createForkTab();

      // Act / Assert
      expect(mgr.tabs).toHaveLength(2);
      expect(mgr.canCreateFork()).toBe(true);
    });

    it('should return false when tab count equals MAX_TABS', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);

      // Act / Assert
      expect(mgr.tabs).toHaveLength(TabManager.MAX_TABS);
      expect(mgr.canCreateFork()).toBe(false);
    });

    it('should transition from false to true after closing a fork', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      expect(mgr.canCreateFork()).toBe(false);

      // Act
      const forkToClose = mgr.tabs[1];
      mgr.closeTab(forkToClose.id);

      // Assert
      expect(mgr.canCreateFork()).toBe(true);
    });
  });

  describe('tab count after close at max', () => {
    it('should decrement count from 3 to 2 when closing a fork', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      expect(mgr.tabs).toHaveLength(3);

      // Act
      const fork = mgr.tabs[2];
      mgr.closeTab(fork.id);

      // Assert
      expect(mgr.tabs).toHaveLength(2);
    });

    it('should keep root intact when closing all forks', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      const fork1Id = mgr.tabs[1].id;
      const fork2Id = mgr.tabs[2].id;

      // Act
      mgr.closeTab(fork1Id);
      mgr.closeTab(fork2Id);

      // Assert
      expect(mgr.tabs).toHaveLength(1);
      expect(mgr.tabs[0].type).toBe('root');
    });
  });

  describe('destroyAll at capacity', () => {
    it('should not throw when destroying all tabs at max capacity', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      for (const tab of mgr.tabs) {
        tab.sessionId = 'session-' + tab.id;
      }

      // Act / Assert
      expect(() => mgr.destroyAll()).not.toThrow();
    });

    it('should call cancelMessage on every tab engine during destroyAll', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      const cancelSpies: Array<ReturnType<typeof vi.fn>> = [];
      for (const tab of mgr.tabs) {
        tab.sessionId = 'session-' + tab.id;
        cancelSpies.push(tab.engine.cancelMessage as ReturnType<typeof vi.fn>);
      }

      // Act
      mgr.destroyAll();

      // Assert
      for (const spy of cancelSpies) {
        expect(spy).toHaveBeenCalledOnce();
      }
    });
  });

  describe('fork label continuity after close-reopen', () => {
    it('should increment fork counter: Fork 1 closed, next is Fork 2 not Fork 1', () => {
      // Arrange
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.claudeSessionId = 'cli-1';

      const { tab: fork1 } = mgr.createForkTab();
      expect(fork1.label).toBe('Fork 1');

      // Act
      mgr.closeTab(fork1.id);
      const { tab: fork2 } = mgr.createForkTab();

      // Assert
      expect(fork2.label).toBe('Fork 2');
    });

    it('should continue incrementing across multiple close-reopen cycles', () => {
      // Arrange
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.claudeSessionId = 'cli-1';

      // Act
      const labels: string[] = [];
      for (let i = 0; i < 4; i++) {
        const { tab } = mgr.createForkTab();
        labels.push(tab.label);
        mgr.closeTab(tab.id);
      }

      // Assert
      expect(labels).toEqual(['Fork 1', 'Fork 2', 'Fork 3', 'Fork 4']);
    });
  });

  describe('state isolation at max capacity', () => {
    it('should maintain independent messages per tab when at 3 tabs', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      const root = mgr.tabs[0];
      const fork1 = mgr.tabs[1];
      const fork2 = mgr.tabs[2];

      // Act
      root.state.messages = [makeMessage('root-m1')];
      fork1.state.messages = [makeMessage('fork1-m1'), makeMessage('fork1-m2')];
      fork2.state.messages = [
        makeMessage('fork2-m1'),
        makeMessage('fork2-m2'),
        makeMessage('fork2-m3'),
      ];

      // Assert
      expect(root.state.messages).toHaveLength(1);
      expect(root.state.messages[0].id).toBe('root-m1');
      expect(fork1.state.messages).toHaveLength(2);
      expect(fork1.state.messages[0].id).toBe('fork1-m1');
      expect(fork2.state.messages).toHaveLength(3);
      expect(fork2.state.messages[0].id).toBe('fork2-m1');
    });

    it('should maintain independent chatError per tab when at max capacity', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      const root = mgr.tabs[0];
      const fork1 = mgr.tabs[1];
      const fork2 = mgr.tabs[2];

      // Act
      root.state.chatError = 'root-err';
      fork1.state.chatError = 'fork1-err';
      fork2.state.chatError = null;

      // Assert
      expect(root.state.chatError).toBe('root-err');
      expect(fork1.state.chatError).toBe('fork1-err');
      expect(fork2.state.chatError).toBeNull();
    });
  });

  describe('close non-active fork at max', () => {
    it('should keep active index on current tab when closing a non-active fork', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      const fork1 = mgr.tabs[1];
      const fork2 = mgr.tabs[2];
      expect(mgr.getActiveTab()?.id).toBe(fork2.id);

      // Act
      mgr.closeTab(fork1.id);

      // Assert
      expect(mgr.tabs).toHaveLength(2);
      expect(mgr.getActiveTab()?.id).toBe(fork2.id);
      expect(mgr.activeIndex).toBe(1);
    });

    it('should revert to root when closing the active fork while a non-active fork exists', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      const fork1 = mgr.tabs[1];
      const fork2 = mgr.tabs[2];
      expect(mgr.getActiveTab()?.id).toBe(fork2.id);

      // Act
      mgr.closeTab(fork2.id);

      // Assert
      expect(mgr.tabs).toHaveLength(2);
      expect(mgr.getActiveTab()?.type).toBe('root');
      expect(mgr.activeIndex).toBe(0);
      expect(mgr.tabs[1].id).toBe(fork1.id);
    });

    it('should adjust activeIndex down when closing a fork before the active tab', () => {
      // Arrange
      const mgr = makeTabManager();
      fillToMax(mgr);
      const fork1 = mgr.tabs[1];
      const fork2 = mgr.tabs[2];
      mgr.setActiveTab(fork2.id);
      expect(mgr.activeIndex).toBe(2);

      // Act
      mgr.closeTab(fork1.id);

      // Assert
      expect(mgr.activeIndex).toBe(1);
      expect(mgr.getActiveTab()?.id).toBe(fork2.id);
    });
  });
});
