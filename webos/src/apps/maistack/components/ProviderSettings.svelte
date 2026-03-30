<script lang="ts">
  // ProviderSettings: slide-over panel (from right) for configuring AI providers.
  // A11y: focus trap, Escape to close, aria-modal, labelled inputs, show/hide for API keys.
  // Security: API keys masked by default, never logged.

  import { onMount, onDestroy } from 'svelte';
  import { defaultProviderConfig, type ProviderConfig } from '../providers/ProviderFactory';
  import type { ProviderId } from '../domain/providers/types';
  import ProviderConfigSections from './ProviderConfigSections.svelte';
  import './provider-settings.css';
  import './provider-fields.css';

  interface Props {
    open: boolean;
    currentProvider: string;
    onClose: () => void;
    onSave: (settings: ProviderConfig) => void | Promise<void>;
    initialConfig: ProviderConfig;
  }

  const { open, onClose, onSave, initialConfig }: Props = $props();

  function cloneProviderConfig(config: ProviderConfig): ProviderConfig {
    return JSON.parse(JSON.stringify(config)) as ProviderConfig;
  }

  // Local mutable copy of config — only committed on Save.
  let localConfig = $state<ProviderConfig>(defaultProviderConfig());
  let saveError = $state<string | null>(null);
  let saving = $state(false);

  // Re-sync local config when initialConfig prop changes (e.g., external load).
  $effect(() => {
    localConfig = cloneProviderConfig(initialConfig);
    saveError = null;
  });

  // Focus trap refs.
  let panelEl = $state<HTMLDivElement | undefined>(undefined);
  let firstFocusEl = $state<HTMLButtonElement | undefined>(undefined);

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
    if (saving) return;

    saveError = null;
    saving = true;

    try {
      await onSave(cloneProviderConfig(localConfig));
      onClose();
    } catch (err) {
      saveError = err instanceof Error ? err.message : 'Failed to save provider settings';
    } finally {
      saving = false;
    }
  }

  function updateProvider<K extends keyof ProviderConfig['providers']>(
    providerId: K,
    updater: (provider: ProviderConfig['providers'][K]) => ProviderConfig['providers'][K],
  ): void {
    const updated = cloneProviderConfig(localConfig);
    updated.providers[providerId] = updater(updated.providers[providerId]);
    localConfig = updated;
  }

  function handleActiveProviderChange(pid: ProviderId): void {
    localConfig = { ...localConfig, activeProvider: pid };
  }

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
      <ProviderConfigSections
        {localConfig}
        onUpdateProvider={updateProvider}
        onActiveProviderChange={handleActiveProviderChange}
      />
    </div>

    <!-- Footer -->
    <div class="ps-footer">
      {#if saveError}
        <div class="ps-save-error" role="alert" data-testid="provider-settings-error">{saveError}</div>
      {/if}
      <button class="ps-btn ps-btn--cancel" onclick={onClose} aria-label="Cancel provider settings" disabled={saving}>Cancel</button>
      <button class="ps-btn ps-btn--save" onclick={handleSave} aria-label="Save provider settings" disabled={saving}>
        {saving ? 'Saving...' : 'Save'}
      </button>
    </div>
  </div>
{/if}
