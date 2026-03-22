<script lang="ts">
  import type { PanelId, NavTab } from '../domain/dashboard/types';

  interface Props {
    activePanel: PanelId;
    tabs: readonly NavTab[];
    onSelectTab: (tabId: PanelId) => void;
  }

  let { activePanel, tabs, onSelectTab }: Props = $props();
</script>

<nav class="dashboard-nav" aria-label="Dashboard sections">
  {#each tabs as tab}
    <button
      class="nav-tab"
      class:active={activePanel === tab.id}
      role="tab"
      aria-selected={activePanel === tab.id}
      aria-controls="panel-{tab.id}"
      onclick={() => onSelectTab(tab.id)}
    >
      {tab.label}
    </button>
  {/each}
</nav>

<style>
  .dashboard-nav {
    display: flex;
    gap: 2px;
    padding: var(--mais-space-2) var(--mais-space-4);
    background: var(--mais-bg-elevated);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--db-card-border);
    flex-shrink: 0;
  }

  .nav-tab {
    background: transparent;
    border: none;
    color: var(--db-text-mute);
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 500;
    padding: var(--mais-space-2) var(--mais-space-3);
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    transition: color 0.15s, background 0.15s;
    white-space: nowrap;
    border-bottom: 2px solid transparent;
  }

  .nav-tab:hover {
    color: var(--db-text);
    background: var(--db-hover);
  }

  .nav-tab.active {
    color: var(--mais-green);
    background: rgba(34, 197, 94, 0.10);
    font-weight: 600;
    border-bottom-color: var(--mais-green);
  }

  .nav-tab:focus-visible {
    outline: none;
    box-shadow: var(--mais-shadow-focus);
  }

  @media (prefers-reduced-motion: reduce) {
    .nav-tab {
      transition: none;
    }
  }
</style>
