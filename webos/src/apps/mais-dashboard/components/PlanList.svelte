<script lang="ts">
  // G-8: Plan List — table view with status filter
  import { onMount } from 'svelte';

  interface PlanSummary {
    plan_id: string;
    request: string;
    status: 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled';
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

  interface Props {
    plans: PlanSummary[];
  }
  const { plans }: Props = $props();

  type StatusFilter = 'all' | 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled';

  let filterStatus = $state<StatusFilter>('all');
  let selectedPlan = $state<PlanSummary | null>(null);
  let searchQuery = $state('');

  const statusColors: Record<string, string> = {
    completed: 'var(--mais-green)',
    in_progress: 'var(--mais-blue)',
    awaiting_approval: 'var(--mais-gold, #FFD700)',
    cancelled: 'var(--mais-red, #ef4444)',
  };

  const statusLabels: Record<string, string> = {
    completed: 'Completed',
    in_progress: 'In Progress',
    awaiting_approval: 'Awaiting',
    cancelled: 'Cancelled',
  };

  const filteredPlans = $derived(() => {
    let result = plans;
    if (filterStatus !== 'all') {
      result = result.filter(p => p.status === filterStatus);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(p =>
        p.request.toLowerCase().includes(q) ||
        p.plan_id.toLowerCase().includes(q) ||
        p.agents.some(a => a.toLowerCase().includes(q))
      );
    }
    return result;
  });

  function formatDate(iso: string | undefined): string {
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

  function truncate(str: string, max: number): string {
    return str.length > max ? str.slice(0, max) + '...' : str;
  }
</script>

<div class="plan-list-container">
  <!-- Filters -->
  <div class="list-controls">
    <div class="search-wrap">
      <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8"/>
        <path d="m21 21-4.35-4.35"/>
      </svg>
      <input
        type="text"
        class="search-input"
        placeholder="Search plans..."
        bind:value={searchQuery}
        aria-label="Search plans"
      />
    </div>
    <div class="status-filters" role="group" aria-label="Filter by status">
      <button
        class="filter-btn"
        class:active={filterStatus === 'all'}
        onclick={() => { filterStatus = 'all'; }}
      >All</button>
      {#each ['in_progress', 'awaiting_approval', 'completed', 'cancelled'] as status}
        <button
          class="filter-btn"
          class:active={filterStatus === status}
          onclick={() => { filterStatus = status as StatusFilter; }}
        >{statusLabels[status]}</button>
      {/each}
    </div>
  </div>

  <!-- Table -->
  {#if filteredPlans().length === 0}
    <p class="empty-msg">No plans found.</p>
  {:else}
    <div class="table-wrap">
      <table class="plan-table" aria-label="Plans list">
        <thead>
          <tr>
            <th>ID</th>
            <th>Request</th>
            <th>Status</th>
            <th>Phase</th>
            <th>Agents</th>
            <th>Confidence</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {#each filteredPlans() as plan}
            <tr
              class:selected={selectedPlan?.plan_id === plan.plan_id}
              onclick={() => { selectedPlan = selectedPlan?.plan_id === plan.plan_id ? null : plan; }}
              role="button"
              tabindex="0"
              onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { selectedPlan = selectedPlan?.plan_id === plan.plan_id ? null : plan; } }}
            >
              <td class="td-id" title={plan.plan_id}>{truncate(plan.plan_id.replace('mais-plan-', ''), 16)}</td>
              <td class="td-request" title={plan.request}>{truncate(plan.request, 40)}</td>
              <td>
                <span class="status-badge" style="background: {statusColors[plan.status]}20; color: {statusColors[plan.status]}">
                  {statusLabels[plan.status] || plan.status}
                </span>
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
  {/if}

  <!-- Detail Panel -->
  {#if selectedPlan}
    <div class="detail-panel" role="region" aria-label="Plan details">
      <header class="detail-header">
        <h4>Plan Details</h4>
        <button class="close-btn" onclick={() => { selectedPlan = null; }} aria-label="Close details">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </header>
      <dl class="detail-list">
        <div class="detail-row">
          <dt>Plan ID</dt>
          <dd>{selectedPlan.plan_id}</dd>
        </div>
        <div class="detail-row">
          <dt>Request</dt>
          <dd class="detail-request">{selectedPlan.request}</dd>
        </div>
        <div class="detail-row">
          <dt>Status</dt>
          <dd>
            <span class="status-badge" style="background: {statusColors[selectedPlan.status]}20; color: {statusColors[selectedPlan.status]}">
              {statusLabels[selectedPlan.status] || selectedPlan.status}
            </span>
          </dd>
        </div>
        <div class="detail-row">
          <dt>Phase</dt>
          <dd>{selectedPlan.phase}</dd>
        </div>
        <div class="detail-row">
          <dt>Agents</dt>
          <dd>{selectedPlan.agents.join(', ') || '-'}</dd>
        </div>
        <div class="detail-row">
          <dt>Confidence</dt>
          <dd>{Math.round(selectedPlan.confidence * 100)}%</dd>
        </div>
        <div class="detail-row">
          <dt>Intents</dt>
          <dd>{selectedPlan.intent_count}</dd>
        </div>
        <div class="detail-row">
          <dt>Created</dt>
          <dd>{formatDate(selectedPlan.created_at)}</dd>
        </div>
        {#if selectedPlan.approved_at}
          <div class="detail-row">
            <dt>Approved</dt>
            <dd>{formatDate(selectedPlan.approved_at)}</dd>
          </div>
        {/if}
        {#if selectedPlan.completed_at}
          <div class="detail-row">
            <dt>Completed</dt>
            <dd>{formatDate(selectedPlan.completed_at)}</dd>
          </div>
        {/if}
        {#if selectedPlan.estimated_hours}
          <div class="detail-row">
            <dt>Estimated</dt>
            <dd>{selectedPlan.estimated_hours}h</dd>
          </div>
        {/if}
      </dl>
    </div>
  {/if}
</div>

<style>
  .plan-list-container {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
    height: 100%;
    min-height: 0;
  }

  .list-controls {
    display: flex;
    gap: var(--mais-space-3);
    align-items: center;
    flex-wrap: wrap;
  }

  .search-wrap {
    position: relative;
    flex: 1;
    min-width: 180px;
  }
  .search-icon {
    position: absolute;
    left: 8px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--db-text-mute);
    pointer-events: none;
  }
  .search-input {
    width: 100%;
    background: var(--mais-bg-elevated);
    border: 1px solid var(--db-border-sub);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-2) var(--mais-space-2) 28px;
    font-size: var(--mais-text-xs);
    color: var(--db-text);
    font-family: 'DM Sans', sans-serif;
  }
  .search-input::placeholder { color: var(--db-text-mute); }
  .search-input:focus {
    outline: none;
    border-color: #a855f7;
    box-shadow: 0 0 0 2px rgba(147, 51, 234, 0.15);
  }

  .status-filters {
    display: flex;
    gap: 2px;
  }
  .filter-btn {
    background: transparent;
    border: 1px solid var(--db-border-sub);
    color: var(--db-text-mute);
    font-size: var(--mais-text-xs);
    padding: var(--mais-space-1) var(--mais-space-2);
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    transition: all 0.15s;
    font-family: 'DM Sans', sans-serif;
  }
  .filter-btn:hover { color: var(--db-text); background: var(--db-hover); }
  .filter-btn.active {
    background: rgba(147, 51, 234, 0.15);
    color: #a855f7;
    border-color: #a855f7;
  }

  .empty-msg {
    font-size: var(--mais-text-xs);
    color: var(--db-text-mute);
    text-align: center;
    padding: var(--mais-space-6);
    margin: 0;
  }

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
    z-index: 1;
  }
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
  .plan-table tr.selected { background: rgba(147, 51, 234, 0.08); }
  .plan-table tr:focus-visible { outline: 2px solid #a855f7; outline-offset: -2px; }

  .td-id { font-family: monospace; color: var(--db-text-dim); max-width: 100px; }
  .td-request { max-width: 200px; }
  .td-phase { text-transform: capitalize; }
  .td-agents { max-width: 140px; }
  .td-date { white-space: nowrap; color: var(--db-text-dim); }

  .status-badge {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 100px;
    font-size: 10px;
    font-weight: 600;
    text-transform: capitalize;
  }

  .agent-tag {
    display: inline-block;
    background: rgba(30, 144, 255, 0.12);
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
  .confidence.mid { color: var(--mais-gold, #FFD700); }
  .confidence.low { color: var(--mais-red, #ef4444); }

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
</style>
