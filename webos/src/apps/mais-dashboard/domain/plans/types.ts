/**
 * Domain types for plan management.
 * Pure TypeScript - no Svelte imports, no $state.
 */

export type PlanStatus = 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled' | 'archived';

export type StatusFilter = 'all' | 'archived' | 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled';

export type SortCol = 'status' | 'confidence' | 'created_at';

export type SortDir = 'asc' | 'desc';

export interface PlanSummary {
  plan_id: string;
  request: string;
  status: PlanStatus;
  phase: string;
  intent_count: number;
  agents: string[];
  created_at: string;
  approved_at?: string;
  completed_at?: string;
  confidence: number;
  estimated_hours?: number;
  actual_hours?: number;
}

export interface FilterState {
  status: StatusFilter;
  searchQuery: string;
  sortCol: SortCol;
  sortDir: SortDir;
  currentPage: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  start: number;
  end: number;
}
