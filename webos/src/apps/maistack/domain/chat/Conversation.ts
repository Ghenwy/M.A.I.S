// Domain type for a conversation (collection of messages in a session).
// Pure types - no framework or infrastructure imports.

import type { Message } from './Message';

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
  providerId: string;
  model?: string;
}
