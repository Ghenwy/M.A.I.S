<script lang="ts">
  import { onMount } from 'svelte';
  import { KeyboardNavigationService } from '../services/KeyboardNavigationService';

  interface Props {
    visible: boolean;
    title: string;
    label: string;
    defaultValue?: string;
    placeholder?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: (value: string) => void;
    onCancel: () => void;
  }

  let {
    visible,
    title,
    label,
    defaultValue = '',
    placeholder = '',
    confirmLabel = 'OK',
    cancelLabel = 'Cancel',
    onConfirm,
    onCancel,
  }: Props = $props();

  let inputEl = $state<HTMLInputElement | null>(null);
  let inputValue = $state('');
  let cleanupFocusTrap: (() => void) | null = null;

  $effect(() => {
    if (visible) {
      inputValue = defaultValue;
    }
  });

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  }

  function handleSubmit() {
    const trimmed = inputValue.trim();
    if (trimmed) {
      onConfirm(trimmed);
    }
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      onCancel();
    }
  }

  onMount(() => {
    if (visible && inputEl) {
      inputEl.focus();
      inputEl.select();
    }
  });

  // Set up focus trap when dialog becomes visible
  $effect(() => {
    if (visible) {
      const containerEl = document.querySelector('.dialog-container') as HTMLElement;
      if (containerEl) {
        cleanupFocusTrap = KeyboardNavigationService.setFocusTrap(containerEl, {
          escape: () => onCancel(),
        });
      }
    }
    return () => {
      cleanupFocusTrap?.();
    };
  });
</script>

{#if visible}
  <div
    class="dialog-backdrop"
    onclick={handleBackdropClick}
    role="presentation"
    aria-hidden="true"
  >
    <div
      class="dialog-container os-glass-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      tabindex="-1"
      onkeydown={handleKeydown}
    >
      <div class="dialog-header">
        <h2 id="dialog-title" class="dialog-title">{title}</h2>
      </div>

      <div class="dialog-body">
        <label class="dialog-label" for="dialog-input">{label}</label>
        <input
          id="dialog-input"
          bind:value={inputValue}
          oninput={(e) => inputValue = e.currentTarget.value}
          onkeydown={handleKeydown}
          bind:this={inputEl}
          type="text"
          class="dialog-input"
          {placeholder}
        />
      </div>

      <div class="dialog-footer">
        <button class="dialog-btn dialog-btn--cancel" onclick={onCancel} aria-label="{cancelLabel} {title}">
          {cancelLabel}
        </button>
        <button class="dialog-btn dialog-btn--confirm" onclick={handleSubmit} aria-label="{confirmLabel} {title}">
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .dialog-backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--z-modal-backdrop);
    background: var(--os-backdrop);
    display: flex;
    align-items: center;
    justify-content: center;
    animation: os-fade-in var(--os-dur-fast) var(--os-ease-default);
  }

  .dialog-container {
    min-width: 320px;
    max-width: 420px;
    border-radius: var(--os-radius-lg);
    padding: var(--os-space-4);
    animation: os-panel-slide-down var(--os-dur-panel) var(--os-ease-spring);
  }

  .dialog-header {
    padding-bottom: var(--os-space-3);
    border-bottom: 1px solid var(--os-border-subtle);
  }

  .dialog-title {
    font-family: var(--os-font-ui);
    font-size: var(--os-text-base);
    font-weight: var(--os-weight-semibold);
    color: var(--os-text-primary);
    margin: 0;
  }

  .dialog-body {
    padding: var(--os-space-4) 0;
    display: flex;
    flex-direction: column;
    gap: var(--os-space-2);
  }

  .dialog-label {
    font-family: var(--os-font-ui);
    font-size: var(--os-text-sm);
    color: var(--os-text-secondary);
  }

  .dialog-input {
    width: 100%;
    padding: var(--os-space-2) var(--os-space-3);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-sm);
    background: var(--os-surface-base);
    color: var(--os-text-primary);
    font-family: var(--os-font-ui);
    font-size: var(--os-text-base);
    outline: none;
    transition: border-color var(--os-dur-fast) var(--os-ease-default);
  }

  .dialog-input:focus-visible {
    border-color: var(--os-border-focus);
    box-shadow: var(--os-shadow-focus);
  }

  .dialog-input::placeholder {
    color: var(--os-text-muted);
  }

  .dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: var(--os-space-2);
    padding-top: var(--os-space-4);
    border-top: 1px solid var(--os-border-subtle);
  }

  .dialog-btn {
    padding: var(--os-space-2) var(--os-space-4);
    border: none;
    border-radius: var(--os-radius-sm);
    font-family: var(--os-font-ui);
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-medium);
    cursor: pointer;
    transition: background var(--os-dur-fast) var(--os-ease-default);
  }

  .dialog-btn:focus-visible {
    outline: none;
    box-shadow: var(--os-shadow-focus);
  }

  .dialog-btn--cancel {
    background: var(--os-surface-sunken);
    color: var(--os-text-secondary);
  }

  .dialog-btn--cancel:hover {
    background: var(--os-surface-raised);
  }

  .dialog-btn--confirm {
    background: var(--os-accent);
    color: var(--os-accent-on);
  }

  .dialog-btn--confirm:hover {
    filter: brightness(1.1);
  }

  @keyframes os-fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @media (prefers-reduced-motion: reduce) {
    .dialog-backdrop,
    .dialog-container {
      animation: none;
    }
  }
</style>
