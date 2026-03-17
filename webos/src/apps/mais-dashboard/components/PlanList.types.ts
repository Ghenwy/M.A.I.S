// Shared types and constants for PlanList components.

export interface PlanSummary {
  plan_id: string;
  request: string;
  status: 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled' | 'archived';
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

export type StatusFilter = 'all' | 'archived' | 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled';
export type SortCol = 'status' | 'confidence' | 'created_at';
export type SortDir = 'asc' | 'desc';

export const statusColors: Record<string, string> = {
  completed: 'var(--mais-green)',
  in_progress: 'var(--mais-blue)',
  awaiting_approval: 'var(--mais-gold, #FFD700)',
  cancelled: 'var(--mais-red, #ef4444)',
  archived: 'var(--db-text-faint, #6b7280)',
};

export const statusLabels: Record<string, string> = {
  completed: 'Completed',
  in_progress: 'In Progress',
  awaiting_approval: 'Awaiting',
  cancelled: 'Cancelled',
  archived: 'Archived',
};

export const ALL_STATUSES = ['in_progress', 'awaiting_approval', 'completed', 'cancelled', 'archived'] as const;

export const STATUS_ORDER: Record<string, number> = {
  in_progress: 0, awaiting_approval: 1, completed: 2, cancelled: 3, archived: 4,
};

export const PAGE_SIZE = 10;

// Helper functions
export function formatDate(iso: string | undefined): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('es-ES', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

export function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max) + '...' : str;
}
