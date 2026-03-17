<script lang="ts">
  import type { Tab } from '../TabManager';

  interface Props {
    tabs: Tab[];
    activeTabId: string;
    onSwitchTab: (id: string) => void;
    onCloseTab: (id: string) => void;
  }

  let { tabs, activeTabId, onSwitchTab, onCloseTab }: Props = $props();
</script>

<div class="tabs">
  {#each tabs as tab (tab.id)}
    <div
      class="tab"
      class:active={activeTabId === tab.id}
      onclick={() => onSwitchTab(tab.id)}
      onkeydown={(e) => e.key === 'Enter' && onSwitchTab(tab.id)}
      role="tab"
      aria-selected={activeTabId === tab.id}
      tabindex={activeTabId === tab.id ? 0 : -1}
    >
      <span class="tab-name">
        {tab.name}
        {#if tab.isDirty}<span class="dirty">*</span>{/if}
      </span>
      <button
        class="tab-close"
        onclick={(e) => {
          e.stopPropagation();
          onCloseTab(tab.id);
        }}
        title="Close tab"
      >
        x
      </button>
    </div>
  {/each}
</div>

<style>
  .tabs {
    display: flex;
    gap: var(--os-space-1);
    padding: var(--os-space-2);
    background: var(--os-surface-soft);
    border-bottom: 1px solid var(--os-border-default);
    overflow-x: auto;
    flex-shrink: 0;
  }

  .tab {
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
    padding: var(--os-space-2) var(--os-space-3);
    background: var(--os-surface-sunken);
    border: 1px solid var(--os-border-default);
    border-radius: var(--os-radius-sm);
    cursor: pointer;
    transition:
      background-color var(--os-dur-fast) var(--os-ease-default),
      border-color var(--os-dur-fast) var(--os-ease-default);
    user-select: none;
  }

  .tab:hover {
    background: var(--os-surface-raised);
  }

  .tab.active {
    background: var(--os-accent);
    color: var(--os-accent-on);
    border-color: var(--os-accent);
  }

  .tab-name {
    font-size: var(--os-text-sm);
    white-space: nowrap;
  }

  .dirty {
    color: var(--os-warning);
    font-size: var(--os-text-xs);
    margin-left: 2px;
  }

  .tab-close {
    padding: 0;
    width: 20px;
    height: 20px;
    background: transparent;
    border: none;
    cursor: pointer;
    font-size: var(--os-text-sm);
    color: inherit;
    transition: opacity var(--os-dur-fast) var(--os-ease-default);
  }

  .tab-close:hover {
    opacity: 0.7;
  }

  @media (prefers-reduced-motion: reduce) {
    .tab {
      transition: none;
    }
  }
</style>
