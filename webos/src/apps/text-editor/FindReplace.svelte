<script lang="ts">
  interface Props {
    onFind?: (query: string) => void;
    onReplace?: (query: string, replacement: string) => void;
    onClose?: () => void;
  }

  let { onFind, onReplace, onClose }: Props = $props();

  let searchQuery = $state('');
  let replaceQuery = $state('');
  let isExpanded = $state(false);

  function handleFind() {
    if (searchQuery.trim()) {
      onFind?.(searchQuery);
    }
  }

  function handleReplace() {
    if (searchQuery.trim()) {
      onReplace?.(searchQuery, replaceQuery);
    }
  }

  function handleClose() {
    onClose?.();
    searchQuery = '';
    replaceQuery = '';
    isExpanded = false;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      handleClose();
    } else if (e.key === 'Enter' && !isExpanded) {
      handleFind();
    }
  }
</script>

<div class="find-replace" role="region" aria-label="Find and replace">
  <div class="find-row">
    <input
      type="text"
      placeholder="Find..."
      bind:value={searchQuery}
      onkeydown={handleKeydown}
      class="find-input"
      aria-label="Find text"
    />
    <button onclick={handleFind} class="find-btn" title="Find next (Enter)">
      Find
    </button>
    <button
      onclick={() => (isExpanded = !isExpanded)}
      class="toggle-btn"
      title="Toggle replace"
    >
      {isExpanded ? '▼' : '▶'}
    </button>
    <button onclick={handleClose} class="close-btn" title="Close find/replace">
      ✕
    </button>
  </div>

  {#if isExpanded}
    <div class="replace-row">
      <input
        type="text"
        placeholder="Replace with..."
        bind:value={replaceQuery}
        class="replace-input"
        aria-label="Replace text"
      />
      <button onclick={handleReplace} class="replace-btn" title="Replace all">
        Replace All
      </button>
    </div>
  {/if}
</div>

<style>
  .find-replace {
    display: flex;
    flex-direction: column;
    gap: var(--os-space-2);
    padding: var(--os-space-2);
    background: var(--os-surface-soft);
    border-bottom: 1px solid var(--os-border-default);
    font-family: var(--os-font-ui);
    font-size: var(--os-text-sm);
  }

  .find-row,
  .replace-row {
    display: flex;
    gap: var(--os-space-2);
    align-items: center;
  }

  .find-input,
  .replace-input {
    flex: 1;
    padding: var(--os-space-2) var(--os-space-3);
    background: var(--os-surface-sunken);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-sm);
    color: var(--os-text-primary);
    font-size: var(--os-text-sm);
    font-family: var(--os-font-mono);
  }

  .find-input:focus,
  .replace-input:focus {
    outline: none;
    border-color: var(--os-border-focus);
    box-shadow: 0 0 0 2px var(--os-halo-focus);
  }

  .find-btn,
  .replace-btn,
  .toggle-btn,
  .close-btn {
    padding: var(--os-space-2) var(--os-space-3);
    background: var(--os-accent);
    color: var(--os-accent-on);
    border: none;
    border-radius: var(--os-radius-sm);
    cursor: pointer;
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-medium);
    transition:
      background-color var(--os-dur-fast) var(--os-ease-default),
      box-shadow var(--os-dur-fast) var(--os-ease-default);
  }

  .find-btn:hover,
  .replace-btn:hover,
  .toggle-btn:hover,
  .close-btn:hover {
    background: var(--os-accent-hover);
  }

  .find-btn:active,
  .replace-btn:active,
  .toggle-btn:active,
  .close-btn:active {
    background: var(--os-accent-pressed);
  }

  .toggle-btn,
  .close-btn {
    min-width: 36px;
    padding: var(--os-space-2);
  }

  @media (prefers-reduced-motion: reduce) {
    .find-btn, .replace-btn, .toggle-btn, .close-btn { transition: none; }
  }
</style>
