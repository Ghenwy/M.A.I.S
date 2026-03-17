<script lang="ts">
  // ModalLayout: reusable slide-over panel with backdrop, header, body, footer slots.
  // Handles focus trap refs and Escape key — parent manages focus logic.
  // Svelte 5 runes mode with $props() and snippets.

  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    onClose: () => void;
    panelEl?: HTMLDivElement;
    firstFocusEl?: HTMLButtonElement;
    children?: Snippet;
    footer?: Snippet;
  }

  let {
    title,
    onClose,
    panelEl = $bindable(),
    firstFocusEl = $bindable(),
    children,
    footer,
  }: Props = $props();
</script>

<!-- Backdrop -->
<div
  class="ps-backdrop"
  aria-hidden="true"
  onclick={onClose}
  onkeydown={(e) => { if (e.key === 'Escape') onClose(); }}
  role="presentation"
></div>

<!-- Panel -->
<div
  class="ps-panel"
  role="dialog"
  aria-modal="true"
  aria-labelledby="ps-title"
  bind:this={panelEl}
>
  <!-- Header -->
  <div class="ps-header">
    <h2 class="ps-title" id="ps-title">{title}</h2>
    <button
      class="ps-close"
      bind:this={firstFocusEl}
      onclick={onClose}
      aria-label="Close panel"
      title="Close"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </button>
  </div>

  <!-- Body slot -->
  <div class="ps-body">
    {#if children}
      {@render children()}
    {/if}
  </div>

  <!-- Footer slot -->
  {#if footer}
    <div class="ps-footer">
      {@render footer()}
    </div>
  {/if}
</div>

<style>
  .ps-backdrop {
    position: absolute;
    inset: 0;
    z-index: 300;
    background: color-mix(in srgb, var(--os-bg, #fff) 40%, transparent);
    backdrop-filter: blur(2px);
    cursor: pointer;
  }

  .ps-panel {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 340px;
    max-width: 100%;
    z-index: 301;
    display: flex;
    flex-direction: column;
    background: var(--os-bg, #fff);
    border-left: 1px solid var(--os-border, #e0e0e0);
    box-shadow: -4px 0 24px rgba(0, 0, 0, 0.1);
  }

  .ps-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px;
    border-bottom: 1px solid var(--os-border, #e0e0e0);
  }

  .ps-title {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--os-text, #222);
  }

  .ps-close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: none;
    background: transparent;
    color: var(--os-text-muted, #666);
    cursor: pointer;
    border-radius: 4px;
  }

  .ps-close:hover {
    background: var(--os-hover, #f0f0f0);
  }

  .ps-body {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
  }

  .ps-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding: 16px;
    border-top: 1px solid var(--os-border, #e0e0e0);
  }
</style>
