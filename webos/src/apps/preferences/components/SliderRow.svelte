<script lang="ts">
  interface Props {
    min: number;
    max: number;
    step: number;
    value: number;
    unit?: string;
    disabled?: boolean;
    onInput: (value: number) => void;
  }

  let { min, max, step, value, unit = '', disabled = false, onInput }: Props = $props();

  function handleInput(e: Event) {
    const val = parseInt((e.target as HTMLInputElement).value, 10);
    onInput(val);
  }
</script>

<div class="slider-row">
  <span class="slider-label">A</span>
  <input
    type="range"
    {min}
    {max}
    {step}
    {value}
    oninput={handleInput}
    {disabled}
    aria-label="Value"
    class="slider"
  />
  <span class="slider-label slider-label--lg">A</span>
  <span class="slider-value">{value}{unit}</span>
</div>

<style>
  .slider-row {
    display: flex;
    align-items: center;
    gap: var(--os-space-3);
  }

  .slider {
    flex: 1;
    accent-color: var(--os-accent);
    cursor: pointer;
  }

  .slider-label {
    font-size: 11px;
    color: var(--os-text-muted);
    font-weight: var(--os-weight-semibold);
    user-select: none;
  }

  .slider-label--lg {
    font-size: 16px;
  }

  .slider-value {
    font-size: var(--os-text-xs);
    font-family: var(--os-font-mono);
    color: var(--os-text-secondary);
    min-width: 32px;
    text-align: right;
  }
</style>
