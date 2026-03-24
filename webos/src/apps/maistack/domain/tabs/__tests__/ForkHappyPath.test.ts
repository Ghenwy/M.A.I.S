import { describe, it, expect, vi } from 'vitest';
import { TabManager } from '../TabManager';
import { isCliFork, buildForkSendOptions } from '../ForkStrategy';
import type { ChatEngine } from '../../chat/ChatEngine';
import type { EngineEventProcessor } from '../../chat/EngineEventProcessor';
import type { Message } from '../../chat/Message';

// -- Mock factories (same pattern as TabManager.test.ts / TabIntegration.test.ts) --

const makeMessage = (id: string, content = 'msg'): Message => ({
  id,
  role: 'user',
  content,
  timestamp: Date.now(),
  conversationId: 'conv-root',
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

// -- Shared state across the sequential lifecycle tests --

let tabManager: TabManager;
let rootTab: ReturnType<TabManager['createRootTab']>;
let forkTab: ReturnType<TabManager['createForkTab']>['tab'];

const ROOT_SESSION_ID = 'session-root-001';
const ROOT_CLAUDE_SESSION_ID = 'cli-session-parent-abc';
const FORK_CLI_SESSION_ID = 'cli-session-fork-xyz';
const PROVIDER_ID = 'claude-cli';

describe('Fork Happy Path', () => {
  it('should create root tab with sessionId and populate messages', () => {
    tabManager = makeTabManager();
    rootTab = tabManager.createRootTab(ROOT_SESSION_ID);

    rootTab.claudeSessionId = ROOT_CLAUDE_SESSION_ID;
    rootTab.state.messages = [
      makeMessage('m1', 'Hello, what can you do?'),
      makeMessage('m2', 'I can help with coding tasks.'),
      makeMessage('m3', 'Great, let us explore that.'),
    ];

    expect(rootTab.type).toBe('root');
    expect(rootTab.sessionId).toBe(ROOT_SESSION_ID);
    expect(rootTab.claudeSessionId).toBe(ROOT_CLAUDE_SESSION_ID);
    expect(rootTab.state.messages).toHaveLength(3);
  });

  it('should confirm canCreateFork is true before forking', () => {
    const canFork = tabManager.canCreateFork();

    expect(canFork).toBe(true);
    expect(tabManager.tabs).toHaveLength(1);
  });

  it('should verify provider supports CLI fork via isCliFork', () => {
    const supported = isCliFork(PROVIDER_ID);

    expect(supported).toBe(true);
  });

  it('should build fork send options with resumeId and forkSession flag', () => {
    const sendOptions = buildForkSendOptions(
      ROOT_CLAUDE_SESSION_ID,
      'bypass',
    );

    expect(sendOptions.resumeId).toBe(ROOT_CLAUDE_SESSION_ID);
    expect(sendOptions.forkSession).toBe(true);
    expect(sendOptions.permissionMode).toBe('bypass');
  });

  it('should create fork tab via tabManager.createForkTab()', () => {
    const forkResult = tabManager.createForkTab();
    forkTab = forkResult.tab;

    expect(forkTab).toBeDefined();
    expect(forkResult.warning).toBeUndefined();
    expect(tabManager.tabs).toHaveLength(2);
  });

  it('should snapshot parent messages as independent copies in fork', () => {
    const forkMessages = forkTab.state.messages;
    const rootMessages = rootTab.state.messages;

    expect(forkMessages).toHaveLength(3);
    expect(forkMessages[0].id).toBe('m1');
    expect(forkMessages[1].id).toBe('m2');
    expect(forkMessages[2].id).toBe('m3');

    // Verify independence: mutating fork must not affect root
    forkMessages.push(makeMessage('fork-extra', 'fork-only message'));
    expect(rootMessages).toHaveLength(3);
  });

  it('should have fork in forkPending state with correct type and label', () => {
    expect(forkTab.forkPending).toBe(true);
    expect(forkTab.type).toBe('fork');
    expect(forkTab.label).toBe('Fork 1');
  });

  it('should set fork as the active tab', () => {
    const activeTab = expectPresent(tabManager.getActiveTab());

    expect(activeTab.id).toBe(forkTab.id);
    expect(tabManager.activeIndex).toBe(1);
  });

  it('should complete fork by calling markForkComplete with new CLI session ID', () => {
    forkTab.markForkComplete(FORK_CLI_SESSION_ID);

    expect(forkTab.forkPending).toBe(false);
    expect(forkTab.claudeSessionId).toBe(FORK_CLI_SESSION_ID);
  });

  it('should preserve parentClaudeSessionId as immutable after fork complete', () => {
    expect(forkTab.parentClaudeSessionId).toBe(ROOT_CLAUDE_SESSION_ID);
    expect(forkTab.claudeSessionId).not.toBe(forkTab.parentClaudeSessionId);
  });

  it('should keep root and fork states fully independent after fork completion', () => {
    // Add a message to fork -- root must remain unaffected
    const forkOnlyMessage = makeMessage('fork-m4', 'This is fork-only work');
    forkTab.state.messages.push(forkOnlyMessage);

    // Root still has exactly 3 original messages
    expect(rootTab.state.messages).toHaveLength(3);
    expect(rootTab.state.messages.map((m) => m.id)).toEqual(['m1', 'm2', 'm3']);

    // Fork has original 3 + the extra pushed in step 6 test + this one = 5
    const forkHasNewMessage = forkTab.state.messages.some(
      (m) => m.id === 'fork-m4',
    );
    expect(forkHasNewMessage).toBe(true);

    // Root state properties remain independent
    rootTab.state.chatError = 'root-error';
    expect(forkTab.state.chatError).toBeNull();
  });

  it('should clean up fork tab on close and revert to root', () => {
    const forkId = forkTab.id;
    forkTab.sessionId = 'fork-session-for-cleanup';

    tabManager.closeTab(forkId);

    // Verify tab list
    expect(tabManager.tabs).toHaveLength(1);
    expect(tabManager.tabs[0].type).toBe('root');

    // Verify active tab reverted to root
    const activeAfterClose = expectPresent(tabManager.getActiveTab());
    expect(activeAfterClose.id).toBe(rootTab.id);
    expect(activeAfterClose.type).toBe('root');

    // Verify fork state was destroyed (cleared by destroy())
    expect(forkTab.state.messages).toEqual([]);
    expect(forkTab.state.streamingMessageId).toBeNull();
    expect(forkTab.state.chatError).toBeNull();
  });
});
