/**
 * API service for plan operations.
 * Pure TypeScript functions - no Svelte dependencies.
 */

import type { PlanSummary, PlanStatus } from './types.js';

export interface ChangeStatusResponse {
  ok: boolean;
  plan?: PlanSummary;
}

export interface ArchiveStaleResponse {
  ok: boolean;
  archived?: number;
  error?: string;
}

export interface DeletePlanResponse {
  ok: boolean;
  error?: string;
}

/**
 * Update plan status via API.
 */
export async function changePlanStatus(
  planId: string,
  status: PlanStatus
): Promise<ChangeStatusResponse> {
  const res = await fetch('/api/plan/status', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId, status }),
  });

  if (!res.ok) {
    return { ok: false };
  }

  // Assuming API returns the updated plan
  const data = await res.json().catch(() => null);
  return { ok: true, plan: data };
}

/**
 * Archive stale plans via API.
 */
export async function archiveStalePlans(thresholdDays: number): Promise<ArchiveStaleResponse> {
  const res = await fetch('/api/plan/archive-stale', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ thresholdDays }),
  });

  if (!res.ok) {
    return { ok: false, error: 'Failed to archive stale plans' };
  }

  const data = await res.json() as { ok: boolean; archived?: number };
  return {
    ok: data.ok,
    archived: data.archived,
  };
}

/**
 * Delete plan via API.
 */
export async function deletePlan(planId: string): Promise<DeletePlanResponse> {
  const res = await fetch('/api/plan/delete', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId }),
  });

  if (!res.ok) {
    return { ok: false, error: 'Failed to delete plan' };
  }

  return { ok: true };
}

/**
 * Optimistic update helper - update local plan list.
 */
export function updateLocalPlanStatus(
  plans: PlanSummary[],
  planId: string,
  status: PlanStatus
): PlanSummary[] {
  return plans.map(p =>
    p.plan_id === planId ? { ...p, status } : p
  );
}

/**
 * Remove deleted plan from local list.
 */
export function removeLocalPlan(
  plans: PlanSummary[],
  planId: string
): PlanSummary[] {
  return plans.filter(p => p.plan_id !== planId);
}
