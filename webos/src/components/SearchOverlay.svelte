<script lang="ts">
  import { onMount } from 'svelte';
  import type { AppManifest } from '../apps/types';
  import { ICON_SVG } from '../shell/Dock';
  import { KeyboardNavigationService } from '../services/KeyboardNavigationService';
  import { sanitizeSvg } from '../services/SanitizerService';

  interface Props {
    apps: AppManifest[];
    onlaunch?: (appId: string) => void;
    onclose?: () => void;
  }

  let { apps, onlaunch, onclose }: Props = $props();

  let query = $state('');
  let selectedIndex = $state(0);
  let inputEl = $state<HTMLInputElement | null>(null);
  let cleanupFocusTrap: (() => void) | null = null;

  const filtered = $derived(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps.slice(0, 12);
    return apps.filter((app) => {
      return (
        app.name.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        (app.keywords ?? []).some((k) => k.toLowerCase().includes(q))
      );
    }).slice(0, 12);
  });

  $effect(() => {
    // Reset selection when filtered results change
    void filtered;
    selectedIndex = 0;
  });

  function launch(appId: string) {
    onlaunch?.(appId);
    onclose?.();
  }

  function handleKeydown(e: KeyboardEvent) {
    const results = filtered();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIndex = (selectedIndex + 1) % Math.max(1, results.length);
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIndex = (selectedIndex - 1 + Math.max(1, results.length)) % Math.max(1, results.length);
    }
    if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      launch(results[selectedIndex].id);
    }
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) onclose?.();
  }

  onMount(() => {
    inputEl?.focus();
    // Set up focus trap with keyboard shortcuts
    const panelEl = document.querySelector('.search-panel') as HTMLElement;
    if (panelEl) {
      cleanupFocusTrap = KeyboardNavigationService.setFocusTrap(panelEl, {
        escape: () => onclose?.(),
      });
    }
  });

  // Cleanup focus trap on destroy
  $effect(() => {
    return () => {
      cleanupFocusTrap?.();
    };
  });
</script>

<div
  class="search-backdrop"
  onclick={handleBackdropClick}
  onkeydown={handleKeydown}
  role="presentation"
  aria-hidden="true"
>
  <div
    class="search-panel os-glass-overlay"
    role="dialog"
    aria-label="App launcher"
    tabindex="-1"
    onkeydown={handleKeydown}
  >
    <div class="search-input-row">
      <span class="search-icon" aria-hidden="true">&#x1F50D;</span>
      <input
        bind:this={inputEl}
        bind:value={query}
        class="search-input"
        type="text"
        placeholder="Search apps..."
        autocomplete="off"
        spellcheck="false"
        aria-label="Search apps"
        aria-autocomplete="list"
        role="combobox"
        aria-controls="search-results-list"
        aria-expanded="true"
        aria-activedescendant={filtered()[selectedIndex] ? `result-${filtered()[selectedIndex].id}` : undefined}
      />
    </div>

    <div class="search-results" id="search-results-list" role="listbox" aria-label="Results">
      {#each filtered() as app, i (app.id)}
        <button
          id="result-{app.id}"
          class="search-result"
          class:selected={i === selectedIndex}
          role="option"
          aria-selected={i === selectedIndex}
          onclick={() => launch(app.id)}
          onmouseenter={() => { selectedIndex = i; }}
          aria-label="Launch {app.name}"
        >
          {#if ICON_SVG[app.icon]}
            <span class="result-icon" aria-hidden="true">{@html sanitizeSvg(ICON_SVG[app.icon])}</span>
          {:else}
            <span class="result-icon" aria-hidden="true">{app.icon}</span>
          {/if}
          <div class="result-info">
            <span class="result-name">{app.name}</span>
            <span class="result-desc">{app.description}</span>
          </div>
          <span class="result-category">{app.category}</span>
        </button>
      {/each}
      {#if filtered().length === 0}
        <div class="search-empty">No results for "{query}"</div>
      {/if}
    </div>
  </div>
</div>

<style>
  .search-backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--z-modal-backdrop);
    background: rgba(0, 0, 0, 0.40);
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding-top: 15vh;
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    animation: os-launcher-open var(--os-dur-launcher) var(--os-ease-decelerate);
  }

  .search-panel {
    width: min(560px, 90vw);
    border-radius: var(--os-radius-xl);
    overflow: hidden;
    animation: os-window-open var(--os-dur-launcher) var(--os-ease-spring);
  }

  .search-input-row {
    display: flex;
    align-items: center;
    gap: var(--os-space-3);
    padding: var(--os-space-4) var(--os-space-4);
    border-bottom: 1px solid var(--os-border-subtle);
  }

  .search-icon {
    font-size: var(--os-icon-md);
    color: var(--os-text-muted);
    flex-shrink: 0;
  }

  .search-input {
    flex: 1;
    background: none;
    border: none;
    /* outline suppressed: parent container provides focus context visually */
    outline: none;
    font-family: var(--os-font-ui);
    font-size: var(--os-text-lg);
    color: var(--os-text-primary);
    caret-color: var(--os-accent);
  }

  .search-input:focus-visible {
    /* Minimal inner highlight on the text input itself */
    outline: none;
    box-shadow: inset 0 -2px 0 var(--os-border-focus);
  }

  .search-input::placeholder {
    color: var(--os-text-muted);
  }

  .search-results {
    max-height: 380px;
    overflow-y: auto;
    padding: var(--os-space-1) 0;
  }

  .search-result {
    display: flex;
    align-items: center;
    gap: var(--os-space-3);
    width: 100%;
    padding: var(--os-space-2) var(--os-space-4);
    background: none;
    border: none;
    cursor: default;
    text-align: left;
    transition: background var(--os-dur-fast);
  }

  .search-result.selected {
    background: var(--os-accent);
  }

  .search-result.selected .result-icon,
  .search-result.selected .result-name,
  .search-result.selected .result-desc,
  .search-result.selected .result-category {
    color: var(--os-accent-on);
  }

  .result-icon {
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: var(--os-accent);
  }

  .result-icon :global(svg) {
    width: 22px;
    height: 22px;
  }

  .result-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    overflow: hidden;
  }

  .result-name {
    font-family: var(--os-font-ui);
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-semibold);
    color: var(--os-text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .result-desc {
    font-family: var(--os-font-ui);
    font-size: var(--os-text-xs);
    color: var(--os-text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .result-category {
    font-family: var(--os-font-ui);
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    flex-shrink: 0;
    text-transform: capitalize;
  }

  .search-empty {
    padding: var(--os-space-6) var(--os-space-4);
    text-align: center;
    font-family: var(--os-font-ui);
    font-size: var(--os-text-sm);
    color: var(--os-text-muted);
  }

  @media (prefers-reduced-motion: reduce) {
    .search-result { transition: none; }
    .search-input { transition: none; }
  }
</style>
