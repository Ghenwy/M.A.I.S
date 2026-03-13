<script lang="ts">
  // G-8: Plan Analytics Dashboard — main component with sub-tabs
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import PlanMetrics from './PlanMetrics.svelte';
  import PlanList from './PlanList.svelte';
  import AgentWorkload from './AgentWorkload.svelte';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  type SubTab = 'overview' | 'list' | 'workload';

  let activeSubTab = $state<SubTab>('overview');
  let metrics = $state<PlanMetricsData | null>(null);
  let plans = $state<PlanSummary[]>([]);
  let agentWorkload = $state<AgentWorkloadData[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let isInitialLoad = $state(true);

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

  interface PlanMetricsData {
    total_plans: number;
    by_status: Record<string, number>;
    by_scope: Record<string, number>;
    approval_rate: number;
    avg_time_to_plan: number;
    avg_confidence: number;
    top_agents: Array<{ agent: string; count: number }>;
    intent_distribution: Record<string, number>;
  }

  interface AgentWorkloadData {
    agent_id: string;
    active_plans: number;
    completed_plans: number;
    success_rate: number;
    avg_duration: number;
  }

  const SUB_TABS: Array<{ id: SubTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'list', label: 'Plan List' },
    { id: 'workload', label: 'Agent Workload' },
  ];

  const FIXTURE_PLANS: PlanSummary[] = [
    { plan_id: 'mais-plan-0024', request: 'CLI Telegram control bidireccional', status: 'completed', phase: 'done', intent_count: 8, agents: ['mais_back_one', 'mais_qa_one'], created_at: '2026-03-08T10:00:00Z', completed_at: '2026-03-08T14:30:00Z', confidence: 0.92 },
    { plan_id: 'mais-plan-0023', request: 'Telegram notification bot + SSE bridge', status: 'completed', phase: 'done', intent_count: 12, agents: ['mais_back_one', 'mais_sec_one', 'mais_qa_one'], created_at: '2026-03-05T09:00:00Z', completed_at: '2026-03-06T16:00:00Z', confidence: 0.88 },
    { plan_id: 'mais-plan-0022', request: 'WebOS dashboard — 90s polling + fixtures', status: 'in_progress', phase: 'implementation', intent_count: 10, agents: ['mais_front_one', 'mais_front_two'], created_at: '2026-03-10T08:00:00Z', confidence: 0.95 },
    { plan_id: 'mais-plan-0021', request: 'Framework health hardening v10.3.2', status: 'completed', phase: 'done', intent_count: 6, agents: ['mais_tech_excell', 'mais_ops_docs_one'], created_at: '2026-03-04T11:00:00Z', completed_at: '2026-03-04T18:00:00Z', confidence: 0.90 },
    { plan_id: 'mais-plan-0020', request: 'Agent memory schema correction', status: 'completed', phase: 'done', intent_count: 4, agents: ['mais_back_one'], created_at: '2026-03-03T14:00:00Z', completed_at: '2026-03-03T16:00:00Z', confidence: 0.97 },
  ];

  const FIXTURE_METRICS: PlanMetricsData = {
    total_plans: 22,
    by_status: { completed: 18, in_progress: 3, awaiting_approval: 1 },
    by_scope: { MVP: 8, 'MVP+': 7, PoC: 5, Production: 2 },
    approval_rate: 0.86,
    avg_time_to_plan: 2.5,
    avg_confidence: 0.89,
    top_agents: [{ agent: 'mais_front_one', count: 14 }, { agent: 'mais_back_one', count: 11 }, { agent: 'mais_qa_one', count: 9 }],
    intent_distribution: { implementation: 48, testing: 22, review: 18, docs: 12 },
  };

  const FIXTURE_WORKLOAD: AgentWorkloadData[] = [
    { agent_id: 'mais_front_one',   active_plans: 1, completed_plans: 14, success_rate: 0.93, avg_duration: 3.2 },
    { agent_id: 'mais_back_one',    active_plans: 0, completed_plans: 11, success_rate: 0.91, avg_duration: 4.1 },
    { agent_id: 'mais_qa_one',      active_plans: 1, completed_plans: 9,  success_rate: 0.96, avg_duration: 2.8 },
    { agent_id: 'mais_sec_one',     active_plans: 0, completed_plans: 6,  success_rate: 0.88, avg_duration: 5.5 },
    { agent_id: 'mais_tech_excell', active_plans: 0, completed_plans: 5,  success_rate: 0.90, avg_duration: 3.8 },
    { agent_id: 'mais_ops_docs_one',active_plans: 0, completed_plans: 4,  success_rate: 0.85, avg_duration: 2.1 },
  ];

  const POLL_INTERVAL_MS = 90_000; // graceful degradation fallback
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  onMount(async () => {
    await loadData();
    pollTimer = setInterval(() => { void loadData(); }, POLL_INTERVAL_MS);
  });

  onDestroy(() => {
    if (pollTimer !== null) clearInterval(pollTimer);
  });

  async function loadData(): Promise<void> {
    if (isInitialLoad) loading = true;
    error = null;
    try {
      const [plansRes, metricsRes, workloadRes] = await Promise.all([
        fetch('/api/plan/list'),
        fetch('/api/plan/analytics'),
        fetch('/api/plan/workload'),
      ]);

      if (plansRes.ok) {
        const plansJson = await plansRes.json() as { ok: boolean; data?: PlanSummary[] };
        if (plansJson.ok && plansJson.data && plansJson.data.length > 0) {
          plans = plansJson.data;
        } else {
          plans = FIXTURE_PLANS;
        }
      } else {
        plans = FIXTURE_PLANS;
      }

      if (metricsRes.ok) {
        const metricsJson = await metricsRes.json() as { ok: boolean; data?: PlanMetricsData };
        if (metricsJson.ok && metricsJson.data && metricsJson.data.total_plans > 0) {
          metrics = metricsJson.data;
        } else {
          metrics = FIXTURE_METRICS;
        }
      } else {
        metrics = FIXTURE_METRICS;
      }

      if (workloadRes.ok) {
        const workloadJson = await workloadRes.json() as { ok: boolean; data?: AgentWorkloadData[] };
        if (workloadJson.ok && workloadJson.data && workloadJson.data.length > 0) {
          agentWorkload = workloadJson.data;
        } else {
          agentWorkload = FIXTURE_WORKLOAD;
        }
      } else {
        agentWorkload = FIXTURE_WORKLOAD;
      }
    } catch (e) {
      error = e instanceof Error ? e.message : 'Failed to load plan data';
      agentWorkload = FIXTURE_WORKLOAD;
    } finally {
      loading = false;
      isInitialLoad = false;
    }
  }
</script>

<section class="card plan-analytics" aria-labelledby="pa-title">
  <header class="card-header">
    <h3 id="pa-title" class="card-title">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/>
        <line x1="16" y1="17" x2="8" y2="17"/>
        <polyline points="10 9 9 9 8 9"/>
      </svg>
      Plan Analytics
      <span class="badge badge-purple">G-8</span>
    </h3>
    <button class="refresh-btn" onclick={loadData} aria-label="Refresh data">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 2v6h-6M3 22v-6h6M20.49 9A9 9 0 0 0 5.64 5.64L3 9m18 6l-2.64 3.36A9 9 0 0 1 3.51 15"/>
      </svg>
    </button>
  </header>

  <nav class="sub-tabs" aria-label="Plan analytics sections">
    {#each SUB_TABS as tab}
      <button
        class="sub-tab"
        class:active={activeSubTab === tab.id}
        role="tab"
        aria-selected={activeSubTab === tab.id}
        onclick={() => { activeSubTab = tab.id; }}
      >
        {tab.label}
      </button>
    {/each}
  </nav>

  <div class="card-body">
    {#if loading}
      <div class="sk-wrap" role="status" aria-label="Loading...">
        <div class="sk-stat-row">
          {#each [1,2,3] as _}
            <div class="sk-stat-card">
              <div class="sk-block" style="height:10px;width:60px"></div>
              <div class="sk-block" style="height:24px;width:48px;margin-top:4px"></div>
            </div>
          {/each}
        </div>
        {#each [1,2,3,4,5] as _}
          <div class="sk-block" style="height:14px"></div>
        {/each}
      </div>
    {:else if error}
      <p class="error-msg">{error}</p>
    {:else}
      <div transition:fade={{ duration: 150 }}>
      {#if activeSubTab === 'overview'}
        <PlanMetrics {metrics} totalPlans={plans.length} />
      {:else if activeSubTab === 'list'}
        <PlanList {plans} onRefresh={loadData} />
      {:else if activeSubTab === 'workload'}
        <AgentWorkload data={agentWorkload} />
      {/if}
      </div>
    {/if}
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid var(--db-border-sub);
    flex-shrink: 0;
  }
  .card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--db-text);
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    margin: 0;
  }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-purple { background: rgba(167, 139, 250, 0.15); color: var(--mais-purple); }

  .refresh-btn {
    background: transparent;
    border: none;
    color: var(--db-text-mute);
    cursor: pointer;
    padding: var(--mais-space-1);
    border-radius: var(--mais-radius-sm);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: color 0.15s, background 0.15s;
  }
  .refresh-btn:hover { color: var(--db-text); background: var(--db-hover); }
  .refresh-btn:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .sub-tabs {
    display: flex;
    gap: 2px;
    padding: 0 var(--mais-space-4);
    background: var(--mais-bg-elevated);
    border-bottom: 1px solid var(--db-border-sub);
    flex-shrink: 0;
  }
  .sub-tab {
    background: transparent;
    border: none;
    color: var(--db-text-mute);
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    font-weight: 500;
    padding: var(--mais-space-2) var(--mais-space-3);
    cursor: pointer;
    border-bottom: 2px solid transparent;
    transition: color 0.15s, background 0.15s;
  }
  .sub-tab:hover { color: var(--db-text); background: var(--db-hover); }
  .sub-tab.active {
    color: var(--mais-purple);
    border-bottom-color: var(--mais-purple);
    font-weight: 600;
  }
  .sub-tab:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .card-body {
    padding: var(--mais-space-4);
    flex: 1;
    overflow-y: auto;
    min-height: 0;
  }
  .state-msg { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin: 0; }
  .error-msg { font-size: var(--mais-text-xs); color: var(--mais-red, #ef4444); margin: 0; }

  @keyframes sk-shimmer {
    0%   { background-position: -300px 0; }
    100% { background-position: calc(300px + 100%) 0; }
  }
  .sk-block {
    background: linear-gradient(
      90deg,
      var(--db-border-sub) 25%,
      rgba(255,255,255,0.06) 50%,
      var(--db-border-sub) 75%
    );
    background-size: 300px 100%;
    animation: sk-shimmer 1.5s ease-in-out infinite;
    border-radius: 4px;
  }
  .sk-wrap { display: flex; flex-direction: column; gap: var(--mais-space-3); }
  .sk-stat-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--mais-space-3); }
  .sk-stat-card { display: flex; flex-direction: column; gap: 4px; padding: var(--mais-space-2); background: var(--mais-bg-elevated); border-radius: var(--mais-radius-sm); }

  @media (prefers-reduced-motion: reduce) {
    .sk-block { animation: none; }
    .refresh-btn, .sub-tab { transition: none; }
  }
</style>
