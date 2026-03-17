<script lang="ts">
  interface Props {
    visible: boolean;
    onClose: () => void;
  }

  const { visible, onClose }: Props = $props();

  const shortcuts = [
    { keys: 'Ctrl + Space', action: 'Open launcher' },
    { keys: 'Ctrl + Q', action: 'Close focused window' },
    { keys: 'Ctrl + Tab', action: 'Switch window' },
    { keys: 'Ctrl + /', action: 'Show this help' },
  ];

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') onClose();
  }
</script>

{#if visible}
  <div
    class="shortcut-backdrop"
    onclick={onClose}
    onkeydown={handleKeydown}
    role="presentation"
    aria-hidden="true"
  >
    <div
      class="shortcut-dialog"
      onclick={(e) => e.stopPropagation()}
      onkeydown={handleKeydown}
      role="dialog"
      aria-label="Keyboard shortcuts"
      aria-modal="true"
      tabindex="-1"
    >
      <div class="shortcut-header">
        <span class="shortcut-title">Keyboard Shortcuts</span>
        <button class="shortcut-close" onclick={onClose} aria-label="Close">&times;</button>
      </div>
      <div class="shortcut-body">
        {#each shortcuts as s}
          <div class="shortcut-row">
            <kbd class="shortcut-key">{s.keys}</kbd>
            <span class="shortcut-action">{s.action}</span>
          </div>
        {/each}
      </div>
    </div>
  </div>
{/if}

<style>
  .shortcut-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: var(--z-modal-backdrop); display: flex; align-items: center; justify-content: center; }
  .shortcut-dialog { background: var(--os-surface-raised); border: 1px solid var(--os-border-default); border-radius: var(--os-radius-lg); min-width: 320px; max-width: 400px; font-family: var(--os-font-ui); color: var(--os-text-primary); box-shadow: 0 8px 32px rgba(0,0,0,0.3); }
  .shortcut-header { display: flex; justify-content: space-between; align-items: center; padding: var(--os-space-3) var(--os-space-4); border-bottom: 1px solid var(--os-border-subtle); }
  .shortcut-title { font-weight: var(--os-weight-semibold); font-size: var(--os-text-sm); }
  .shortcut-close { background: none; border: none; color: var(--os-text-muted); font-size: 18px; cursor: pointer; padding: 0; line-height: 1; }
  .shortcut-close:focus-visible { outline: none; box-shadow: var(--os-shadow-focus); }
  .shortcut-body { padding: var(--os-space-3) var(--os-space-4); display: flex; flex-direction: column; gap: var(--os-space-2); }
  .shortcut-row { display: flex; justify-content: space-between; align-items: center; }
  .shortcut-key { background: var(--os-surface-base); border: 1px solid var(--os-border-subtle); border-radius: var(--os-radius-sm); padding: 2px 8px; font-family: var(--os-font-mono); font-size: var(--os-text-xs); }
  .shortcut-action { font-size: var(--os-text-sm); color: var(--os-text-secondary); }
</style>
