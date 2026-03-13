<script lang="ts">
  // G-8: Plan List — table view with status filter + manual status override + archive stale

  interface PlanSummary {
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

  interface Props {
    plans: PlanSummary[];
    onRefresh?: () => void;
  }
  const { plans, onRefresh }: Props = $props();

  type StatusFilter = 'all' | 'archived' | 'in_progress' | 'awaiting_approval' | 'completed' | 'cancelled';
  type SortCol = 'status' | 'confidence' | 'created_at';
  type SortDir = 'asc' | 'desc';

  let filterStatus = $state<StatusFilter>('all');
  let sortCol = $state<SortCol>('created_at');
  let sortDir = $state<SortDir>('desc');
  let deletingId = $state<string | null>(null);
  let selectedPlan = $state<PlanSummary | null>(null);
  let searchQuery = $state('');
  let openDropdownId = $state<string | null>(null);
  let updatingId = $state<string | null>(null);
  interface DropdownPos { top: number; left: number; openUp: boolean; }
  let dropdownPos = $state<DropdownPos | null>(null);
  let containerRef = $state<HTMLElement | null>(null);

  function toggleDropdown(e: MouseEvent, planId: string): void {
    e.stopPropagation();
    if (openDropdownId === planId) { openDropdownId = null; dropdownPos = null; return; }
    const btn = e.currentTarget as HTMLElement;
    const btnRect = btn.getBoundingClientRect();
    const cRect = containerRef?.getBoundingClientRect() ?? { top: 0, left: 0 };
    const dropdownH = 258;
    const openUp = btnRect.bottom + dropdownH > window.innerHeight;
    dropdownPos = {
      top: openUp
        ? btnRect.top - cRect.top - dropdownH - 4
        : btnRect.bottom - cRect.top + 4,
      left: btnRect.left - cRect.left,
      openUp,
    };
    openDropdownId = planId;
  }
  let staleThreshold = $state(90);
  let archiving = $state(false);
  let archiveResult = $state<string | null>(null);

  // Mutable local copy for optimistic updates
  let localPlans = $state<PlanSummary[]>([...plans]);
  $effect(() => { localPlans = [...plans]; });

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

  const ALL_STATUSES = ['in_progress', 'awaiting_approval', 'completed', 'cancelled', 'archived'] as const;

  const STATUS_ORDER: Record<string, number> = {
    in_progress: 0, awaiting_approval: 1, completed: 2, cancelled: 3, archived: 4,
  };

  function toggleSort(col: SortCol): void {
    if (sortCol === col) {
      sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      sortCol = col;
      sortDir = col === 'created_at' ? 'desc' : 'asc';
    }
  }

  const PAGE_SIZE = 10;
  let currentPage = $state(1);

  // Reset to page 1 on any filter/search/sort change
  $effect(() => {
    void filterStatus; void searchQuery; void sortCol; void sortDir;
    currentPage = 1;
  });

  const filteredPlans = $derived(() => {
    let result: PlanSummary[];
    if (filterStatus === 'archived') {
      result = localPlans.filter(p => p.status === 'archived');
    } else {
      result = localPlans.filter(p => p.status !== 'archived');
      if (filterStatus !== 'all') {
        result = result.filter(p => p.status === filterStatus);
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(p =>
        p.request.toLowerCase().includes(q) ||
        p.plan_id.toLowerCase().includes(q) ||
        p.agents.some(a => a.toLowerCase().includes(q))
      );
    }
    result = [...result].sort((a, b) => {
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
    return result;
  });

  const totalPages = $derived(() => Math.max(1, Math.ceil(filteredPlans().length / PAGE_SIZE)));

  const paginatedPlans = $derived(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredPlans().slice(start, start + PAGE_SIZE);
  });

  // Page range with ellipsis for navigation
  const pageRange = $derived((): (number | -1)[] => {
    const total = totalPages();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const cur = currentPage;
    const pages: (number | -1)[] = [1];
    if (cur > 3) pages.push(-1);
    for (let i = Math.max(2, cur - 1); i <= Math.min(total - 1, cur + 1); i++) pages.push(i);
    if (cur < total - 2) pages.push(-1);
    pages.push(total);
    return pages;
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

  async function changeStatus(planId: string, status: string): Promise<void> {
    updatingId = planId;
    openDropdownId = null;
    try {
      const res = await fetch('/api/plan/status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, status }),
      });
      if (res.ok) {
        localPlans = localPlans.map(p =>
          p.plan_id === planId ? { ...p, status: status as PlanSummary['status'] } : p
        );
        // Sync detail panel if open
        if (selectedPlan?.plan_id === planId) {
          selectedPlan = { ...selectedPlan, status: status as PlanSummary['status'] };
        }
        onRefresh?.();
      }
    } finally {
      updatingId = null;
    }
  }

  async function archiveStale(): Promise<void> {
    archiving = true;
    archiveResult = null;
    try {
      const res = await fetch('/api/plan/archive-stale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thresholdDays: staleThreshold }),
      });
      const json = await res.json() as { ok: boolean; archived?: number };
      if (json.ok) {
        archiveResult = `${json.archived ?? 0} archived`;
        onRefresh?.();
      }
    } finally {
      archiving = false;
      setTimeout(() => { archiveResult = null; }, 3000);
    }
  }

  async function deletePlan(planId: string, planName: string): Promise<void> {
    openDropdownId = null;
    const confirmed = window.confirm(`Delete plan "${planName}"?\n\nThis will permanently remove the plan file from disk. This cannot be undone.`);
    if (!confirmed) return;
    deletingId = planId;
    try {
      const res = await fetch('/api/plan/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId }),
      });
      if (res.ok) {
        localPlans = localPlans.filter(p => p.plan_id !== planId);
        if (selectedPlan?.plan_id === planId) selectedPlan = null;
        onRefresh?.();
      }
    } finally {
      deletingId = null;
    }
  }
</script>

<svelte:window
  onclick={() => { openDropdownId = null; dropdownPos = null; }}
  onscroll={() => { openDropdownId = null; dropdownPos = null; }}
/>

<div class="plan-list-container" bind:this={containerRef}>
  <!-- Filters + Stale Controls -->
  <div class="list-controls">
    <div class="search-wrap">
      <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8"/>
        <path d="m21 21-4.35-4.35"/>
      </svg>
      <input
        type="text"
        id="plan-list-search"
        name="plan-list-search"
        class="search-input"
        placeholder="Search plans..."
        bind:value={searchQuery}
        aria-label="Search plans"
        autocomplete="off"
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
      <button
        class="filter-btn filter-btn-archived"
        class:active={filterStatus === 'archived'}
        onclick={() => { filterStatus = 'archived'; }}
      >Archived</button>
    </div>
    <div class="stale-controls">
      {#if archiveResult}
        <span class="archive-result">{archiveResult}</span>
      {/if}
      <select id="stale-threshold" name="stale-threshold" class="threshold-select" bind:value={staleThreshold} aria-label="Stale threshold">
        <option value={30}>30d</option>
        <option value={60}>60d</option>
        <option value={90}>90d</option>
        <option value={180}>180d</option>
      </select>
      <button class="archive-btn" onclick={archiveStale} disabled={archiving}>
        {archiving ? 'Archiving...' : 'Archive Stale'}
      </button>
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
            <th
              class="th-sortable"
              class:sort-active={sortCol === 'status'}
              aria-sort={sortCol === 'status' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
              onclick={() => toggleSort('status')}
            >Status<span class="sort-icon" class:flipped={sortCol === 'status' && sortDir === 'asc'}>▼</span></th>
            <th>Phase</th>
            <th>Agents</th>
            <th
              class="th-sortable"
              class:sort-active={sortCol === 'confidence'}
              aria-sort={sortCol === 'confidence' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
              onclick={() => toggleSort('confidence')}
            >Conf.<span class="sort-icon" class:flipped={sortCol === 'confidence' && sortDir === 'asc'}>▼</span></th>
            <th
              class="th-sortable"
              class:sort-active={sortCol === 'created_at'}
              aria-sort={sortCol === 'created_at' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
              onclick={() => toggleSort('created_at')}
            >Created<span class="sort-icon" class:flipped={sortCol === 'created_at' && sortDir === 'asc'}>▼</span></th>
          </tr>
        </thead>
        <tbody>
          {#each paginatedPlans() as plan}
            <tr
              class:selected={selectedPlan?.plan_id === plan.plan_id}
              onclick={() => { selectedPlan = selectedPlan?.plan_id === plan.plan_id ? null : plan; }}
              role="button"
              tabindex="0"
              onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { selectedPlan = selectedPlan?.plan_id === plan.plan_id ? null : plan; } }}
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
                    onclick={(e) => toggleDropdown(e, plan.plan_id)}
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
  {/if}

  <!-- Pagination -->
  {#if totalPages() > 1}
    {@const total = filteredPlans().length}
    {@const start = (currentPage - 1) * PAGE_SIZE + 1}
    {@const end = Math.min(currentPage * PAGE_SIZE, total)}
    <div class="pagination" role="navigation" aria-label="Plan list pagination">
      <div class="pagination-controls">
        <button
          class="page-btn page-arrow"
          disabled={currentPage === 1}
          onclick={() => { currentPage--; }}
          aria-label="Previous page"
        >‹</button>
        {#each pageRange() as p}
          {#if p === -1}
            <span class="page-ellipsis">…</span>
          {:else}
            <button
              class="page-btn"
              class:active={currentPage === p}
              onclick={() => { currentPage = p; }}
              aria-label="Page {p}"
              aria-current={currentPage === p ? 'page' : undefined}
            >{p}</button>
          {/if}
        {/each}
        <button
          class="page-btn page-arrow"
          disabled={currentPage === totalPages()}
          onclick={() => { currentPage++; }}
          aria-label="Next page"
        >›</button>
      </div>
      <span class="page-info">{start}–{end} of {total}</span>
    </div>
  {/if}

  <!-- Status Dropdown — rendered outside table-wrap to escape overflow:auto clipping -->
  {#if openDropdownId && dropdownPos}
    {@const activePlan = filteredPlans().find(p => p.plan_id === openDropdownId)}
    {#if activePlan}
      <div
        class="status-dropdown"
        class:open-up={dropdownPos.openUp}
        style="top:{dropdownPos.top}px;left:{dropdownPos.left}px"
        role="listbox"
        aria-label="Select status"
      >
        <div class="dropdown-header">Set status</div>
        {#each ALL_STATUSES as s}
          <button
            class="dropdown-option"
            class:current={activePlan.status === s}
            role="option"
            aria-selected={activePlan.status === s}
            onclick={(e) => { e.stopPropagation(); void changeStatus(activePlan.plan_id, s); }}
          >
            <span class="dot" style="background: {statusColors[s]}"></span>
            {statusLabels[s]}
            {#if activePlan.status === s}
              <svg class="check-icon" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            {/if}
          </button>
        {/each}
        <div class="dropdown-divider"></div>
        <button
          class="dropdown-option dropdown-delete"
          class:deleting={deletingId === activePlan.plan_id}
          onclick={(e) => { e.stopPropagation(); void deletePlan(activePlan.plan_id, activePlan.request); }}
          aria-label="Delete plan"
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6M14 11v6"/>
            <path d="M9 6V4h6v2"/>
          </svg>
          {deletingId === activePlan.plan_id ? 'Deleting...' : 'Delete plan'}
        </button>
      </div>
    {/if}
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
    position: relative;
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
    border-color: var(--mais-purple);
    box-shadow: var(--os-shadow-focus);
  }

  .search-input:focus-visible {
    outline: none;
    border-color: var(--mais-purple);
    box-shadow: var(--os-shadow-focus);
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
    background: var(--os-accent-subtle);
    color: var(--mais-purple);
    border-color: var(--mais-purple);
  }
  .filter-btn-archived { opacity: 0.7; }
  .filter-btn-archived:hover { opacity: 1; }
  .filter-btn-archived.active {
    background: var(--db-border-sub);
    color: var(--db-text-mute);
    border-color: var(--db-text-faint);
    opacity: 1;
  }

  /* Stale controls */
  .stale-controls {
    display: flex;
    gap: var(--mais-space-1);
    align-items: center;
    margin-left: auto;
  }
  .archive-result {
    font-size: 10px;
    font-weight: 600;
    color: var(--mais-green);
    white-space: nowrap;
  }
  .threshold-select {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--db-border-sub);
    border-radius: var(--mais-radius-sm);
    color: var(--db-text-mute);
    font-size: 10px;
    padding: 3px 6px;
    cursor: pointer;
    font-family: 'DM Sans', sans-serif;
  }
  .threshold-select:focus { outline: none; border-color: var(--os-warning); }
  .threshold-select:focus-visible { border-color: var(--os-warning); box-shadow: 0 0 0 2px var(--os-warning-subtle); }
  .archive-btn {
    background: var(--os-warning-subtle);
    border: 1px solid var(--os-warning-subtle);
    color: var(--os-warning);
    font-size: 10px;
    font-weight: 600;
    padding: 3px 8px;
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;
    font-family: 'DM Sans', sans-serif;
  }
  .archive-btn:hover:not(:disabled) {
    background: var(--os-warning-subtle);
    border-color: var(--os-warning);
    color: var(--os-warning);
    filter: brightness(1.1);
  }
  .archive-btn:disabled { opacity: 0.5; cursor: not-allowed; }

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

  /* Status cell + dropdown */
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
  .dropdown-option.current {
    color: var(--mais-purple);
    font-weight: 600;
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

  /* Pagination */
  .pagination {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
    padding: 2px 0;
  }
  .pagination-controls {
    display: flex;
    align-items: center;
    gap: 3px;
  }
  .page-info {
    font-size: 10px;
    color: var(--db-text-mute);
    white-space: nowrap;
  }
  .page-btn {
    min-width: 24px;
    height: 24px;
    padding: 0 5px;
    background: transparent;
    border: 1px solid var(--db-border-sub);
    border-radius: var(--mais-radius-sm);
    color: var(--db-text-mute);
    font-size: 11px;
    font-family: 'DM Sans', sans-serif;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.12s, color 0.12s, border-color 0.12s;
  }
  .page-btn:hover:not(:disabled):not(.active) {
    background: var(--db-hover);
    color: var(--db-text);
    border-color: var(--db-text-faint);
  }
  .page-btn.active {
    background: var(--os-accent-subtle);
    color: var(--mais-purple);
    border-color: var(--mais-purple);
    font-weight: 700;
    cursor: default;
  }
  .page-btn:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
  .page-arrow {
    font-size: 14px;
    line-height: 1;
  }
  .page-ellipsis {
    font-size: 11px;
    color: var(--db-text-faint);
    padding: 0 2px;
    user-select: none;
  }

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

  @media (prefers-reduced-motion: reduce) {
    .filter-btn,
    .archive-btn,
    .page-btn,
    .status-edit-btn,
    .th-sortable { transition: none; }
    .status-dropdown { animation: none; }
    .status-edit-btn.updating { animation: none; }
  }
</style>
