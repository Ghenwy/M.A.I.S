/**
 * EngineEventProcessor - Domain service for processing ChatEngine events
 * Pure TypeScript - no Svelte imports (hexagonal architecture)
 */

import type { Message } from './Message';
import type { SessionManager } from '../sessions/SessionManager';
import type { SessionMeta } from '../sessions/SessionManager';
import type { ChatEvent } from './ChatEngine';
import { retryAsync } from '../persistence/RetryWriter';

export interface ProcessorState {
  messages: Message[];
  streamingMessageId: string | null;
  chatError: string | null;
}

export interface EventProcessorDeps {
  sessionManager: SessionManager;
  /** Called when a persistence operation fails after all retries. */
  onPersistenceError?: (op: string, error: unknown) => void;
}

/**
 * Processes ChatEngine events and produces state updates
 * Handles message lifecycle, persistence, and error states
 */
export class EngineEventProcessor {
  constructor(private deps: EventProcessorDeps) {}

  /**
   * Process a single ChatEngine event and return new state.
   * @param currentPermissionMode - Active permission mode; passed to persist mode changes alongside claudeSessionId.
   */
  processEvent(
    event: ChatEvent,
    currentState: ProcessorState,
    activeSessionId: string | null,
    sessions: SessionMeta[],
    currentPermissionMode?: string
  ): ProcessorState {
    switch (event.type) {
      case 'message:start':
        return this.handleMessageStart(event, currentState);

      case 'message:update':
        return this.handleMessageUpdate(event, currentState);

      case 'message:done':
        this.handleMessageDoneAsync(event, activeSessionId, sessions, currentPermissionMode);
        return this.handleMessageDone(event, currentState);

      case 'message:error':
        return this.handleError(event, currentState);

      default:
        return currentState;
    }
  }

  private handleMessageStart(
    event: ChatEvent,
    currentState: ProcessorState
  ): ProcessorState {
    if (!event.message) {
      return currentState;
    }

    return {
      messages: [...currentState.messages, event.message],
      streamingMessageId: event.message.id,
      chatError: null,
    };
  }

  private handleMessageUpdate(
    event: ChatEvent,
    currentState: ProcessorState
  ): ProcessorState {
    const msg = event.message;
    if (!msg) {
      return currentState;
    }

    const exists = currentState.messages.some((m) => m.id === msg.id);

    return {
      ...currentState,
      messages: exists
        ? currentState.messages.map((m) => (m.id === msg.id ? msg : m))
        : [...currentState.messages, msg],
    };
  }

  private handleMessageDone(
    event: ChatEvent,
    currentState: ProcessorState
  ): ProcessorState {
    const msg = event.message;
    if (!msg) {
      return { ...currentState, streamingMessageId: null };
    }

    const exists = currentState.messages.some((m) => m.id === msg.id);

    return {
      messages: exists
        ? currentState.messages.map((m) => (m.id === msg.id ? msg : m))
        : [...currentState.messages, msg],
      streamingMessageId: null,
      chatError: null,
    };
  }

  /**
   * Async side effects for message:done (persistence).
   * Persists claudeSessionId when changed and permissionMode whenever provided.
   * Fire-and-forget — does not block state update.
   */
  private handleMessageDoneAsync(
    event: ChatEvent,
    activeSessionId: string | null,
    sessions: SessionMeta[],
    currentPermissionMode?: string
  ): void {
    if (!event.message || !activeSessionId) {
      return;
    }

    // Persist message (with retry)
    const msg = event.message;
    retryAsync(() => this.deps.sessionManager.saveMessage(activeSessionId, msg)).catch((e) => {
      console.debug('[EngineEventProcessor] save failed after retries:', e);
      this.deps.onPersistenceError?.('save', e);
    });

    // Persist session meta: claudeSessionId and/or permissionMode when changed.
    const idx = sessions.findIndex((s) => s.id === activeSessionId);
    if (idx === -1) return;

    const storedSessionId = sessions[idx].claudeSessionId;
    const storedPermMode = sessions[idx].permissionMode;

    const sessionIdChanged = event.sessionId && (!storedSessionId || storedSessionId !== event.sessionId);
    const permModeChanged = currentPermissionMode !== undefined && storedPermMode !== currentPermissionMode;

    if (!sessionIdChanged && !permModeChanged) return;

    const updates: Partial<SessionMeta> = {};
    if (sessionIdChanged && event.sessionId) updates.claudeSessionId = event.sessionId;
    if (permModeChanged) updates.permissionMode = currentPermissionMode;

    retryAsync(() =>
      this.deps.sessionManager.updateMeta(activeSessionId, updates)
    ).catch((e: unknown) => {
      console.debug('[EngineEventProcessor] meta update failed after retries:', e);
      this.deps.onPersistenceError?.('meta-update', e);
    });
  }

  private handleError(
    event: ChatEvent,
    currentState: ProcessorState
  ): ProcessorState {
    return {
      ...currentState,
      streamingMessageId: null,
      chatError: event.error ?? 'An error occurred',
    };
  }

  /**
   * Reset error state (typically before new send)
   */
  clearError(currentState: ProcessorState): ProcessorState {
    return { ...currentState, chatError: null };
  }

  /**
   * Set error state (typically for send failures)
   */
  setError(currentState: ProcessorState, error: string): ProcessorState {
    return { ...currentState, chatError: error };
  }
}
