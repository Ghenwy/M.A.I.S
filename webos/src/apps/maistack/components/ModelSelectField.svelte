<script lang="ts">
  // ModelSelectField: reusable dropdown for model selection.
  // Supports both text input (freeform) and select dropdown (fixed options).
  // Props in, events out — no internal state beyond what's needed for rendering.

  export type ModelOption = { value: string; label: string };

  interface Props {
    id: string;
    label: string;
    value: string;
    ariaLabel: string;
    placeholder?: string;
    options?: ModelOption[];
    type?: 'text' | 'select';
    onInput: (value: string) => void;
  }

  const { id, label, value, ariaLabel, placeholder, options, type = 'text', onInput }: Props = $props();
</script>

<div class="ps-field">
  <label class="ps-label" for={id}>{label}</label>
  {#if type === 'select' && options}
    <select
      {id}
      class="ps-input"
      {value}
      onchange={(e) => onInput((e.target as HTMLSelectElement).value)}
      aria-label={ariaLabel}
    >
      {#each options as opt}
        <option value={opt.value}>{opt.label}</option>
      {/each}
    </select>
  {:else}
    <input
      {id}
      class="ps-input"
      type="text"
      placeholder={placeholder || ''}
      {value}
      oninput={(e) => onInput((e.target as HTMLInputElement).value)}
      aria-label={ariaLabel}
    />
  {/if}
</div>

<style>
  .ps-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .ps-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--os-text-secondary, #666);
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
</style>
