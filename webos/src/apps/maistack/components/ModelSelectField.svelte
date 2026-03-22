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
  @import './provider-fields.css';
</style>
