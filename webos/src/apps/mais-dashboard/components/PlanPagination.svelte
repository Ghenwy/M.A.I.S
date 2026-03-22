<!-- Pagination component for plan list -->
<script lang="ts">
  import { getPageRange, type PaginatedResult } from '../domain/plans/index.js';

  interface Props {
    result: PaginatedResult<unknown>;
    onPageChange: (page: number) => void;
  }

  const { result, onPageChange }: Props = $props();

  const pageRange = $derived(getPageRange(result.page, result.totalPages));
</script>

<div class="pagination" role="navigation" aria-label="Plan list pagination">
  <div class="pagination-controls">
    <button
      class="page-btn page-arrow"
      disabled={result.page === 1}
      onclick={() => onPageChange(result.page - 1)}
      aria-label="Previous page"
    >‹</button>

    {#each pageRange as p}
      {#if p === -1}
        <span class="page-ellipsis">…</span>
      {:else}
        <button
          class="page-btn"
          class:active={result.page === p}
          onclick={() => onPageChange(p)}
          aria-label="Page {p}"
          aria-current={result.page === p ? 'page' : undefined}
        >{p}</button>
      {/if}
    {/each}

    <button
      class="page-btn page-arrow"
      disabled={result.page === result.totalPages}
      onclick={() => onPageChange(result.page + 1)}
      aria-label="Next page"
    >›</button>
  </div>

  <span class="page-info">{result.start}–{result.end} of {result.total}</span>
</div>

<style>
  .pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--mais-space-3);
    padding: var(--mais-space-2) 0;
  }

  .pagination-controls {
    display: flex;
    gap: 2px;
    align-items: center;
  }

  .page-btn {
    background: transparent;
    border: 1px solid var(--db-border-sub);
    color: var(--db-text-mute);
    font-size: var(--mais-text-xs);
    min-width: 28px;
    height: 26px;
    padding: 0;
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.12s, color 0.12s, border-color 0.12s;
  }
  .page-btn:hover:not(:disabled):not(.active) {
    background: var(--db-hover);
    color: var(--db-text);
    border-color: var(--db-text-faint);
  }
  .page-btn:focus-visible {
    outline: none;
    box-shadow: var(--os-shadow-focus);
  }
  .page-btn.active {
    background: var(--os-accent-subtle);
    color: var(--mais-purple);
    border-color: var(--mais-purple);
    font-weight: 700;
    cursor: default;
  }
  .page-btn:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
  .page-arrow {
    font-size: 14px;
    line-height: 1;
  }
  .page-ellipsis {
    font-size: 11px;
    color: var(--db-text-faint);
    padding: 0 2px;
    user-select: none;
  }
  .page-info {
    font-size: var(--mais-text-xs);
    color: var(--db-text-mute);
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .page-btn { transition: none; }
  }
</style>
