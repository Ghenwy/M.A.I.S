<script lang="ts">
  import { onMount, onDestroy } from 'svelte';

  interface ToastAction {
    label: string;
    action: string;
  }

  interface Props {
    id: string;
    title: string;
    message: string;
    type: 'info' | 'success' | 'warning' | 'error';
    duration?: number;
    actions?: ToastAction[];
    ondismiss?: (id: string) => void;
    onaction?: (id: string, action: string) => void;
  }

  let { id, title, message, type, duration = 3000, actions = [], ondismiss, onaction }: Props = $props();

  let visible = $state(true);
  let timer: ReturnType<typeof setTimeout> | null = null;

  const typeColor: Record<string, string> = {
    info: 'var(--os-info)',
    success: 'var(--os-success)',
    warning: 'var(--os-warning)',
    error: 'var(--os-error)',
  };

  function dismiss() {
    visible = false;
    setTimeout(() => ondismiss?.(id), 300);
  }

  function startTimer() {
    if (duration > 0) {
      timer = setTimeout(dismiss, duration);
    }
  }

  function clearTimer() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  }

  onMount(() => {
    startTimer();
  });

  onDestroy(() => {
    clearTimer();
  });
</script>

<div
  class="toast os-glass-overlay"
  class:visible
  role="alert"
  aria-live="polite"
  onmouseenter={clearTimer}
  onmouseleave={startTimer}
  style="--toast-accent: {typeColor[type]};"
>
  <div class="toast-accent-bar"></div>
  <div class="toast-body">
    <div class="toast-header">
      <span class="toast-title">{title}</span>
      <button class="toast-close" onclick={dismiss} aria-label="Dismiss">&#x2715;</button>
    </div>
    {#if message}
      <p class="toast-message">{message}</p>
    {/if}
    {#if actions.length > 0}
      <div class="toast-actions">
        {#each actions as act (act.action)}
          <button
            class="toast-action-btn"
            onclick={() => { onaction?.(id, act.action); dismiss(); }}
            aria-label="{act.label} - {title}"
          >
            {act.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .toast {
    display: flex;
    align-items: stretch;
    min-width: 280px;
    max-width: 360px;
    border-radius: var(--os-radius-md);
    overflow: hidden;
    opacity: 0;
    transform: translateY(16px) scale(0.95);
    transition:
      opacity var(--os-dur-toast) var(--os-ease-decelerate),
      transform var(--os-dur-toast) var(--os-ease-decelerate);
    pointer-events: none;
  }

  .toast.visible {
    opacity: 1;
    transform: translateY(0) scale(1);
    pointer-events: all;
  }

  .toast-accent-bar {
    width: 4px;
    background: var(--toast-accent);
    flex-shrink: 0;
  }

  .toast-body {
    flex: 1;
    padding: var(--os-space-3) var(--os-space-3);
    display: flex;
    flex-direction: column;
    gap: var(--os-space-1);
  }

  .toast-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--os-space-2);
  }

  .toast-title {
    font-family: var(--os-font-ui);
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-semibold);
    color: var(--os-text-primary);
    line-height: var(--os-leading-tight);
  }

  .toast-close {
    background: none;
    border: none;
    cursor: pointer;
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    padding: 2px 4px;
    border-radius: var(--os-radius-xs);
    line-height: 1;
    transition: color var(--os-dur-fast);
  }

  .toast-close:hover {
    color: var(--os-text-primary);
  }

  .toast-close:focus-visible {
    outline: none;
    box-shadow: var(--os-shadow-focus);
  }

  .toast-message {
    font-family: var(--os-font-ui);
    font-size: var(--os-text-xs);
    color: var(--os-text-secondary);
    line-height: var(--os-leading-normal);
    margin: 0;
  }

  .toast-actions {
    display: flex;
    gap: var(--os-space-2);
    margin-top: var(--os-space-1);
  }

  .toast-action-btn {
    background: var(--os-accent-subtle);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-sm);
    padding: 2px var(--os-space-2);
    font-family: var(--os-font-ui);
    font-size: var(--os-text-xs);
    color: var(--os-text-accent);
    cursor: pointer;
    transition: background var(--os-dur-fast);
  }

  .toast-action-btn:hover {
    background: var(--os-accent);
    color: var(--os-accent-on);
    border-color: var(--os-accent);
  }

  .toast-action-btn:focus-visible {
    outline: none;
    box-shadow: var(--os-shadow-focus);
  }

  @media (prefers-reduced-motion: reduce) {
    .toast-action-btn { transition: none; }
  }
</style>
