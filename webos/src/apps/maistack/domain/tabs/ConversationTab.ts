// domain/tabs/ConversationTab.ts - Single conversation tab (Issue #110)
// Pure TS class — no framework deps. One ChatEngine + EngineEventProcessor per tab.

import type { ChatEngine } from '../chat/ChatEngine';
import type { EngineEventProcessor } from '../chat/EngineEventProcessor';
import type { Message } from '../chat/Message';
import type { TabType, TabState } from './types';
import { randomUUID } from '../../utils/uuid';

export interface ConversationTabOptions {
  type: TabType;
  label: string;
  engine: ChatEngine;
  eventProcessor: EngineEventProcessor;
  sessionId?: string | null;
  claudeSessionId?: string | null;
  parentClaudeSessionId?: string | null;
  initialMessages?: Message[];
}

export class ConversationTab {
  readonly id: string;
  readonly type: TabType;
  readonly label: string;

  sessionId: string | null;
  claudeSessionId: string | null;
  readonly parentClaudeSessionId: string | null;
  forkPending: boolean;

  readonly engine: ChatEngine;
  readonly eventProcessor: EngineEventProcessor;

  state: TabState;

  constructor(opts: ConversationTabOptions) {
    this.id = randomUUID();
    this.type = opts.type;
    this.label = opts.label;
    this.engine = opts.engine;
    this.eventProcessor = opts.eventProcessor;
    this.sessionId = opts.sessionId ?? null;
    this.claudeSessionId = opts.claudeSessionId ?? null;
    this.parentClaudeSessionId = opts.parentClaudeSessionId ?? null;
    this.forkPending = opts.type === 'fork';
    this.state = {
      messages: opts.initialMessages ? [...opts.initialMessages] : [],
      streamingMessageId: null,
      chatError: null,
      realTokenCount: null,
      queuedMessages: [],
    };
  }

  /** Called after the first fork message completes — captures the new CLI session ID. */
  markForkComplete(newCliSessionId: string): void {
    this.claudeSessionId = newCliSessionId;
    this.forkPending = false;
  }

  /** Cancel in-flight stream and clear engine history. */
  destroy(): void {
    if (this.sessionId) {
      this.engine.cancelMessage(this.sessionId);
      this.engine.clearHistory(this.sessionId);
    }
    this.state = {
      messages: [],
      streamingMessageId: null,
      chatError: null,
      realTokenCount: null,
      queuedMessages: [],
    };
  }
}
