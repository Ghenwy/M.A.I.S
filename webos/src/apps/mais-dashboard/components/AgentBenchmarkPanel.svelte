<script lang="ts">
  // AgentBenchmarkPanel.svelte - Issue #71
  // Agent evaluation benchmark: tier cards, grade distribution, scoreboard.
  // Data source: /api/agent-eval/summary (LLM benchmark reports, phase1/2/3 scoring)
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import BenchmarkScoreboard from './BenchmarkScoreboard.svelte';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  interface AgentScore {
    agent: string; tier: string; domain: string;
    p1: number; p2: number; p3: number; final: number; grade: string;
  }

  interface SummaryData {
    generated: string;
    agents: AgentScore[];
  }

  type LoadState = 'loading' | 'loaded' | 'error' | 'empty';

  let loadState = $state<LoadState>('loading');
  let data = $state<SummaryData | null>(null);
  let error = $state<string | null>(null);
  let lastRefresh = $state<string>('');
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let isInitialLoad = $state(true);

  const GRADE_COLORS: Record<string, string> = {
    'S+': 'var(--mais-gold)', S: 'var(--mais-purple)', A: 'var(--mais-green)', B: 'var(--mais-blue)',
    C: 'var(--mais-amber)', D: 'var(--mais-orange)', CR: 'var(--os-error)',
  };

  const TIER_COLORS: Record<string, string> = {
    specialist: 'var(--mais-blue)', 'skill-scoped': 'var(--mais-green)',
    // Labels the behavioural benchmark reports still carry (agent-benchmark-runner.js).
    challenger: 'var(--os-error)', master: 'var(--mais-purple)', diamond: 'var(--mais-blue)', emerald: 'var(--mais-green)',
  };

  const TIER_ORDER = ['specialist', 'skill-scoped', 'challenger', 'master', 'diamond', 'emerald'];

  function gradeForScore(score: number): string {
    if (score >= 95) return 'S+';
    if (score >= 90) return 'S';
    if (score >= 85) return 'A';
    if (score >= 80) return 'B';
    if (score >= 75) return 'C';
    if (score >= 70) return 'D';
    return 'CR';
  }

  async function fetchData(): Promise<void> {
    if (isInitialLoad) loadState = 'loading';
    error = null;
    try {
      const res = await fetch('/api/agent-eval/summary');
      const json = await res.json() as { ok: boolean; agents?: AgentScore[]; generated?: string };
      if (!json.ok || !json.agents) throw new Error('No benchmark data available');
      if (!json.agents.length) { loadState = 'empty'; return; }
      data = { generated: json.generated ?? new Date().toISOString(), agents: json.agents };
      loadState = 'loaded';
      lastRefresh = new Date().toLocaleTimeString();
    } catch (e) {
      error = e instanceof Error ? e.message : 'Failed to load benchmark data';
      loadState = 'error';
    } finally {
      isInitialLoad = false;
    }
  }

  const byTier = $derived((() => {
    if (!data) return {} as Record<string, { avg: number; count: number }>;
    const acc: Record<string, { sum: number; count: number }> = {};
    for (const a of data.agents) {
      if (!acc[a.tier]) acc[a.tier] = { sum: 0, count: 0 };
      acc[a.tier].sum += a.final;
      acc[a.tier].count += 1;
    }
    const result: Record<string, { avg: number; count: number }> = {};
    for (const [tier, { sum, count }] of Object.entries(acc)) {
      result[tier] = { avg: Math.round(sum / count), count };
    }
    return result;
  })());

  // Known tiers first, then any other label a report carries, so no group is ever hidden.
  const tierList = $derived((() => {
    const present = Object.keys(byTier);
    const known = TIER_ORDER.filter(tier => present.includes(tier));
    const other = present.filter(tier => !TIER_ORDER.includes(tier));
    return [...known, ...other];
  })());

  const gradeCounts = $derived((() => {
    const counts: Record<string, number> = { 'S+': 0, S: 0, A: 0, B: 0, C: 0, D: 0, CR: 0 };
    for (const a of data?.agents ?? []) {
      if (a.grade in counts) counts[a.grade] += 1;
    }
    return counts;
  })());

  const totalAgents = $derived(data?.agents.length ?? 0);

  onMount(() => { fetchData(); pollTimer = setInterval(fetchData, 30000); });
  onDestroy(() => { if (pollTimer) clearInterval(pollTimer); });
</script>

<div class="benchmark-panel" aria-label="Agent Quality Benchmark">
  <header class="panel-header">
    <h2 class="panel-title">Agent Quality</h2>
    <div class="header-meta">
      {#if data}
        <span class="meta-text" title={data.generated}>{new Date(data.generated).toLocaleDateString()}</span>
      {/if}
      {#if lastRefresh}
        <span class="meta-text meta-refresh">Last: {lastRefresh}</span>
      {/if}
      <button class="refresh-btn" onclick={fetchData} aria-label="Refresh benchmark data">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
          <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
        </svg>
      </button>
    </div>
  </header>

  {#if loadState === 'loading'}
    <div class="sk-bench-wrap" role="status" aria-label="Loading...">
      <div class="sk-tier-cards">
        {#each [1,2,3,4] as _}
          <div class="sk-tier-card">
            <div class="sk-block" style="height:10px;width:56px"></div>
            <div class="sk-block" style="height:28px;width:48px;margin-top:4px"></div>
            <div class="sk-block" style="height:10px;width:36px;margin-top:2px"></div>
          </div>
        {/each}
      </div>
      <div class="sk-block" style="height:12px;width:120px"></div>
      <div class="sk-block sk-grade-bar"></div>
      {#each [1,2,3,4,5] as _}
        <div class="sk-score-row">
          <div class="sk-block" style="height:11px;width:100px"></div>
          <div class="sk-block" style="height:11px;width:32px"></div>
          <div class="sk-block" style="height:11px;width:24px"></div>
          <div class="sk-block" style="height:11px;width:24px"></div>
        </div>
      {/each}
    </div>

  {:else if loadState === 'error'}
    <div class="state-overlay state-err" role="alert">
      <span class="state-icon" aria-hidden="true">!</span>
      <span>{error}</span>
      <button class="btn-retry" onclick={fetchData}>Retry</button>
    </div>

  {:else if loadState === 'empty'}
    <div class="state-overlay state-empty" role="status">
      <span>No benchmark reports found.</span>
      <code class="hint">node .claude/core/scripts/hardening/grade-report-bridge.js</code>
    </div>

  {:else if data}
    <div class="panel-body" transition:fade={{ duration: 150 }}>

      <!-- Tier Cards Row -->
      <section aria-labelledby="tier-title">
        <h3 id="tier-title" class="section-label">By Tier</h3>
        <div class="tier-cards">
          {#each tierList as tier}
            {@const stat = byTier[tier]}
            {#if stat}
              <div class="tier-card"
                style="border-color: {TIER_COLORS[tier] ?? 'var(--os-border-default)'}44"
                aria-label="{tier}: avg {stat.avg}, {stat.count} agents">
                <span class="tier-name" style="color: {TIER_COLORS[tier] ?? 'var(--os-text-muted)'}">{tier}</span>
                <span class="tier-avg">{stat.avg}</span>
                <span class="tier-grade" style="color: {GRADE_COLORS[gradeForScore(stat.avg)]}">{gradeForScore(stat.avg)}</span>
                <span class="tier-count">{stat.count} agents</span>
              </div>
            {/if}
          {/each}
        </div>
      </section>

      <!-- Grade Distribution -->
      <section aria-labelledby="grade-title">
        <h3 id="grade-title" class="section-label">Grade Distribution</h3>
        <div class="grade-bar-wrapper" role="img" aria-label="Grade distribution bar">
          {#each Object.entries(gradeCounts) as [grade, count]}
            {#if count > 0}
              <div
                class="grade-segment"
                style="width: {totalAgents > 0 ? (count / totalAgents) * 100 : 0}%; background: {GRADE_COLORS[grade] ?? 'var(--os-text-muted)'}"
                title="Grade {grade}: {count} agents"
              ></div>
            {/if}
          {/each}
        </div>
        <div class="grade-legend" aria-hidden="true">
          {#each Object.entries(gradeCounts) as [grade, count]}
            {#if count > 0}
              <span class="legend-item">
                <span class="legend-dot" style="background: {GRADE_COLORS[grade] ?? 'var(--os-text-muted)'}"></span>
                {grade}: {count}
              </span>
            {/if}
          {/each}
        </div>
      </section>

      <!-- Scoreboard -->
      <section aria-labelledby="scoreboard-title">
        <h3 id="scoreboard-title" class="section-label">Scoreboard ({totalAgents} agents)</h3>
        <BenchmarkScoreboard agents={data.agents} />
      </section>

    </div>
  {/if}
</div>

<style>
  .benchmark-panel { padding: 1rem; color: var(--db-text, rgba(255,255,255,0.92)); display: flex; flex-direction: column; gap: 1rem; }
  .panel-header { display: flex; justify-content: space-between; align-items: center; }
  .panel-title { margin: 0; font-size: 1.25rem; font-weight: 600; font-family: 'DM Sans', sans-serif; }
  .header-meta { display: flex; align-items: center; gap: 0.5rem; font-size: 0.75rem; color: var(--db-text-dim, rgba(255,255,255,0.7)); }
  .meta-refresh { opacity: 0.7; }
  .refresh-btn { background: none; border: 1px solid var(--db-border, rgba(255,255,255,0.12)); border-radius: 4px; padding: 0.25rem; cursor: pointer; color: var(--db-text-dim, rgba(255,255,255,0.7)); display: flex; align-items: center; transition: background 0.12s, color 0.12s; }
  .refresh-btn:hover { background: var(--db-hover, rgba(255,255,255,0.05)); color: var(--mais-green, #22c55e); }
  .refresh-btn:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus, 0 0 0 3px rgba(30,144,255,0.4)); }
  @keyframes sk-shimmer {
    0%   { background-position: -300px 0; }
    100% { background-position: calc(300px + 100%) 0; }
  }
  .sk-block {
    background: linear-gradient(90deg, var(--db-border-sub) 25%, rgba(255,255,255,0.06) 50%, var(--db-border-sub) 75%);
    background-size: 300px 100%;
    animation: sk-shimmer 1.5s ease-in-out infinite;
    border-radius: 4px;
  }
  .sk-bench-wrap { display: flex; flex-direction: column; gap: 1rem; padding: 1rem; }
  .sk-tier-cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.75rem; }
  .sk-tier-card { display: flex; flex-direction: column; background: var(--mais-bg-elevated, rgba(16,16,40,0.95)); border: 1px solid var(--db-border-sub); border-radius: 8px; padding: 0.75rem; }
  .sk-grade-bar { height: 12px; width: 100%; border-radius: 6px; }
  .sk-score-row { display: grid; grid-template-columns: 1fr auto auto auto; gap: 0.5rem; align-items: center; }
  .state-overlay { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 3rem 2rem; gap: 0.75rem; font-size: 0.875rem; color: var(--db-text-mute, rgba(255,255,255,0.62)); text-align: center; }
  .state-err { color: var(--os-error); }
  .state-icon { font-size: 1.5rem; font-weight: 700; }
  .hint { font-size: 0.75rem; color: var(--db-text-faint, rgba(255,255,255,0.5)); font-family: 'Courier New', monospace; }
  .btn-retry { background: var(--os-error-subtle); border: 1px solid rgba(230, 57, 70, 0.30); color: var(--os-error); font-size: 0.75rem; font-weight: 600; padding: 0.375rem 0.75rem; border-radius: 4px; cursor: pointer; }
  .btn-retry:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus, 0 0 0 3px rgba(30,144,255,0.4)); }
  .panel-body { display: flex; flex-direction: column; gap: 1.25rem; }
  .section-label { margin: 0 0 0.5rem; font-size: 0.6875rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.07em; color: var(--db-text-mute, rgba(255,255,255,0.62)); }
  .tier-cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.75rem; }
  .tier-card { background: var(--mais-bg-elevated, rgba(16,16,40,0.95)); border: 1px solid; border-radius: 8px; padding: 0.75rem; display: flex; flex-direction: column; gap: 0.125rem; }
  .tier-name { font-size: 0.6875rem; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; }
  .tier-avg { font-size: 1.75rem; font-weight: 700; line-height: 1.1; color: var(--db-text, rgba(255,255,255,0.92)); }
  .tier-grade { font-size: 1rem; font-weight: 700; }
  .tier-count { font-size: 0.6875rem; color: var(--db-text-mute, rgba(255,255,255,0.62)); margin-top: 0.125rem; }
  .grade-bar-wrapper { display: flex; height: 12px; border-radius: 6px; overflow: hidden; background: var(--db-sunken, rgba(0,0,0,0.18)); gap: 1px; }
  .grade-segment { height: 100%; min-width: 4px; }
  .grade-legend { display: flex; gap: 0.75rem; margin-top: 0.375rem; flex-wrap: wrap; }
  .legend-item { display: flex; align-items: center; gap: 0.25rem; font-size: 0.6875rem; color: var(--db-text-mute, rgba(255,255,255,0.62)); }
  .legend-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  @media (prefers-reduced-motion: reduce) {
    .refresh-btn { transition: none; }
    /* Disable skeleton shimmer animation for reduced-motion users */
    .sk-block { animation: none; background: var(--db-border-sub); }
  }
</style>
