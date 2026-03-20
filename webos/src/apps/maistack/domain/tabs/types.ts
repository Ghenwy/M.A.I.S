// domain/tabs/types.ts - Tab domain types (Issue #110)
// No framework deps — pure domain definitions.

import type { Message } from '../chat/Message';

export type TabType = 'root' | 'fork';

export interface TabState {
  messages: Message[];
  streamingMessageId: string | null;
  chatError: string | null;
  realTokenCount: number | null;
  queuedMessages: string[];
}
