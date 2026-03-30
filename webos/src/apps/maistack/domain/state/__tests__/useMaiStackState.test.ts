// useMaiStackState.test.ts — Unit tests for extracted state logic

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  PROVIDER_MODEL_LABELS,
  loadProviderConfig,
  deriveActiveModelLabel,
  buildSendOptions,
  createUserMessage,
  patchZaiCliSettings,
} from '../useMaiStackState';
import { fetchWithCsrf } from '../../../../../services/CsrfService';
import { SettingsService } from '../../../../../services/SettingsService';

// Mock SettingsService
vi.mock('../../../../../services/SettingsService', () => ({
  SettingsService: {
    getSync: vi.fn().mockReturnValue(null),
    set: vi.fn(),
    subscribe: vi.fn().mockReturnValue(() => {}),
  },
}));

vi.mock('../../../../../services/CsrfService', () => ({
  fetchWithCsrf: vi.fn(),
}));

// Mock ProviderFactory
vi.mock('../../../providers/ProviderFactory', () => ({
  defaultProviderConfig: () => ({
    activeProvider: 'claude-cli',
    providers: {
      'claude-cli': { enabled: true },
      anthropic: { enabled: false, apiKey: '', model: 'claude-3-5-sonnet-20241022' },
      'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: 'llama3' },
      glm: { enabled: false, apiKey: '', model: 'GLM-5-Turbo' },
      openrouter: { enabled: false, apiKey: '', model: 'anthropic/claude-3.5-sonnet' },
      'zai-claude-cli': { enabled: false, apiKey: '', model: 'GLM-5-Turbo' },
    },
  }),
}));

describe('useMaiStackState', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('PROVIDER_MODEL_LABELS', () => {
    it('should have all 6 provider labels', () => {
      expect(Object.keys(PROVIDER_MODEL_LABELS)).toHaveLength(6);
      expect(PROVIDER_MODEL_LABELS['claude-cli']).toBe('Claude CLI');
      expect(PROVIDER_MODEL_LABELS['glm']).toBe('Z.AI Direct');
    });
  });

  describe('loadProviderConfig', () => {
    it('should return defaults when no stored config', () => {
      const config = loadProviderConfig();
      expect(config.activeProvider).toBe('claude-cli');
      expect(config.providers['claude-cli'].enabled).toBe(true);
    });

    it('should merge stored config with defaults', () => {
      (SettingsService.getSync as ReturnType<typeof vi.fn>).mockReturnValue({
        activeProvider: 'anthropic',
        providers: { anthropic: { enabled: true, apiKey: 'test-key', model: 'claude-4' } },
      });
      const config = loadProviderConfig();
      expect(config.activeProvider).toBe('anthropic');
      expect(config.providers['anthropic'].apiKey).toBe('test-key');
      expect(config.providers['claude-cli'].enabled).toBe(true);
    });
  });

  describe('deriveActiveModelLabel', () => {
    it('should return model name when present', () => {
      const config = {
        activeProvider: 'anthropic' as const,
        providers: {
          'claude-cli': { enabled: true },
          anthropic: { enabled: true, apiKey: '', model: 'claude-4-opus' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': { enabled: false, apiKey: '', model: '' },
        },
      };
      expect(deriveActiveModelLabel(config)).toBe('claude-4-opus');
    });

    it('should fallback to provider label when no model', () => {
      const config = {
        activeProvider: 'claude-cli' as const,
        providers: {
          'claude-cli': { enabled: true },
          anthropic: { enabled: false, apiKey: '', model: '' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': { enabled: false, apiKey: '', model: '' },
        },
      };
      expect(deriveActiveModelLabel(config)).toBe('Claude CLI');
    });
  });

  describe('buildSendOptions', () => {
    it('should include permissionMode and resumeId when session has claudeSessionId', () => {
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 1, claudeSessionId: 'cls-123', permissionMode: 'bypass' },
      ];
      const opts = buildSendOptions(sessions, 's1', 'bypass');
      expect(opts).toEqual({ resumeId: 'cls-123', permissionMode: 'bypass' });
    });

    it('should include permissionMode only when no claudeSessionId (new session)', () => {
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 1 },
      ];
      const opts = buildSendOptions(sessions, 's1', 'bypass');
      expect(opts).toEqual({ permissionMode: 'bypass' });
    });

    it('should return undefined for unknown session', () => {
      const opts = buildSendOptions([], 'nonexistent', 'bypass');
      expect(opts).toBeUndefined();
    });

    it('should normalize unknown permission modes to default', () => {
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 1 },
      ];
      const opts = buildSendOptions(sessions, 's1', 'unknown-mode');
      expect(opts).toEqual({ permissionMode: 'default' });
    });

    it('should NOT set forkSession when mode changes (bypass -> plan)', () => {
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 2, claudeSessionId: 'cls-123', permissionMode: 'bypass' },
      ];
      const opts = buildSendOptions(sessions, 's1', 'plan');
      expect(opts?.forkSession).toBeUndefined();
      expect(opts?.resumeId).toBe('cls-123');
      expect(opts?.permissionMode).toBe('plan');
    });

    it('should NOT set forkSession when mode changes (plan -> acceptEdits)', () => {
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 2, claudeSessionId: 'cls-123', permissionMode: 'plan' },
      ];
      const opts = buildSendOptions(sessions, 's1', 'acceptEdits');
      expect(opts?.forkSession).toBeUndefined();
      expect(opts?.resumeId).toBe('cls-123');
    });

    it('should set appendSystemPrompt with EnterPlanMode when entering plan mode', () => {
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 2, claudeSessionId: 'cls-123', permissionMode: 'bypass' },
      ];
      const opts = buildSendOptions(sessions, 's1', 'plan');
      expect(opts?.appendSystemPrompt).toBeDefined();
      expect(opts?.appendSystemPrompt).toContain('EnterPlanMode');
    });

    it('should set appendSystemPrompt with ExitPlanMode when leaving plan mode', () => {
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 2, claudeSessionId: 'cls-123', permissionMode: 'plan' },
      ];
      const opts = buildSendOptions(sessions, 's1', 'bypass');
      expect(opts?.appendSystemPrompt).toBeDefined();
      expect(opts?.appendSystemPrompt).toContain('ExitPlanMode');
    });

    it('should NOT set appendSystemPrompt for non-plan transitions', () => {
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 2, claudeSessionId: 'cls-123', permissionMode: 'bypass' },
      ];
      const opts = buildSendOptions(sessions, 's1', 'acceptEdits');
      expect(opts?.appendSystemPrompt).toBeUndefined();
    });

    it('should NOT set appendSystemPrompt when staying in plan mode', () => {
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 2, claudeSessionId: 'cls-123', permissionMode: 'plan' },
      ];
      const opts = buildSendOptions(sessions, 's1', 'plan');
      expect(opts?.appendSystemPrompt).toBeUndefined();
    });

    it('should preserve resumeId across all mode transitions', () => {
      const sessionId = 'cls-persist-123';
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 2, claudeSessionId: sessionId, permissionMode: 'bypass' },
      ];
      const optsPlan = buildSendOptions(sessions, 's1', 'plan');
      expect(optsPlan?.resumeId).toBe(sessionId);

      sessions[0].permissionMode = 'plan';
      const optsDefault = buildSendOptions(sessions, 's1', 'default');
      expect(optsDefault?.resumeId).toBe(sessionId);
    });

    it('should not set forkSession when permissionMode matches stored value', () => {
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 2, claudeSessionId: 'cls-123', permissionMode: 'acceptEdits' },
      ];
      const opts = buildSendOptions(sessions, 's1', 'acceptEdits');
      expect(opts?.forkSession).toBeUndefined();
    });

    it('should not set forkSession when session has no stored permissionMode', () => {
      const sessions = [
        { id: 's1', title: 'Test', providerId: 'claude-cli', createdAt: 0, updatedAt: 0, messageCount: 2, claudeSessionId: 'cls-123' },
      ];
      const opts = buildSendOptions(sessions, 's1', 'plan');
      expect(opts?.forkSession).toBeUndefined();
      expect(opts?.resumeId).toBe('cls-123');
    });
  });

  describe('createUserMessage', () => {
    it('should create message with correct role and content', () => {
      const msg = createUserMessage('Hello', 'conv-1');
      expect(msg.role).toBe('user');
      expect(msg.content).toBe('Hello');
      expect(msg.conversationId).toBe('conv-1');
      expect(msg.id).toBeDefined();
      expect(msg.timestamp).toBeGreaterThan(0);
    });

    it('should generate unique IDs', () => {
      const m1 = createUserMessage('A', 'c1');
      const m2 = createUserMessage('B', 'c1');
      expect(m1.id).not.toBe(m2.id);
    });
  });

  describe('patchZaiCliSettings', () => {
    it('should call patch API when switching to zai-claude-cli', async () => {
      vi.mocked(fetchWithCsrf).mockResolvedValue(new Response('ok'));
      const config = {
        activeProvider: 'zai-claude-cli' as const,
        providers: {
          'claude-cli': { enabled: true },
          anthropic: { enabled: false, apiKey: '', model: '' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': { enabled: true, apiKey: 'zai-key', model: 'GLM-5-Turbo' },
        },
      };
      await patchZaiCliSettings('claude-cli', 'zai-claude-cli', config);
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/zai/patch-cli-settings', expect.objectContaining({
        method: 'POST',
      }));
    });

    it('should call restore API when switching away from zai-claude-cli', async () => {
      vi.mocked(fetchWithCsrf).mockResolvedValue(new Response('ok'));
      const config = {
        activeProvider: 'claude-cli' as const,
        providers: {
          'claude-cli': { enabled: true },
          anthropic: { enabled: false, apiKey: '', model: '' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': { enabled: false, apiKey: '', model: '' },
        },
      };
      await patchZaiCliSettings('zai-claude-cli', 'claude-cli', config);
      expect(fetchWithCsrf).toHaveBeenCalledWith('/api/zai/patch-cli-settings', expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ mode: 'restore' }),
      }));
    });

    it('should not call API for non-zai transitions', async () => {
      vi.mocked(fetchWithCsrf).mockResolvedValue(new Response('ok'));
      const config = {
        activeProvider: 'anthropic' as const,
        providers: {
          'claude-cli': { enabled: true },
          anthropic: { enabled: true, apiKey: '', model: '' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': { enabled: false, apiKey: '', model: '' },
        },
      };
      await patchZaiCliSettings('claude-cli', 'anthropic', config);
      expect(fetchWithCsrf).not.toHaveBeenCalled();
    });

    it('should throw when patch endpoint rejects', async () => {
      vi.mocked(fetchWithCsrf).mockRejectedValue(new Error('network down'));
      const config = {
        activeProvider: 'zai-claude-cli' as const,
        providers: {
          'claude-cli': { enabled: true },
          anthropic: { enabled: false, apiKey: '', model: '' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': { enabled: true, apiKey: 'zai-key', model: 'GLM-5-Turbo' },
        },
      };
      await expect(patchZaiCliSettings('claude-cli', 'zai-claude-cli', config)).rejects.toThrow('network down');
    });

    it('should throw when patch endpoint returns a non-ok response', async () => {
      vi.mocked(fetchWithCsrf).mockResolvedValue(new Response('nope', { status: 500 }));
      const config = {
        activeProvider: 'zai-claude-cli' as const,
        providers: {
          'claude-cli': { enabled: true },
          anthropic: { enabled: false, apiKey: '', model: '' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': { enabled: true, apiKey: 'zai-key', model: 'GLM-5-Turbo' },
        },
      };
      await expect(patchZaiCliSettings('claude-cli', 'zai-claude-cli', config)).rejects.toThrow(
        'Failed to patch Z.AI CLI settings (500)',
      );
    });

    it('should throw when restore endpoint returns a non-ok response', async () => {
      vi.mocked(fetchWithCsrf).mockResolvedValue(new Response('nope', { status: 503 }));
      const config = {
        activeProvider: 'claude-cli' as const,
        providers: {
          'claude-cli': { enabled: true },
          anthropic: { enabled: false, apiKey: '', model: '' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': { enabled: false, apiKey: '', model: '' },
        },
      };
      await expect(patchZaiCliSettings('zai-claude-cli', 'claude-cli', config)).rejects.toThrow(
        'Failed to restore Claude CLI settings (503)',
      );
    });
  });
});
