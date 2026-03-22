<!-- ConfirmDialog.svelte — shared accessible confirmation dialog.
     Replaces native confirm() calls. Supports Escape/Enter keyboard shortcuts.
     AP-STY-001 compliant: all colors via CSS tokens. -->
<script lang="ts">
  interface Props {
    visible: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
  }

  const {
    visible,
    title,
    message,
    confirmLabel = 'Confirm',
    danger = false,
    onConfirm,
    onCancel,
  }: Props = $props();

  function handleKeydown(e: KeyboardEvent): void {
    if (!visible) return;
    if (e.key === 'Escape') { e.preventDefault(); onCancel(); }
    if (e.key === 'Enter') { e.preventDefault(); onConfirm(); }
  }
</script>

<svelte:document onkeydown={handleKeydown} />

{#if visible}
  <div class="cfd-backdrop" role="presentation" onclick={onCancel}>
    <div
      class="cfd-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="cfd-title"
      aria-describedby="cfd-msg"
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
      onkeydown={() => {}}
    >
      <h3 class="cfd-title" id="cfd-title">{title}</h3>
      <p class="cfd-msg" id="cfd-msg">{message}</p>
      <div class="cfd-actions">
        <button class="cfd-btn cfd-btn--cancel" onclick={onCancel} aria-label="Cancel - {title}">Cancel</button>
        <button
          class="cfd-btn cfd-btn--confirm"
          class:cfd-btn--danger={danger}
          onclick={onConfirm}
          aria-label="{confirmLabel} - {title}"
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .cfd-backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--z-modal);
    background: var(--os-backdrop);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .cfd-dialog {
    background: var(--os-surface-raised);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-lg);
    box-shadow: var(--os-shadow-modal);
    padding: 20px 24px;
    min-width: 280px;
    max-width: 380px;
  }

  .cfd-title {
    margin: 0 0 8px;
    font-size: 14px;
    font-weight: 600;
    color: var(--os-text-primary);
  }

  .cfd-msg {
    margin: 0 0 18px;
    font-size: 12.5px;
    color: var(--os-text-secondary);
    line-height: 1.5;
  }

  .cfd-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  .cfd-btn {
    padding: 6px 16px;
    border-radius: var(--os-radius-sm);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    border: 1px solid var(--os-border-default);
    transition: background 0.15s, color 0.15s;
  }

  @media (prefers-reduced-motion: reduce) {
    .cfd-btn { transition: none; }
  }

  .cfd-btn--cancel {
    background: transparent;
    color: var(--os-text-secondary);
  }

  .cfd-btn--cancel:hover {
    background: var(--os-surface-soft);
    color: var(--os-text-primary);
  }

  .cfd-btn--confirm {
    background: var(--os-accent);
    color: var(--os-accent-on);
    border-color: transparent;
  }

  .cfd-btn--confirm:hover {
    background: var(--os-accent-hover);
  }

  .cfd-btn--danger {
    background: var(--os-error);
    color: var(--mais-white);
    border-color: transparent;
  }

  .cfd-btn--danger:hover {
    background: var(--mais-error);
  }

  .cfd-btn:focus-visible {
    outline: 2px solid var(--os-accent);
    outline-offset: 1px;
  }
</style>
