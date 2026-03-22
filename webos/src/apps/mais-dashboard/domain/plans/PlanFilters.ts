/**
 * Pure functions for filtering, sorting, and pagination of plans.
 * No side effects, no Svelte dependencies.
 */

import type { PlanSummary, PlanStatus, StatusFilter, SortCol, SortDir, PaginatedResult } from './types.js';

// Constants
export const STATUS_ORDER: Record<PlanStatus, number> = {
  in_progress: 0,
  awaiting_approval: 1,
  completed: 2,
  cancelled: 3,
  archived: 4,
} as const;

export const PAGE_SIZE = 10;

/**
 * Filter plans by status and search query.
 */
export function filterPlans(
  plans: PlanSummary[],
  statusFilter: StatusFilter,
  searchQuery: string
): PlanSummary[] {
  let result = plans;

  // Status filter
  if (statusFilter === 'archived') {
    result = result.filter(p => p.status === 'archived');
  } else {
    result = result.filter(p => p.status !== 'archived');
    if (statusFilter !== 'all') {
      result = result.filter(p => p.status === statusFilter);
    }
  }

  // Search filter
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    result = result.filter(p =>
      p.request.toLowerCase().includes(q) ||
      p.plan_id.toLowerCase().includes(q) ||
      p.agents.some(a => a.toLowerCase().includes(q))
    );
  }

  return result;
}

/**
 * Sort plans by column and direction.
 */
export function sortPlans(
  plans: PlanSummary[],
  sortCol: SortCol,
  sortDir: SortDir
): PlanSummary[] {
  return [...plans].sort((a, b) => {
    let cmp = 0;

    if (sortCol === 'created_at') {
      cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    } else if (sortCol === 'confidence') {
      cmp = a.confidence - b.confidence;
    } else if (sortCol === 'status') {
      cmp = (STATUS_ORDER[a.status] ?? 5) - (STATUS_ORDER[b.status] ?? 5);
    }

    return sortDir === 'asc' ? cmp : -cmp;
  });
}

/**
 * Filter and sort plans in one pass.
 */
export function filterAndSortPlans(
  plans: PlanSummary[],
  filter: StatusFilter,
  searchQuery: string,
  sortCol: SortCol,
  sortDir: SortDir
): PlanSummary[] {
  const filtered = filterPlans(plans, filter, searchQuery);
  return sortPlans(filtered, sortCol, sortDir);
}

/**
 * Paginate filtered plans.
 */
export function paginatePlans(
  plans: PlanSummary[],
  page: number,
  pageSize: number = PAGE_SIZE
): PaginatedResult<PlanSummary> {
  const total = plans.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const clampedPage = Math.max(1, Math.min(page, totalPages));
  const start = (clampedPage - 1) * pageSize;
  const end = Math.min(clampedPage * pageSize, total);

  return {
    items: plans.slice(start, end),
    total,
    page: clampedPage,
    pageSize,
    totalPages,
    start: start + 1,
    end,
  };
}

/**
 * Generate page range for pagination (with ellipsis).
 */
export function getPageRange(currentPage: number, totalPages: number): (number | -1)[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | -1)[] = [1];

  if (currentPage > 3) {
    pages.push(-1); // ellipsis
  }

  for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
    pages.push(i);
  }

  if (currentPage < totalPages - 2) {
    pages.push(-1); // ellipsis
  }

  pages.push(totalPages);

  return pages;
}

/**
 * Format date for display.
 */
export function formatDate(iso: string | undefined): string {
  if (!iso) return '-';

  try {
    return new Date(iso).toLocaleDateString('es-ES', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

/**
 * Truncate string with ellipsis.
 */
export function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max) + '...' : str;
}

/**
 * Calculate dropdown position.
 */
export interface DropdownPosition {
  top: number;
  left: number;
  openUp: boolean;
}

export function calculateDropdownPosition(
  buttonRect: DOMRect,
  containerRect: DOMRect,
  dropdownHeight: number = 258
): DropdownPosition {
  const openUp = buttonRect.bottom + dropdownHeight > window.innerHeight;

  return {
    top: openUp
      ? buttonRect.top - containerRect.top - dropdownHeight - 4
      : buttonRect.bottom - containerRect.top + 4,
    left: buttonRect.left - containerRect.left,
    openUp,
  };
}
