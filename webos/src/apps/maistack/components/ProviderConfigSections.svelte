<script lang="ts">
  // ProviderConfigSections: per-provider fieldset config panels (inner body of ProviderSettings).
  // Renders one fieldset per provider with model/key/url fields and enable toggle.

  import type { ProviderConfig } from '../providers/ProviderFactory';
  import { type ProviderId, PROVIDER_IDS, PROVIDER_LABELS } from '../domain/providers/types';
  import ApiKeyField from './ApiKeyField.svelte';
  import ModelSelectField, { type ModelOption } from './ModelSelectField.svelte';
  import BaseUrlField from './BaseUrlField.svelte';

  interface Props {
    localConfig: ProviderConfig;
    onUpdateProvider: <K extends keyof ProviderConfig['providers']>(
      providerId: K,
      updater: (provider: ProviderConfig['providers'][K]) => ProviderConfig['providers'][K],
    ) => void;
    onActiveProviderChange: (pid: ProviderId) => void;
  }

  const { localConfig, onUpdateProvider, onActiveProviderChange }: Props = $props();

  const GLM_OPTIONS: ModelOption[] = [
    { value: 'GLM-5', label: 'GLM-5 (Opus)' },
    { value: 'GLM-4.7', label: 'GLM-4.7 (Sonnet)' },
    { value: 'GLM-4.6', label: 'GLM-4.6 (Haiku)' },
  ];
</script>

<!-- Active provider selector -->
<fieldset class="ps-section ps-active-section">
  <legend class="ps-section-title">Active Provider</legend>
  <div class="ps-radio-group" role="radiogroup" aria-label="Select active provider">
    {#each PROVIDER_IDS as pid (pid)}
      <label class="ps-radio-label" class:ps-radio-label--selected={localConfig.activeProvider === pid}>
        <input
          type="radio"
          name="active-provider"
          value={pid}
          checked={localConfig.activeProvider === pid}
          onchange={() => onActiveProviderChange(pid)}
          aria-label="Use {PROVIDER_LABELS[pid]}"
        />
        <span class="ps-radio-text">{PROVIDER_LABELS[pid]}</span>
        {#if localConfig.activeProvider === pid}
          <span class="ps-active-badge" aria-hidden="true">active</span>
        {/if}
      </label>
    {/each}
  </div>
</fieldset>

<!-- Per-provider config sections -->
{#each PROVIDER_IDS as pid (pid)}
  {@const providerLabel = PROVIDER_LABELS[pid]}
  <fieldset class="ps-section" class:ps-section--active={localConfig.activeProvider === pid}>
    <legend class="ps-section-title">
      {providerLabel}
      {#if localConfig.activeProvider === pid}
        <span class="ps-section-active-indicator" aria-label="currently active"></span>
      {/if}
    </legend>

    <!-- Enable toggle (all providers) -->
    <div class="ps-field ps-toggle-field">
      <label class="ps-toggle-label" for="ps-enabled-{pid}">
        <input
          type="checkbox"
          id="ps-enabled-{pid}"
          checked={localConfig.providers[pid].enabled}
          onchange={(e) => onUpdateProvider(pid, (provider) => ({
            ...provider,
            enabled: (e.target as HTMLInputElement).checked,
          }))}
        />
        <span>Enabled</span>
      </label>
    </div>

    <!-- Claude CLI: no additional settings needed -->
    {#if pid === 'claude-cli'}
      <p class="ps-note">Uses the active Claude Code CLI OAuth session. No API key required.</p>
    {/if}

    <!-- Anthropic API -->
    {#if pid === 'anthropic'}
      <ModelSelectField
        id="ps-anthropic-model"
        label="Model"
        placeholder="claude-3-5-sonnet-20241022"
        value={localConfig.providers.anthropic.model}
        ariaLabel="Anthropic model ID"
        onInput={(v) => onUpdateProvider('anthropic', (p) => ({ ...p, model: v }))}
      />
      <ApiKeyField
        id="ps-anthropic-key"
        label="API Key"
        placeholder="sk-ant-..."
        value={localConfig.providers.anthropic.apiKey}
        ariaLabel="Anthropic API key"
        onInput={(v) => onUpdateProvider('anthropic', (p) => ({ ...p, apiKey: v }))}
      />
    {/if}

    <!-- OpenAI Compatible -->
    {#if pid === 'openai-compat'}
      <BaseUrlField
        id="ps-compat-baseurl"
        label="Base URL"
        placeholder="http://localhost:11434/v1"
        value={localConfig.providers['openai-compat'].baseUrl}
        ariaLabel="OpenAI compatible base URL"
        onInput={(v) => onUpdateProvider('openai-compat', (p) => ({ ...p, baseUrl: v }))}
      />
      <ModelSelectField
        id="ps-compat-model"
        label="Model"
        placeholder="llama3"
        value={localConfig.providers['openai-compat'].model}
        ariaLabel="OpenAI compatible model ID"
        onInput={(v) => onUpdateProvider('openai-compat', (p) => ({ ...p, model: v }))}
      />
      <ApiKeyField
        id="ps-compat-key"
        label="API Key"
        placeholder="Leave empty for local servers"
        value={localConfig.providers['openai-compat'].apiKey}
        ariaLabel="OpenAI compatible API key"
        optional={true}
        onInput={(v) => onUpdateProvider('openai-compat', (p) => ({ ...p, apiKey: v }))}
      />
    {/if}

    <!-- GLM / Z.AI -->
    {#if pid === 'glm'}
      <ModelSelectField
        id="ps-glm-model"
        label="Model"
        value={localConfig.providers.glm.model}
        ariaLabel="Z.AI GLM model"
        type="select"
        options={GLM_OPTIONS}
        onInput={(v) => onUpdateProvider('glm', (p) => ({ ...p, model: v }))}
      />
      <ApiKeyField
        id="ps-glm-key"
        label="API Key"
        placeholder="ZhipuAI API key"
        value={localConfig.providers.glm.apiKey}
        ariaLabel="GLM API key"
        onInput={(v) => onUpdateProvider('glm', (p) => ({ ...p, apiKey: v }))}
      />
    {/if}

    <!-- Z.AI Claude Code GLM -->
    {#if pid === 'zai-claude-cli'}
      <p class="ps-note">Routes Claude CLI (OAuth) through Z.AI. Full project context preserved. Clicking Save patches <code>settings.local.json</code>. Switching back to Claude CLI restores the original Anthropic vars automatically.</p>
      <ModelSelectField
        id="ps-zai-cli-model"
        label="Model"
        value={localConfig.providers['zai-claude-cli'].model}
        ariaLabel="Z.AI Claude Code GLM model"
        type="select"
        options={GLM_OPTIONS}
        onInput={(v) => onUpdateProvider('zai-claude-cli', (p) => ({ ...p, model: v }))}
      />
      <ApiKeyField
        id="ps-zai-cli-key"
        label="Z.AI API Key"
        placeholder="Z.AI API key"
        value={localConfig.providers['zai-claude-cli'].apiKey}
        ariaLabel="Z.AI API key for Claude Code GLM"
        onInput={(v) => onUpdateProvider('zai-claude-cli', (p) => ({ ...p, apiKey: v }))}
      />
    {/if}

    <!-- OpenRouter -->
    {#if pid === 'openrouter'}
      <ModelSelectField
        id="ps-openrouter-model"
        label="Model"
        placeholder="anthropic/claude-3.5-sonnet"
        value={localConfig.providers.openrouter.model}
        ariaLabel="OpenRouter model ID"
        onInput={(v) => onUpdateProvider('openrouter', (p) => ({ ...p, model: v }))}
      />
      <ApiKeyField
        id="ps-openrouter-key"
        label="API Key"
        placeholder="sk-or-..."
        value={localConfig.providers.openrouter.apiKey}
        ariaLabel="OpenRouter API key"
        onInput={(v) => onUpdateProvider('openrouter', (p) => ({ ...p, apiKey: v }))}
      />
    {/if}
  </fieldset>
{/each}
<style>
  @import './provider-settings.css';
  @import './provider-fields.css';
</style>
