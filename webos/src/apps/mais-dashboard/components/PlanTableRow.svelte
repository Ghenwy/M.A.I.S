<!-- Single table row for plan list -->
<script lang="ts">
  import type { PlanSummary } from '../domain/plans/index.js';

  interface Props {
    plan: PlanSummary;
    selected: boolean;
    updating: boolean;
    onSelect: () => void;
    onStatusClick: (e: MouseEvent) => void;
  }

  const { plan, selected, updating, onSelect, onStatusClick }: Props = $props();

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

  function truncate(str: string, max: number): string {
    return str.length > max ? str.slice(0, max) + '...' : str;
  }
</script>

<tr
  class:selected
  onclick={onSelect}
  role="button"
  tabindex="0"
  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { onSelect(); } }}
>
  <td class="td-id" title={plan.plan_id}>{truncate(plan.plan_id.replace('mais-plan-', ''), 16)}</td>
  <td class="td-request" title={plan.request}>{truncate(plan.request, 40)}</td>
  <td class="td-status">
    <div class="status-cell">
      <span class="status-badge" style="background: {statusColors[plan.status]}20; color: {statusColors[plan.status]}">
        {statusLabels[plan.status] || plan.status}
      </span>
      <button
        class="status-edit-btn"
        class:updating
        onclick={onStatusClick}
        aria-label="Change status"
        title="Change status"
      >
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
      </button>
    </div>
  </td>
  <td class="td-phase">{plan.phase}</td>
  <td class="td-agents">
    {#each plan.agents.slice(0, 2) as agent}
      <span class="agent-tag">{agent.replace('mais_', '')}</span>
    {/each}
    {#if plan.agents.length > 2}
      <span class="agent-more">+{plan.agents.length - 2}</span>
    {/if}
  </td>
  <td>
    <span
      class="confidence"
      class:high={plan.confidence >= 0.8}
      class:mid={plan.confidence >= 0.5 && plan.confidence < 0.8}
      class:low={plan.confidence < 0.5}
    >
      {Math.round(plan.confidence * 100)}%
    </span>
  </td>
  <td class="td-date">
    {#if plan.created_at}
      {@const date = new Date(plan.created_at)}
      {date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
    {:else}
      -
    {/if}
  </td>
</tr>

<style>
  tr {
    border-bottom: 1px solid var(--db-border-sub);
    cursor: pointer;
    transition: background 0.12s;
  }
  tr:hover {
    background: var(--db-hover);
  }
  tr:focus-visible {
    outline: 2px solid var(--mais-purple);
    outline-offset: -2px;
  }
  tr.selected {
    background: var(--os-accent-subtle);
  }
  td {
    padding: var(--mais-space-2) var(--mais-space-3);
    text-align: left;
  }
  .td-id {
    color: var(--db-text-mute);
    font-size: 10px;
    font-family: 'DM Mono', monospace;
    width: 80px;
  }
  .td-request {
    font-weight: 500;
    max-width: 250px;
  }
  .td-status {
    width: 140px;
  }
  .td-phase {
    color: var(--db-text-mute);
    font-size: 11px;
    width: 80px;
  }
  .td-agents {
    width: 120px;
  }
  .td-date {
    color: var(--db-text-mute);
    font-size: 11px;
    width: 100px;
  }

  .status-cell {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .status-badge {
    font-size: 10px;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 3px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .status-edit-btn {
    background: transparent;
    border: none;
    color: var(--db-text-mute);
    cursor: pointer;
    padding: 2px;
    border-radius: 2px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: color 0.12s;
  }
  .status-edit-btn:hover {
    color: var(--db-text);
    background: var(--db-hover);
  }
  .status-edit-btn:focus-visible {
    outline: none;
    box-shadow: var(--os-shadow-focus);
  }
  .status-edit-btn.updating {
    animation: spin 1s linear infinite;
  }
  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .agent-tag {
    background: var(--db-border-sub);
    color: var(--db-text-mute);
    font-size: 9px;
    padding: 2px 5px;
    border-radius: 3px;
    font-weight: 600;
  }
  .agent-more {
    color: var(--db-text-faint);
    font-size: 9px;
    font-weight: 600;
  }

  .confidence {
    font-size: 11px;
    font-weight: 600;
  }
  .confidence.high {
    color: var(--mais-green);
  }
  .confidence.mid {
    color: var(--os-warning);
  }
  .confidence.low {
    color: var(--mais-red);
  }
</style>
