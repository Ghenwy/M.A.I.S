<script lang="ts">
  // AgentInsightsPanel — Leaderboard | Domain Health
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  interface WorkloadEntry {
    agent_id: string;
    active_plans: number;
    completed_plans: number;
    success_rate: number;
    avg_duration: number;
  }

  let workload = $state<WorkloadEntry[]>([]);
  let coverage = $state<{ plansWithAgents: number; totalPlans: number } | null>(null);
  let loading = $state(true);
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  // --- Data loading ---
  async function loadData(): Promise<void> {
    try {
      const res = await fetch('/api/plan/workload');
      const json = await res.json() as { ok: boolean; data?: WorkloadEntry[]; coverage?: { plansWithAgents: number; totalPlans: number } };
      if (json.ok && Array.isArray(json.data)) workload = json.data;
      if (json.ok && json.coverage) coverage = json.coverage;
    } catch {
      // graceful degradation — keep previous state
    }
    loading = false;
  }

  onMount(() => {
    void loadData();
    pollTimer = setInterval(() => { void loadData(); }, 90_000);
  });

  onDestroy(() => {
    if (pollTimer !== null) clearInterval(pollTimer);
  });

  // --- Helpers ---
  function stripPrefix(id: string): string {
    return id.replace(/^mais_/, '').replace(/_/g, ' ');
  }

  function rateColor(r: number): string {
    if (r >= 0.85) return 'var(--mais-green)';
    if (r >= 0.60) return 'var(--mais-gold, #f59e0b)';
    return 'var(--mais-red, #ef4444)';
  }

  // --- Card A: Leaderboard ---
  const leaderboard = $derived(() =>
    [...workload]
      .sort((a, b) => b.completed_plans - a.completed_plans)
      .slice(0, 8)
  );

  const maxCompleted = $derived(() =>
    leaderboard().reduce((m, e) => Math.max(m, e.completed_plans), 1)
  );

  // --- Card B: Domain Health ---
  const DOMAIN_MAP: Array<{ label: string; prefixes: string[] }> = [
    { label: 'Frontend',  prefixes: ['mais_front_', 'mais_styles_'] },
    { label: 'Backend',   prefixes: ['mais_back_'] },
    { label: 'QA',        prefixes: ['mais_qa_'] },
    { label: 'Security',  prefixes: ['mais_sec_'] },
    { label: 'Ops & Docs', prefixes: ['mais_ops_'] },
    { label: 'Tech',      prefixes: ['mais_tech_', 'mais_cto'] },
  ];

  interface DomainChip {
    label: string;
    completed: number;
    active: number;
    pct: number;
  }

  const domainChips = $derived((): DomainChip[] => {
    if (workload.length === 0) {
      return DOMAIN_MAP.map(d => ({ label: d.label, completed: 0, active: 0, pct: 0 }));
    }
    return DOMAIN_MAP.map(d => {
      const agents = workload.filter(w => d.prefixes.some(p => w.agent_id.startsWith(p)));
      const completed = agents.reduce((s, a) => s + a.completed_plans, 0);
      const active = agents.reduce((s, a) => s + a.active_plans, 0);
      const pct = Math.round((completed / (completed + active + 1)) * 100);
      return { label: d.label, completed, active, pct };
    });
  });

</script>

<section class="insights-panel" aria-labelledby="ip-title">
  <h3 id="ip-title" class="sr-only">Agent Insights</h3>
  {#if coverage && coverage.plansWithAgents < coverage.totalPlans}
    <div class="coverage-note" aria-live="polite">
      Agent data available on {coverage.plansWithAgents} of {coverage.totalPlans} plans
      ({Math.round(coverage.plansWithAgents / coverage.totalPlans * 100)}% coverage)
    </div>
  {/if}

  {#if loading}
    <div class="insights-grid" aria-busy="true">
      {#each [1, 2] as _}
        <div class="card">
          <div class="card-header"><div class="sk-block sk-title"></div></div>
          <div class="card-body sk-body">
            {#each [1, 2, 3] as _}
              <div class="sk-block sk-row"></div>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  {:else}
    <div class="insights-grid">

      <!-- Card A: Leaderboard -->
      <div class="card">
        <div class="card-header">
          <h4 class="card-title">
            <span class="icon" style="color:var(--mais-purple, #a855f7)">&#9674;</span>
            Leaderboard
          </h4>
          <span class="badge" style="background:rgba(168,85,247,0.15);color:var(--mais-purple,#a855f7)">
            {workload.length}
          </span>
        </div>
        <div class="card-body">
          {#if leaderboard().length === 0}
            <p class="empty-msg">No agent data</p>
          {:else}
            <ul class="lb-list" aria-label="Agent leaderboard">
              {#each leaderboard() as entry, i}
                <li class="lb-row">
                  <span class="lb-rank" aria-label="Rank {i + 1}">#{i + 1}</span>
                  <span class="lb-name">{stripPrefix(entry.agent_id)}</span>
                  <div class="lb-bar-wrap" aria-hidden="true">
                    <div
                      class="lb-bar-fill"
                      style="width:{Math.round((entry.completed_plans / maxCompleted()) * 100)}%;background:var(--mais-purple,#a855f7)"
                    ></div>
                  </div>
                  <span class="lb-count">{entry.completed_plans}</span>
                  <span class="lb-rate" style="color:{rateColor(entry.success_rate)}">
                    {Math.round(entry.success_rate * 100)}%
                  </span>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      </div>

      <!-- Card B: Domain Health -->
      <div class="card">
        <div class="card-header">
          <h4 class="card-title">
            <span class="icon" style="color:var(--mais-cyan)">&#9632;</span>
            Domain Health
          </h4>
          <span class="badge" style="background:rgba(0,191,255,0.15);color:var(--mais-cyan)">6 domains</span>
        </div>
        <div class="card-body">
          <div class="domain-grid" role="list" aria-label="Domain health overview">
            {#each domainChips() as chip}
              <div class="domain-chip" role="listitem" aria-label="{chip.label}: {chip.completed} completed">
                <div class="domain-top">
                  <span class="domain-label">{chip.label}</span>
                  <div class="domain-counts">
                    <span style="color:var(--mais-green)">{chip.completed === 0 && workload.length === 0 ? '\u2014' : chip.completed}</span>
                    {#if chip.active > 0}
                      <span style="color:var(--mais-blue)">{chip.active}</span>
                    {/if}
                  </div>
                </div>
                <div class="domain-bar-wrap" aria-hidden="true">
                  <div
                    class="domain-bar-fill"
                    style="width:{chip.pct}%;background:{chip.active > 0 ? 'var(--mais-cyan)' : 'var(--mais-green)'}"
                  ></div>
                </div>
              </div>
            {/each}
          </div>
        </div>
      </div>

    </div>
  {/if}
</section>

<style>
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .insights-panel {
    width: 100%;
  }

  .insights-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--mais-space-3);
  }

  /* --- Card shell --- */
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
    min-width: 0;
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid var(--db-border-sub);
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

  .icon {
    font-size: 12px;
    line-height: 1;
    flex-shrink: 0;
  }

  .badge {
    font-size: 10px;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 100px;
    white-space: nowrap;
  }

  .card-body {
    padding: var(--mais-space-3);
    overflow-y: auto;
    max-height: 170px;
  }

  .empty-msg {
    font-size: var(--mais-text-xs);
    color: var(--db-text-faint);
    margin: 0;
    text-align: center;
    padding: var(--mais-space-3) 0;
  }

  /* --- Card A: Leaderboard --- */
  .lb-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .lb-row {
    display: grid;
    grid-template-columns: 22px 1fr 60px 28px 28px;
    align-items: center;
    gap: 4px;
    font-size: var(--mais-text-xs);
  }

  .lb-rank {
    color: var(--db-text-faint);
    font-weight: 600;
    font-size: 10px;
  }

  .lb-name {
    color: var(--db-text-mute);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-transform: capitalize;
  }

  .lb-bar-wrap {
    height: 5px;
    background: var(--db-border-sub);
    border-radius: 3px;
    overflow: hidden;
  }

  .lb-bar-fill {
    height: 100%;
    border-radius: 3px;
    min-width: 2px;
    transition: width 0.3s ease;
  }

  .lb-count {
    color: var(--db-text);
    font-weight: 600;
    text-align: right;
    font-size: 10px;
  }

  .lb-rate {
    font-weight: 700;
    text-align: right;
    font-size: 10px;
  }

  /* --- Card B: Domain Health --- */
  .domain-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--mais-space-2);
  }

  .domain-chip {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .domain-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .domain-label {
    font-size: 10px;
    color: var(--db-text-mute);
    font-weight: 600;
  }

  .domain-counts {
    display: flex;
    gap: 4px;
    font-size: 10px;
    font-weight: 700;
  }

  .domain-bar-wrap {
    height: 4px;
    background: var(--db-border-sub);
    border-radius: 2px;
    overflow: hidden;
  }

  .domain-bar-fill {
    height: 100%;
    border-radius: 2px;
    min-width: 2px;
    transition: width 0.3s ease;
  }


  /* --- Skeleton --- */
  @keyframes sk-shimmer {
    0%   { background-position: -300px 0; }
    100% { background-position: calc(300px + 100%) 0; }
  }

  .sk-block {
    background: linear-gradient(
      90deg,
      var(--db-border-sub) 25%,
      rgba(255, 255, 255, 0.06) 50%,
      var(--db-border-sub) 75%
    );
    background-size: 300px 100%;
    animation: sk-shimmer 1.5s ease-in-out infinite;
    border-radius: 4px;
  }

  .sk-title { height: 14px; width: 80px; }
  .sk-body { display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .sk-row { height: 12px; width: 100%; }

  @media (prefers-reduced-motion: reduce) {
    .lb-bar-fill,
    .domain-bar-fill { transition: none; }
    .sk-block { animation: none; }
  }

  .coverage-note {
    font-size: 10px;
    color: var(--db-text-faint);
    background: rgba(168, 85, 247, 0.06);
    border: 1px solid rgba(168, 85, 247, 0.15);
    border-radius: var(--mais-radius-sm);
    padding: 3px 8px;
    margin-bottom: var(--mais-space-2);
    text-align: center;
  }
</style>
