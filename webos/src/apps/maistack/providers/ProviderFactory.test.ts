// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  createProvider,
  defaultProviderConfig,
  type ProviderConfig,
} from './ProviderFactory';
import { ClaudeCLIAdapter } from './ClaudeCLIAdapter';
import { AnthropicAdapter } from './AnthropicAdapter';
import { OpenAICompatAdapter } from './OpenAICompatAdapter';
import { GLMAdapter } from './GLMAdapter';
import { OpenRouterAdapter } from './OpenRouterAdapter';

const ZAI_CLI_STUB = { enabled: false, apiKey: '', model: 'GLM-5-Turbo' } as const;

describe('ProviderFactory', () => {
  // -----------------------------------------------------------------------
  // createProvider()
  // -----------------------------------------------------------------------
  describe('createProvider()', () => {
    it('should return a ClaudeCLIAdapter when activeProvider is "claude-cli"', () => {
      // Arrange
      const config: ProviderConfig = {
        activeProvider: 'claude-cli',
        providers: {
          'claude-cli': { enabled: true },
          anthropic: { enabled: false, apiKey: '', model: 'claude-3-5-sonnet-20241022' },
          'openai-compat': { enabled: false, baseUrl: 'http://localhost:11434/v1', apiKey: '', model: 'llama3' },
          glm: { enabled: false, apiKey: '', model: 'GLM-5-Turbo' },
          openrouter: { enabled: false, apiKey: '', model: 'anthropic/claude-3.5-sonnet' },
          'zai-claude-cli': ZAI_CLI_STUB,
        },
      };

      // Act
      const adapter = createProvider(config);

      // Assert
      expect(adapter).toBeInstanceOf(ClaudeCLIAdapter);
      expect(adapter.id).toBe('claude-cli');
    });

    it('should return an AnthropicAdapter when activeProvider is "anthropic"', () => {
      // Arrange
      const config: ProviderConfig = {
        activeProvider: 'anthropic',
        providers: {
          'claude-cli': { enabled: false },
          anthropic: { enabled: true, apiKey: 'sk-ant-test', model: 'claude-3-5-sonnet-20241022' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': ZAI_CLI_STUB,
        },
      };

      // Act
      const adapter = createProvider(config);

      // Assert
      expect(adapter).toBeInstanceOf(AnthropicAdapter);
      expect(adapter.id).toBe('anthropic-api');
    });

    it('should return an OpenAICompatAdapter when activeProvider is "openai-compat"', () => {
      // Arrange
      const config: ProviderConfig = {
        activeProvider: 'openai-compat',
        providers: {
          'claude-cli': { enabled: false },
          anthropic: { enabled: false, apiKey: '', model: '' },
          'openai-compat': { enabled: true, baseUrl: 'http://localhost:11434/v1', apiKey: '', model: 'llama3' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': ZAI_CLI_STUB,
        },
      };

      // Act
      const adapter = createProvider(config);

      // Assert
      expect(adapter).toBeInstanceOf(OpenAICompatAdapter);
      expect(adapter.id).toBe('openai-compat');
    });

    it('should return a GLMAdapter when activeProvider is "glm"', () => {
      // Arrange
      const config: ProviderConfig = {
        activeProvider: 'glm',
        providers: {
          'claude-cli': { enabled: false },
          anthropic: { enabled: false, apiKey: '', model: '' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: true, apiKey: 'glm-key-test', model: 'GLM-5-Turbo' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': ZAI_CLI_STUB,
        },
      };

      // Act
      const adapter = createProvider(config);

      // Assert
      expect(adapter).toBeInstanceOf(GLMAdapter);
      expect(adapter.id).toBe('glm');
    });

    it('should return an OpenRouterAdapter when activeProvider is "openrouter"', () => {
      // Arrange
      const config: ProviderConfig = {
        activeProvider: 'openrouter',
        providers: {
          'claude-cli': { enabled: false },
          anthropic: { enabled: false, apiKey: '', model: '' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: true, apiKey: 'or-key-test', model: 'anthropic/claude-3.5-sonnet' },
          'zai-claude-cli': ZAI_CLI_STUB,
        },
      };

      // Act
      const adapter = createProvider(config);

      // Assert
      expect(adapter).toBeInstanceOf(OpenRouterAdapter);
      expect(adapter.id).toBe('openrouter');
    });

    it('should return a ClaudeCLIAdapter when activeProvider is "zai-claude-cli" (config-alias)', () => {
      // Arrange
      const config: ProviderConfig = {
        activeProvider: 'zai-claude-cli',
        providers: {
          'claude-cli': { enabled: false },
          anthropic: { enabled: false, apiKey: '', model: '' },
          'openai-compat': { enabled: false, baseUrl: '', apiKey: '', model: '' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': { enabled: true, apiKey: 'zai-key-test', model: 'GLM-5-Turbo' },
        },
      };

      // Act
      const adapter = createProvider(config);

      // Assert
      // 'zai-claude-cli' is a config-alias to ClaudeCLIAdapter — no separate adapter class
      expect(adapter).toBeInstanceOf(ClaudeCLIAdapter);
      expect(adapter.id).toBe('claude-cli');
    });

    it('should throw when activeProvider is an unknown value (exhaustive guard)', () => {
      // Arrange
      const config = {
        activeProvider: 'unsupported-provider',
        providers: {},
      } as unknown as ProviderConfig;

      // Act & Assert
      expect(() => createProvider(config)).toThrow(/Unknown provider/);
    });

    it('should pass baseUrl, apiKey and model through to OpenAICompatAdapter', () => {
      // Arrange
      const config: ProviderConfig = {
        activeProvider: 'openai-compat',
        providers: {
          'claude-cli': { enabled: false },
          anthropic: { enabled: false, apiKey: '', model: '' },
          'openai-compat': { enabled: true, baseUrl: 'http://my-server/v1', apiKey: 'my-key', model: 'mistral' },
          glm: { enabled: false, apiKey: '', model: '' },
          openrouter: { enabled: false, apiKey: '', model: '' },
          'zai-claude-cli': ZAI_CLI_STUB,
        },
      };

      // Act — we can only verify it does not throw and returns an adapter with correct id
      const adapter = createProvider(config);

      // Assert
      expect(adapter).toBeInstanceOf(OpenAICompatAdapter);
      expect(adapter.id).toBe('openai-compat');
    });
  });

  // -----------------------------------------------------------------------
  // defaultProviderConfig()
  // -----------------------------------------------------------------------
  describe('defaultProviderConfig()', () => {
    it('should return a config with activeProvider set to "claude-cli"', () => {
      // Arrange & Act
      const config = defaultProviderConfig();

      // Assert
      expect(config.activeProvider).toBe('claude-cli');
    });

    it('should have all six provider entries in the providers map', () => {
      // Arrange & Act
      const config = defaultProviderConfig();
      const keys = Object.keys(config.providers);

      // Assert
      expect(keys).toContain('claude-cli');
      expect(keys).toContain('anthropic');
      expect(keys).toContain('openai-compat');
      expect(keys).toContain('glm');
      expect(keys).toContain('openrouter');
      expect(keys).toContain('zai-claude-cli');
      expect(keys).toHaveLength(6);
    });

    it('should have claude-cli enabled and all other providers disabled by default', () => {
      // Arrange & Act
      const config = defaultProviderConfig();

      // Assert
      expect(config.providers['claude-cli'].enabled).toBe(true);
      expect(config.providers['anthropic'].enabled).toBe(false);
      expect(config.providers['openai-compat'].enabled).toBe(false);
      expect(config.providers['glm'].enabled).toBe(false);
      expect(config.providers['openrouter'].enabled).toBe(false);
      expect(config.providers['zai-claude-cli'].enabled).toBe(false);
    });

    it('should have a non-empty default model for every API provider', () => {
      // Arrange & Act
      const config = defaultProviderConfig();

      // Assert
      expect(config.providers['anthropic'].model).toBeTruthy();
      expect(config.providers['openai-compat'].model).toBeTruthy();
      expect(config.providers['glm'].model).toBeTruthy();
      expect(config.providers['openrouter'].model).toBeTruthy();
      expect(config.providers['zai-claude-cli'].model).toBeTruthy();
    });

    it('should have empty string apiKey for all API providers (no hardcoded credentials)', () => {
      // Arrange & Act
      const config = defaultProviderConfig();

      // Assert — security: default config must never ship with real credentials
      expect(config.providers['anthropic'].apiKey).toBe('');
      expect(config.providers['glm'].apiKey).toBe('');
      expect(config.providers['openrouter'].apiKey).toBe('');
      expect(config.providers['zai-claude-cli'].apiKey).toBe('');
    });

    it('should return independent objects on each call (no shared state)', () => {
      // Arrange & Act
      const configA = defaultProviderConfig();
      const configB = defaultProviderConfig();
      configA.activeProvider = 'anthropic';

      // Assert
      expect(configB.activeProvider).toBe('claude-cli');
    });
  });
});
