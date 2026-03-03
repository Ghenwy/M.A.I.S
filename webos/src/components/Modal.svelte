<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    open: boolean;
    onclose?: () => void;
    children?: Snippet;
    footer?: Snippet;
  }

  let { title, open = $bindable(), onclose, children, footer }: Props = $props();

  let dialogEl = $state<HTMLElement | null>(null);
  let previousFocus: HTMLElement | null = null;

  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function trapFocus(e: KeyboardEvent) {
    if (!dialogEl || !open) return;
    const focusable = Array.from(dialogEl.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.key === 'Tab') {
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    if (e.key === 'Escape') {
      close();
    }
  }

  function close() {
    open = false;
    onclose?.();
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) close();
  }

  $effect(() => {
    if (open) {
      previousFocus = document.activeElement as HTMLElement;
      setTimeout(() => {
        if (!dialogEl) return;
        const first = dialogEl.querySelector<HTMLElement>(FOCUSABLE);
        first?.focus() ?? dialogEl.focus();
      }, 10);
    } else {
      previousFocus?.focus();
    }
  });

  onMount(() => {
    document.addEventListener('keydown', trapFocus);
  });

  onDestroy(() => {
    document.removeEventListener('keydown', trapFocus);
  });
</script>

{#if open}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="modal-backdrop" onclick={handleBackdropClick} role="presentation">
    <div
      bind:this={dialogEl}
      class="modal os-glass-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabindex="-1"
    >
      <div class="modal-titlebar">
        <span class="modal-title">{title}</span>
        <button class="modal-close" onclick={close} aria-label="Close dialog">&#x2715;</button>
      </div>
      <div class="modal-content">
        {@render children?.()}
      </div>
      {#if footer}
        <div class="modal-footer">
          {@render footer?.()}
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 8000;
    background: rgba(0, 0, 0, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    animation: os-window-open var(--os-dur-normal) var(--os-ease-decelerate);
  }

  .modal {
    min-width: 320px;
    max-width: min(560px, 90vw);
    max-height: 80vh;
    border-radius: var(--os-radius-lg);
    display: flex;
    flex-direction: column;
    outline: none;
    z-index: 8001;
    animation: os-window-open var(--os-dur-normal) var(--os-ease-spring);
  }

  .modal-titlebar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--os-space-3) var(--os-space-4);
    border-bottom: 1px solid var(--os-border-subtle);
    flex-shrink: 0;
  }

  .modal-title {
    font-family: var(--os-font-ui);
    font-size: var(--os-text-md);
    font-weight: var(--os-weight-semibold);
    color: var(--os-text-primary);
  }

  .modal-close {
    background: none;
    border: none;
    cursor: pointer;
    font-size: var(--os-text-sm);
    color: var(--os-text-muted);
    padding: 4px 6px;
    border-radius: var(--os-radius-sm);
    line-height: 1;
    transition: color var(--os-dur-fast), background var(--os-dur-fast);
  }

  .modal-close:hover {
    color: var(--os-text-primary);
    background: var(--os-wash-neutral);
  }

  .modal-content {
    flex: 1;
    overflow-y: auto;
    padding: var(--os-space-4);
    font-family: var(--os-font-ui);
    font-size: var(--os-text-base);
    color: var(--os-text-primary);
  }

  .modal-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--os-space-2);
    padding: var(--os-space-3) var(--os-space-4);
    border-top: 1px solid var(--os-border-subtle);
    flex-shrink: 0;
  }
</style>
