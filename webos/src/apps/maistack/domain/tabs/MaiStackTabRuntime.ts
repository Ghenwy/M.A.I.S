import type { Message } from '../chat/Message';
import type { ConversationTab } from './ConversationTab';
import type { TabManager } from './TabManager';

export interface MaiStackTabStateSnapshot {
  messages: Message[];
  streamingMessageId: string | null;
  chatError: string | null;
  realTokenCount: number | null;
  messageQueue: string[];
  activeSessionId: string | null;
}

export interface MaiStackTabTransition extends MaiStackTabStateSnapshot {
  tabs: ConversationTab[];
  activeTabId: string;
}

interface CreateForkTransitionInput extends MaiStackTabStateSnapshot {
  tabManager: TabManager;
  tabs: ConversationTab[];
  activeTabId: string;
}

export function snapshotRuntimeStateToTab(
  tab: ConversationTab | undefined,
  snapshot: MaiStackTabStateSnapshot,
): void {
  if (!tab) return;

  tab.state.messages = [...snapshot.messages];
  tab.state.streamingMessageId = snapshot.streamingMessageId;
  tab.state.chatError = snapshot.chatError;
  tab.state.realTokenCount = snapshot.realTokenCount;
  tab.state.queuedMessages = [...snapshot.messageQueue];
}

export function readRuntimeStateFromTab(tab: ConversationTab): MaiStackTabStateSnapshot {
  return {
    messages: [...tab.state.messages],
    streamingMessageId: tab.state.streamingMessageId,
    chatError: tab.state.chatError,
    realTokenCount: tab.state.realTokenCount,
    messageQueue: [...tab.state.queuedMessages],
    activeSessionId: tab.sessionId,
  };
}

export function createForkTransition(
  input: CreateForkTransitionInput,
): { transition: MaiStackTabTransition; warning?: string } {
  const previousTab = input.tabs.find((tab) => tab.id === input.activeTabId);
  snapshotRuntimeStateToTab(previousTab, input);

  const { tab, warning } = input.tabManager.createForkTab();
  const transition: MaiStackTabTransition = {
    tabs: [...input.tabManager.tabs],
    activeTabId: tab.id,
    messages: [...tab.state.messages],
    streamingMessageId: null,
    chatError: null,
    realTokenCount: null,
    messageQueue: [],
    activeSessionId: null,
  };

  return { transition, warning };
}

export function closeTabTransition(
  tabManager: TabManager,
  tabId: string,
): MaiStackTabTransition | null {
  tabManager.closeTab(tabId);
  const activeTab = tabManager.getActiveTab();
  if (!activeTab) return null;

  return {
    tabs: [...tabManager.tabs],
    activeTabId: activeTab.id,
    ...readRuntimeStateFromTab(activeTab),
  };
}

export function activateTabTransition(
  tabManager: TabManager,
  tabs: ConversationTab[],
  activeTabId: string,
  nextTabId: string,
  snapshot: MaiStackTabStateSnapshot,
): MaiStackTabTransition | null {
  const previousTab = tabs.find((tab) => tab.id === activeTabId);
  snapshotRuntimeStateToTab(previousTab, snapshot);

  tabManager.setActiveTab(nextTabId);
  const activeTab = tabManager.getTab(nextTabId);
  if (!activeTab) return null;

  return {
    tabs: [...tabManager.tabs],
    activeTabId: nextTabId,
    ...readRuntimeStateFromTab(activeTab),
  };
}
