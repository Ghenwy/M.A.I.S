// ProviderFactory: instantiates the correct ProviderAdapter from a ProviderConfig.
// Single point of adapter construction — no direct new() calls in MaiStack.svelte.

import type { ProviderAdapter } from '../domain/providers/ProviderAdapter';
import { ClaudeCLIAdapter } from './ClaudeCLIAdapter';
import { ZaiClaudeCLIAdapter } from './ZaiClaudeCLIAdapter';
import { AnthropicAdapter } from './AnthropicAdapter';
import { OpenAICompatAdapter } from './OpenAICompatAdapter';
import { GLMAdapter } from './GLMAdapter';
import { OpenRouterAdapter } from './OpenRouterAdapter';

// ProviderConfig: complete settings object for all providers.
// Serialised to/from ProviderSettings component state.
export interface ProviderConfig {
  activeProvider: 'claude-cli' | 'anthropic' | 'openai-compat' | 'glm' | 'openrouter' | 'zai-claude-cli';
  providers: {
    'claude-cli': { enabled: boolean };
    anthropic: { enabled: boolean; apiKey: string; model: string };
    'openai-compat': { enabled: boolean; baseUrl: string; apiKey: string; model: string };
    glm: { enabled: boolean; apiKey: string; model: string };
    openrouter: { enabled: boolean; apiKey: string; model: string };
    'zai-claude-cli': { enabled: boolean; apiKey: string; model: string };
  };
}

export function defaultProviderConfig(): ProviderConfig {
  return {
    activeProvider: 'claude-cli',
    providers: {
      'claude-cli': { enabled: true },
      anthropic: { enabled: false, apiKey: '', model: 'claude-3-5-sonnet-20241022' },
      'openai-compat': { enabled: false, baseUrl: 'http://localhost:11434/v1', apiKey: '', model: 'llama3' },
      glm: { enabled: false, apiKey: '', model: 'GLM-5' },
      openrouter: { enabled: false, apiKey: '', model: 'anthropic/claude-3.5-sonnet' },
      'zai-claude-cli': { enabled: false, apiKey: '', model: 'GLM-5' },
    },
  };
}

export function createProvider(config: ProviderConfig): ProviderAdapter {
  switch (config.activeProvider) {
    case 'claude-cli':
      return new ClaudeCLIAdapter();

    case 'zai-claude-cli':
      return new ZaiClaudeCLIAdapter();

    case 'anthropic':
      return new AnthropicAdapter();

    case 'openai-compat': {
      const s = config.providers['openai-compat'];
      return new OpenAICompatAdapter({
        baseUrl: s.baseUrl,
        apiKey: s.apiKey,
        model: s.model,
      });
    }

    case 'glm': {
      const s = config.providers['glm'];
      return new GLMAdapter({
        apiKey: s.apiKey,
        model: s.model,
      });
    }

    case 'openrouter': {
      const s = config.providers['openrouter'];
      return new OpenRouterAdapter({
        apiKey: s.apiKey,
        model: s.model,
      });
    }

    default: {
      // Exhaustive check — TypeScript will error if a new provider id is added
      // without a corresponding case above.
      const _exhaustive: never = config.activeProvider;
      throw new Error(`Unknown provider: ${String(_exhaustive)}`);
    }
  }
}
