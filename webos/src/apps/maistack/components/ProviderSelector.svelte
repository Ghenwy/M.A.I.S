<script lang="ts">
  // ProviderSelector: radio group for selecting the active AI provider.
  // Props in, events out — no internal state beyond what's needed for rendering.

  import type { ProviderId } from '../domain/providers/types';
  import { PROVIDER_LABELS } from '../domain/providers/types';

  interface Props {
    activeProvider: ProviderId;
    onSelect: (providerId: ProviderId) => void;
  }

  const { activeProvider, onSelect }: Props = $props();
</script>

<fieldset class="ps-section ps-active-section">
  <legend class="ps-section-title">Active Provider</legend>
  <div class="ps-radio-group" role="radiogroup" aria-label="Select active provider">
    {#each Object.entries(PROVIDER_LABELS) as [pid, label] (pid)}
      {@const id = pid as ProviderId}
      <label class="ps-radio-label" class:ps-radio-label--selected={activeProvider === id}>
        <input
          type="radio"
          name="active-provider"
          value={id}
          checked={activeProvider === id}
          onchange={() => onSelect(id)}
          aria-label="Use {label}"
        />
        <span class="ps-radio-text">{label}</span>
        {#if activeProvider === id}
          <span class="ps-active-badge" aria-hidden="true">active</span>
        {/if}
      </label>
    {/each}
  </div>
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

  .ps-active-section {
    border-color: var(--os-border, #e5e7eb);
  }

  .ps-section-title {
    font-size: 11px;
    font-weight: 700;
    color: var(--os-text-secondary, #666);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 0;
  }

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
</style>
