<script lang="ts">
  import type { EventBus } from '../../../ipc/types';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  interface PlanSummary { plan_id: string; request: string; status: string; created_at: string; }
  interface WeekBucket { label: string; created: number; completed: number; }
  interface ExecutorPhase { id?: string; name: string; progress?: number; status?: string; }
  interface ExecStatusResp {
    ok: boolean; active: boolean; stale?: boolean; ageMs?: number;
    plan?: { phases?: ExecutorPhase[] };
    lastCompleted?: PlanSummary | null; error?: string;
  }

  let plans = $state<PlanSummary[]>([]);
  let plansLoading = $state(true);
  let plansError = $state(false);
  let execStatus = $state<ExecStatusResp | null>(null);
  let execLoading = $state(true);
  let planTimer: ReturnType<typeof setInterval> | null = null;
  let execTimer: ReturnType<typeof setInterval> | null = null;

  function timeAgo(iso: string): string {
    const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return 'ahora';
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    return `${Math.floor(h / 24)}d`;
  }
  function trunc(s: string, n: number): string { return s && s.length > n ? s.slice(0, n) + '\u2026' : (s ?? ''); }

  const S_ICON: Record<string, string> = { completed: '\u2713', in_progress: '\u25ce', awaiting_approval: '\u25f7', cancelled: '\u2715', archived: '\u2298' };
  const S_COLOR: Record<string, string> = { completed: 'var(--mais-green)', in_progress: 'var(--mais-cyan)', awaiting_approval: 'var(--mais-gold)', cancelled: 'var(--mais-red)', archived: 'var(--db-text-faint)' };
  const icon = (s: string) => S_ICON[s] ?? '\u25cb';
  const scolor = (s: string) => S_COLOR[s] ?? 'var(--db-text-mute)';

  const recentPlans = $derived(() =>
    [...plans].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 8)
  );

  function weekBuckets(ps: PlanSummary[]): WeekBucket[] {
    return Array.from({ length: 6 }, (_, i) => {
      const weeksAgo = 5 - i;
      const now = new Date();
      const ws = new Date(now);
      ws.setHours(0, 0, 0, 0);
      ws.setDate(now.getDate() - now.getDay() - weeksAgo * 7);
      const we = new Date(ws);
      we.setDate(ws.getDate() + 7);
      const inRange = ps.filter(p => { const t = new Date(p.created_at).getTime(); return t >= ws.getTime() && t < we.getTime(); });
      const wn = Math.ceil((ws.getDate() + new Date(ws.getFullYear(), 0, 1).getDay()) / 7);
      return { label: `W${wn}`, created: inRange.length, completed: inRange.filter(p => p.status === 'completed').length };
    });
  }

  const buckets = $derived(() => weekBuckets(plans));
  const maxVal = $derived(() => Math.max(1, ...buckets().map(b => b.created)));

  const SVG_H = 80; const BAR_AREA_H = 66; const BAR_W = 6; const BAR_GAP = 2; const WEEK_W = 28;
  function barH(v: number, mx: number): number { return v <= 0 ? 2 : Math.max(2, Math.round((v / mx) * (BAR_AREA_H - 4))); }

  const execPhases = $derived(() => execStatus?.active && execStatus.plan?.phases ? execStatus.plan.phases.slice(0, 5) : []);
  const execActive = $derived(() => execStatus?.active ?? false);
  const phaseColor = (s?: string) => s === 'completed' ? 'var(--mais-green)' : s === 'in_progress' ? 'var(--mais-blue)' : 'var(--db-text-faint)';

  async function fetchPlans(): Promise<void> {
    try {
      const r = await fetch('/api/plan/list');
      const j = await r.json() as { ok: boolean; data?: PlanSummary[] };
      if (j.ok && Array.isArray(j.data)) { plans = j.data; plansError = false; } else { plansError = true; }
    } catch (err) {
      console.warn('[ActivityTriPanel] fetchPlans failed:', err instanceof Error ? err.message : String(err));
      plansError = true;
    } finally { plansLoading = false; }
  }

  async function fetchExec(): Promise<void> {
    try {
      const r = await fetch('/api/plan/executor-status');
      execStatus = await r.json() as ExecStatusResp;
    } catch (err) {
      console.warn('[ActivityTriPanel] fetchExec failed:', err instanceof Error ? err.message : String(err));
      execStatus = { ok: false, active: false };
    } finally { execLoading = false; }
  }

  $effect(() => {
    fetchPlans(); fetchExec();
    planTimer = setInterval(fetchPlans, 90_000);
    execTimer = setInterval(fetchExec, 30_000);
    return () => { if (planTimer) clearInterval(planTimer); if (execTimer) clearInterval(execTimer); };
  });
</script>

<section class="tri-panel" aria-label="Activity Tri-Panel">

  <!-- Card 1: Recent Activity -->
  <article class="card" aria-labelledby="act-title">
    <header class="card-header">
      <h3 id="act-title" class="card-title">Recent Activity</h3>
      <span class="badge badge-green">LIVE</span>
    </header>
    <div class="card-body">
      {#if plansLoading}
        <p class="state-msg" aria-busy="true">Loading&hellip;</p>
      {:else if plansError || recentPlans().length === 0}
        <p class="state-msg">{plansError ? '&#x2014;' : 'Sin planes'}</p>
      {:else}
        <ul class="activity-list" role="list">
          {#each recentPlans() as p (p.plan_id)}
            <li class="act-item" role="listitem">
              <span class="s-icon" style="color:{scolor(p.status)}" aria-hidden="true">{icon(p.status)}</span>
              <span class="p-name" title={p.request}>{trunc(p.request, 30)}</span>
              <span class="t-ago">{timeAgo(p.created_at)}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  </article>

  <!-- Card 2: Plan Velocity -->
  <article class="card" aria-labelledby="vel-title">
    <header class="card-header">
      <h3 id="vel-title" class="card-title">Plan Velocity</h3>
      <span class="badge badge-mute">6w</span>
    </header>
    <div class="card-body">
      {#if plansLoading}
        <p class="state-msg" aria-busy="true">Loading&hellip;</p>
      {:else}
        {@const mx = maxVal()}
        <svg class="v-chart" width="100%" height={SVG_H} viewBox="0 0 {6 * WEEK_W} {SVG_H}" preserveAspectRatio="xMidYMid meet" aria-label="Plan velocity last 6 weeks" role="img">
          {#each buckets() as bk, i}
            {@const x = i * WEEK_W}
            {@const ch = barH(bk.created, mx)}
            {@const dh = barH(bk.completed, mx)}
            <rect x={x + 2} y={BAR_AREA_H - ch} width={BAR_W} height={ch} fill="var(--mais-blue)" opacity=".75" rx="1" />
            <rect x={x + 2 + BAR_W + BAR_GAP} y={BAR_AREA_H - dh} width={BAR_W} height={dh} fill="var(--mais-green)" opacity=".75" rx="1" />
            <text x={x + WEEK_W / 2} y={SVG_H - 2} text-anchor="middle" font-size="8" fill="var(--db-text-faint)">{bk.label}</text>
          {/each}
        </svg>
        <div class="legend" aria-hidden="true">
          <span class="l-dot" style="background:var(--mais-blue)"></span><span class="l-lbl">Created</span>
          <span class="l-dot" style="background:var(--mais-green)"></span><span class="l-lbl">Done</span>
        </div>
      {/if}
    </div>
  </article>

  <!-- Card 3: Executor -->
  <article class="card" aria-labelledby="exec-title">
    <header class="card-header">
      <h3 id="exec-title" class="card-title">Executor</h3>
      <span class="badge" style="background:{execActive() ? 'rgba(34,197,94,.15)' : 'rgba(255,255,255,.07)'};color:{execActive() ? 'var(--mais-green)' : 'var(--db-text-faint)'}">
        {execActive() ? 'ACTIVE' : 'IDLE'}
      </span>
    </header>
    <div class="card-body">
      {#if execLoading}
        <p class="state-msg" aria-busy="true">Loading&hellip;</p>
      {:else if execStatus?.active && execPhases().length > 0}
        <ul class="phase-list" role="list">
          {#each execPhases() as ph (ph.id ?? ph.name)}
            {@const pct = ph.progress ?? 0}
            {@const pc = phaseColor(ph.status)}
            <li class="ph-item" role="listitem">
              <div class="ph-hdr">
                <span class="ph-name" title={ph.name}>{trunc(ph.name, 26)}</span>
                <span class="ph-chip" style="color:{pc}">{ph.status ?? 'pending'}</span>
              </div>
              <div class="ph-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="{ph.name} {pct}%">
                <div class="ph-fill" style="width:{pct}%;background:{pc}"></div>
              </div>
            </li>
          {/each}
        </ul>
      {:else}
        <div class="idle" aria-label="No active execution">
          <span class="idle-icon" aria-hidden="true">&#x25ce;</span>
          <p class="idle-txt">{execStatus?.stale ? 'Ultima ejecucion desactualizada' : 'Sin ejecucion activa'}</p>
          {#if execStatus?.lastCompleted}
            <p class="idle-last">
              Ultimo: <span class="idle-plan" title={execStatus.lastCompleted.request}>{trunc(execStatus.lastCompleted.request, 24)}</span>
              <span class="t-ago">{timeAgo(execStatus.lastCompleted.created_at)}</span>
            </p>
          {/if}
        </div>
      {/if}
    </div>
  </article>

</section>

<style>
  .tri-panel { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: var(--mais-space-3); }
  .card { background: var(--mais-bg-elevated-soft); border: 1px solid var(--db-card-border); border-radius: var(--mais-radius-md); overflow: hidden; display: flex; flex-direction: column; }
  .card-header { display: flex; align-items: center; justify-content: space-between; padding: var(--mais-space-3) var(--mais-space-4); border-bottom: 1px solid var(--db-border-sub); flex-shrink: 0; }
  .card-title { font-size: var(--mais-text-sm); font-weight: 600; color: var(--db-text); margin: 0; }
  .badge { font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 100px; }
  .badge-green { background: rgba(34,197,94,.15); color: var(--mais-green); }
  .badge-mute  { background: rgba(255,255,255,.07); color: var(--db-text-faint); }
  .card-body { padding: var(--mais-space-3) var(--mais-space-4); flex: 1; overflow-y: auto; max-height: 160px; display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .card-body::-webkit-scrollbar { width: 4px; }
  .card-body::-webkit-scrollbar-thumb { background: var(--db-card-border); border-radius: 2px; }
  .state-msg { font-size: var(--mais-text-xs); color: var(--db-text-faint); margin: 0; text-align: center; padding: var(--mais-space-4) 0; }
  /* Card 1 */
  .activity-list, .phase-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  .act-item { display: grid; grid-template-columns: 14px 1fr auto; align-items: center; gap: var(--mais-space-2); font-size: var(--mais-text-xs); min-width: 0; }
  .s-icon { font-size: 11px; line-height: 1; text-align: center; flex-shrink: 0; }
  .p-name { color: var(--db-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
  .t-ago  { color: var(--db-text-faint); font-size: 10px; white-space: nowrap; flex-shrink: 0; }
  /* Card 2 */
  .v-chart { width: 100%; height: auto; display: block; }
  .legend { display: flex; gap: var(--mais-space-3); align-items: center; margin-top: var(--mais-space-1); }
  .l-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
  .l-lbl { font-size: 10px; color: var(--db-text-faint); }
  /* Card 3 */
  .ph-item { display: flex; flex-direction: column; gap: 3px; }
  .ph-hdr  { display: flex; justify-content: space-between; align-items: center; gap: var(--mais-space-2); }
  .ph-name { font-size: var(--mais-text-xs); color: var(--db-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; min-width: 0; }
  .ph-chip { font-size: 10px; font-weight: 600; flex-shrink: 0; text-transform: lowercase; }
  .ph-track { height: 4px; background: rgba(255,255,255,.08); border-radius: 100px; overflow: hidden; }
  .ph-fill  { height: 100%; border-radius: 100px; transition: width .3s ease; min-width: 2px; }
  .idle { display: flex; flex-direction: column; align-items: center; gap: var(--mais-space-2); padding: var(--mais-space-3) 0; text-align: center; }
  .idle-icon { font-size: 1.75rem; color: var(--db-text-faint); line-height: 1; }
  .idle-txt  { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin: 0; }
  .idle-last { font-size: 10px; color: var(--db-text-faint); margin: 0; display: flex; gap: var(--mais-space-2); align-items: center; flex-wrap: wrap; justify-content: center; }
  .idle-plan { color: var(--db-text-mute); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 140px; display: inline-block; }
  @media (prefers-reduced-motion: reduce) { .ph-fill { transition: none; } }
</style>
