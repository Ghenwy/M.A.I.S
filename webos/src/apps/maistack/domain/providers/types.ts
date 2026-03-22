// Domain types for provider configuration.
// Central type definitions shared across ProviderSettings and ProviderFactory.

export type ProviderId = 'claude-cli' | 'anthropic' | 'openai-compat' | 'glm' | 'openrouter' | 'zai-claude-cli';

export interface ProviderConfig {
  activeProvider: ProviderId;
  providers: {
    'claude-cli': { enabled: boolean };
    anthropic: { enabled: boolean; apiKey: string; model: string };
    'openai-compat': { enabled: boolean; baseUrl: string; apiKey: string; model: string };
    glm: { enabled: boolean; apiKey: string; model: string };
    openrouter: { enabled: boolean; apiKey: string; model: string };
    'zai-claude-cli': { enabled: boolean; apiKey: string; model: string };
  };
}

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  'claude-cli': 'Claude CLI (OAuth)',
  anthropic: 'Anthropic API',
  'openai-compat': 'OpenAI Compatible',
  glm: 'Z.AI GLM Direct',
  openrouter: 'OpenRouter',
  'zai-claude-cli': 'Z.AI Claude Code GLM',
} as const;

export const PROVIDER_IDS: ProviderId[] = ['claude-cli', 'anthropic', 'openai-compat', 'glm', 'openrouter', 'zai-claude-cli'] as const;
