<script lang="ts">
  // ProviderConfigSections: per-provider fieldset config panels (inner body of ProviderSettings).
  // Renders one fieldset per provider with model/key/url fields and enable toggle.

  import type { ProviderConfig } from '../providers/ProviderFactory';
  import { type ProviderId, PROVIDER_IDS, PROVIDER_LABELS } from '../domain/providers/types';

  interface Props {
    localConfig: ProviderConfig;
    showKeys: Record<string, boolean>;
    onUpdateProvider: <K extends keyof ProviderConfig['providers']>(
      providerId: K,
      updater: (provider: ProviderConfig['providers'][K]) => ProviderConfig['providers'][K],
    ) => void;
    onToggleShowKey: (providerId: string) => void;
    onActiveProviderChange: (pid: ProviderId) => void;
  }

  const { localConfig, showKeys, onUpdateProvider, onToggleShowKey, onActiveProviderChange }: Props = $props();

  // SVG path data for show/hide key icons — avoids repetition in template
  const EYE_SLASH_PATH = 'M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24';
  const EYE_OPEN_PATH = 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z';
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
      <div class="ps-field">
        <label class="ps-label" for="ps-anthropic-model">Model</label>
        <input
          id="ps-anthropic-model"
          class="ps-input"
          type="text"
          placeholder="claude-3-5-sonnet-20241022"
          value={localConfig.providers.anthropic.model}
          oninput={(e) => onUpdateProvider('anthropic', (provider) => ({
            ...provider,
            model: (e.target as HTMLInputElement).value,
          }))}
          aria-label="Anthropic model ID"
        />
      </div>
      <div class="ps-field">
        <label class="ps-label" for="ps-anthropic-key">API Key</label>
        <div class="ps-key-row">
          <input
            id="ps-anthropic-key"
            class="ps-input ps-key-input"
            type={showKeys['anthropic'] ? 'text' : 'password'}
            placeholder="sk-ant-..."
            value={localConfig.providers.anthropic.apiKey}
            oninput={(e) => onUpdateProvider('anthropic', (provider) => ({
              ...provider,
              apiKey: (e.target as HTMLInputElement).value,
            }))}
            autocomplete="off"
            aria-label="Anthropic API key"
          />
          <button
            type="button"
            class="ps-show-key"
            onclick={() => onToggleShowKey('anthropic')}
            aria-label={showKeys['anthropic'] ? 'Hide API key' : 'Show API key'}
            title={showKeys['anthropic'] ? 'Hide' : 'Show'}
          >
            {#if showKeys['anthropic']}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
                <path d={EYE_SLASH_PATH}/>
                <line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
            {:else}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
                <path d={EYE_OPEN_PATH}/><circle cx="12" cy="12" r="3"/>
              </svg>
            {/if}
          </button>
        </div>
      </div>
    {/if}

    <!-- OpenAI Compatible -->
    {#if pid === 'openai-compat'}
      <div class="ps-field">
        <label class="ps-label" for="ps-compat-baseurl">Base URL</label>
        <input
          id="ps-compat-baseurl"
          class="ps-input"
          type="url"
          placeholder="http://localhost:11434/v1"
          value={localConfig.providers['openai-compat'].baseUrl}
          oninput={(e) => onUpdateProvider('openai-compat', (provider) => ({
            ...provider,
            baseUrl: (e.target as HTMLInputElement).value,
          }))}
          aria-label="OpenAI compatible base URL"
        />
      </div>
      <div class="ps-field">
        <label class="ps-label" for="ps-compat-model">Model</label>
        <input
          id="ps-compat-model"
          class="ps-input"
          type="text"
          placeholder="llama3"
          value={localConfig.providers['openai-compat'].model}
          oninput={(e) => onUpdateProvider('openai-compat', (provider) => ({
            ...provider,
            model: (e.target as HTMLInputElement).value,
          }))}
          aria-label="OpenAI compatible model ID"
        />
      </div>
      <div class="ps-field">
        <label class="ps-label" for="ps-compat-key">API Key <span class="ps-optional">(optional)</span></label>
        <div class="ps-key-row">
          <input
            id="ps-compat-key"
            class="ps-input ps-key-input"
            type={showKeys['openai-compat'] ? 'text' : 'password'}
            placeholder="Leave empty for local servers"
            value={localConfig.providers['openai-compat'].apiKey}
            oninput={(e) => onUpdateProvider('openai-compat', (provider) => ({
              ...provider,
              apiKey: (e.target as HTMLInputElement).value,
            }))}
            autocomplete="off"
            aria-label="OpenAI compatible API key"
          />
          <button
            type="button"
            class="ps-show-key"
            onclick={() => onToggleShowKey('openai-compat')}
            aria-label={showKeys['openai-compat'] ? 'Hide API key' : 'Show API key'}
            title={showKeys['openai-compat'] ? 'Hide' : 'Show'}
          >
            {#if showKeys['openai-compat']}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
                <path d={EYE_SLASH_PATH}/><line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
            {:else}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
                <path d={EYE_OPEN_PATH}/><circle cx="12" cy="12" r="3"/>
              </svg>
            {/if}
          </button>
        </div>
      </div>
    {/if}

    <!-- GLM / Z.AI -->
    {#if pid === 'glm'}
      <div class="ps-field">
        <label class="ps-label" for="ps-glm-model">Model</label>
        <select
          id="ps-glm-model"
          class="ps-input"
          value={localConfig.providers.glm.model}
          onchange={(e) => onUpdateProvider('glm', (provider) => ({
            ...provider,
            model: (e.target as HTMLSelectElement).value,
          }))}
          aria-label="Z.AI GLM model"
        >
          <option value="GLM-5">GLM-5 (Opus)</option>
          <option value="GLM-4.7">GLM-4.7 (Sonnet)</option>
          <option value="GLM-4.6">GLM-4.6 (Haiku)</option>
        </select>
      </div>
      <div class="ps-field">
        <label class="ps-label" for="ps-glm-key">API Key</label>
        <div class="ps-key-row">
          <input
            id="ps-glm-key"
            class="ps-input ps-key-input"
            type={showKeys['glm'] ? 'text' : 'password'}
            placeholder="ZhipuAI API key"
            value={localConfig.providers.glm.apiKey}
            oninput={(e) => onUpdateProvider('glm', (provider) => ({
              ...provider,
              apiKey: (e.target as HTMLInputElement).value,
            }))}
            autocomplete="off"
            aria-label="GLM API key"
          />
          <button
            type="button"
            class="ps-show-key"
            onclick={() => onToggleShowKey('glm')}
            aria-label={showKeys['glm'] ? 'Hide API key' : 'Show API key'}
            title={showKeys['glm'] ? 'Hide' : 'Show'}
          >
            {#if showKeys['glm']}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
                <path d={EYE_SLASH_PATH}/><line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
            {:else}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
                <path d={EYE_OPEN_PATH}/><circle cx="12" cy="12" r="3"/>
              </svg>
            {/if}
          </button>
        </div>
      </div>
    {/if}

    <!-- Z.AI Claude Code GLM -->
    {#if pid === 'zai-claude-cli'}
      <p class="ps-note">Routes Claude CLI (OAuth) through Z.AI. Full project context preserved. Clicking Save patches <code>settings.local.json</code>. Switching back to Claude CLI restores the original Anthropic vars automatically.</p>
      <div class="ps-field">
        <label class="ps-label" for="ps-zai-cli-model">Model</label>
        <select
          id="ps-zai-cli-model"
          class="ps-input"
          value={localConfig.providers['zai-claude-cli'].model}
          onchange={(e) => onUpdateProvider('zai-claude-cli', (provider) => ({
            ...provider,
            model: (e.target as HTMLSelectElement).value,
          }))}
          aria-label="Z.AI Claude Code GLM model"
        >
          <option value="GLM-5">GLM-5 (Opus)</option>
          <option value="GLM-4.7">GLM-4.7 (Sonnet)</option>
          <option value="GLM-4.6">GLM-4.6 (Haiku)</option>
        </select>
      </div>
      <div class="ps-field">
        <label class="ps-label" for="ps-zai-cli-key">Z.AI API Key</label>
        <div class="ps-key-row">
          <input
            id="ps-zai-cli-key"
            class="ps-input ps-key-input"
            type={showKeys['zai-claude-cli'] ? 'text' : 'password'}
            placeholder="Z.AI API key"
            value={localConfig.providers['zai-claude-cli'].apiKey}
            oninput={(e) => onUpdateProvider('zai-claude-cli', (provider) => ({
              ...provider,
              apiKey: (e.target as HTMLInputElement).value,
            }))}
            autocomplete="off"
            aria-label="Z.AI API key for Claude Code GLM"
          />
          <button
            type="button"
            class="ps-show-key"
            onclick={() => onToggleShowKey('zai-claude-cli')}
            aria-label={showKeys['zai-claude-cli'] ? 'Hide API key' : 'Show API key'}
            title={showKeys['zai-claude-cli'] ? 'Hide' : 'Show'}
          >
            {#if showKeys['zai-claude-cli']}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
                <path d={EYE_SLASH_PATH}/><line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
            {:else}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
                <path d={EYE_OPEN_PATH}/><circle cx="12" cy="12" r="3"/>
              </svg>
            {/if}
          </button>
        </div>
      </div>
    {/if}

    <!-- OpenRouter -->
    {#if pid === 'openrouter'}
      <div class="ps-field">
        <label class="ps-label" for="ps-openrouter-model">Model</label>
        <input
          id="ps-openrouter-model"
          class="ps-input"
          type="text"
          placeholder="anthropic/claude-3.5-sonnet"
          value={localConfig.providers.openrouter.model}
          oninput={(e) => onUpdateProvider('openrouter', (provider) => ({
            ...provider,
            model: (e.target as HTMLInputElement).value,
          }))}
          aria-label="OpenRouter model ID"
        />
      </div>
      <div class="ps-field">
        <label class="ps-label" for="ps-openrouter-key">API Key</label>
        <div class="ps-key-row">
          <input
            id="ps-openrouter-key"
            class="ps-input ps-key-input"
            type={showKeys['openrouter'] ? 'text' : 'password'}
            placeholder="sk-or-..."
            value={localConfig.providers.openrouter.apiKey}
            oninput={(e) => onUpdateProvider('openrouter', (provider) => ({
              ...provider,
              apiKey: (e.target as HTMLInputElement).value,
            }))}
            autocomplete="off"
            aria-label="OpenRouter API key"
          />
          <button
            type="button"
            class="ps-show-key"
            onclick={() => onToggleShowKey('openrouter')}
            aria-label={showKeys['openrouter'] ? 'Hide API key' : 'Show API key'}
            title={showKeys['openrouter'] ? 'Hide' : 'Show'}
          >
            {#if showKeys['openrouter']}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
                <path d={EYE_SLASH_PATH}/><line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
            {:else}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
                <path d={EYE_OPEN_PATH}/><circle cx="12" cy="12" r="3"/>
              </svg>
            {/if}
          </button>
        </div>
      </div>
    {/if}
  </fieldset>
{/each}

<style>
  @import './provider-settings.css';
  @import './provider-fields.css';
</style>
