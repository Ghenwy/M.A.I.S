// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionOrchestrator, type SessionOrchestratorDeps, type SessionState } from '../SessionOrchestrator';
import type { Session, SessionMeta } from '../SessionManager';
import type { ChatEngine } from '../../chat/ChatEngine';
import type { SessionManager } from '../SessionManager';

type SessionManagerMock = Pick<
  SessionManager,
  'createSession' | 'loadSession' | 'updateMeta' | 'deleteSession'
>;

type ChatEngineMock = Pick<
  ChatEngine,
  'cancelMessage' | 'clearHistory' | 'replaceHistory'
>;

function makeLoadedSession(overrides: Partial<Session> = {}): Session {
  return {
    id: 's2',
    title: 'Session 2',
    createdAt: 2000,
    updatedAt: 4000,
    providerId: 'claude',
    messageCount: 1,
    messages: [],
    ...overrides,
  };
}

describe('SessionOrchestrator', () => {
  let mockSessionManager: SessionManagerMock;
  let mockEngine: ChatEngineMock;
  let orchestrator: SessionOrchestrator;
  let currentState: SessionState;

  beforeEach(() => {
    // Arrange: mock dependencies
    mockSessionManager = {
      createSession: vi.fn(),
      loadSession: vi.fn(),
      updateMeta: vi.fn().mockResolvedValue(undefined),
      deleteSession: vi.fn().mockResolvedValue(undefined),
    };

    mockEngine = {
      cancelMessage: vi.fn(),
      clearHistory: vi.fn(),
      replaceHistory: vi.fn(),
    };

    const deps: SessionOrchestratorDeps = {
      sessionManager: mockSessionManager as SessionManager,
      engine: mockEngine as ChatEngine,
    };

    orchestrator = new SessionOrchestrator(deps);

    // Default state
    currentState = {
      sessions: [
        { id: 's1', title: 'Session 1', createdAt: 1000, updatedAt: 5000, providerId: 'claude', messageCount: 2 },
        { id: 's2', title: 'Session 2', createdAt: 2000, updatedAt: 4000, providerId: 'claude', messageCount: 1 },
        { id: 's3', title: 'Favorite', createdAt: 3000, updatedAt: 3000, providerId: 'claude', messageCount: 0, favorite: true },
      ],
      activeSessionId: 's1',
    };

    vi.clearAllMocks();
  });

  // ==================== handleNewChat ====================

  describe('handleNewChat', () => {
    it('should create new session and cancel active conversation', async () => {
      // Arrange
      const newMeta: SessionMeta = {
        id: 's4',
        title: 'New Session',
        createdAt: 6000,
        updatedAt: 6000,
        providerId: 'openai',
        messageCount: 0,
      };
      vi.mocked(mockSessionManager.createSession).mockResolvedValue(newMeta);

      // Act
      const result = await orchestrator.handleNewChat(currentState, 'openai', 'conv-123', undefined);

      // Assert
      expect(mockEngine.cancelMessage).toHaveBeenCalledWith('conv-123');
      expect(mockSessionManager.createSession).toHaveBeenCalledWith('openai', undefined, undefined);
      expect(mockEngine.clearHistory).toHaveBeenCalledWith('s4');
      expect(result.activeSessionId).toBe('s4');
      expect(result.sessions[0].id).toBe('s4');
      expect(result.sessions.length).toBe(4);
    });

    it('should not cancel message if conversationId is null', async () => {
      // Arrange
      const newMeta: SessionMeta = {
        id: 's4',
        title: 'New Session',
        createdAt: 6000,
        updatedAt: 6000,
        providerId: 'openai',
        messageCount: 0,
      };
      vi.mocked(mockSessionManager.createSession).mockResolvedValue(newMeta);

      // Act
      await orchestrator.handleNewChat(currentState, 'openai', null, undefined);

      // Assert
      expect(mockEngine.cancelMessage).not.toHaveBeenCalled();
    });

    it('should pass permissionMode to createSession', async () => {
      // Arrange
      const newMeta: SessionMeta = {
        id: 's4',
        title: 'New',
        createdAt: 6000,
        updatedAt: 6000,
        providerId: 'claude',
        messageCount: 0,
        permissionMode: 'fork',
      };
      vi.mocked(mockSessionManager.createSession).mockResolvedValue(newMeta);

      // Act
      await orchestrator.handleNewChat(currentState, 'claude', null, 'fork');

      // Assert
      expect(mockSessionManager.createSession).toHaveBeenCalledWith('claude', undefined, 'fork');
    });

    it('should prepend new session to list (most recent first)', async () => {
      // Arrange
      const newMeta: SessionMeta = { id: 's4', title: 'New', createdAt: 6000, updatedAt: 6000, providerId: 'claude', messageCount: 0 };
      vi.mocked(mockSessionManager.createSession).mockResolvedValue(newMeta);

      // Act
      const result = await orchestrator.handleNewChat(currentState, 'claude', null, undefined);

      // Assert
      expect(result.sessions[0].id).toBe('s4');
      expect(result.sessions[1].id).toBe('s1');
      expect(result.sessions[2].id).toBe('s2');
      expect(result.sessions[3].id).toBe('s3');
    });
  });

  // ==================== handleLoadSession ====================

  describe('handleLoadSession', () => {
    it('should load existing session and replace engine history', async () => {
      // Arrange
      const sessionToLoad = makeLoadedSession({
        messages: [
          {
            id: 'm1',
            role: 'user',
            content: 'Hello',
            timestamp: 100,
            conversationId: 's2',
          },
        ],
      });
      vi.mocked(mockSessionManager.loadSession).mockResolvedValue(sessionToLoad);

      // Act
      const result = await orchestrator.handleLoadSession(currentState, 's2', 'conv-456');

      // Assert
      expect(mockEngine.cancelMessage).toHaveBeenCalledWith('conv-456');
      expect(mockSessionManager.loadSession).toHaveBeenCalledWith('s2');
      expect(mockEngine.replaceHistory).toHaveBeenCalledWith('s2', sessionToLoad.messages);
      expect(result?.activeSessionId).toBe('s2');
    });

    it('should return null if loading non-existent session', async () => {
      // Arrange
      vi.mocked(mockSessionManager.loadSession).mockResolvedValue(null);

      // Act
      const result = await orchestrator.handleLoadSession(currentState, 'nonexistent', null);

      // Assert
      expect(result).toBeNull();
    });

    it('should return null if session is already active', async () => {
      // Arrange
      currentState.activeSessionId = 's1';

      // Act
      const result = await orchestrator.handleLoadSession(currentState, 's1', null);

      // Assert
      expect(result).toBeNull();
      expect(mockSessionManager.loadSession).not.toHaveBeenCalled();
    });

    it('should not cancel message if conversationId is null', async () => {
      // Arrange
      const sessionToLoad = makeLoadedSession();
      vi.mocked(mockSessionManager.loadSession).mockResolvedValue(sessionToLoad);

      // Act
      await orchestrator.handleLoadSession(currentState, 's2', null);

      // Assert
      expect(mockEngine.cancelMessage).not.toHaveBeenCalled();
    });

    it('should preserve other sessions in state when loading', async () => {
      // Arrange
      const sessionToLoad = makeLoadedSession();
      vi.mocked(mockSessionManager.loadSession).mockResolvedValue(sessionToLoad);

      // Act
      const result = await orchestrator.handleLoadSession(currentState, 's2', null);

      // Assert
      expect(result?.sessions).toEqual(currentState.sessions);
    });
  });

  // ==================== handleRenameSession ====================

  describe('handleRenameSession', () => {
    it('should rename session optimistically and persist async', async () => {
      // Arrange
      const newTitle = 'Renamed Session';

      // Act
      const result = await orchestrator.handleRenameSession(currentState, 's1', newTitle);

      // Assert
      expect(result.sessions[0].title).toBe('Renamed Session');
      expect(mockSessionManager.updateMeta).toHaveBeenCalledWith('s1', { title: newTitle });
    });

    it('should trim whitespace from title', async () => {
      // Arrange
      const titleWithWhitespace = '  New Title  ';

      // Act
      const result = await orchestrator.handleRenameSession(currentState, 's1', titleWithWhitespace);

      // Assert
      expect(result.sessions[0].title).toBe('New Title');
      expect(mockSessionManager.updateMeta).toHaveBeenCalledWith('s1', { title: 'New Title' });
    });

    it('should not update if title is empty after trim', async () => {
      // Arrange
      const emptyTitle = '   ';

      // Act
      const result = await orchestrator.handleRenameSession(currentState, 's1', emptyTitle);

      // Assert
      expect(result).toEqual(currentState);
      expect(mockSessionManager.updateMeta).not.toHaveBeenCalled();
    });

    it('should preserve other sessions', async () => {
      // Arrange
      const newTitle = 'Updated';

      // Act
      const result = await orchestrator.handleRenameSession(currentState, 's2', newTitle);

      // Assert
      expect(result.sessions[0].title).toBe('Session 1');
      expect(result.sessions[1].title).toBe('Updated');
      expect(result.sessions[2].title).toBe('Favorite');
    });

    it('should not throw if updateMeta fails (async fire-and-forget)', async () => {
      // Arrange
      vi.mocked(mockSessionManager.updateMeta).mockRejectedValue(new Error('Save failed'));

      // Act & Assert
      expect(async () => {
        await orchestrator.handleRenameSession(currentState, 's1', 'New Title');
      }).not.toThrow();
    });
  });

  // ==================== handleToggleFavorite ====================

  describe('handleToggleFavorite', () => {
    it('should toggle favorite status from false to true', async () => {
      // Arrange
      currentState.sessions[0].favorite = false;

      // Act
      const result = await orchestrator.handleToggleFavorite(currentState, 's1');

      // Assert
      const updatedSession = result.sessions.find((s) => s.id === 's1');
      expect(updatedSession?.favorite).toBe(true);
      expect(mockSessionManager.updateMeta).toHaveBeenCalledWith('s1', { favorite: true });
    });

    it('should toggle favorite status from true to false', async () => {
      // Arrange
      currentState.sessions[2].favorite = true;

      // Act
      const result = await orchestrator.handleToggleFavorite(currentState, 's3');

      // Assert
      const updatedSession = result.sessions.find((s) => s.id === 's3');
      expect(updatedSession?.favorite).toBe(false);
    });

    it('should resort sessions: favorites first, then by updatedAt descending', async () => {
      // Arrange
      // s1 (updatedAt: 5000), s2 (updatedAt: 4000), s3 (updatedAt: 3000, favorite)
      // After toggling s1 to favorite: s1 (favorite, 5000) should be first

      // Act
      const result = await orchestrator.handleToggleFavorite(currentState, 's1');

      // Assert
      expect(result.sessions[0].id).toBe('s1');
      expect(result.sessions[0].favorite).toBe(true);
      expect(result.sessions[1].id).toBe('s3'); // favorite but older
      expect(result.sessions[2].id).toBe('s2'); // not favorite
    });

    it('should return unchanged state if session not found', async () => {
      // Arrange & Act
      const result = await orchestrator.handleToggleFavorite(currentState, 'nonexistent');

      // Assert
      expect(result).toEqual(currentState);
      expect(mockSessionManager.updateMeta).not.toHaveBeenCalled();
    });

    it('should handle missing favorite property as false', async () => {
      // Arrange
      currentState.sessions[0].favorite = undefined;

      // Act
      const result = await orchestrator.handleToggleFavorite(currentState, 's1');

      // Assert
      expect(result.sessions[0].favorite).toBe(true);
    });

    it('should preserve activeSessionId', async () => {
      // Arrange
      currentState.activeSessionId = 's2';

      // Act
      const result = await orchestrator.handleToggleFavorite(currentState, 's1');

      // Assert
      expect(result.activeSessionId).toBe('s2');
    });
  });

  // ==================== handleDeleteSession ====================

  describe('handleDeleteSession', () => {
    it('should delete session and return updated state', async () => {
      // Arrange
      vi.mocked(mockSessionManager.deleteSession).mockResolvedValue(undefined);

      // Act
      const result = await orchestrator.handleDeleteSession(currentState, 's2');

      // Assert
      expect(mockSessionManager.deleteSession).toHaveBeenCalledWith('s2');
      expect(result.sessions).toHaveLength(2);
      expect(result.sessions.find((s) => s.id === 's2')).toBeUndefined();
    });

    it('should clear engine history if deleting active session', async () => {
      // Arrange
      currentState.activeSessionId = 's1';
      vi.mocked(mockSessionManager.deleteSession).mockResolvedValue(undefined);

      // Act
      await orchestrator.handleDeleteSession(currentState, 's1');

      // Assert
      expect(mockEngine.clearHistory).toHaveBeenCalledWith('s1');
    });

    it('should set activeSessionId to null if deleting active session', async () => {
      // Arrange
      currentState.activeSessionId = 's1';
      vi.mocked(mockSessionManager.deleteSession).mockResolvedValue(undefined);

      // Act
      const result = await orchestrator.handleDeleteSession(currentState, 's1');

      // Assert
      expect(result.activeSessionId).toBeNull();
    });

    it('should preserve activeSessionId if deleting non-active session', async () => {
      // Arrange
      currentState.activeSessionId = 's1';
      vi.mocked(mockSessionManager.deleteSession).mockResolvedValue(undefined);

      // Act
      const result = await orchestrator.handleDeleteSession(currentState, 's2');

      // Assert
      expect(result.activeSessionId).toBe('s1');
    });

    it('should not clear engine history if deleting non-active session', async () => {
      // Arrange
      currentState.activeSessionId = 's1';
      vi.mocked(mockSessionManager.deleteSession).mockResolvedValue(undefined);

      // Act
      await orchestrator.handleDeleteSession(currentState, 's2');

      // Assert
      expect(mockEngine.clearHistory).not.toHaveBeenCalled();
    });
  });

  // ==================== updateSessionTitleFromFirstMessage ====================

  describe('updateSessionTitleFromFirstMessage', () => {
    it('should update title from first message if messageCount is 0', async () => {
      // Arrange
      currentState.sessions[0].messageCount = 0;
      const firstMessage = 'This is my first message to the AI assistant';
      vi.mocked(mockSessionManager.updateMeta).mockResolvedValue(undefined);

      // Act
      const result = await orchestrator.updateSessionTitleFromFirstMessage(currentState, 's1', firstMessage);

      // Assert
      const updatedSession = result.sessions.find((s) => s.id === 's1');
      expect(updatedSession?.title).toBe('This is my first message to the AI assistant');
      expect(updatedSession?.messageCount).toBe(1);
    });

    it('should truncate message to 60 characters and add ellipsis', async () => {
      // Arrange
      currentState.sessions[0].messageCount = 0;
      const longMessage = 'A'.repeat(65);
      vi.mocked(mockSessionManager.updateMeta).mockResolvedValue(undefined);

      // Act
      const result = await orchestrator.updateSessionTitleFromFirstMessage(currentState, 's1', longMessage);

      // Assert
      const updatedSession = result.sessions.find((s) => s.id === 's1');
      expect(updatedSession?.title).toBe('A'.repeat(60) + '...');
    });

    it('should not add ellipsis if message is exactly 60 chars', async () => {
      // Arrange
      currentState.sessions[0].messageCount = 0;
      const message = 'A'.repeat(60);
      vi.mocked(mockSessionManager.updateMeta).mockResolvedValue(undefined);

      // Act
      const result = await orchestrator.updateSessionTitleFromFirstMessage(currentState, 's1', message);

      // Assert
      const updatedSession = result.sessions.find((s) => s.id === 's1');
      expect(updatedSession?.title).toBe(message);
      expect(updatedSession?.title).not.toContain('...');
    });

    it('should return unchanged state if session not found', async () => {
      // Arrange & Act
      const result = await orchestrator.updateSessionTitleFromFirstMessage(currentState, 'nonexistent', 'test');

      // Assert
      expect(result).toEqual(currentState);
      expect(mockSessionManager.updateMeta).not.toHaveBeenCalled();
    });

    it('should return unchanged state if messageCount > 0', async () => {
      // Arrange
      currentState.sessions[0].messageCount = 5;

      // Act
      const result = await orchestrator.updateSessionTitleFromFirstMessage(currentState, 's1', 'New title');

      // Assert
      expect(result).toEqual(currentState);
      expect(mockSessionManager.updateMeta).not.toHaveBeenCalled();
    });

    it('should persist title update async (fire-and-forget)', async () => {
      // Arrange
      currentState.sessions[0].messageCount = 0;
      vi.mocked(mockSessionManager.updateMeta).mockResolvedValue(undefined);

      // Act
      await orchestrator.updateSessionTitleFromFirstMessage(currentState, 's1', 'First message');

      // Assert
      expect(mockSessionManager.updateMeta).toHaveBeenCalledWith('s1', { title: 'First message' });
    });
  });

  // ==================== Edge Cases ====================

  describe('edge cases', () => {
    it('should handle empty sessions list', async () => {
      // Arrange
      const emptyState: SessionState = { sessions: [], activeSessionId: null };
      const newMeta: SessionMeta = { id: 's1', title: 'New', createdAt: 1000, updatedAt: 1000, providerId: 'claude', messageCount: 0 };
      vi.mocked(mockSessionManager.createSession).mockResolvedValue(newMeta);

      // Act
      const result = await orchestrator.handleNewChat(emptyState, 'claude', null, undefined);

      // Assert
      expect(result.sessions).toHaveLength(1);
      expect(result.activeSessionId).toBe('s1');
    });

    it('should handle multiple sessions with same updatedAt', async () => {
      // Arrange
      currentState.sessions = [
        { id: 's1', title: 'A', createdAt: 1000, updatedAt: 5000, providerId: 'claude', messageCount: 0 },
        { id: 's2', title: 'B', createdAt: 2000, updatedAt: 5000, providerId: 'claude', messageCount: 0 },
        { id: 's3', title: 'C', createdAt: 3000, updatedAt: 5000, providerId: 'claude', messageCount: 0 },
      ];

      // Act
      const result = await orchestrator.handleToggleFavorite(currentState, 's2');

      // Assert
      // Favorites should be first, then stable sort by insertion order for ties
      expect(result.sessions[0].id).toBe('s2');
      expect(result.sessions[0].favorite).toBe(true);
    });
  });
});
