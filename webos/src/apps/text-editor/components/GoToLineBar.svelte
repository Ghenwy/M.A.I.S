<script lang="ts">
  interface Props {
    value: string;
    onValueChange: (v: string) => void;
    onSubmit: () => void;
    onClose: () => void;
  }

  const { value, onValueChange, onSubmit, onClose }: Props = $props();
</script>

<div class="goto-bar">
  <label class="goto-label" for="goto-input">Go to Line:</label>
  <input
    id="goto-input"
    type="number"
    min="1"
    value={value}
    oninput={(e) => onValueChange((e.target as HTMLInputElement).value)}
    onkeydown={(e) => { if (e.key === 'Enter') onSubmit(); if (e.key === 'Escape') onClose(); }}
    class="goto-input"
    placeholder="Line number"
  />
  <button class="toolbar-btn" onclick={onSubmit}>Go</button>
  <button class="toolbar-btn" onclick={onClose}>Cancel</button>
</div>

<style>
  .goto-bar {
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
    padding: var(--os-space-2) var(--os-space-3);
    background: var(--os-surface-raised);
    border-bottom: 1px solid var(--os-border-default);
    flex-shrink: 0;
  }

  .goto-label {
    font-size: var(--os-text-sm);
    color: var(--os-text-secondary);
    white-space: nowrap;
  }

  .goto-input {
    width: 80px;
    padding: var(--os-space-1) var(--os-space-2);
    background: var(--os-surface-base);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-sm);
    color: var(--os-text-primary);
    font-family: var(--os-font-mono);
    font-size: var(--os-text-sm);
    outline: none;
  }

  .goto-input:focus {
    border-color: var(--os-accent);
  }

  .goto-input:focus-visible {
    border-color: var(--os-accent);
    box-shadow: var(--os-shadow-focus);
  }

  .toolbar-btn {
    padding: var(--os-space-2) var(--os-space-3);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-sm);
    background-color: var(--os-surface-soft);
    color: var(--os-text-primary);
    cursor: pointer;
    font-size: var(--os-text-sm);
    transition: background-color var(--os-dur-fast);
  }

  .toolbar-btn:hover {
    background-color: var(--os-accent-subtle);
  }

  @media (prefers-reduced-motion: reduce) {
    .toolbar-btn { transition: none; }
  }
</style>
