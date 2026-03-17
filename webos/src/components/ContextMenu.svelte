<script lang="ts">
  import { onMount } from 'svelte';
  import { KeyboardNavigationService } from '../services/KeyboardNavigationService';

  export interface ContextMenuItem {
    label?: string;
    action?: string;
    icon?: string;
    shortcut?: string;
    divider?: boolean;
    disabled?: boolean;
  }

  interface Props {
    items: ContextMenuItem[];
    position: { x: number; y: number };
    onselect?: (action: string) => void;
    onclose?: () => void;
  }

  let { items, position, onselect, onclose }: Props = $props();

  let menuEl = $state<HTMLElement | null>(null);
  let activeIndex = $state(-1);
  let adjustedPos = $state({ x: 0, y: 0 });
  let cleanupFocusTrap: (() => void) | null = null;

  $effect(() => { adjustedPos = { x: position.x, y: position.y }; });

  const selectableItems = $derived(items.filter((item) => !item.divider && !item.disabled));

  function handleSelect(action: string | undefined) {
    if (!action) return;
    onselect?.(action);
    onclose?.();
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % selectableItems.length;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + selectableItems.length) % selectableItems.length;
    }
    if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(selectableItems[activeIndex]?.action);
    }
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) onclose?.();
  }

  onMount(() => {
    if (!menuEl) return;
    const rect = menuEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    adjustedPos = {
      x: position.x + rect.width > vw ? Math.max(0, vw - rect.width - 8) : position.x,
      y: position.y + rect.height > vh ? Math.max(0, vh - rect.height - 8) : position.y,
    };
    menuEl.focus();

    // Set up focus trap with keyboard shortcuts
    cleanupFocusTrap = KeyboardNavigationService.setFocusTrap(menuEl, {
      escape: () => onclose?.(),
    });
  });

  // Cleanup focus trap on destroy
  $effect(() => {
    return () => {
      cleanupFocusTrap?.();
    };
  });
</script>

<div class="context-backdrop" onclick={handleBackdropClick} role="presentation">
  <div
    bind:this={menuEl}
    class="context-menu os-glass-overlay"
    role="menu"
    tabindex="-1"
    style="left: {adjustedPos.x}px; top: {adjustedPos.y}px;"
    onkeydown={handleKeydown}
  >
    {#each items as item, i (i)}
      {#if item.divider}
        <div class="context-divider" role="separator"></div>
      {:else}
        {@const selIdx = selectableItems.indexOf(item)}
        <button
          class="context-item"
          class:active={activeIndex === selIdx}
          class:disabled={item.disabled}
          role="menuitem"
          disabled={item.disabled}
          onclick={() => handleSelect(item.action)}
          onmouseenter={() => { activeIndex = selIdx; }}
          aria-label={item.label}
        >
          {#if item.icon}
            <span class="context-icon">{item.icon}</span>
          {/if}
          <span class="context-label">{item.label}</span>
          {#if item.shortcut}
            <span class="context-shortcut">{item.shortcut}</span>
          {/if}
        </button>
      {/if}
    {/each}
  </div>
</div>

<style>
  .context-backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--z-modal-backdrop);
  }

  .context-menu {
    position: fixed;
    min-width: 180px;
    padding: var(--os-space-1) 0;
    border-radius: var(--os-radius-md);
    outline: none;
    z-index: var(--z-popover);
    animation: os-panel-slide-down var(--os-dur-fast) var(--os-ease-decelerate);
  }

  .context-item {
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
    width: 100%;
    padding: var(--os-space-1) var(--os-space-3);
    height: 30px;
    background: none;
    border: none;
    cursor: default;
    font-family: var(--os-font-ui);
    font-size: var(--os-text-sm);
    color: var(--os-text-primary);
    text-align: left;
    transition: background var(--os-dur-fast) var(--os-ease-default);
  }

  .context-item.active {
    background: var(--os-accent);
    color: var(--os-accent-on);
  }

  .context-item:focus-visible {
    /* WCAG 2.4.7: visible focus indicator for keyboard navigation in menu */
    outline: none;
    background: var(--os-accent-subtle);
    box-shadow: inset 0 0 0 1px var(--os-border-focus);
  }

  .context-item.active:focus-visible {
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.40);
  }

  .context-item.disabled {
    color: var(--os-text-disabled);
    cursor: not-allowed;
  }

  .context-icon {
    font-size: var(--os-icon-sm);
    width: 16px;
    text-align: center;
    flex-shrink: 0;
  }

  .context-label {
    flex: 1;
  }

  .context-shortcut {
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    margin-left: var(--os-space-4);
  }

  .context-item.active .context-shortcut {
    color: var(--os-accent-on);
    opacity: 0.75;
  }

  .context-divider {
    height: 1px;
    margin: var(--os-space-1) 0;
    background: var(--os-border-subtle);
  }

  @media (prefers-reduced-motion: reduce) {
    .context-menu { animation: none; }
    .context-item { transition: none; }
  }
</style>
