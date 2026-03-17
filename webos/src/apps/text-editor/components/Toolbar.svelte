<script lang="ts">
  interface Props {
    onNewTab: () => void;
    onUndo: () => void;
    onRedo: () => void;
    onFind: () => void;
    onSave: () => void;
    canUndo: boolean;
    canRedo: boolean;
  }

  let { onNewTab, onUndo, onRedo, onFind, onSave, canUndo, canRedo }: Props = $props();
</script>

<div class="toolbar">
  <button
    onclick={onNewTab}
    title="New tab (Ctrl+N)"
    class="toolbar-btn"
  >
    + New
  </button>
  <button
    onclick={onUndo}
    disabled={!canUndo}
    title="Undo (Ctrl+Z)"
    class="toolbar-btn"
  >
    Undo
  </button>
  <button
    onclick={onRedo}
    disabled={!canRedo}
    title="Redo (Ctrl+Y)"
    class="toolbar-btn"
  >
    Redo
  </button>
  <button
    onclick={onFind}
    title="Find/Replace (Ctrl+F)"
    class="toolbar-btn"
  >
    Find
  </button>
  <button
    onclick={onSave}
    title="Save (Ctrl+S)"
    class="toolbar-btn"
  >
    Save
  </button>
</div>

<style>
  .toolbar {
    display: flex;
    gap: var(--os-space-2);
    padding: var(--os-space-2);
    background: var(--os-surface-soft);
    border-bottom: 1px solid var(--os-border-default);
    flex-shrink: 0;
  }

  .toolbar-btn {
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
      opacity var(--os-dur-fast) var(--os-ease-default);
  }

  .toolbar-btn:hover:not(:disabled) {
    background: var(--os-accent-hover);
  }

  .toolbar-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    .toolbar-btn {
      transition: none;
    }
  }
</style>
