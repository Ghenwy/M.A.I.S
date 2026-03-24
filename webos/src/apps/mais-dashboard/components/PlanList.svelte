<script lang="ts">
  // G-8: Plan List — table view with status filter + manual status override + archive stale
  // Refactored to use domain functions and child components.

  import type { PlanSummary, PlanStatus } from '../domain/plans/index.js';
  import {
    filterAndSortPlans,
    paginatePlans,
    calculateDropdownPosition,
    type DropdownPosition,
  } from '../domain/plans/index.js';
  import PlanFiltersBar from './PlanFiltersBar.svelte';
  import PlanPagination from './PlanPagination.svelte';
  import PlanTableRow from './PlanTableRow.svelte';
  import PlanStatusDropdown from './PlanStatusDropdown.svelte';
  import PlanDetailPanel from './PlanDetailPanel.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import { usePlanFilters } from './plan/usePlanFilters.svelte.js';
  import { usePlans } from './plan/usePlans.svelte.js';

  interface Props {
    plans: PlanSummary[];
    onRefresh?: () => void;
  }
  const { plans, onRefresh }: Props = $props();

  // ConfirmDialog state for delete confirmation
  let confirmState = $state({
    visible: false,
    message: '',
    resolve: (_: boolean) => {},
  });

  function showConfirm(message: string): Promise<boolean> {
    return new Promise((resolve) => {
      confirmState = { visible: true, message, resolve };
    });
  }

  function handleConfirmOk(): void {
    confirmState.resolve(true);
    confirmState = { ...confirmState, visible: false };
  }

  function handleConfirmCancel(): void {
    confirmState.resolve(false);
    confirmState = { ...confirmState, visible: false };
  }

  // Composables
  const filters = usePlanFilters();
  const planOps = usePlans([], () => onRefresh?.(), showConfirm);

  $effect(() => {
    planOps.syncPlans(plans);
  });

  // Dropdown state
  let openDropdownId = $state<string | null>(null);
  let dropdownPos = $state<DropdownPosition | null>(null);
  let containerRef = $state<HTMLElement | null>(null);

  // Detail panel state
  let selectedPlan = $state<PlanSummary | null>(null);

  // Stale threshold
  let staleThreshold = $state(90);

  // Derived state
  const filteredPlans = $derived(() =>
    filterAndSortPlans(
      planOps.localPlans,
      filters.statusFilter,
      filters.searchQuery,
      filters.sortCol,
      filters.sortDir
    )
  );

  const paginatedResult = $derived(() =>
    paginatePlans(filteredPlans(), filters.currentPage)
  );

  function toggleDropdown(e: MouseEvent, planId: string): void {
    e.stopPropagation();
    if (openDropdownId === planId) {
      openDropdownId = null;
      dropdownPos = null;
      return;
    }
    const btn = e.currentTarget as HTMLElement;
    const btnRect = btn.getBoundingClientRect();
    const cRect = containerRef?.getBoundingClientRect() ?? new DOMRect(0, 0, 0, 0);
    dropdownPos = calculateDropdownPosition(btnRect, cRect);
    openDropdownId = planId;
  }

  async function handleStatusChange(planId: string, status: PlanStatus): Promise<void> {
    openDropdownId = null;
    await planOps.changeStatus(planId, status);
    if (selectedPlan?.plan_id === planId) {
      selectedPlan = { ...selectedPlan, status };
    }
  }

  function handleRowClick(plan: PlanSummary): void {
    selectedPlan = selectedPlan?.plan_id === plan.plan_id ? null : plan;
  }
</script>

<svelte:window
  onclick={() => { openDropdownId = null; dropdownPos = null; }}
  onscroll={() => { openDropdownId = null; dropdownPos = null; }}
/>

<div class="plan-list-container" bind:this={containerRef}>
  <!-- Filters + Stale Controls -->
  <PlanFiltersBar
    statusFilter={filters.statusFilter}
    searchQuery={filters.searchQuery}
    staleThreshold={staleThreshold}
    archiving={planOps.archiving}
    archiveResult={planOps.archiveResult}
    onStatusChange={filters.setStatusFilter}
    onSearchInput={filters.setSearchQuery}
    onStaleThresholdChange={(t) => staleThreshold = t}
    onArchiveStale={() => planOps.archiveStale(staleThreshold)}
  />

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
              class:sort-active={filters.sortCol === 'status'}
              aria-sort={filters.sortCol === 'status' ? (filters.sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
              onclick={() => filters.toggleSort('status')}
            >Status<span class="sort-icon" class:flipped={filters.sortCol === 'status' && filters.sortDir === 'asc'}>▼</span></th>
            <th>Phase</th>
            <th>Agents</th>
            <th
              class="th-sortable"
              class:sort-active={filters.sortCol === 'confidence'}
              aria-sort={filters.sortCol === 'confidence' ? (filters.sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
              onclick={() => filters.toggleSort('confidence')}
            >Conf.<span class="sort-icon" class:flipped={filters.sortCol === 'confidence' && filters.sortDir === 'asc'}>▼</span></th>
            <th
              class="th-sortable"
              class:sort-active={filters.sortCol === 'created_at'}
              aria-sort={filters.sortCol === 'created_at' ? (filters.sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
              onclick={() => filters.toggleSort('created_at')}
            >Created<span class="sort-icon" class:flipped={filters.sortCol === 'created_at' && filters.sortDir === 'asc'}>▼</span></th>
          </tr>
        </thead>
        <tbody>
          {#each paginatedResult().items as plan}
            <PlanTableRow
              {plan}
              selected={selectedPlan?.plan_id === plan.plan_id}
              updating={planOps.updatingId === plan.plan_id}
              onSelect={() => handleRowClick(plan)}
              onStatusClick={(e) => toggleDropdown(e, plan.plan_id)}
            />
          {/each}
        </tbody>
      </table>
    </div>
  {/if}

  <!-- Pagination -->
  {#if paginatedResult().totalPages > 1}
    <PlanPagination
      result={paginatedResult()}
      onPageChange={filters.setPage}
    />
  {/if}

  <!-- Status Dropdown -->
  {#if openDropdownId && dropdownPos}
    {@const activePlan = filteredPlans().find(p => p.plan_id === openDropdownId)}
    {#if activePlan}
      <PlanStatusDropdown
        plan={activePlan}
        position={dropdownPos}
        deleting={planOps.deletingId === activePlan.plan_id}
        onStatusChange={(s) => handleStatusChange(activePlan.plan_id, s)}
        onDelete={() => planOps.deletePlan(activePlan.plan_id, activePlan.request)}
      />
    {/if}
  {/if}

  <!-- Detail Panel -->
  {#if selectedPlan}
    <PlanDetailPanel
      plan={selectedPlan}
      onClose={() => selectedPlan = null}
    />
  {/if}
</div>

<ConfirmDialog
  visible={confirmState.visible}
  title="Delete Plan"
  message={confirmState.message}
  confirmLabel="Delete"
  danger={true}
  onConfirm={handleConfirmOk}
  onCancel={handleConfirmCancel}
/>

<style>
  .plan-list-container {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
    height: 100%;
    min-height: 0;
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

  @media (prefers-reduced-motion: reduce) {
    .th-sortable { transition: none; }
  }
</style>
