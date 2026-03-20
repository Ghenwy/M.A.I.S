import { describe, it, expect, vi } from 'vitest';
import { TabManager } from '../TabManager';
import { isCliFork, buildForkSendOptions } from '../ForkStrategy';
import type { ChatEngine } from '../../chat/ChatEngine';
import type { EngineEventProcessor } from '../../chat/EngineEventProcessor';
import type { Message } from '../../chat/Message';

const makeMessage = (id: string, content = 'msg'): Message => ({
  id, role: 'user', content, timestamp: Date.now(), conversationId: 'c',
});

function makeEngine(): ChatEngine {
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

function makeProcessor(): EngineEventProcessor {
  return {
    processEvent: vi.fn(),
    clearError: vi.fn(),
    setError: vi.fn(),
  } as unknown as EngineEventProcessor;
}

function makeTabManager(): TabManager {
  return new TabManager({ createEngine: makeEngine, createEventProcessor: makeProcessor });
}

describe('TabIntegration', () => {
  describe('single-tab backward compat', () => {
    it('should behave identically to pre-tab: single root, no tabbar needed', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');

      expect(mgr.tabs).toHaveLength(1);
      expect(mgr.canCreateFork()).toBe(true);
      expect(root.type).toBe('root');
      expect(root.state.messages).toEqual([]);
    });
  });

  describe('fork creation', () => {
    it('should copy root messages into fork state', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.state.messages = [makeMessage('m1'), makeMessage('m2')];

      const { tab: fork } = mgr.createForkTab();

      expect(fork.state.messages).toHaveLength(2);
      expect(fork.forkPending).toBe(true);
    });

    it('should not share message arrays between root and fork', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.state.messages = [makeMessage('m1')];

      const { tab: fork } = mgr.createForkTab();
      fork.state.messages.push(makeMessage('fork-only'));

      expect(root.state.messages).toHaveLength(1); // root unaffected
    });
  });

  describe('tab switching', () => {
    it('should switch active tab by id', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      const { tab: fork } = mgr.createForkTab();

      mgr.setActiveTab(root.id);
      expect(mgr.getActiveTab()?.id).toBe(root.id);

      mgr.setActiveTab(fork.id);
      expect(mgr.getActiveTab()?.id).toBe(fork.id);
    });

    it('should have independent state per tab', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.state.messages = [makeMessage('root-msg')];
      root.state.chatError = 'root-error';

      const { tab: fork } = mgr.createForkTab();
      fork.state.chatError = 'fork-error';

      mgr.setActiveTab(root.id);
      expect(mgr.getActiveTab()?.state.chatError).toBe('root-error');

      mgr.setActiveTab(fork.id);
      expect(mgr.getActiveTab()?.state.chatError).toBe('fork-error');
    });
  });

  describe('ForkStrategy — CLI fork send options', () => {
    it('should build fork options with resumeId and forkSession for CLI providers', () => {
      const opts = buildForkSendOptions('parent-cli-session', 'bypass');

      expect(opts.resumeId).toBe('parent-cli-session');
      expect(opts.forkSession).toBe(true);
      expect(opts.permissionMode).toBe('bypass');
    });

    it('should build options without resumeId when parentClaudeSessionId is null', () => {
      const opts = buildForkSendOptions(null, 'bypass');

      expect(opts.resumeId).toBeUndefined();
      expect(opts.forkSession).toBeUndefined();
      expect(opts.permissionMode).toBe('bypass');
    });

    it('isCliFork should return true for claude-cli', () => {
      expect(isCliFork('claude-cli')).toBe(true);
    });

    it('isCliFork should return true for zai-claude-cli', () => {
      expect(isCliFork('zai-claude-cli')).toBe(true);
    });

    it('isCliFork should return false for anthropic', () => {
      expect(isCliFork('anthropic')).toBe(false);
    });

    it('isCliFork should return false for openrouter', () => {
      expect(isCliFork('openrouter')).toBe(false);
    });
  });

  describe('fork sessionId capture after first message', () => {
    it('markForkComplete sets forkPending false and captures new CLI session', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');
      const { tab: fork } = mgr.createForkTab();

      expect(fork.forkPending).toBe(true);
      fork.markForkComplete('new-fork-cli-session');
      expect(fork.forkPending).toBe(false);
      expect(fork.claudeSessionId).toBe('new-fork-cli-session');
    });

    it('subsequent sends on fork should use own claudeSessionId, not parentClaudeSessionId', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.claudeSessionId = 'parent-cli';

      const { tab: fork } = mgr.createForkTab();
      expect(fork.parentClaudeSessionId).toBe('parent-cli');
      expect(fork.claudeSessionId).toBeNull();

      fork.markForkComplete('fork-own-cli');
      expect(fork.claudeSessionId).toBe('fork-own-cli');
      // parentClaudeSessionId is immutable
      expect(fork.parentClaudeSessionId).toBe('parent-cli');
    });
  });

  describe('close fork tab', () => {
    it('should cancel stream and remove tab, reverts to root', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');
      const { tab: fork } = mgr.createForkTab();
      fork.sessionId = 'fork-session';

      mgr.closeTab(fork.id);

      expect(mgr.tabs).toHaveLength(1);
      expect(mgr.getActiveTab()?.type).toBe('root');
    });

    it('root actions must not modify fork state', () => {
      const mgr = makeTabManager();
      const root = mgr.createRootTab('session-1');
      root.state.messages = [makeMessage('root-m1')];

      const { tab: fork } = mgr.createForkTab();
      // Fork has snapshot of root messages

      // Now add more messages to root
      root.state.messages = [...root.state.messages, makeMessage('root-m2')];

      // Fork state should still only have the original snapshot
      expect(fork.state.messages).toHaveLength(1);
      expect(fork.state.messages[0].id).toBe('root-m1');
    });
  });

  describe('max 3 tabs enforcement', () => {
    it('should allow up to 3 tabs total (root + 2 forks)', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');
      const { tab: f1 } = mgr.createForkTab();
      const { tab: f2 } = mgr.createForkTab();

      expect(mgr.tabs).toHaveLength(3);
      expect(f1.label).toBe('Fork 1');
      expect(f2.label).toBe('Fork 2');
    });

    it('should throw on 4th tab attempt', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');
      mgr.createForkTab();
      mgr.createForkTab();

      expect(() => mgr.createForkTab()).toThrow('MAX_TABS_REACHED');
    });

    it('canCreateFork should reflect 3-tab limit', () => {
      const mgr = makeTabManager();
      mgr.createRootTab('session-1');
      expect(mgr.canCreateFork()).toBe(true);

      mgr.createForkTab();
      expect(mgr.canCreateFork()).toBe(true);

      mgr.createForkTab();
      expect(mgr.canCreateFork()).toBe(false);
    });
  });
});
