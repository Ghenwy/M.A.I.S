<script lang="ts">
  // BaseUrlField: reusable URL input field for configurable endpoints.
  // Props in, events out — no internal state.

  interface Props {
    id: string;
    label: string;
    value: string;
    placeholder: string;
    ariaLabel: string;
    onInput: (value: string) => void;
  }

  const { id, label, value, placeholder, ariaLabel, onInput }: Props = $props();
</script>

<div class="ps-field">
  <label class="ps-label" for={id}>{label}</label>
  <input
    {id}
    class="ps-input"
    type="url"
    {placeholder}
    {value}
    oninput={(e) => onInput((e.target as HTMLInputElement).value)}
    aria-label={ariaLabel}
  />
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
