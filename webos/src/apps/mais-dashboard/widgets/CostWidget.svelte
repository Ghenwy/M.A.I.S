<script lang="ts">
  // G-09: Cost tracking — reads real cost from status-line-state.json
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import { getMaisRoot } from '../../../services/MaisPathService';

  const STATE_PATH = `${getMaisRoot()}/.claude/Framework/temp/status-line-state.json`;

  let sessionCost = $state(0);
  let todayCost = $state(0);
  let weekly = $state<{ date: string; cost: number }[]>([]);
  let loading = $state(true);
  let lastRefresh = $state<Date | null>(null);
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  const weeklyTotal = $derived(weekly.reduce((s, w) => s + w.cost, 0));

  async function loadCost(): Promise<void> {
    try {
      const res = await fetch(`/api/fs/read?path=${encodeURIComponent(STATE_PATH)}`);
      const json = await res.json() as { ok: boolean; data?: string };
      if (json.ok && json.data) {
        const state = JSON.parse(json.data) as {
          last_seen_cost?: number;
          today_accumulated_cost?: number;
          weekly?: { date: string; cost: number }[];
        };
        sessionCost = state.last_seen_cost ?? 0;
        todayCost = (state.today_accumulated_cost ?? 0) + sessionCost;
        weekly = state.weekly ?? [];
        lastRefresh = new Date();
      }
    } catch { /* keep previous value */ }
    loading = false;
  }

  onMount(() => {
    loadCost();
    pollTimer = setInterval(loadCost, 30_000);
  });
  onDestroy(() => { if (pollTimer) clearInterval(pollTimer); });
</script>

<section class="card cost-card" aria-labelledby="cost-title">
  <header class="card-header">
    <h3 id="cost-title" class="card-title">AI Cost Tracker</h3>
    <div class="header-right">
      <button class="refresh-btn" onclick={loadCost} aria-label="Refresh cost data" title="Refresh">&#8635;</button>
      <span class="badge badge-cyan">G-09</span>
    </div>
  </header>

  <div class="card-body">
    {#if loading}
      <div class="sk-wrap" role="status" aria-label="Loading...">
        {#each [1,2,3] as _}
          <div class="sk-row-pair">
            <div class="sk-block" style="height:12px;width:80px"></div>
            <div class="sk-block" style="height:12px;width:56px"></div>
          </div>
        {/each}
      </div>
    {:else}
      <div transition:fade={{ duration: 150 }}>
      <div class="cost-row">
        <span class="cost-label">Session cost</span>
        <span class="cost-value" style="color:var(--mais-green)">${sessionCost.toFixed(3)}</span>
      </div>
      <div class="cost-row">
        <span class="cost-label">Today total</span>
        <span class="cost-value" style="color:var(--mais-cyan)">${todayCost.toFixed(2)}</span>
      </div>
      <div class="cost-row">
        <span class="cost-label">Weekly</span>
        <span class="cost-value" style="color:var(--db-text)">${weeklyTotal.toFixed(2)}</span>
      </div>
      {#if lastRefresh}
        <div class="cost-row">
          <span class="cost-label cost-dim">Refreshed</span>
          <span class="cost-value cost-dim">{lastRefresh.toLocaleTimeString()}</span>
        </div>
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
    margin: 0;
  }
  .header-right { display: flex; align-items: center; gap: var(--mais-space-2); }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-cyan { background: rgba(0, 191, 255, 0.15); color: var(--mais-cyan); }
  .refresh-btn {
    background: none;
    border: none;
    color: var(--db-text-mute);
    cursor: pointer;
    font-size: 14px;
    line-height: 1;
    padding: 0 2px;
  }
  .refresh-btn:hover { color: var(--db-text); }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
  }

  .cost-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: var(--mais-text-xs);
  }
  .cost-label { color: var(--db-text-mute); }
  .cost-value { font-weight: 600; color: var(--db-text); }
  /* AP-STY-003 exception: !important overrides inherited .cost-value color on dimmed
   * secondary figures. Component nesting creates specificity conflict. Justified 2026-03-12. */
  .cost-dim { color: var(--db-text-faint) !important; }
  .state-msg { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin: 0; }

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
  .sk-wrap { display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .sk-row-pair { display: flex; justify-content: space-between; align-items: center; }

  @media (prefers-reduced-motion: reduce) {
    .sk-block { animation: none; }
    .refresh-btn { transition: none; }
  }
</style>
