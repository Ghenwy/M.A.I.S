/**
 * SessionOrchestrator - Domain service for session lifecycle operations
 * Pure TypeScript - no Svelte imports (hexagonal architecture)
 */

import type { SessionManager } from './SessionManager';
import type { SessionMeta } from './SessionManager';
import type { ChatEngine } from '../chat/ChatEngine';

export interface SessionOrchestratorDeps {
  sessionManager: SessionManager;
  engine: ChatEngine;
}

export interface SessionState {
  sessions: SessionMeta[];
  activeSessionId: string | null;
}

/**
 * Orchestrates session operations (new, load, rename, favorite, delete)
 * while maintaining consistency between SessionManager, ChatEngine, and UI state
 */
export class SessionOrchestrator {
  constructor(private deps: SessionOrchestratorDeps) {}

  /**
   * Create a new chat session
   * Cancels any active stream, creates session, clears engine history
   */
  async handleNewChat(
    currentState: SessionState,
    providerId: string,
    conversationId: string | null
  ): Promise<SessionState> {
    const { sessionManager, engine } = this.deps;

    // Cancel ongoing stream if exists
    if (conversationId) {
      engine.cancelMessage(conversationId);
    }

    const meta = await sessionManager.createSession(providerId);
    const sessions = [meta, ...currentState.sessions];
    const activeSessionId = meta.id;

    engine.clearHistory(meta.id);

    return { sessions, activeSessionId };
  }

  /**
   * Load an existing session
   * Cancels active stream, loads messages, restores engine history
   */
  async handleLoadSession(
    currentState: SessionState,
    sessionId: string,
    conversationId: string | null
  ): Promise<SessionState | null> {
    const { sessionManager, engine } = this.deps;

    if (sessionId === currentState.activeSessionId) {
      return null;
    }

    // Cancel ongoing stream if exists
    if (conversationId) {
      engine.cancelMessage(conversationId);
    }

    const session = await sessionManager.loadSession(sessionId);
    if (!session) {
      return null;
    }

    engine.replaceHistory(sessionId, session.messages);

    return {
      sessions: currentState.sessions,
      activeSessionId: session.id,
    };
  }

  /**
   * Rename a session (optimistic UI update + async persist)
   */
  async handleRenameSession(
    currentState: SessionState,
    sessionId: string,
    newTitle: string
  ): Promise<SessionState> {
    const { sessionManager } = this.deps;

    const title = newTitle.trim();
    if (!title) {
      return currentState;
    }

    const sessions = currentState.sessions.map((s) =>
      s.id === sessionId ? { ...s, title } : s
    );

    // Async persist - don't await
    sessionManager.updateMeta(sessionId, { title }).catch((e) =>
      console.warn('[SessionOrchestrator] rename failed:', e)
    );

    return { sessions, activeSessionId: currentState.activeSessionId };
  }

  /**
   * Toggle favorite status (optimistic UI update + async persist + resort)
   */
  async handleToggleFavorite(
    currentState: SessionState,
    sessionId: string
  ): Promise<SessionState> {
    const { sessionManager } = this.deps;

    const idx = currentState.sessions.findIndex((s) => s.id === sessionId);
    if (idx === -1) {
      return currentState;
    }

    const newFav = !(currentState.sessions[idx].favorite ?? false);
    const sessions = currentState.sessions
      .map((s) => (s.id === sessionId ? { ...s, favorite: newFav } : s))
      .sort((a, b) => {
        const aF = a.favorite ?? false,
          bF = b.favorite ?? false;
        if (aF !== bF) return aF ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });

    // Async persist - don't await
    sessionManager.updateMeta(sessionId, { favorite: newFav }).catch((e) =>
      console.warn('[SessionOrchestrator] favorite failed:', e)
    );

    return { sessions, activeSessionId: currentState.activeSessionId };
  }

  /**
   * Delete a session
   */
  async handleDeleteSession(
    currentState: SessionState,
    sessionId: string
  ): Promise<SessionState> {
    const { sessionManager, engine } = this.deps;

    await sessionManager.deleteSession(sessionId);

    const sessions = currentState.sessions.filter((s) => s.id !== sessionId);
    const activeSessionId =
      currentState.activeSessionId === sessionId ? null : currentState.activeSessionId;

    // Clear engine history if deleting active session
    if (currentState.activeSessionId === sessionId) {
      engine.clearHistory(sessionId);
    }

    return { sessions, activeSessionId };
  }

  /**
   * Update session title from first user message (called during send)
   */
  async updateSessionTitleFromFirstMessage(
    currentState: SessionState,
    conversationId: string,
    firstMessage: string
  ): Promise<SessionState> {
    const { sessionManager } = this.deps;

    const sessionIdx = currentState.sessions.findIndex((s) => s.id === conversationId);
    if (sessionIdx === -1 || currentState.sessions[sessionIdx].messageCount > 0) {
      return currentState;
    }

    const titlePreview = firstMessage.slice(0, 60) + (firstMessage.length > 60 ? '...' : '');
    const sessions = currentState.sessions.map((s, i) =>
      i === sessionIdx
        ? { ...s, title: titlePreview, messageCount: s.messageCount + 1 }
        : s
    );

    // Async persist - don't await
    sessionManager.updateMeta(conversationId, { title: titlePreview }).catch((e) =>
      console.warn('[SessionOrchestrator] title update failed:', e)
    );

    return { sessions, activeSessionId: currentState.activeSessionId };
  }

  /**
   * Persist Claude CLI session ID after message completion
   */
  async persistClaudeSessionId(
    currentState: SessionState,
    conversationId: string,
    claudeSessionId: string
  ): Promise<SessionState> {
    const { sessionManager } = this.deps;

    const idx = currentState.sessions.findIndex((s) => s.id === conversationId);
    if (idx === -1 || currentState.sessions[idx].claudeSessionId) {
      return currentState;
    }

    const sessions = currentState.sessions.map((s, i) =>
      i === idx ? { ...s, claudeSessionId } : s
    );

    // Async persist - don't await
    sessionManager.updateMeta(conversationId, { claudeSessionId }).catch((e) =>
      console.warn('[SessionOrchestrator] claudeSessionId update failed:', e)
    );

    return { sessions, activeSessionId: currentState.activeSessionId };
  }
}
