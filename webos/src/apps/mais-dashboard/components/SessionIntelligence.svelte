<script lang="ts">
  // F-GC-04: Session Intelligence — reads from DS-11 session_metrics.jsonl
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { getMaisRoot } from '../../../services/MaisPathService';
  import { optionalFileReadUrl } from '../../../services/FsReadUrl';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  // Dynamic path to session_metrics.jsonl
  function getMetricsPath(): string {
    return `${getMaisRoot()}/.claude/Framework/logs/session_metrics.jsonl`;
  }

  interface SessionMetric {
    timestamp: string;
    session_id: string;
    turns: number;
    user_turns: number;
    assistant_turns: number;
    tool_calls: number;
    tokens_in: number;
    tokens_out: number;
    duration_ms: number;
    models_used: string[];
    tools_used: string[];
    errors: number;
    duration_min: number;
    tokens_total: number;
  }

  type LoadState = 'loading' | 'loaded' | 'error' | 'empty';

  let loadState = $state<LoadState>('loading');
  let metrics = $state<SessionMetric[]>([]);
  let lastRefresh = $state<string>('');
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  const SPARKLINE_W = 180;
  const SPARKLINE_H = 40;

  async function loadMetrics(): Promise<void> {
    try {
      const res = await fetch(optionalFileReadUrl(getMetricsPath()));
      const json = await res.json() as { ok: boolean; data?: string };
      if (!json.ok || !json.data) {
        loadState = 'empty';
        return;
      }
      const lines = json.data.trim().split('\n').filter(Boolean);
      const parsed: SessionMetric[] = lines.map(line => {
        try { return JSON.parse(line); }
        catch { return null; }
      }).filter((m): m is SessionMetric => m !== null);

      metrics = parsed.sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      loadState = parsed.length === 0 ? 'empty' : 'loaded';
      lastRefresh = new Date().toLocaleTimeString();
    } catch (e) {
      loadState = 'error';
    }
  }

  // Derived stats from metrics
  const todayMetrics = $derived(() => {
    const today = new Date().toDateString();
    return metrics.filter(m => new Date(m.timestamp).toDateString() === today);
  });

  const statsDisplay = $derived(() => {
    const today = todayMetrics();
    if (today.length === 0 && metrics.length === 0) {
      return [
        { label: 'Sessions today', value: '—', unit: '', color: 'var(--db-text-faint)' },
        { label: 'Avg duration', value: '—', unit: 'min', color: 'var(--db-text-faint)' },
        { label: 'Commands run', value: '—', unit: '', color: 'var(--db-text-faint)' },
        { label: 'Tokens used', value: '—', unit: 'K', color: 'var(--db-text-faint)' },
      ];
    }

    const allMetrics = metrics.length > 0 ? metrics : [];
    const sessionsToday = today.length || allMetrics.length;
    const avgDuration = Math.round(
      allMetrics.reduce((s, m) => s + (m.duration_min || 0), 0) / Math.max(allMetrics.length, 1)
    );
    const totalCommands = allMetrics.reduce((s, m) => s + (m.tool_calls || 0), 0);
    const totalTokens = allMetrics.reduce((s, m) => s + (m.tokens_total || 0), 0);

    return [
      { label: 'Sessions today', value: String(sessionsToday), unit: '', color: 'var(--mais-green)' },
      { label: 'Avg duration', value: String(avgDuration), unit: 'min', color: 'var(--mais-cyan)' },
      { label: 'Commands run', value: String(totalCommands), unit: '', color: 'var(--db-text)' },
      { label: 'Tokens used', value: (totalTokens / 1000).toFixed(1), unit: 'K', color: 'var(--db-text-dim)' },
    ];
  });

  // Sparkline points from duration data
  const sparklinePoints = $derived(() => {
    const data = metrics.slice(0, 12).reverse();
    if (data.length === 0) return '';

    const maxDur = Math.max(...data.map(m => m.duration_min || 0), 1);
    const points = data.map((m, i) => {
      const x = (i / Math.max(data.length - 1, 1)) * SPARKLINE_W;
      const y = SPARKLINE_H - ((m.duration_min || 0) / maxDur) * (SPARKLINE_H - 8) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return points.join(' ');
  });

  onMount(() => {
    loadMetrics();
    pollTimer = setInterval(loadMetrics, 60000);
  });

  onDestroy(() => {
    if (pollTimer) clearInterval(pollTimer);
  });
</script>

<section class="card session-card" aria-labelledby="sess-title">
  <header class="card-header">
    <h3 id="sess-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
      Session Intelligence
      <span class="badge {loadState === 'loaded' ? 'badge-ok' : 'badge-warn'}">F-GC-04</span>
    </h3>
    {#if loadState === 'loaded'}
      <span class="status-chip" role="status">ACTIVE</span>
    {:else if loadState === 'empty'}
      <span class="gap-chip" role="status">DS-11 EMPTY</span>
    {/if}
    {#if lastRefresh}
      <span class="refresh-ts">{lastRefresh}</span>
    {/if}
  </header>

  <div class="card-body">
    {#if loadState === 'loading'}
      <div class="state-overlay" aria-busy="true">
        <span class="spinner" aria-hidden="true"></span>
        <span>Loading session metrics...</span>
      </div>
    {:else if loadState === 'empty'}
      <div class="gap-notice" role="alert">
        <span class="gap-icon" aria-hidden="true">!</span>
        <div>
          <strong>Funcion pendiente de activacion.</strong> Las metricas de sesion se generaran cuando se habilite el logger de sesiones (<code>DS-11</code>).
        </div>
      </div>
      <p class="activation-hint">
        Para activar: ejecutar <code>node .claude/core/scripts/operativa/session-logger.js --write</code> al final de cada sesion.
      </p>
    {:else if loadState === 'error'}
      <div class="gap-notice error" role="alert">
        <span class="gap-icon" aria-hidden="true">!</span>
        <div>
          <strong>Error loading metrics.</strong> Check console for details.
        </div>
      </div>
    {:else}
      <!-- Sparkline -->
      <div class="sparkline-wrap" aria-label="Session activity sparkline">
        <svg
          width={SPARKLINE_W}
          height={SPARKLINE_H}
          viewBox="0 0 {SPARKLINE_W} {SPARKLINE_H}"
          aria-hidden="true"
          role="img"
        >
          <defs>
            <linearGradient id="spark-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="rgba(34, 197, 94, 0.3)"/>
              <stop offset="100%" stop-color="rgba(34, 197, 94, 0)"/>
            </linearGradient>
          </defs>
          {#if sparklinePoints()}
            <polyline
              points={sparklinePoints()}
              fill="none"
              stroke="var(--mais-green)"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          {:else}
            <polyline
              points={Array.from({ length: 12 }, (_, i) => `${(i / 11 * SPARKLINE_W).toFixed(1)},${(SPARKLINE_H / 2).toFixed(1)}`).join(' ')}
              fill="none"
              stroke="rgba(255,255,255,.12)"
              stroke-width="1.5"
              stroke-dasharray="4 3"
            />
          {/if}
        </svg>
        <span class="sparkline-label">Session duration (min)</span>
      </div>

      <!-- Stats grid -->
      <div class="stats-grid" role="list" aria-label="Session statistics">
        {#each statsDisplay() as stat}
          <div class="stat-cell" role="listitem">
            <span class="stat-value" style="color:{stat.color}">{stat.value}</span>
            <span class="stat-unit">{stat.unit}</span>
            <span class="stat-label">{stat.label}</span>
          </div>
        {/each}
      </div>

      <p class="hint-text">
        Log path: <code>.claude/Framework/logs/session_metrics.jsonl</code> ({metrics.length} sessions)
      </p>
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
    flex-wrap: wrap;
    gap: var(--mais-space-2);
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
  .badge-ok { background: rgba(34, 197, 94, 0.15); color: var(--mais-green); }
  .badge-warn { background: var(--os-warning-subtle); color: var(--os-warning-text); }
  .gap-chip {
    font-size: 9px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 100px;
    background: var(--os-warning-subtle);
    color: var(--os-warning-text);
    letter-spacing: 0.04em;
  }
  .status-chip {
    font-size: 9px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 100px;
    background: var(--os-success-subtle);
    color: var(--mais-green);
    letter-spacing: 0.04em;
  }
  .refresh-ts { font-size: 10px; color: var(--db-text-faint); }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
  }

  .state-overlay {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--mais-space-2);
    color: var(--db-text-mute);
    font-size: var(--mais-text-sm);
    padding: var(--mais-space-4);
  }
  .spinner {
    width: 18px;
    height: 18px;
    border: 2px solid var(--os-success-subtle);
    border-top-color: var(--mais-green);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  .gap-notice {
    display: flex;
    gap: var(--mais-space-2);
    align-items: flex-start;
    font-size: var(--mais-text-xs);
    color: var(--db-text);
    background: var(--os-warning-subtle);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
    line-height: 1.4;
  }
  .gap-notice.error {
    background: var(--os-error-subtle);
    color: var(--os-error);
  }
  .gap-notice.error .gap-icon { background: var(--os-error-subtle); color: var(--os-error); }
  .gap-notice.error strong { color: var(--os-error); }
  .gap-icon {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--os-warning-subtle);
    color: var(--os-warning-text);
    font-weight: 700;
    font-size: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .gap-notice strong { color: var(--os-warning-text); }
  .gap-notice code { font-family: 'Courier New', monospace; color: var(--db-text-dim); }

  .activation-hint {
    font-size: 10px;
    color: var(--db-text-faint);
    margin: 0;
    padding: var(--mais-space-1) var(--mais-space-2);
    background: var(--os-wash-warning);
    border-radius: var(--mais-radius-sm);
  }
  .activation-hint code { font-family: 'Courier New', monospace; color: var(--db-text-dim); }

  .sparkline-wrap {
    background: var(--db-sunken);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2);
    overflow: hidden;
    position: relative;
  }
  .sparkline-label {
    position: absolute;
    bottom: 4px;
    right: 8px;
    font-size: 8px;
    color: var(--db-text-faint);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--mais-space-2);
  }
  .stat-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    background: rgba(255, 255, 255, 0.03);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
  }
  .stat-value { font-size: var(--mais-text-lg); font-weight: 700; line-height: 1; }
  .stat-unit { font-size: 10px; color: var(--db-text-faint); line-height: 1; }
  .stat-label { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin-top: 2px; }

  .hint-text {
    font-size: 10px;
    color: var(--db-text-faint);
    margin: 0;
  }
  .hint-text code { font-family: 'Courier New', monospace; }

  @media (prefers-reduced-motion: reduce) {
    .spinner { animation: none; }
  }
</style>
 
