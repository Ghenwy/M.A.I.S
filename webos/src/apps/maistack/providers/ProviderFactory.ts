// ProviderFactory: instantiates the correct ProviderAdapter from a ProviderConfig.
// Single point of adapter construction — no direct new() calls in MaiStack.svelte.

import type { ProviderAdapter } from '../domain/providers/ProviderAdapter';
import type { ProviderConfig } from '../domain/providers/types';
import { ClaudeCLIAdapter } from './ClaudeCLIAdapter';
import { AnthropicAdapter } from './AnthropicAdapter';
import { OpenAICompatAdapter } from './OpenAICompatAdapter';
import { GLMAdapter } from './GLMAdapter';
import { OpenRouterAdapter } from './OpenRouterAdapter';

export type { ProviderConfig } from '../domain/providers/types';

export function defaultProviderConfig(): ProviderConfig {
  return {
    activeProvider: 'claude-cli',
    providers: {
      'claude-cli': { enabled: true },
      anthropic: { enabled: false, apiKey: '', model: 'claude-3-5-sonnet-20241022' },
      'openai-compat': { enabled: false, baseUrl: 'http://localhost:11434/v1', apiKey: '', model: 'llama3' },
      glm: { enabled: false, apiKey: '', model: 'GLM-5-Turbo' },
      openrouter: { enabled: false, apiKey: '', model: 'anthropic/claude-3.5-sonnet' },
      'zai-claude-cli': { enabled: false, apiKey: '', model: 'GLM-5-Turbo' },
    },
  };
}

export function createProvider(config: ProviderConfig): ProviderAdapter {
  switch (config.activeProvider) {
    case 'claude-cli':
      return new ClaudeCLIAdapter();

    case 'zai-claude-cli':
      // Z.AI routed through Claude CLI OAuth — no separate adapter needed.
      // Config-alias maintained for backward compatibility with saved settings.
      return new ClaudeCLIAdapter();

    case 'anthropic': {
      const s = config.providers['anthropic'];
      return new AnthropicAdapter({
        apiKey: s.apiKey ?? '',
        model: s.model ?? 'claude-sonnet-4-20250514',
      });
    }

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
