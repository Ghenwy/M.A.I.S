<script lang="ts">
  import type { StatusFilter } from './PlanList.types';

  interface Props {
    filterStatus: StatusFilter;
    searchQuery: string;
    onFilterChange: (f: StatusFilter) => void;
    onSearchChange: (q: string) => void;
  }
  const { filterStatus, searchQuery, onFilterChange, onSearchChange }: Props = $props();

  const statusLabels: Record<string, string> = {
    completed: 'Completed',
    in_progress: 'In Progress',
    awaiting_approval: 'Awaiting',
    cancelled: 'Cancelled',
    archived: 'Archived',
  };
</script>

<div class="list-controls">
  <div class="search-wrap">
    <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="11" cy="11" r="8"/>
      <path d="m21 21-4.35-4.35"/>
    </svg>
    <input
      type="text"
      id="plan-list-search"
      name="plan-list-search"
      class="search-input"
      placeholder="Search plans..."
      bind:value={searchQuery}
      oninput={(e) => onSearchChange(e.currentTarget.value)}
      aria-label="Search plans"
      autocomplete="off"
    />
  </div>
  <div class="status-filters" role="group" aria-label="Filter by status">
    <button
      class="filter-btn"
      class:active={filterStatus === 'all'}
      onclick={() => onFilterChange('all')}
      aria-label="Show all plans"
    >All</button>
    {#each ['in_progress', 'awaiting_approval', 'completed', 'cancelled'] as status}
      <button
        class="filter-btn"
        class:active={filterStatus === status}
        onclick={() => onFilterChange(status as StatusFilter)}
        aria-label="Show {statusLabels[status]} plans"
      >{statusLabels[status]}</button>
    {/each}
    <button
      class="filter-btn filter-btn-archived"
      class:active={filterStatus === 'archived'}
      onclick={() => onFilterChange('archived')}
      aria-label="Show archived plans"
    >Archived</button>
  </div>
</div>

<style>
  .list-controls {
    display: flex;
    gap: var(--mais-space-3);
    align-items: center;
    flex-wrap: wrap;
  }

  .search-wrap {
    position: relative;
    flex: 1;
    min-width: 180px;
  }
  .search-icon {
    position: absolute;
    left: 8px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--db-text-mute);
    pointer-events: none;
  }
  .search-input {
    width: 100%;
    background: var(--mais-bg-elevated);
    border: 1px solid var(--db-border-sub);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-2) var(--mais-space-2) 28px;
    font-size: var(--mais-text-xs);
    color: var(--db-text);
    font-family: 'DM Sans', sans-serif;
  }
  .search-input::placeholder { color: var(--db-text-mute); }
  .search-input:focus {
    outline: none;
    border-color: var(--mais-purple);
    box-shadow: var(--os-shadow-focus);
  }

  .status-filters {
    display: flex;
    gap: 2px;
  }
  .filter-btn {
    background: transparent;
    border: 1px solid var(--db-border-sub);
    color: var(--db-text-mute);
    font-size: var(--mais-text-xs);
    padding: var(--mais-space-1) var(--mais-space-2);
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    transition: all 0.15s;
    font-family: 'DM Sans', sans-serif;
  }
  .filter-btn:hover { color: var(--db-text); background: var(--db-hover); }
  .filter-btn.active {
    background: var(--os-accent-subtle);
    color: var(--mais-purple);
    border-color: var(--mais-purple);
  }
  .filter-btn-archived { opacity: 0.7; }
  .filter-btn-archived:hover { opacity: 1; }
  .filter-btn-archived.active {
    background: var(--db-border-sub);
    color: var(--db-text-mute);
    border-color: var(--db-text-faint);
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .filter-btn { transition: none; }
  }
</style>
