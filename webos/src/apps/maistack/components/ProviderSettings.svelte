<script lang="ts">
  // ProviderSettings: slide-over panel (from right) for configuring AI providers.
  // A11y: focus trap, Escape to close, aria-modal, labelled inputs, show/hide for API keys.
  // Security: API keys masked by default, never logged.

  import { onMount, onDestroy } from 'svelte';
  import type { ProviderConfig } from '../providers/ProviderFactory';

  interface Props {
    open: boolean;
    currentProvider: string;
    onClose: () => void;
    onSave: (settings: ProviderConfig) => void | Promise<void>;
    initialConfig: ProviderConfig;
  }

  const { open, onClose, onSave, initialConfig }: Props = $props();

  // Local mutable copy of config — only committed on Save.
  let localConfig = $state<ProviderConfig>(JSON.parse(JSON.stringify(initialConfig)));

  // Show/hide state per provider key field (never logged).
  let showKeys = $state<Record<string, boolean>>({
    anthropic: false,
    'openai-compat': false,
    glm: false,
    openrouter: false,
    'zai-claude-cli': false,
  });

  // Re-sync local config when initialConfig prop changes (e.g., external load).
  $effect(() => {
    localConfig = JSON.parse(JSON.stringify(initialConfig));
  });

  // Focus trap refs.
  let panelEl: HTMLDivElement | undefined;
  let firstFocusEl: HTMLButtonElement | undefined;

  // Focus management on open/close.
  let previousFocusEl: Element | null = null;

  $effect(() => {
    if (open) {
      previousFocusEl = document.activeElement;
      // Defer to allow DOM to render.
      requestAnimationFrame(() => {
        firstFocusEl?.focus();
      });
    } else if (previousFocusEl && previousFocusEl instanceof HTMLElement) {
      previousFocusEl.focus();
      previousFocusEl = null;
    }
  });

  // Focus trap: keep Tab focus inside the panel while open.
  function handleKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }

    if (e.key === 'Tab' && panelEl) {
      const focusable = Array.from(
        panelEl.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  }

  async function handleSave(): Promise<void> {
    await onSave(JSON.parse(JSON.stringify(localConfig)));
    onClose();
  }

  function toggleShowKey(providerId: string): void {
    showKeys = { ...showKeys, [providerId]: !showKeys[providerId] };
  }

  function updateProvider<K extends keyof ProviderConfig['providers']>(
    providerId: K,
    updater: (provider: ProviderConfig['providers'][K]) => ProviderConfig['providers'][K],
  ): void {
    const updated = JSON.parse(JSON.stringify(localConfig)) as ProviderConfig;
    updated.providers[providerId] = updater(updated.providers[providerId]);
    localConfig = updated;
  }

  const PROVIDER_LABELS: Record<string, string> = {
    'claude-cli': 'Claude CLI (OAuth)',
    anthropic: 'Anthropic API',
    'openai-compat': 'OpenAI Compatible',
    glm: 'Z.AI GLM Direct',
    openrouter: 'OpenRouter',
    'zai-claude-cli': 'Z.AI Claude Code GLM',
  };

  const PROVIDER_IDS = ['claude-cli', 'anthropic', 'openai-compat', 'glm', 'openrouter', 'zai-claude-cli'] as const;

  onMount(() => {
    document.addEventListener('keydown', handleKeydown);
  });

  onDestroy(() => {
    document.removeEventListener('keydown', handleKeydown);
  });
</script>

{#if open}
  <!-- Backdrop -->
  <div
    class="ps-backdrop"
    aria-hidden="true"
    onclick={onClose}
    onkeydown={(e) => { if (e.key === 'Escape') onClose(); }}
    role="presentation"
  ></div>

  <!-- Panel -->
  <div
    class="ps-panel"
    role="dialog"
    aria-modal="true"
    aria-labelledby="ps-title"
    bind:this={panelEl}
  >
    <!-- Header -->
    <div class="ps-header">
      <h2 class="ps-title" id="ps-title">AI Provider Settings</h2>
      <button
        class="ps-close"
        bind:this={firstFocusEl}
        onclick={onClose}
        aria-label="Close provider settings"
        title="Close"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>

    <!-- Scrollable body -->
    <div class="ps-body">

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
                onchange={() => { localConfig = { ...localConfig, activeProvider: pid }; }}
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
                onchange={(e) => updateProvider(pid, (provider) => ({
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
                oninput={(e) => updateProvider('anthropic', (provider) => ({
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
                  oninput={(e) => updateProvider('anthropic', (provider) => ({
                    ...provider,
                    apiKey: (e.target as HTMLInputElement).value,
                  }))}
                  autocomplete="off"
                  aria-label="Anthropic API key"
                />
                <button
                  type="button"
                  class="ps-show-key"
                  onclick={() => toggleShowKey('anthropic')}
                  aria-label={showKeys['anthropic'] ? 'Hide API key' : 'Show API key'}
                  title={showKeys['anthropic'] ? 'Hide' : 'Show'}
                >
                  {#if showKeys['anthropic']}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  {:else}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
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
                oninput={(e) => updateProvider('openai-compat', (provider) => ({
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
                oninput={(e) => updateProvider('openai-compat', (provider) => ({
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
                  oninput={(e) => updateProvider('openai-compat', (provider) => ({
                    ...provider,
                    apiKey: (e.target as HTMLInputElement).value,
                  }))}
                  autocomplete="off"
                  aria-label="OpenAI compatible API key"
                />
                <button
                  type="button"
                  class="ps-show-key"
                  onclick={() => toggleShowKey('openai-compat')}
                  aria-label={showKeys['openai-compat'] ? 'Hide API key' : 'Show API key'}
                  title={showKeys['openai-compat'] ? 'Hide' : 'Show'}
                >
                  {#if showKeys['openai-compat']}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  {:else}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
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
                onchange={(e) => updateProvider('glm', (provider) => ({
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
                  oninput={(e) => updateProvider('glm', (provider) => ({
                    ...provider,
                    apiKey: (e.target as HTMLInputElement).value,
                  }))}
                  autocomplete="off"
                  aria-label="GLM API key"
                />
                <button
                  type="button"
                  class="ps-show-key"
                  onclick={() => toggleShowKey('glm')}
                  aria-label={showKeys['glm'] ? 'Hide API key' : 'Show API key'}
                  title={showKeys['glm'] ? 'Hide' : 'Show'}
                >
                  {#if showKeys['glm']}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  {:else}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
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
                onchange={(e) => updateProvider('zai-claude-cli', (provider) => ({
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
                  oninput={(e) => updateProvider('zai-claude-cli', (provider) => ({
                    ...provider,
                    apiKey: (e.target as HTMLInputElement).value,
                  }))}
                  autocomplete="off"
                  aria-label="Z.AI API key for Claude Code GLM"
                />
                <button
                  type="button"
                  class="ps-show-key"
                  onclick={() => toggleShowKey('zai-claude-cli')}
                  aria-label={showKeys['zai-claude-cli'] ? 'Hide API key' : 'Show API key'}
                  title={showKeys['zai-claude-cli'] ? 'Hide' : 'Show'}
                >
                  {#if showKeys['zai-claude-cli']}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  {:else}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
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
                oninput={(e) => updateProvider('openrouter', (provider) => ({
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
                  oninput={(e) => updateProvider('openrouter', (provider) => ({
                    ...provider,
                    apiKey: (e.target as HTMLInputElement).value,
                  }))}
                  autocomplete="off"
                  aria-label="OpenRouter API key"
                />
                <button
                  type="button"
                  class="ps-show-key"
                  onclick={() => toggleShowKey('openrouter')}
                  aria-label={showKeys['openrouter'] ? 'Hide API key' : 'Show API key'}
                  title={showKeys['openrouter'] ? 'Hide' : 'Show'}
                >
                  {#if showKeys['openrouter']}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  {:else}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  {/if}
                </button>
              </div>
            </div>
          {/if}
        </fieldset>
      {/each}
    </div>

    <!-- Footer -->
    <div class="ps-footer">
      <button class="ps-btn ps-btn--cancel" onclick={onClose} aria-label="Cancel provider settings">Cancel</button>
      <button class="ps-btn ps-btn--save" onclick={handleSave} aria-label="Save provider settings">Save</button>
    </div>
  </div>
{/if}

<style>
  .ps-backdrop {
    position: absolute;
    inset: 0;
    z-index: 300;
    background: color-mix(in srgb, var(--os-bg, #fff) 40%, transparent);
    backdrop-filter: blur(2px);
    cursor: pointer;
  }

  .ps-panel {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 301;
    display: flex;
    flex-direction: column;
    width: min(380px, 90%);
    background: var(--os-surface, #fff);
    border-left: 1px solid var(--os-border, #e5e7eb);
    box-shadow: -4px 0 24px var(--os-shadow-base, rgba(0,0,0,0.12));
    overflow: hidden;
    animation: ps-slide-in 150ms ease;
  }

  @keyframes ps-slide-in {
    from { transform: translateX(100%); }
    to { transform: translateX(0); }
  }

  @media (prefers-reduced-motion: reduce) {
    .ps-panel { animation: none; }
  }

  /* Header */
  .ps-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 14px 16px;
    border-bottom: 1px solid var(--os-border, #e5e7eb);
    flex-shrink: 0;
  }

  .ps-title {
    flex: 1;
    margin: 0;
    font-size: 14px;
    font-weight: 700;
    color: var(--os-text, #111);
  }

  .ps-close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    background: transparent;
    border: 1px solid var(--os-border, #e5e7eb);
    border-radius: 6px;
    color: var(--os-text-secondary, #666);
    cursor: pointer;
    transition: background var(--ms-transition, 150ms ease), color var(--ms-transition, 150ms ease);
    flex-shrink: 0;
  }

  .ps-close:hover {
    background: color-mix(in srgb, var(--os-error, #ef4444) 12%, transparent);
    color: var(--os-error, #ef4444);
  }

  .ps-close:focus-visible {
    outline: 2px solid var(--os-accent, #3b82f6);
    outline-offset: 1px;
  }

  /* Body */
  .ps-body {
    flex: 1;
    overflow-y: auto;
    padding: 12px 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  /* Sections */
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

  .ps-active-section {
    border-color: var(--os-border, #e5e7eb);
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

  /* Radio group */
  .ps-radio-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .ps-radio-label {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    border-radius: 6px;
    cursor: pointer;
    font-size: 12px;
    color: var(--os-text, #111);
    transition: background var(--ms-transition, 150ms ease);
  }

  .ps-radio-label:hover {
    background: color-mix(in srgb, var(--os-accent, #3b82f6) 8%, transparent);
  }

  .ps-radio-label--selected {
    background: color-mix(in srgb, var(--os-accent, #3b82f6) 12%, transparent);
    font-weight: 600;
  }

  .ps-radio-label input[type="radio"] {
    accent-color: var(--os-accent, #3b82f6);
    flex-shrink: 0;
  }

  .ps-radio-text {
    flex: 1;
  }

  .ps-active-badge {
    font-size: 9px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--os-accent, #3b82f6);
    color: #fff;
  }

  /* Fields */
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

  .ps-toggle-label input[type="checkbox"] {
    accent-color: var(--os-accent, #3b82f6);
    width: 14px;
    height: 14px;
  }

  .ps-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--os-text-secondary, #666);
  }

  .ps-optional {
    font-weight: 400;
    font-style: italic;
  }

  .ps-input {
    width: 100%;
    padding: 6px 10px;
    border: 1px solid var(--os-border, #e5e7eb);
    border-radius: 6px;
    background: var(--os-bg, #fff);
    color: var(--os-text, #111);
    font-size: 12px;
    font-family: var(--ms-font-mono, monospace);
    outline: none;
    box-sizing: border-box;
    transition: border-color var(--ms-transition, 150ms ease);
  }

  .ps-input:focus {
    border-color: var(--os-accent, #3b82f6);
  }

  .ps-input:focus-visible {
    outline: 2px solid var(--os-accent, #3b82f6);
    outline-offset: -1px;
  }

  .ps-key-row {
    display: flex;
    align-items: stretch;
    gap: 4px;
  }

  .ps-key-input {
    flex: 1;
    min-width: 0;
  }

  .ps-show-key {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    flex-shrink: 0;
    padding: 0;
    background: var(--os-surface, #f8f8f8);
    border: 1px solid var(--os-border, #e5e7eb);
    border-radius: 6px;
    color: var(--os-text-secondary, #666);
    cursor: pointer;
    transition: background var(--ms-transition, 150ms ease);
  }

  .ps-show-key:hover {
    background: color-mix(in srgb, var(--os-accent, #3b82f6) 10%, transparent);
    color: var(--os-accent, #3b82f6);
  }

  .ps-show-key:focus-visible {
    outline: 2px solid var(--os-accent, #3b82f6);
    outline-offset: 1px;
  }

  .ps-note {
    margin: 0;
    font-size: 11px;
    color: var(--os-text-secondary, #666);
    line-height: 1.5;
    font-style: italic;
  }

  /* Footer */
  .ps-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding: 12px 16px;
    border-top: 1px solid var(--os-border, #e5e7eb);
    flex-shrink: 0;
  }

  .ps-btn {
    padding: 7px 18px;
    border-radius: 6px;
    border: 1px solid var(--os-border, #e5e7eb);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: opacity var(--ms-transition, 150ms ease), background var(--ms-transition, 150ms ease);
  }

  .ps-btn--cancel {
    background: transparent;
    color: var(--os-text-secondary, #666);
  }

  .ps-btn--cancel:hover {
    background: color-mix(in srgb, var(--os-text, #111) 6%, transparent);
  }

  .ps-btn--save {
    background: var(--os-accent, #3b82f6);
    color: #fff;
    border-color: var(--os-accent, #3b82f6);
  }

  .ps-btn--save:hover {
    opacity: 0.88;
  }

  .ps-btn:focus-visible {
    outline: 2px solid var(--os-accent, #3b82f6);
    outline-offset: 2px;
  }
</style>
