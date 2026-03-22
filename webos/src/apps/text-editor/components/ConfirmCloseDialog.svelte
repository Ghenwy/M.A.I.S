<script lang="ts">
  interface Props {
    onConfirm: () => void;
    onCancel: () => void;
  }

  const { onConfirm, onCancel }: Props = $props();
</script>

<div class="confirm-overlay">
  <div class="confirm-dialog">
    <p class="confirm-msg">Unsaved changes will be lost. Close tab?</p>
    <div class="confirm-actions">
      <button class="toolbar-btn confirm-btn--danger" onclick={onConfirm}>Discard &amp; Close</button>
      <button class="toolbar-btn" onclick={onCancel}>Cancel</button>
    </div>
  </div>
</div>

<style>
  .confirm-overlay {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: var(--z-modal-backdrop);
  }

  .confirm-dialog {
    background: var(--os-surface-raised);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-md);
    padding: var(--os-space-4);
    min-width: 260px;
    display: flex;
    flex-direction: column;
    gap: var(--os-space-3);
  }

  .confirm-msg {
    margin: 0;
    font-size: var(--os-text-sm);
    color: var(--os-text-primary);
  }

  .confirm-actions {
    display: flex;
    gap: var(--os-space-2);
    justify-content: flex-end;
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

  .confirm-btn--danger {
    /* AP-STY-003 exception: !important required to override .confirm-btn background
     * set by the shared confirm dialog pattern. Specificity increase not viable
     * without HTML restructure. Justified 2026-03-12. */
    background: var(--os-error, #e53e3e) !important;
  }

  .confirm-btn--danger:hover {
    opacity: 0.85;
  }

  @media (prefers-reduced-motion: reduce) {
    .toolbar-btn { transition: none; }
  }
</style>
