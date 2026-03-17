<!-- Filters bar for plan list -->
<script lang="ts">
  import type { StatusFilter } from '../domain/plans/index.js';

  interface Props {
    statusFilter: StatusFilter;
    searchQuery: string;
    staleThreshold: number;
    archiving: boolean;
    archiveResult: string | null;
    onStatusChange: (status: StatusFilter) => void;
    onSearchInput: (query: string) => void;
    onStaleThresholdChange: (threshold: number) => void;
    onArchiveStale: () => void;
  }

  const {
    statusFilter,
    searchQuery,
    staleThreshold,
    archiving,
    archiveResult,
    onStatusChange,
    onSearchInput,
    onStaleThresholdChange,
    onArchiveStale,
  }: Props = $props();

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
      value={searchQuery}
      oninput={(e) => onSearchInput(e.currentTarget.value)}
      aria-label="Search plans"
      autocomplete="off"
    />
  </div>

  <div class="status-filters" role="group" aria-label="Filter by status">
    <button
      class="filter-btn"
      class:active={statusFilter === 'all'}
      onclick={() => onStatusChange('all')}
    >All</button>
    {#each ['in_progress', 'awaiting_approval', 'completed', 'cancelled'] as status}
      <button
        class="filter-btn"
        class:active={statusFilter === status}
        onclick={() => onStatusChange(status as StatusFilter)}
      >{statusLabels[status]}</button>
    {/each}
    <button
      class="filter-btn filter-btn-archived"
      class:active={statusFilter === 'archived'}
      onclick={() => onStatusChange('archived')}
    >Archived</button>
  </div>

  <div class="stale-controls">
    {#if archiveResult}
      <span class="archive-result">{archiveResult}</span>
    {/if}
    <select
      id="stale-threshold"
      name="stale-threshold"
      class="threshold-select"
      value={staleThreshold}
      onchange={(e) => onStaleThresholdChange(Number(e.currentTarget.value))}
      aria-label="Stale threshold"
    >
      <option value={30}>30d</option>
      <option value={60}>60d</option>
      <option value={90}>90d</option>
      <option value={180}>180d</option>
    </select>
    <button class="archive-btn" onclick={onArchiveStale} disabled={archiving}>
      {archiving ? 'Archiving...' : 'Archive Stale'}
    </button>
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
  .search-input:focus,
  .search-input:focus-visible {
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

  .stale-controls {
    display: flex;
    gap: var(--mais-space-1);
    align-items: center;
    margin-left: auto;
  }
  .archive-result {
    font-size: 10px;
    font-weight: 600;
    color: var(--mais-green);
    white-space: nowrap;
  }
  .threshold-select {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--db-border-sub);
    border-radius: var(--mais-radius-sm);
    color: var(--db-text-mute);
    font-size: 10px;
    padding: 3px 6px;
    cursor: pointer;
    font-family: 'DM Sans', sans-serif;
  }
  .threshold-select:focus,
  .threshold-select:focus-visible {
    outline: none;
    border-color: var(--os-warning);
    box-shadow: 0 0 0 2px var(--os-warning-subtle);
  }
  .archive-btn {
    background: var(--os-warning-subtle);
    border: 1px solid var(--os-warning-subtle);
    color: var(--os-warning);
    font-size: 10px;
    font-weight: 600;
    padding: 3px 8px;
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;
    font-family: 'DM Sans', sans-serif;
  }
  .archive-btn:hover:not(:disabled) {
    background: var(--os-warning-subtle);
    border-color: var(--os-warning);
    color: var(--os-warning);
    filter: brightness(1.1);
  }
  .archive-btn:disabled { opacity: 0.5; cursor: not-allowed; }

  @media (prefers-reduced-motion: reduce) {
    .filter-btn,
    .archive-btn { transition: none; }
  }
</style>
