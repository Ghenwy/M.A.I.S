// domain/tabs/TabManager.ts - Manages conversation tab lifecycle (Issue #110)
// Pure TS domain service — no framework deps. Injected via constructor deps.

import type { ChatEngine } from '../chat/ChatEngine';
import type { EngineEventProcessor } from '../chat/EngineEventProcessor';
import { ConversationTab } from './ConversationTab';

export interface TabManagerDeps {
  createEngine: () => ChatEngine;
  createEventProcessor: () => EngineEventProcessor;
}

export interface ForkResult {
  tab: ConversationTab;
  warning?: string;
}

export class TabManager {
  static readonly MAX_TABS = 3;
  static readonly FORK_WARNING_THRESHOLD = 30;

  private _tabs: ConversationTab[] = [];
  private _activeIndex = 0;
  private _forkCount = 0;

  constructor(private readonly deps: TabManagerDeps) {}

  get tabs(): readonly ConversationTab[] {
    return this._tabs;
  }

  get activeIndex(): number {
    return this._activeIndex;
  }

  createRootTab(sessionId?: string | null): ConversationTab {
    const tab = new ConversationTab({
      type: 'root',
      label: 'Root',
      engine: this.deps.createEngine(),
      eventProcessor: this.deps.createEventProcessor(),
      sessionId: sessionId ?? null,
    });
    this._tabs.push(tab);
    this._activeIndex = this._tabs.length - 1;
    return tab;
  }

  /**
   * Fork from the ROOT tab. Throws if at MAX_TABS or root has no session.
   * Always forks from root to avoid fork-of-fork complexity.
   * Returns warning if root message count exceeds FORK_WARNING_THRESHOLD.
   */
  createForkTab(): ForkResult {
    if (this._tabs.length >= TabManager.MAX_TABS) {
      throw new Error('MAX_TABS_REACHED');
    }

    // Always fork from the root tab (tabs[0]), not from the active fork tab.
    const parent = this._tabs[0];
    if (!parent) {
      throw new Error('NO_ACTIVE_TAB');
    }
    if (!parent.sessionId) {
      throw new Error('NO_SESSION_TO_FORK');
    }

    this._forkCount++;
    const label = `Fork ${this._forkCount}`;

    const tab = new ConversationTab({
      type: 'fork',
      label,
      engine: this.deps.createEngine(),
      eventProcessor: this.deps.createEventProcessor(),
      parentClaudeSessionId: parent.claudeSessionId,
      initialMessages: [...parent.state.messages],
    });

    this._tabs.push(tab);
    this._activeIndex = this._tabs.length - 1;

    const warning =
      parent.state.messages.length > TabManager.FORK_WARNING_THRESHOLD
        ? `Parent has ${parent.state.messages.length} messages. Fork may diverge significantly.`
        : undefined;

    return { tab, warning };
  }

  /**
   * Close a fork tab. Root tab cannot be closed.
   * If closing the active tab, revert activeIndex to root (0).
   */
  closeTab(tabId: string): void {
    const idx = this._tabs.findIndex((t) => t.id === tabId);
    if (idx === -1) return;

    const tab = this._tabs[idx];
    if (tab.type === 'root') return; // Root tab is permanent

    tab.destroy();
    this._tabs.splice(idx, 1);

    if (this._activeIndex === idx) {
      this._activeIndex = 0; // Closed active tab -> revert to root
    } else if (this._activeIndex > idx) {
      this._activeIndex--; // Shift down to maintain pointer
    }

    // Clamp to valid range
    if (this._activeIndex >= this._tabs.length) {
      this._activeIndex = Math.max(0, this._tabs.length - 1);
    }
  }

  getActiveTab(): ConversationTab | undefined {
    return this._tabs[this._activeIndex];
  }

  getTab(tabId: string): ConversationTab | undefined {
    return this._tabs.find((t) => t.id === tabId);
  }

  setActiveTab(tabId: string): void {
    const idx = this._tabs.findIndex((t) => t.id === tabId);
    if (idx !== -1) {
      this._activeIndex = idx;
    }
  }

  canCreateFork(): boolean {
    return this._tabs.length < TabManager.MAX_TABS;
  }

  destroyAll(): void {
    for (const tab of this._tabs) {
      if (tab.sessionId) {
        tab.engine.cancelMessage(tab.sessionId);
      }
    }
  }
}
