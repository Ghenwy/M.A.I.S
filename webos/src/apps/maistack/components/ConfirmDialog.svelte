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
    z-index: 10000;
    background: rgba(0,0,0,0.35);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .cfd-dialog {
    background: var(--ms-surface, #fff);
    border: 1px solid var(--ms-border, #E4E4E7);
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.18);
    padding: 20px 24px;
    min-width: 280px;
    max-width: 380px;
  }

  .cfd-title {
    margin: 0 0 8px;
    font-size: 14px;
    font-weight: 600;
    color: var(--ms-text, #18181B);
  }

  .cfd-msg {
    margin: 0 0 18px;
    font-size: 12.5px;
    color: var(--ms-text-secondary, #71717A);
    line-height: 1.5;
  }

  .cfd-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  .cfd-btn {
    padding: 6px 16px;
    border-radius: 7px;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    border: 1px solid var(--ms-border, #E4E4E7);
    transition: background 0.15s, color 0.15s;
  }

  .cfd-btn--cancel {
    background: transparent;
    color: var(--ms-text-secondary, #71717A);
  }

  .cfd-btn--cancel:hover {
    background: var(--ms-surface-hover, #F0F0F1);
    color: var(--ms-text, #18181B);
  }

  .cfd-btn--confirm {
    background: var(--ms-orange, #F26522);
    color: #fff;
    border-color: transparent;
  }

  .cfd-btn--confirm:hover {
    background: var(--ms-orange-dark, #C2410C);
  }

  .cfd-btn--danger {
    background: var(--os-error, #ef4444);
  }

  .cfd-btn--danger:hover {
    background: #dc2626;
  }

  .cfd-btn:focus-visible {
    outline: 2px solid var(--ms-orange, #F26522);
    outline-offset: 1px;
  }
</style>
