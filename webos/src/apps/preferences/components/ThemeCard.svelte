<script lang="ts">
  import type { ThemeDisplay } from '../domain/types';

  interface Props {
    theme: ThemeDisplay;
    onSelect: (mode: 'light' | 'dark') => void;
  }

  let { theme, onSelect }: Props = $props();
</script>

<button
  class="theme-card"
  class:selected={theme.selected}
  onclick={() => onSelect(theme.mode)}
  aria-pressed={theme.selected}
>
  <div class="theme-preview theme-preview--{theme.mode}">
    <div class="preview-bar"></div>
    <div class="preview-body"></div>
  </div>
  <span class="theme-label">{theme.label}</span>
</button>

<style>
  .theme-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--os-space-2);
    background: transparent;
    border: 2px solid var(--os-border-subtle);
    border-radius: var(--os-radius-md);
    padding: var(--os-space-3);
    cursor: pointer;
    transition: border-color var(--os-dur-fast) var(--os-ease-default);
  }

  .theme-card.selected {
    border-color: var(--os-accent);
  }

  .theme-card:hover:not(.selected) {
    border-color: var(--os-border-default);
  }

  .theme-preview {
    width: 80px;
    height: 50px;
    border-radius: 6px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--os-border-subtle);
  }

  .theme-preview--light {
    background: var(--mais-gray-100);
  }

  .theme-preview--dark {
    background: var(--os-terminal-bg);
  }

  .theme-preview--light .preview-bar {
    height: 10px;
    background: rgba(0, 0, 0, 0.07);
  }

  .theme-preview--dark .preview-bar {
    height: 10px;
    background: rgba(255, 255, 255, 0.07);
  }

  .theme-preview--light .preview-body {
    flex: 1;
    background: var(--mais-white);
    border-top: 1px solid rgba(0, 0, 0, 0.06);
  }

  .theme-preview--dark .preview-body {
    flex: 1;
    background: var(--mais-navy);
    border-top: 1px solid rgba(255, 255, 255, 0.06);
  }

  .theme-label {
    font-size: var(--os-text-xs);
    font-weight: var(--os-weight-medium);
    color: var(--os-text-primary);
  }
</style>
