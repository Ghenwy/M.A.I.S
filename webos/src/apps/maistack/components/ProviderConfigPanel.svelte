<script lang="ts">
  // ProviderConfigPanel: displays configuration fields for a single provider.
  // Uses reusable field components — keeps provider-specific logic isolated.

  import type { ProviderId, ProviderConfig } from '../domain/providers/types';
  import { PROVIDER_LABELS } from '../domain/providers/types';
  import ApiKeyField from './ApiKeyField.svelte';
  import BaseUrlField from './BaseUrlField.svelte';
  import ModelSelectField from './ModelSelectField.svelte';

  interface Props {
    providerId: ProviderId;
    config: ProviderConfig;
    onUpdate: (providerId: ProviderId, updater: (provider: any) => any) => void;
  }

  const { providerId, config, onUpdate }: Props = $props();

  function updateProvider<K extends keyof ProviderConfig['providers']>(
    pid: K,
    updater: (provider: ProviderConfig['providers'][K]) => ProviderConfig['providers'][K],
  ): void {
    onUpdate(pid, updater);
  }

  const GLM_MODELS: { value: string; label: string }[] = [
    { value: 'GLM-5', label: 'GLM-5 (Opus)' },
    { value: 'GLM-4.7', label: 'GLM-4.7 (Sonnet)' },
    { value: 'GLM-4.6', label: 'GLM-4.6 (Haiku)' },
  ];

  let isActive = $derived(config.activeProvider === providerId);
  let providerLabel = $derived(PROVIDER_LABELS[providerId]);
  let providerConfig = $derived(config.providers[providerId]);
</script>

<fieldset class="ps-section" class:ps-section--active={isActive}>
  <legend class="ps-section-title">
    {providerLabel}
    {#if isActive}
      <span class="ps-section-active-indicator" aria-label="currently active"></span>
    {/if}
  </legend>

  <!-- Enable toggle (all providers) -->
  <div class="ps-field ps-toggle-field">
    <label class="ps-toggle-label" for="ps-enabled-{providerId}">
      <input
        type="checkbox"
        id="ps-enabled-{providerId}"
        checked={providerConfig.enabled}
        onchange={(e) =>
          updateProvider(providerId, (provider: any) => ({
            ...provider,
            enabled: (e.target as HTMLInputElement).checked,
          }))}
      />
      <span>Enabled</span>
    </label>
  </div>

  <!-- Claude CLI: no additional settings needed -->
  {#if providerId === 'claude-cli'}
    <p class="ps-note">Uses the active Claude Code CLI OAuth session. No API key required.</p>
  {/if}

  <!-- Anthropic API -->
  {#if providerId === 'anthropic'}
    {@const anthropicConfig = config.providers.anthropic}
    <ModelSelectField
      id="ps-anthropic-model"
      label="Model"
      value={anthropicConfig.model}
      placeholder="claude-3-5-sonnet-20241022"
      ariaLabel="Anthropic model ID"
      onInput={(val) =>
        updateProvider('anthropic', (provider: any) => ({ ...provider, model: val }))}
    />
    <ApiKeyField
      id="ps-anthropic-key"
      label="API Key"
      value={anthropicConfig.apiKey}
      placeholder="sk-ant-..."
      ariaLabel="Anthropic API key"
      onInput={(val) =>
        updateProvider('anthropic', (provider: any) => ({ ...provider, apiKey: val }))}
    />
  {/if}

  <!-- OpenAI Compatible -->
  {#if providerId === 'openai-compat'}
    {@const compatConfig = config.providers['openai-compat']}
    <BaseUrlField
      id="ps-compat-baseurl"
      label="Base URL"
      value={compatConfig.baseUrl}
      placeholder="http://localhost:11434/v1"
      ariaLabel="OpenAI compatible base URL"
      onInput={(val) =>
        updateProvider('openai-compat' as const, (provider: any) => ({ ...provider, baseUrl: val }))}
    />
    <ModelSelectField
      id="ps-compat-model"
      label="Model"
      value={compatConfig.model}
      placeholder="llama3"
      ariaLabel="OpenAI compatible model ID"
      onInput={(val) =>
        updateProvider('openai-compat' as const, (provider: any) => ({ ...provider, model: val }))}
    />
    <ApiKeyField
      id="ps-compat-key"
      label="API Key"
      value={compatConfig.apiKey}
      placeholder="Leave empty for local servers"
      ariaLabel="OpenAI compatible API key"
      optional={true}
      onInput={(val) =>
        updateProvider('openai-compat' as const, (provider: any) => ({ ...provider, apiKey: val }))}
    />
  {/if}

  <!-- GLM / Z.AI -->
  {#if providerId === 'glm'}
    {@const glmConfig = config.providers.glm}
    <ModelSelectField
      id="ps-glm-model"
      label="Model"
      value={glmConfig.model}
      options={GLM_MODELS}
      type="select"
      ariaLabel="Z.AI GLM model"
      onInput={(val) => updateProvider('glm', (provider: any) => ({ ...provider, model: val }))}
    />
    <ApiKeyField
      id="ps-glm-key"
      label="API Key"
      value={glmConfig.apiKey}
      placeholder="ZhipuAI API key"
      ariaLabel="GLM API key"
      onInput={(val) => updateProvider('glm', (provider: any) => ({ ...provider, apiKey: val }))}
    />
  {/if}

  <!-- Z.AI Claude Code GLM -->
  {#if providerId === 'zai-claude-cli'}
    {@const zaiConfig = config.providers['zai-claude-cli']}
    <p class="ps-note">
      Routes Claude CLI (OAuth) through Z.AI. Full project context preserved. Clicking Save patches
      <code>settings.local.json</code>. Switching back to Claude CLI restores the original Anthropic
      vars automatically.
    </p>
    <ModelSelectField
      id="ps-zai-cli-model"
      label="Model"
      value={zaiConfig.model}
      options={GLM_MODELS}
      type="select"
      ariaLabel="Z.AI Claude Code GLM model"
      onInput={(val) =>
        updateProvider('zai-claude-cli' as const, (provider: any) => ({ ...provider, model: val }))}
    />
    <ApiKeyField
      id="ps-zai-cli-key"
      label="Z.AI API Key"
      value={zaiConfig.apiKey}
      placeholder="Z.AI API key"
      ariaLabel="Z.AI API key for Claude Code GLM"
      onInput={(val) =>
        updateProvider('zai-claude-cli' as const, (provider: any) => ({ ...provider, apiKey: val }))}
    />
  {/if}

  <!-- OpenRouter -->
  {#if providerId === 'openrouter'}
    {@const openrouterConfig = config.providers.openrouter}
    <ModelSelectField
      id="ps-openrouter-model"
      label="Model"
      value={openrouterConfig.model}
      placeholder="anthropic/claude-3.5-sonnet"
      ariaLabel="OpenRouter model ID"
      onInput={(val) =>
        updateProvider('openrouter', (provider: any) => ({ ...provider, model: val }))}
    />
    <ApiKeyField
      id="ps-openrouter-key"
      label="API Key"
      value={openrouterConfig.apiKey}
      placeholder="sk-or-..."
      ariaLabel="OpenRouter API key"
      onInput={(val) =>
        updateProvider('openrouter', (provider: any) => ({ ...provider, apiKey: val }))}
    />
  {/if}
</fieldset>

<style>
  .ps-section {
    border: 1px solid var(--os-border, #e5e7eb);
    border-radius: 8px;
    padding: 10px 12px;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .ps-section--active {
    border-color: var(--os-accent, #3b82f6);
    background: color-mix(in srgb, var(--os-accent, #3b82f6) 4%, transparent);
  }

  .ps-section-title {
    font-size: 11px;
    font-weight: 700;
    color: var(--os-text-secondary, #666);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0;
  }

  .ps-section-active-indicator {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--os-accent, #3b82f6);
    flex-shrink: 0;
  }

  .ps-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .ps-toggle-field {
    flex-direction: row;
    align-items: center;
  }

  .ps-toggle-label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--os-text, #111);
    cursor: pointer;
  }

  .ps-toggle-label input[type='checkbox'] {
    accent-color: var(--os-accent, #3b82f6);
    width: 14px;
    height: 14px;
  }

  .ps-note {
    margin: 0;
    font-size: 11px;
    color: var(--os-text-secondary, #666);
    line-height: 1.5;
    font-style: italic;
  }

  .ps-note code {
    font-family: var(--ms-font-mono, monospace);
    background: color-mix(in srgb, var(--os-text, #111) 8%, transparent);
    padding: 1px 4px;
    border-radius: 3px;
  }
</style>
