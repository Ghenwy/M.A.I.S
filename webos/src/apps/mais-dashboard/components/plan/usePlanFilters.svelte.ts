/**
 * Composable for plan filter, sort, and pagination state.
 * Uses Svelte 5 runes and must live in a `.svelte.ts` module.
 */

import type { StatusFilter, SortCol, SortDir, FilterState } from '../../domain/plans/index.js';

const PAGE_SIZE = 10;

export interface UsePlanFiltersReturn {
  // State
  statusFilter: StatusFilter;
  searchQuery: string;
  sortCol: SortCol;
  sortDir: SortDir;
  currentPage: number;

  // Actions
  setStatusFilter: (status: StatusFilter) => void;
  setSearchQuery: (query: string) => void;
  toggleSort: (col: SortCol) => void;
  setPage: (page: number) => void;
  reset: () => void;

  // Computed
  filterState: FilterState;
}

/**
 * Manage filter/sort/pagination state for plan list.
 * Auto-resets to page 1 when filters change.
 */
export function usePlanFilters(initialStatus: StatusFilter = 'all'): UsePlanFiltersReturn {
  let statusFilter = $state<StatusFilter>(initialStatus);
  let searchQuery = $state('');
  let sortCol = $state<SortCol>('created_at');
  let sortDir = $state<SortDir>('desc');
  let currentPage = $state(1);

  // Reset to page 1 when filters change
  $effect(() => {
    void statusFilter;
    void searchQuery;
    void sortCol;
    void sortDir;
    currentPage = 1;
  });

  function setStatusFilter(status: StatusFilter): void {
    statusFilter = status;
  }

  function setSearchQuery(query: string): void {
    searchQuery = query;
  }

  function toggleSort(col: SortCol): void {
    if (sortCol === col) {
      sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      sortCol = col;
      sortDir = col === 'created_at' ? 'desc' : 'asc';
    }
  }

  function setPage(page: number): void {
    currentPage = page;
  }

  function reset(): void {
    statusFilter = 'all';
    searchQuery = '';
    sortCol = 'created_at';
    sortDir = 'desc';
    currentPage = 1;
  }

  const filterState: FilterState = {
    get status() { return statusFilter; },
    get searchQuery() { return searchQuery; },
    get sortCol() { return sortCol; },
    get sortDir() { return sortDir; },
    get currentPage() { return currentPage; },
    get pageSize() { return PAGE_SIZE; },
  };

  return {
    get statusFilter() { return statusFilter; },
    get searchQuery() { return searchQuery; },
    get sortCol() { return sortCol; },
    get sortDir() { return sortDir; },
    get currentPage() { return currentPage; },
    setStatusFilter,
    setSearchQuery,
    toggleSort,
    setPage,
    reset,
    filterState,
  };
}
