<script lang="ts">
  import type { PlanSummary, SortCol, SortDir } from './PlanList.types';
  import { statusColors, statusLabels, formatDate, truncate, PAGE_SIZE } from './PlanList.types';

  interface Props {
    plans: PlanSummary[];
    sortCol: SortCol;
    sortDir: SortDir;
    selectedPlan: PlanSummary | null;
    updatingId: string | null;
    onSelectPlan: (plan: PlanSummary) => void;
    onToggleDropdown: (e: MouseEvent, id: string) => void;
    openDropdownId: string | null;
    onSortToggle: (col: SortCol) => void;
  }
  const { plans, sortCol, sortDir, selectedPlan, updatingId, onSelectPlan, onToggleDropdown, openDropdownId, onSortToggle }: Props = $props();
</script>

<div class="table-wrap">
  <table class="plan-table" aria-label="Plans list">
    <thead>
      <tr>
        <th>ID</th>
        <th>Request</th>
        <th
          class="th-sortable"
          class:sort-active={sortCol === 'status'}
          aria-sort={sortCol === 'status' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
          onclick={() => onSortToggle('status')}
        >Status<span class="sort-icon" class:flipped={sortCol === 'status' && sortDir === 'asc'}>▼</span></th>
        <th>Phase</th>
        <th>Agents</th>
        <th
          class="th-sortable"
          class:sort-active={sortCol === 'confidence'}
          aria-sort={sortCol === 'confidence' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
          onclick={() => onSortToggle('confidence')}
        >Conf.<span class="sort-icon" class:flipped={sortCol === 'confidence' && sortDir === 'asc'}>▼</span></th>
        <th
          class="th-sortable"
          class:sort-active={sortCol === 'created_at'}
          aria-sort={sortCol === 'created_at' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
          onclick={() => onSortToggle('created_at')}
        >Created<span class="sort-icon" class:flipped={sortCol === 'created_at' && sortDir === 'asc'}>▼</span></th>
      </tr>
    </thead>
    <tbody>
      {#each plans as plan}
        <tr
          class:selected={selectedPlan?.plan_id === plan.plan_id}
          onclick={() => { onSelectPlan(plan); }}
          role="button"
          tabindex="0"
          onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { onSelectPlan(plan); } }}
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
                class:updating={updatingId === plan.plan_id}
                onclick={(e) => onToggleDropdown(e, plan.plan_id)}
                aria-label="Change status"
                aria-expanded={openDropdownId === plan.plan_id}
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
            <span class="confidence" class:high={plan.confidence >= 0.8} class:mid={plan.confidence >= 0.5 && plan.confidence < 0.8} class:low={plan.confidence < 0.5}>
              {Math.round(plan.confidence * 100)}%
            </span>
          </td>
          <td class="td-date">{formatDate(plan.created_at)}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .table-wrap {
    flex: 1;
    overflow: auto;
    min-height: 0;
    border-radius: var(--mais-radius-sm);
    border: 1px solid var(--db-border-sub);
  }

  .plan-table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--mais-text-xs);
  }
  .plan-table th {
    background: var(--mais-bg-elevated);
    color: var(--db-text-mute);
    font-weight: 600;
    text-align: left;
    padding: var(--mais-space-2) var(--mais-space-3);
    border-bottom: 1px solid var(--db-border-sub);
    position: sticky;
    top: 0;
    z-index: var(--z-sticky);
    white-space: nowrap;
    user-select: none;
  }
  .th-sortable {
    cursor: pointer;
    transition: color 0.15s;
  }
  .th-sortable:hover { color: var(--db-text); }
  .th-sortable.sort-active { color: var(--mais-purple); }
  .sort-icon {
    display: inline-block;
    font-size: 8px;
    margin-left: 3px;
    opacity: 0.4;
    vertical-align: middle;
    transition: transform 0.18s ease, opacity 0.15s;
  }
  .th-sortable:hover .sort-icon { opacity: 0.7; }
  .sort-active .sort-icon { opacity: 1; }
  .sort-icon.flipped { transform: rotate(180deg); }
  .plan-table td {
    padding: var(--mais-space-2) var(--mais-space-3);
    border-bottom: 1px solid var(--db-border-sub);
    color: var(--db-text);
    vertical-align: middle;
  }
  .plan-table tr {
    cursor: pointer;
    transition: background 0.1s;
  }
  .plan-table tr:hover { background: var(--db-hover); }
  .plan-table tr.selected { background: var(--os-wash-accent); }
  .plan-table tr:focus-visible { outline: 2px solid var(--mais-purple); outline-offset: -2px; }

  .td-id { font-family: monospace; color: var(--db-text-dim); max-width: 100px; }
  .td-request { max-width: 200px; }
  .td-phase { text-transform: capitalize; }
  .td-agents { max-width: 140px; }
  .td-date { white-space: nowrap; color: var(--db-text-dim); }

  .td-status { position: relative; }
  .status-cell {
    display: flex;
    align-items: center;
    gap: 4px;
    position: relative;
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

  .status-edit-btn {
    width: 18px;
    height: 18px;
    border-radius: 3px;
    border: none;
    background: transparent;
    color: var(--db-text-faint);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    flex-shrink: 0;
    opacity: 0;
    transform: translateX(5px);
    transition: opacity 0.18s ease, transform 0.18s ease, background 0.15s, color 0.15s;
  }
  :global(tr:hover) .status-edit-btn {
    opacity: 1;
    transform: translateX(0);
    animation: btn-glow 0.6s ease-out 0.14s both;
  }
  .status-edit-btn:focus-visible { opacity: 1; transform: translateX(0); }
  @keyframes btn-glow {
    0%   { box-shadow: none; }
    35%  { box-shadow: var(--os-shadow-focus); }
    100% { box-shadow: none; }
  }
  .status-edit-btn:hover {
    background: var(--os-accent-subtle);
    color: var(--mais-purple);
  }
  .status-edit-btn.updating {
    opacity: 1;
    color: var(--mais-blue);
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }

  .agent-tag {
    display: inline-block;
    background: var(--os-accent-subtle);
    color: var(--mais-blue);
    padding: 1px 4px;
    border-radius: 2px;
    font-size: 9px;
    margin-right: 2px;
  }
  .agent-more {
    font-size: 9px;
    color: var(--db-text-mute);
  }

  .confidence { font-weight: 600; }
  .confidence.high { color: var(--mais-green); }
  .confidence.mid { color: var(--mais-gold); }
  .confidence.low { color: var(--os-error); }

  @media (prefers-reduced-motion: reduce) {
    .status-edit-btn { transition: none; }
    .status-edit-btn.updating { animation: none; }
  }
</style>
