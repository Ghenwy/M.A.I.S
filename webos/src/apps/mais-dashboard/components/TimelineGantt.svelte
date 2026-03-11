<script lang="ts">
  // F-MR-04: Timeline Gantt — plan execution from DS-04 or fixture sprints
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { getMaisRoot } from '../../../services/MaisPathService';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  const TOON_PATH = `${getMaisRoot()}/.claude/Framework/commands/mais_executor/progress_executor.toon`;

  interface GanttRow {
    id: string;
    label: string;
    type: 'phase' | 'task' | 'sprint';
    start: number; // 0-100%
    width: number; // 0-100%
    status: 'done' | 'in_progress' | 'pending' | 'blocked';
    color: string;
  }

  let rows = $state<GanttRow[]>([]);
  let dataSource = $state<'live' | 'fixture'>('fixture');
  let loading = $state(true);
  let lastUpdated = $state<Date | null>(null);
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  // Fixture data from Metric Map / DS-14 (feature/dashboard context)
  const FIXTURE_ROWS: GanttRow[] = [
    { id: 'phase-a', label: 'Phase A — Strategic Layer',   type: 'phase',  start: 0,   width: 15,  status: 'done',        color: 'var(--mais-green)' },
    { id: 'phase-b', label: 'Phase B — HTML Generation',   type: 'phase',  start: 15,  width: 35,  status: 'done',        color: 'var(--mais-green)' },
    { id: 'phase-c', label: 'Phase C — WebOS Integration', type: 'phase',  start: 50,  width: 50,  status: 'in_progress', color: 'var(--mais-cyan)' },
    { id: 'sp1',  label: 'Sprint 1 — Shell foundation',  type: 'sprint', start: 50,  width: 10,  status: 'done',        color: 'var(--mais-green)' },
    { id: 'sp2',  label: 'Sprint 2 — GEMs',              type: 'sprint', start: 60,  width: 10,  status: 'done',        color: 'var(--mais-green)' },
    { id: 'sp3',  label: 'Sprint 3 — Data pipeline',     type: 'sprint', start: 70,  width: 10,  status: 'in_progress', color: 'var(--mais-cyan)' },
    { id: 'sp4',  label: 'Sprint 4 — Visualizations',    type: 'sprint', start: 80,  width: 8,   status: 'pending',     color: 'rgba(135,206,235,.4)' },
    { id: 'sp5',  label: 'Sprint 5 — Intelligence',      type: 'sprint', start: 88,  width: 7,   status: 'pending',     color: 'rgba(135,206,235,.4)' },
    { id: 'sp6',  label: 'Sprint 6 — AI (F-GC-01)',      type: 'sprint', start: 95,  width: 5,   status: 'pending',     color: 'rgba(255,255,255,.15)' },
  ];

  async function loadFromToon(): Promise<boolean> {
    try {
      const res = await fetch(`/api/fs/read?path=${encodeURIComponent(TOON_PATH)}`);
      const json = await res.json() as { ok: boolean; data?: string };
      if (!json.ok || !json.data) return false;
      // TOON is a compact JSON-like format — parse as JSON
      const plan = JSON.parse(json.data) as { phases?: { id: string; name: string; progress?: number; status?: string; tasks?: { id: string; name: string; status?: string }[] }[] };
      if (!plan.phases?.length) return handleExecutorFormat(plan as Record<string, unknown>);
      const total = plan.phases.reduce((s, p) => s + (p.tasks?.length ?? 1), 0);
      let cursor = 0;
      const ganttRows: GanttRow[] = [];
      for (const phase of plan.phases) {
        const phaseWidth = ((phase.tasks?.length ?? 1) / total) * 100;
        ganttRows.push({
          id: phase.id,
          label: phase.name,
          type: 'phase',
          start: cursor,
          width: phaseWidth,
          status: (phase.status === 'completed' ? 'done' : phase.status === 'in_progress' ? 'in_progress' : 'pending') as GanttRow['status'],
          color: phase.status === 'completed' ? 'var(--mais-green)' : phase.status === 'in_progress' ? 'var(--mais-cyan)' : 'rgba(255,255,255,.15)',
        });
        cursor += phaseWidth;
      }
      rows = ganttRows;
      lastUpdated = new Date();
      return true;
    } catch { return false; }
  }

  async function handleExecutorFormat(plan: Record<string, unknown>): Promise<boolean> {
    const ep = plan as { executor_id?: string; status?: string; steps?: Array<{ id: string; name: string; status?: string }> };
    if (!ep.executor_id && !ep.status) return false;
    const steps = ep.steps ?? [];
    if (steps.length > 0) {
      const total = steps.length;
      rows = steps.map((step, i) => ({
        id: step.id,
        label: step.name,
        type: 'task' as const,
        start: (i / total) * 100,
        width: (1 / total) * 100,
        status: (step.status === 'completed' ? 'done' : step.status === 'in_progress' ? 'in_progress' : 'pending') as GanttRow['status'],
        color: step.status === 'completed' ? 'var(--mais-green)' : step.status === 'in_progress' ? 'var(--mais-cyan)' : 'rgba(255,255,255,.15)',
      }));
    } else {
      rows = [{
        id: ep.executor_id ?? 'exec-1',
        label: `Executor ${ep.executor_id ?? ''}`.trim(),
        type: 'phase' as const,
        start: 0,
        width: ep.status === 'completed' ? 100 : ep.status === 'in_progress' ? 50 : 10,
        status: (ep.status === 'completed' ? 'done' : ep.status === 'in_progress' ? 'in_progress' : 'pending') as GanttRow['status'],
        color: ep.status === 'completed' ? 'var(--mais-green)' : ep.status === 'in_progress' ? 'var(--mais-cyan)' : 'rgba(255,255,255,.15)',
      }];
    }
    lastUpdated = new Date();
    return true;
  }

  onMount(async () => {
    const loaded = await loadFromToon();
    if (loaded) {
      dataSource = 'live';
    } else {
      rows = FIXTURE_ROWS;
      dataSource = 'fixture';
    }
    loading = false;
    // Poll every 60s to pick up executor updates
    pollTimer = setInterval(async () => {
      const refreshed = await loadFromToon();
      if (refreshed) dataSource = 'live';
    }, 60_000);
  });

  onDestroy(() => {
    if (pollTimer) clearInterval(pollTimer);
  });

  const STATUS_COLOR: Record<string, string> = {
    done:        'var(--mais-green)',
    in_progress: 'var(--mais-cyan)',
    pending:     'rgba(255,255,255,.25)',
    blocked:     '#FF6B6B',
  };

  const completedCount = $derived(rows.filter(r => r.status === 'done').length);
  const totalCount = $derived(rows.length);
  const overallPct = $derived(totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0);
</script>

<section class="card gantt-card" aria-labelledby="gantt-title">
  <header class="card-header">
    <h3 id="gantt-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/>
        <line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/>
        <line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
      </svg>
      Timeline Gantt
      <span class="badge badge-green">F-MR-04</span>
    </h3>
    <div class="gantt-meta">
      {#if dataSource === 'live'}
        <span class="src-chip src-live">LIVE</span>
      {:else}
        <span class="src-chip src-fixture">FIXTURE</span>
        <span class="fixture-note">Milestone data — no sincroniza con tareas reales</span>
      {/if}
      {#if lastUpdated}
        <span class="last-updated" title="Last refreshed">{lastUpdated.toLocaleTimeString()}</span>
      {/if}
      <button
        class="refresh-btn"
        onclick={async () => { const ok = await loadFromToon(); if (ok) dataSource = 'live'; }}
        aria-label="Refresh Gantt data"
        title="Refresh"
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
        </svg>
      </button>
      <span class="progress-pct" aria-label="{overallPct}% complete">{overallPct}%</span>
    </div>
  </header>

  <div class="card-body">
    {#if loading}
      <p class="state-msg" aria-busy="true">Loading plan data&hellip;</p>
    {:else}
      <!-- Overall progress bar -->
      <div class="overall-bar" role="progressbar" aria-valuenow={overallPct} aria-valuemin={0} aria-valuemax={100} aria-label="Overall plan progress">
        <div class="overall-fill" style="width:{overallPct}%"></div>
      </div>

      <!-- Time axis -->
      <div class="time-axis" aria-hidden="true">
        {#each [0, 25, 50, 75, 100] as pct}
          <span class="time-label" style="left:{pct}%">{pct}%</span>
        {/each}
      </div>

      <!-- Gantt rows -->
      <div class="gantt-rows" role="list" aria-label="Gantt timeline rows">
        {#each rows as row}
          <div
            class="gantt-row"
            class:is-phase={row.type === 'phase'}
            class:is-sprint={row.type === 'sprint'}
            role="listitem"
          >
            <span class="row-label" title={row.label}>{row.label}</span>
            <div class="row-track">
              <div
                class="row-bar"
                style="left:{row.start}%; width:{row.width}%; background:{row.color};"
                aria-label="{row.label}: {row.status}, {row.start}% to {row.start + row.width}%"
              >
                <span class="bar-status-dot" style="background:{STATUS_COLOR[row.status]}" aria-hidden="true"></span>
              </div>
            </div>
            <span class="row-status" style="color:{STATUS_COLOR[row.status]}">{row.status.replace('_', ' ')}</span>
          </div>
        {/each}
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
  .gantt-meta { display: flex; align-items: center; gap: var(--mais-space-2); }
  .src-chip { font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 100px; }
  .src-live { background: rgba(50, 205, 50, .15); color: var(--mais-green); }
  .src-fixture { background: rgba(135, 206, 235, .12); color: var(--mais-sky); }
  .fixture-note { font-size: 10px; color: var(--db-text-faint); margin-left: var(--mais-space-2); }
  .last-updated { font-size: 10px; color: var(--db-text-faint); }
  .refresh-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--db-text-mute);
    padding: 2px;
    display: flex;
    align-items: center;
    border-radius: 3px;
    transition: color 0.12s;
  }
  .refresh-btn:hover { color: var(--mais-green); }
  .refresh-btn:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }
  .progress-pct { font-size: var(--mais-text-sm); font-weight: 700; color: var(--mais-green); }

  .card-body { padding: var(--mais-space-4); display: flex; flex-direction: column; gap: var(--mais-space-3); }
  .state-msg { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin: 0; }

  .overall-bar {
    height: 4px;
    background: rgba(255,255,255,.08);
    border-radius: 100px;
    overflow: hidden;
  }
  .overall-fill {
    height: 100%;
    background: linear-gradient(90deg, var(--mais-green), var(--mais-cyan));
    border-radius: 100px;
    transition: width 0.4s ease;
  }

  .time-axis {
    position: relative;
    height: 14px;
    font-size: 9px;
    color: var(--db-text-faint);
  }
  .time-label {
    position: absolute;
    transform: translateX(-50%);
    white-space: nowrap;
  }

  .gantt-rows { display: flex; flex-direction: column; gap: 6px; }
  .gantt-row {
    display: grid;
    grid-template-columns: 200px 1fr 80px;
    align-items: center;
    gap: var(--mais-space-2);
    font-size: var(--mais-text-xs);
  }
  .gantt-row.is-phase .row-label { font-weight: 600; color: var(--db-text); }
  .gantt-row.is-sprint .row-label { color: var(--db-text-dim); padding-left: var(--mais-space-4); }

  .row-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--db-text-dim);
  }

  .row-track {
    position: relative;
    height: 16px;
    background: var(--db-hover);
    border-radius: 3px;
    overflow: hidden;
  }
  .is-phase .row-track { height: 20px; }

  .row-bar {
    position: absolute;
    top: 0;
    height: 100%;
    border-radius: 3px;
    opacity: 0.80;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    padding-right: 4px;
    transition: opacity 0.2s;
    min-width: 4px;
  }
  .row-bar:hover { opacity: 1; }
  .bar-status-dot { width: 5px; height: 5px; border-radius: 50%; flex-shrink: 0; }

  .row-status { text-align: right; color: var(--db-text-mute); font-size: 10px; }

  @media (prefers-reduced-motion: reduce) {
    .overall-fill, .row-bar { transition: none; }
  }
</style>
