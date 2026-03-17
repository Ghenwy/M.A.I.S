<!-- Detail panel for selected plan -->
<script lang="ts">
  import type { PlanSummary } from '../../domain/plans/index.js';
  import { formatDate } from '../../domain/plans/index.js';

  interface Props {
    plan: PlanSummary;
    onClose: () => void;
  }

  const { plan, onClose }: Props = $props();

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
</script>

<div class="detail-panel" role="region" aria-label="Plan details">
  <header class="detail-header">
    <h4>Plan Details</h4>
    <button class="close-btn" onclick={onClose} aria-label="Close details">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </button>
  </header>
  <dl class="detail-list">
    <div class="detail-row">
      <dt>Plan ID</dt>
      <dd>{plan.plan_id}</dd>
    </div>
    <div class="detail-row">
      <dt>Request</dt>
      <dd class="detail-request">{plan.request}</dd>
    </div>
    <div class="detail-row">
      <dt>Status</dt>
      <dd>
        <span class="status-badge" style="background: {statusColors[plan.status]}20; color: {statusColors[plan.status]}">
          {statusLabels[plan.status] || plan.status}
        </span>
      </dd>
    </div>
    <div class="detail-row">
      <dt>Phase</dt>
      <dd>{plan.phase}</dd>
    </div>
    <div class="detail-row">
      <dt>Agents</dt>
      <dd>{plan.agents.join(', ') || '-'}</dd>
    </div>
    <div class="detail-row">
      <dt>Confidence</dt>
      <dd>{Math.round(plan.confidence * 100)}%</dd>
    </div>
    <div class="detail-row">
      <dt>Intents</dt>
      <dd>{plan.intent_count}</dd>
    </div>
    <div class="detail-row">
      <dt>Created</dt>
      <dd>{formatDate(plan.created_at)}</dd>
    </div>
    {#if plan.approved_at}
      <div class="detail-row">
        <dt>Approved</dt>
        <dd>{formatDate(plan.approved_at)}</dd>
      </div>
    {/if}
    {#if plan.completed_at}
      <div class="detail-row">
        <dt>Completed</dt>
        <dd>{formatDate(plan.completed_at)}</dd>
      </div>
    {/if}
    {#if plan.estimated_hours}
      <div class="detail-row">
        <dt>Estimated</dt>
        <dd>{plan.estimated_hours}h</dd>
      </div>
    {/if}
  </dl>
</div>

<style>
  .detail-panel {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--db-border-sub);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-3);
    flex-shrink: 0;
  }
  .detail-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: var(--mais-space-3);
  }
  .detail-header h4 {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--db-text);
    margin: 0;
  }
  .close-btn {
    background: transparent;
    border: none;
    color: var(--db-text-mute);
    cursor: pointer;
    padding: 2px;
    border-radius: 2px;
    display: flex;
  }
  .close-btn:hover { color: var(--db-text); }
  .close-btn:focus-visible {
    outline: none;
    box-shadow: var(--os-shadow-focus);
  }

  .detail-list {
    margin: 0;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--mais-space-2);
  }
  .detail-row {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .detail-row dt {
    font-size: 10px;
    color: var(--db-text-mute);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .detail-row dd {
    font-size: var(--mais-text-xs);
    color: var(--db-text);
    margin: 0;
  }
  .detail-request {
    word-break: break-word;
    grid-column: span 2;
  }
  .status-badge {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 100px;
    font-size: 10px;
    font-weight: 600;
    text-transform: capitalize;
    white-space: nowrap;
  }
</style>
