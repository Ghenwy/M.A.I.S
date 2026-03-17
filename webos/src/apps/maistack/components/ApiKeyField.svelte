<script lang="ts">
  // ApiKeyField: reusable text input with show/hide toggle for API keys.
  // Props in, events out — handles password visibility toggle internally.

  interface Props {
    id: string;
    label: string;
    value: string;
    placeholder: string;
    ariaLabel: string;
    optional?: boolean;
    onInput: (value: string) => void;
  }

  const { id, label, value, placeholder, ariaLabel, optional = false, onInput }: Props = $props();

  let showKey = $state(false);
</script>

<div class="ps-field">
  <label class="ps-label" for={id}>
    {label}
    {#if optional}
      <span class="ps-optional">(optional)</span>
    {/if}
  </label>
  <div class="ps-key-row">
    <input
      {id}
      class="ps-input ps-key-input"
      type={showKey ? 'text' : 'password'}
      {placeholder}
      {value}
      oninput={(e) => onInput((e.target as HTMLInputElement).value)}
      autocomplete="off"
      aria-label={ariaLabel}
    />
    <button
      type="button"
      class="ps-show-key"
      onclick={() => (showKey = !showKey)}
      aria-label={showKey ? 'Hide API key' : 'Show API key'}
      title={showKey ? 'Hide' : 'Show'}
    >
      {#if showKey}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
          <line x1="1" y1="1" x2="23" y2="23"/>
        </svg>
      {:else}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
      {/if}
    </button>
  </div>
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
</style>
