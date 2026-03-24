/**
 * Composable for plan list operations (fetch, update, delete).
 * Uses Svelte 5 runes and must live in a `.svelte.ts` module.
 */

import type { PlanSummary, PlanStatus } from '../../domain/plans/index.js';
import {
  changePlanStatus,
  archiveStalePlans,
  deletePlan as deletePlanApi,
  updateLocalPlanStatus,
  removeLocalPlan,
} from '../../domain/plans/index.js';

export interface UsePlansReturn {
  // State
  localPlans: PlanSummary[];
  updatingId: string | null;
  deletingId: string | null;
  archiving: boolean;
  archiveResult: string | null;

  // Actions
  changeStatus: (planId: string, status: PlanStatus) => Promise<void>;
  archiveStale: (thresholdDays: number) => Promise<void>;
  deletePlan: (planId: string, planName: string) => Promise<void>;
  syncPlans: (plans: PlanSummary[]) => void;
}

/**
 * confirmFn: optional async function that resolves to true when user confirms.
 * Inject from the Svelte layer to replace window.confirm() with a dialog.
 * Falls back to window.confirm() when not provided.
 */
export function usePlans(
  initialPlans: PlanSummary[],
  onRefresh?: () => void,
  confirmFn?: (message: string) => Promise<boolean>
): UsePlansReturn {
  let localPlans = $state<PlanSummary[]>([...initialPlans]);
  let updatingId = $state<string | null>(null);
  let deletingId = $state<string | null>(null);
  let archiving = $state(false);
  let archiveResult = $state<string | null>(null);

  // Sync with external changes
  $effect(() => {
    localPlans = [...initialPlans];
  });

  function syncPlans(plans: PlanSummary[]): void {
    localPlans = [...plans];
  }

  async function changeStatus(planId: string, status: PlanStatus): Promise<void> {
    updatingId = planId;
    try {
      const res = await changePlanStatus(planId, status);
      if (res.ok) {
        localPlans = updateLocalPlanStatus(localPlans, planId, status);
        onRefresh?.();
      }
    } finally {
      updatingId = null;
    }
  }

  async function archiveStale(thresholdDays: number): Promise<void> {
    archiving = true;
    archiveResult = null;
    try {
      const res = await archiveStalePlans(thresholdDays);
      if (res.ok) {
        archiveResult = `${res.archived ?? 0} archived`;
        onRefresh?.();
      }
    } finally {
      archiving = false;
      setTimeout(() => { archiveResult = null; }, 3000);
    }
  }

  async function deletePlan(planId: string, planName: string): Promise<void> {
    const message = `Delete plan "${planName}"?\n\nThis will permanently remove the plan file from disk. This cannot be undone.`;
    const confirmed = confirmFn
      ? await confirmFn(message)
      : window.confirm(message);
    if (!confirmed) return;

    deletingId = planId;
    try {
      const res = await deletePlanApi(planId);
      if (res.ok) {
        localPlans = removeLocalPlan(localPlans, planId);
        onRefresh?.();
      }
    } finally {
      deletingId = null;
    }
  }

  return {
    get localPlans() { return localPlans; },
    get updatingId() { return updatingId; },
    get deletingId() { return deletingId; },
    get archiving() { return archiving; },
    get archiveResult() { return archiveResult; },
    changeStatus,
    archiveStale,
    deletePlan,
    syncPlans,
  };
}
