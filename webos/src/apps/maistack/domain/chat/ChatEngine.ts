// ChatEngine: pure domain service for chat operations.
// No framework deps, no I/O. ProviderAdapter injected via constructor.

import type { ProviderAdapter, SendOptions, StreamChunk } from '../providers/ProviderAdapter';
import type { Message } from './Message';
import { randomUUID } from '../../utils/uuid';

export type ChatEventType = 'message:start' | 'message:chunk' | 'message:done' | 'message:error' | 'history:clear';

export interface ChatEvent {
  type: ChatEventType;
  message?: Message;
  chunk?: StreamChunk;
  conversationId?: string;
  error?: string;
  sessionId?: string;  // Claude CLI session ID, present on message:done
}

export type ChatEventCallback = (event: ChatEvent) => void;

export class ChatEngine {
  private history: Map<string, Message[]> = new Map();
  private listeners: ChatEventCallback[] = [];

  constructor(private provider: ProviderAdapter) {}

  // Register a provider as active for a given conversation.
  setProvider(provider: ProviderAdapter): void {
    this.provider = provider;
  }

  // Subscribe to chat events (streaming chunks, errors, completion).
  onEvent(cb: ChatEventCallback): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }

  private emit(event: ChatEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  async sendMessage(
    content: string,
    conversationId: string,
    opts?: SendOptions,
  ): Promise<Message> {
    const userMessage: Message = {
      id: randomUUID(),
      role: 'user',
      content,
      timestamp: Date.now(),
      conversationId,
    };

    const history = this.history.get(conversationId) ?? [];
    history.push(userMessage);
    this.history.set(conversationId, history);

    const assistantId = randomUUID();
    let assistantContent = '';
    let doneSessionId: string | undefined;

    const assistantMessage: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      conversationId,
      toolUses: [],
    };

    this.emit({ type: 'message:start', message: assistantMessage, conversationId });

    try {
      for await (const chunk of this.provider.send(content, conversationId, opts)) {
        if (chunk.type === 'text' && chunk.text !== undefined) {
          assistantContent += chunk.text;
          this.emit({ type: 'message:chunk', chunk, conversationId });
        } else if (chunk.type === 'tool_use') {
          this.emit({ type: 'message:chunk', chunk, conversationId });
        } else if (chunk.type === 'error') {
          this.emit({ type: 'message:error', error: chunk.error, conversationId });
          throw new Error(chunk.error ?? 'Provider error');
        } else if (chunk.type === 'done') {
          doneSessionId = chunk.sessionId;
          break;
        }
      }
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      this.emit({ type: 'message:error', error: errorMsg, conversationId });
      throw err;
    }

    assistantMessage.content = assistantContent;
    history.push(assistantMessage);
    this.history.set(conversationId, history);

    this.emit({ type: 'message:done', message: assistantMessage, conversationId, sessionId: doneSessionId });
    return assistantMessage;
  }

  cancelMessage(conversationId: string): void {
    this.provider.cancel(conversationId);
  }

  getHistory(conversationId: string): readonly Message[] {
    return this.history.get(conversationId) ?? [];
  }

  clearHistory(conversationId: string): void {
    this.history.delete(conversationId);
    this.emit({ type: 'history:clear', conversationId });
  }
}
