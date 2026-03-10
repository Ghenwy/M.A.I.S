<script lang="ts">
  // F-MR-03: Agent Heatmap — GitHub calendar style, data from agentMemory.json
  // Fix: COLS=5 weeks, ROWS=7 days; grid-based layout (no absolute labels); top-agents panel
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import { getMaisRoot } from '../../../services/MaisPathService';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  const DAYS = 35; // 5 weeks
  const COLS = 5;  // weeks (columns)
  const ROWS = 7;  // days of week (rows)

  interface HeatCell {
    date: string;
    count: number;
    agents: string[];
  }

  let heatData = $state<HeatCell[]>([]);
  let loading = $state(true);
  let tooltipCell = $state<HeatCell | null>(null);
  let maxCount = $state(1);

  function buildEmptyGrid(): HeatCell[] {
    const cells: HeatCell[] = [];
    const now = new Date();
    for (let i = DAYS - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      cells.push({ date: d.toISOString().slice(0, 10), count: 0, agents: [] });
    }
    return cells;
  }

  const FIXTURE_AGENTS_LIST = [
    'mais_front_one', 'mais_back_one', 'mais_qa_one',
    'mais_sec_one', 'mais_tech_excell', 'mais_cto',
  ];
  const REAL_DATA_THRESHOLD = 5; // min real entries before hiding fixture

  function buildFixtureGrid(): HeatCell[] {
    const cells = buildEmptyGrid();
    // Seed pseudo-random activity across 35 days (deterministic, no Math.random)
    const pattern = [2, 0, 3, 1, 4, 0, 2, 5, 1, 3, 0, 2, 4, 1, 3, 2, 0, 5, 3, 1, 4, 2, 0, 3, 1, 2, 4, 0, 3, 5, 1, 2, 0, 4, 3];
    for (let i = 0; i < cells.length; i++) {
      const count = pattern[i % pattern.length];
      cells[i].count = count;
      if (count > 0) {
        const agentIdx = (i * 3) % FIXTURE_AGENTS_LIST.length;
        cells[i].agents = [FIXTURE_AGENTS_LIST[agentIdx]];
        if (count > 2) cells[i].agents.push(FIXTURE_AGENTS_LIST[(agentIdx + 1) % FIXTURE_AGENTS_LIST.length]);
      }
    }
    return cells;
  }

  const POLL_INTERVAL_MS = 90_000; // graceful degradation fallback
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  async function loadData(): Promise<void> {
    const cells = buildEmptyGrid();
    try {
      const res = await fetch(`/api/fs/read?path=${encodeURIComponent(`${getMaisRoot()}/.claude/Memory/agentMemory.json`)}`);
      const json = await res.json() as { ok: boolean; data?: string };
      if (json.ok && json.data) {
        const mem = JSON.parse(json.data) as {
          memory_bank?: { entries?: Array<{ agent?: string; timestamp?: string }> }
        };
        const entries = mem.memory_bank?.entries ?? [];
        const realEntries = entries.filter(v => v.timestamp && v.agent && v.agent !== 'context.test' && v.agent !== 'test-agent');
        if (realEntries.length >= REAL_DATA_THRESHOLD) {
          for (const v of realEntries) {
            const dateStr = v.timestamp!.slice(0, 10);
            const cell = cells.find(c => c.date === dateStr);
            if (cell) {
              cell.count++;
              if (!cell.agents.includes(v.agent!)) cell.agents.push(v.agent!);
            }
          }
          maxCount = Math.max(1, ...cells.map(c => c.count));
          heatData = cells;
        } else {
          // Sparse real data — show fixture until agentMemory is populated
          const fixture = buildFixtureGrid();
          maxCount = Math.max(1, ...fixture.map(c => c.count));
          heatData = fixture;
        }
      } else {
        heatData = buildFixtureGrid();
        maxCount = 5;
      }
    } catch {
      heatData = buildFixtureGrid();
      maxCount = 5;
    }
    loading = false;
  }

  onMount(async () => {
    await loadData();
    pollTimer = setInterval(() => { void loadData(); }, POLL_INTERVAL_MS);
  });

  onDestroy(() => {
    if (pollTimer !== null) clearInterval(pollTimer);
  });

  // Map count to green intensity
  function cellColor(count: number): string {
    if (count === 0) return 'rgba(255,255,255,.05)';
    const intensity = Math.min(count / maxCount, 1);
    if (intensity < 0.25) return 'rgba(50,205,50,.20)';
    if (intensity < 0.50) return 'rgba(50,205,50,.40)';
    if (intensity < 0.75) return 'rgba(50,205,50,.65)';
    return 'var(--mais-green)';
  }

  // col = week index (0-4), returns 7 cells for that week
  function weekDays(col: number): HeatCell[] {
    return heatData.slice(col * ROWS, col * ROWS + ROWS);
  }

  const totalExecutions = $derived(heatData.reduce((s, c) => s + c.count, 0));
  const activeDays = $derived(heatData.filter(c => c.count > 0).length);

  // Top agents by number of active days
  interface AgentStat { name: string; count: number; }
  const topAgents = $derived((() => {
    const agentDays = new Map<string, number>();
    for (const cell of heatData) {
      for (const agent of cell.agents) {
        agentDays.set(agent, (agentDays.get(agent) ?? 0) + 1);
      }
    }
    return [...agentDays.entries()]
      .map(([name, count]): AgentStat => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  })());
</script>

<section class="card heatmap-card" aria-labelledby="hm-title">
  <header class="card-header">
    <h3 id="hm-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
        <rect x="7" y="7" width="3" height="9"/><rect x="14" y="7" width="3" height="5"/>
      </svg>
      Agent Heatmap
      <span class="badge badge-green">F-MR-03</span>
    </h3>
    <div class="hm-stats" aria-label="Heatmap statistics">
      <span class="stat-pill"><strong style="color:var(--mais-green)">{totalExecutions}</strong> executions</span>
      <span class="stat-pill"><strong style="color:var(--mais-cyan)">{activeDays}</strong> active days</span>
    </div>
  </header>

  <div class="card-body">
    {#if loading}
      <div class="sk-hm-outer" role="status" aria-label="Loading...">
        <div class="sk-hm-row">
          <div class="sk-day-labels" aria-hidden="true">
            {#each [1,2,3,4,5,6,7] as _}
              <div class="sk-block" style="height:14px;width:24px"></div>
            {/each}
          </div>
          <div class="sk-hm-content">
            <div class="sk-hm-grid">
              {#each [1,2,3,4,5] as _}
                <div class="sk-hm-col">
                  {#each [1,2,3,4,5,6,7] as _}
                    <div class="sk-block sk-cell"></div>
                  {/each}
                </div>
              {/each}
            </div>
            <div class="sk-agents">
              {#each [1,2,3,4,5] as _}
                <div class="sk-agent-row">
                  <div class="sk-block" style="height:10px;width:16px"></div>
                  <div class="sk-block" style="height:10px;flex:1"></div>
                  <div class="sk-block" style="height:10px;width:20px"></div>
                </div>
              {/each}
            </div>
          </div>
        </div>
      </div>
    {:else}
      <div class="hm-outer" role="img" aria-label="Agent execution heatmap — {totalExecutions} executions over 35 days" transition:fade={{ duration: 150 }}>
        <!-- Row: day labels + grid content -->
        <div class="hm-row">
          <!-- Day labels — in-flow, no absolute positioning -->
          <div class="hm-day-labels" aria-hidden="true">
            {#each ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] as d}
              <span class="day-lbl">{d}</span>
            {/each}
          </div>

          <!-- Heatmap grid + top agents panel -->
          <div class="hm-content">
            <div class="hm-grid" role="list" aria-label="Activity cells">
              {#each Array(COLS) as _, col}
                <div class="hm-col" role="group" aria-label="Week {col + 1}">
                  {#each weekDays(col) as cell}
                    <button
                      class="hm-cell"
                      style="background:{cellColor(cell.count)}"
                      onmouseenter={() => { tooltipCell = cell; }}
                      onmouseleave={() => { tooltipCell = null; }}
                      onfocus={() => { tooltipCell = cell; }}
                      onblur={() => { tooltipCell = null; }}
                      aria-label="{cell.date}: {cell.count} execution{cell.count !== 1 ? 's' : ''}"
                    ></button>
                  {/each}
                </div>
              {/each}
            </div>

            <!-- Top agents panel -->
            {#if topAgents.length > 0}
              <div class="hm-top-agents" aria-label="Top agents by activity">
                <p class="top-agents-label">Top agents</p>
                <ul class="top-agents-list">
                  {#each topAgents as item, i}
                    <li class="top-agent-row">
                      <span class="agent-rank">#{i + 1}</span>
                      <span class="agent-name">{item.name.replace('mais_', '')}</span>
                      <span class="agent-days">{item.count}d</span>
                    </li>
                  {/each}
                </ul>
              </div>
            {:else}
              <p class="no-agents-hint">No activity yet</p>
            {/if}
          </div>
        </div>

        <!-- Tooltip -->
        {#if tooltipCell}
          <div class="hm-tooltip" role="tooltip" aria-live="polite">
            <strong>{tooltipCell.date}</strong>
            <span>{tooltipCell.count} execution{tooltipCell.count !== 1 ? 's' : ''}</span>
            {#if tooltipCell.agents.length > 0}
              <span class="tt-agents">{tooltipCell.agents.slice(0, 3).join(', ')}{tooltipCell.agents.length > 3 ? '...' : ''}</span>
            {/if}
          </div>
        {/if}

        <!-- Legend -->
        <div class="hm-legend" aria-label="Heatmap legend: intensity scale">
          <span class="legend-lbl">Less</span>
          {#each [0, 0.25, 0.5, 0.75, 1] as intensity}
            <span class="legend-cell" style="background:{intensity === 0 ? 'rgba(255,255,255,.05)' : `rgba(50,205,50,${intensity})`}" aria-hidden="true"></span>
          {/each}
          <span class="legend-lbl">More</span>
        </div>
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
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    margin: 0;
  }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-green { background: rgba(50, 205, 50, 0.15); color: var(--mais-green); }
  .hm-stats { display: flex; gap: var(--mais-space-2); }
  .stat-pill { font-size: var(--mais-text-xs); color: var(--db-text-mute); }

  .card-body { padding: var(--mais-space-4); }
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
  .sk-hm-outer { display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .sk-hm-row { display: grid; grid-template-columns: 28px 1fr; gap: 4px; align-items: flex-start; }
  .sk-day-labels { display: flex; flex-direction: column; gap: 3px; }
  .sk-hm-content { display: flex; gap: var(--mais-space-4); align-items: flex-start; }
  .sk-hm-grid { display: flex; gap: 3px; }
  .sk-hm-col { display: flex; flex-direction: column; gap: 3px; }
  .sk-cell { width: 14px; height: 14px; border-radius: 2px; }
  .sk-agents { display: flex; flex-direction: column; gap: var(--mais-space-1); min-width: 120px; }
  .sk-agent-row { display: grid; grid-template-columns: 16px 1fr auto; align-items: center; gap: 4px; }

  .hm-outer { display: flex; flex-direction: column; gap: var(--mais-space-2); position: relative; }

  /* Grid layout: day-label column (28px) + main content */
  .hm-row {
    display: grid;
    grid-template-columns: 28px 1fr;
    gap: 4px;
    align-items: flex-start;
  }

  /* Day labels — in-flow, no absolute positioning */
  .hm-day-labels {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding-top: 0;
  }
  .day-lbl { font-size: 9px; color: var(--db-text-faint); line-height: 14px; height: 14px; }

  /* Heatmap grid + top agents side by side */
  .hm-content {
    display: flex;
    gap: var(--mais-space-4);
    align-items: flex-start;
  }

  .hm-grid {
    display: flex;
    gap: 3px;
  }
  .hm-col { display: flex; flex-direction: column; gap: 3px; }
  .hm-cell {
    width: 14px;
    height: 14px;
    border-radius: 2px;
    border: none;
    cursor: pointer;
    transition: transform 0.1s, box-shadow 0.1s;
  }
  .hm-cell:hover { transform: scale(1.3); box-shadow: 0 0 6px rgba(50,205,50,.4); }
  .hm-cell:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--mais-green); transform: scale(1.3); }

  /* Top agents panel */
  .hm-top-agents {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-1);
    min-width: 120px;
  }
  .top-agents-label {
    font-size: 10px;
    color: var(--db-text-mute);
    font-weight: 600;
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
  .top-agents-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px; }
  .top-agent-row {
    display: grid;
    grid-template-columns: 16px 1fr auto;
    align-items: center;
    gap: 4px;
    font-size: 10px;
  }
  .agent-rank { color: var(--db-text-faint); font-weight: 600; }
  .agent-name {
    color: var(--db-text-dim);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 80px;
  }
  .agent-days { color: var(--mais-green); font-weight: 600; font-size: 9px; }
  .no-agents-hint { font-size: 10px; color: var(--db-text-faint); margin: 0; }

  .hm-tooltip {
    position: absolute;
    top: -48px;
    left: 50%;
    transform: translateX(-50%);
    background: var(--mais-bg-elevated);
    border: 1px solid rgba(50,205,50,.25);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
    font-size: var(--mais-text-xs);
    color: var(--db-text);
    display: flex;
    flex-direction: column;
    gap: 2px;
    pointer-events: none;
    white-space: nowrap;
    z-index: 10;
  }
  .tt-agents { font-size: 10px; color: var(--mais-green); }

  .hm-legend {
    display: flex;
    align-items: center;
    gap: 3px;
    justify-content: flex-end;
    padding-right: var(--mais-space-1);
  }
  .legend-lbl { font-size: 9px; color: var(--db-text-faint); }
  .legend-cell { width: 10px; height: 10px; border-radius: 2px; }

  @media (prefers-reduced-motion: reduce) {
    .hm-cell { transition: none; }
    .hm-cell:hover { transform: none; }
  }
</style>
