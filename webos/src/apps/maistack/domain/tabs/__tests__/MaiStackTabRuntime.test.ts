import { describe, it, expect, vi } from 'vitest';
import type { ChatEngine } from '../../chat/ChatEngine';
import type { EngineEventProcessor } from '../../chat/EngineEventProcessor';
import type { Message } from '../../chat/Message';
import { TabManager } from '../TabManager';
import {
  activateTabTransition,
  closeTabTransition,
  createForkTransition,
  snapshotRuntimeStateToTab,
} from '../MaiStackTabRuntime';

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
    processEvent: vi.fn().mockReturnValue({ messages: [], streamingMessageId: null, chatError: null }),
    clearError: vi.fn(),
    setError: vi.fn(),
  } as unknown as EngineEventProcessor;
}

function makeMessage(id: string): Message {
  return {
    id,
    role: 'user',
    content: `msg-${id}`,
    timestamp: Date.now(),
    conversationId: 'session-1',
  };
}

function makeTabManager(): TabManager {
  return new TabManager({
    createEngine: () => makeMockEngine(),
    createEventProcessor: () => makeMockProcessor(),
  });
}

describe('MaiStackTabRuntime', () => {
  it('should snapshot live runtime state back into the current tab', () => {
    const manager = makeTabManager();
    const rootTab = manager.createRootTab('session-1');

    snapshotRuntimeStateToTab(rootTab, {
      messages: [makeMessage('1')],
      streamingMessageId: 'stream-1',
      chatError: 'warn',
      realTokenCount: 99,
      messageQueue: ['queued'],
      activeSessionId: 'session-1',
    });

    expect(rootTab.state.messages).toHaveLength(1);
    expect(rootTab.state.streamingMessageId).toBe('stream-1');
    expect(rootTab.state.chatError).toBe('warn');
    expect(rootTab.state.realTokenCount).toBe(99);
    expect(rootTab.state.queuedMessages).toEqual(['queued']);
  });

  it('should create a fork transition after snapshotting the root tab state', () => {
    const manager = makeTabManager();
    const rootTab = manager.createRootTab('session-1');
    rootTab.claudeSessionId = 'cli-root';

    const { transition } = createForkTransition({
      tabManager: manager,
      tabs: [...manager.tabs],
      activeTabId: rootTab.id,
      messages: [makeMessage('root-1')],
      streamingMessageId: null,
      chatError: null,
      realTokenCount: 7,
      messageQueue: ['later'],
      activeSessionId: 'session-1',
    });

    expect(rootTab.state.messages[0].id).toBe('root-1');
    expect(rootTab.state.queuedMessages).toEqual(['later']);
    expect(transition.activeSessionId).toBeNull();
    expect(transition.messageQueue).toEqual([]);
    expect(transition.messages).toHaveLength(1);
    expect(transition.tabs).toHaveLength(2);
  });

  it('should restore the active tab runtime state after closing a fork', () => {
    const manager = makeTabManager();
    const rootTab = manager.createRootTab('session-1');
    rootTab.state.messages = [makeMessage('root')];
    const { tab: forkTab } = manager.createForkTab();
    forkTab.state.messages = [makeMessage('fork')];
    forkTab.state.queuedMessages = ['fork-queued'];

    const transition = closeTabTransition(manager, forkTab.id);

    expect(transition).not.toBeNull();
    expect(transition?.activeTabId).toBe(rootTab.id);
    expect(transition?.messages[0].id).toBe('root');
    expect(transition?.activeSessionId).toBe('session-1');
  });

  it('should preserve the outgoing tab state before activating another tab', () => {
    const manager = makeTabManager();
    const rootTab = manager.createRootTab('session-1');
    rootTab.claudeSessionId = 'cli-root';
    const { tab: forkTab } = manager.createForkTab();
    forkTab.state.messages = [makeMessage('fork')];

    const transition = activateTabTransition(
      manager,
      [...manager.tabs],
      forkTab.id,
      rootTab.id,
      {
        messages: [makeMessage('fork-live')],
        streamingMessageId: 'stream-live',
        chatError: 'fork-error',
        realTokenCount: 13,
        messageQueue: ['queued-fork'],
        activeSessionId: null,
      },
    );

    expect(forkTab.state.messages[0].id).toBe('fork-live');
    expect(forkTab.state.streamingMessageId).toBe('stream-live');
    expect(forkTab.state.queuedMessages).toEqual(['queued-fork']);
    expect(transition?.activeTabId).toBe(rootTab.id);
    expect(transition?.activeSessionId).toBe('session-1');
  });
});
