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
  @import './provider-fields.css';
</style>
