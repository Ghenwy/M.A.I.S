<script lang="ts">
  // TabBar.svelte - Conversation fork tab bar (Issue #110)
  // Visible only when tabs.length > 1. Keyboard: Left/Right arrows.

  import type { TabType } from '../domain/tabs/types';

  interface TabInfo {
    id: string;
    type: TabType;
    label: string;
    forkPending: boolean;
    sessionTitle?: string;
  }

  interface Props {
    tabs: TabInfo[];
    activeTabId: string;
    canCreateFork: boolean;
    onCreateFork: () => void;
    onCloseTab: (tabId: string) => void;
    onActivateTab: (tabId: string) => void;
  }

  const { tabs, activeTabId, canCreateFork, onCreateFork, onCloseTab, onActivateTab }: Props = $props();

  function handleKeydown(e: KeyboardEvent, tabId: string): void {
    const idx = tabs.findIndex((t) => t.id === tabId);
    if (e.key === 'ArrowRight' && idx < tabs.length - 1) {
      onActivateTab(tabs[idx + 1].id);
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      onActivateTab(tabs[idx - 1].id);
    }
  }

  function truncate(s: string, max = 20): string {
    return s.length > max ? s.slice(0, max) + '...' : s;
  }
</script>

{#if tabs.length > 1}
  <div class="ms-tabbar" role="tablist" aria-label="Conversation tabs">
    {#each tabs as tab (tab.id)}
      <!-- Wrapper allows sibling close button without nesting buttons -->
      <div
        class="ms-tab-item"
        class:ms-tab-item--active={tab.id === activeTabId}
      >
        <button
          class="ms-tab"
          class:ms-tab--active={tab.id === activeTabId}
          class:ms-tab--fork={tab.type === 'fork'}
          class:ms-tab--pending={tab.forkPending}
          role="tab"
          aria-selected={tab.id === activeTabId}
          tabindex={tab.id === activeTabId ? 0 : -1}
          onclick={() => onActivateTab(tab.id)}
          onkeydown={(e) => handleKeydown(e, tab.id)}
        >
          <span class="ms-tab__label">
            {#if tab.type === 'root'}
              {truncate(tab.sessionTitle ?? 'Chat')}
            {:else}
              {tab.label}
            {/if}
          </span>
        </button>
        {#if tab.type === 'fork'}
          <button
            class="ms-tab__close"
            aria-label="Close {tab.label}"
            onclick={() => onCloseTab(tab.id)}
          >x</button>
        {/if}
      </div>
    {/each}

    <button
      class="ms-tab ms-tab--add"
      aria-label="New fork tab"
      aria-disabled={!canCreateFork}
      disabled={!canCreateFork}
      onclick={onCreateFork}
      title={canCreateFork ? 'Fork conversation (max 3 tabs)' : 'Maximum tabs reached (3)'}
    >+</button>
  </div>
{:else}
  <button
    class="ms-tab ms-tab--add ms-tab--add-solo"
    aria-label="New fork tab"
    aria-disabled={!canCreateFork}
    disabled={!canCreateFork}
    onclick={onCreateFork}
    title={canCreateFork ? 'Fork conversation (max 3 tabs)' : 'Maximum tabs reached (3)'}
  >+</button>
{/if}

<style>
  .ms-tab-item {
    display: flex;
    align-items: stretch;
    flex-shrink: 0;
    border-bottom: 2px solid transparent;
  }

  .ms-tab-item--active {
    border-bottom-color: var(--ms-accent, #F26522);
  }

  .ms-tabbar {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    height: 32px;
    gap: 2px;
    padding: 0 4px;
    background: var(--ms-tab-bg, #F3F4F6);
    border-bottom: 1px solid var(--ms-border, #E4E4E7);
    flex-shrink: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .ms-tabbar::-webkit-scrollbar {
    display: none;
  }

  .ms-tab {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 0 10px;
    background: transparent;
    border: none;
    border-bottom: none;
    cursor: pointer;
    font-size: 12px;
    color: var(--ms-tab-text, #6B7280);
    white-space: nowrap;
    transition: color 0.15s, border-color 0.15s;
    flex-shrink: 0;
  }

  .ms-tab:hover {
    color: var(--ms-text, #18181B);
    background: var(--ms-tab-hover, rgba(0,0,0,0.04));
  }

  .ms-tab--active {
    color: var(--ms-accent-warm-deep, #c0440c);
    border-bottom-color: var(--ms-accent, #F26522);
    font-weight: 500;
  }

  .ms-tab--pending {
    opacity: 0.6;
    font-style: italic;
  }

  .ms-tab--add {
    margin-left: auto;
    padding: 0 8px;
    font-size: 14px;
    color: var(--ms-tab-text, #6B7280);
  }

  .ms-tab--add:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  /* Solo mode: standalone fork button when only root tab exists */
  .ms-tab--add-solo {
    height: 28px;
    margin: 2px 4px;
    border-radius: 4px;
    border: 1px solid var(--ms-border, #E4E4E7);
    flex-shrink: 0;
  }

  .ms-tab--add-solo:hover:not(:disabled) {
    border-color: var(--ms-accent, #F26522);
    color: var(--ms-accent-warm-deep, #c0440c);
  }

  .ms-tab__label {
    max-width: 120px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .ms-tab__close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 14px;
    height: 14px;
    border: none;
    background: transparent;
    cursor: pointer;
    color: var(--ms-tab-text, #6B7280);
    font-size: 11px;
    border-radius: 2px;
    padding: 0;
    line-height: 1;
  }

  .ms-tab__close:hover {
    background: var(--ms-tab-hover, rgba(0,0,0,0.08));
    color: var(--ms-text, #18181B);
  }
</style>
