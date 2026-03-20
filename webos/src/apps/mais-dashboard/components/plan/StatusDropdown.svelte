<!-- Status change dropdown for plan list -->
<script lang="ts">
  import type { PlanSummary } from '../../domain/plans/index.js';

  interface Props {
    plan: PlanSummary;
    position: { top: number; left: number; openUp: boolean };
    updatingId: string | null;
    deletingId: string | null;
    onStatusChange: (planId: string, status: string) => void;
    onDelete: (planId: string, planName: string) => void;
  }

  const { plan, position, updatingId: _updatingId, deletingId, onStatusChange, onDelete }: Props = $props();

  const ALL_STATUSES = ['in_progress', 'awaiting_approval', 'completed', 'cancelled', 'archived'] as const;

  const statusColors: Record<string, string> = {
    completed: 'var(--mais-green)',
    in_progress: 'var(--mais-blue)',
    awaiting_approval: 'var(--mais-gold, #FFD700)',
    cancelled: 'var(--mais-red, #ef4444)',
    archived: 'var(--db-text-faint, #6b7280)',
  };

  const statusLabels: Record<string, string> = {
    completed: 'Completed',
    in_progress: 'In Progress',
    awaiting_approval: 'Awaiting',
    cancelled: 'Cancelled',
    archived: 'Archived',
  };

  function handleStatusClick(status: string): void {
    onStatusChange(plan.plan_id, status);
  }

  function handleDelete(): void {
    onDelete(plan.plan_id, plan.request);
  }
</script>

<div
  class="status-dropdown"
  class:open-up={position.openUp}
  style="top:{position.top}px;left:{position.left}px"
  role="listbox"
  aria-label="Select status"
>
  <div class="dropdown-header">Set status</div>
  {#each ALL_STATUSES as s}
    <button
      class="dropdown-option"
      class:current={plan.status === s}
      role="option"
      aria-selected={plan.status === s}
      onclick={() => handleStatusClick(s)}
    >
      <span class="dot" style="background: {statusColors[s]}"></span>
      {statusLabels[s]}
      {#if plan.status === s}
        <svg class="check-icon" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      {/if}
    </button>
  {/each}
  <div class="dropdown-divider"></div>
  <button
    class="dropdown-option dropdown-delete"
    class:deleting={deletingId === plan.plan_id}
    onclick={handleDelete}
    aria-label="Delete plan"
  >
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
      <path d="M10 11v6M14 11v6"/>
      <path d="M9 6V4h6v2"/>
    </svg>
    {deletingId === plan.plan_id ? 'Deleting...' : 'Delete plan'}
  </button>
</div>

<style>
  .status-dropdown {
    position: absolute;
    z-index: var(--z-dropdown);
    background: var(--mais-bg-elevated, #1a1a2e);
    border: 1px solid var(--db-card-border, rgba(255,255,255,0.1));
    border-radius: 8px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), 0 1px 4px rgba(0, 0, 0, 0.3);
    min-width: 170px;
    overflow: hidden;
    animation: dropdown-in 0.12s ease;
  }
  .status-dropdown.open-up { animation-name: dropdown-in-up; }
  @keyframes dropdown-in {
    from { opacity: 0; transform: translateY(-4px) scale(0.97); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes dropdown-in-up {
    from { opacity: 0; transform: translateY(4px) scale(0.97); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }
  .dropdown-header {
    font-size: 9px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--db-text-faint);
    padding: 8px 10px 4px;
  }
  .dropdown-option {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 7px 10px;
    background: transparent;
    border: none;
    color: var(--db-text);
    font-size: 11px;
    font-family: 'DM Sans', sans-serif;
    cursor: pointer;
    text-align: left;
    transition: background 0.1s;
  }
  .dropdown-option:hover { background: var(--db-hover); }
  .dropdown-option:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 2px var(--mais-blue);
  }
  .dropdown-option.current {
    color: var(--mais-purple);
  }
  .dropdown-divider {
    height: 1px;
    background: var(--db-border-sub);
    margin: 4px 0;
  }
  .dropdown-delete {
    color: var(--os-error);
  }
  .dropdown-delete:hover { background: var(--os-error-subtle); }
  .dropdown-delete:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 2px var(--os-error);
  }
  .dropdown-delete.deleting { opacity: 0.6; cursor: not-allowed; }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .check-icon {
    margin-left: auto;
    color: var(--mais-purple);
    flex-shrink: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .status-dropdown { animation: none; }
  }
</style>
