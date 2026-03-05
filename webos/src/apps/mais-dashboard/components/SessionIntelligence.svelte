<script lang="ts">
  // F-GC-04: Session Intelligence — RUNNABILITY_GAP DS-11
  // session_metrics.jsonl does NOT exist — panel shows empty sparkline + gap notice
  import type { EventBus } from '../../../ipc/types';

  interface Props { bus: EventBus; }
  const { bus }: Props = $props();

  // Sparkline with empty data (DS-11 RUNNABILITY_GAP)
  // Points will be empty — SVG renders as a flat line placeholder
  const SPARKLINE_W = 180;
  const SPARKLINE_H = 40;
  const EMPTY_POINTS = Array.from({ length: 12 }, (_, i) => ({
    x: (i / 11) * SPARKLINE_W,
    y: SPARKLINE_H / 2,
  }));

  const polylinePoints = EMPTY_POINTS.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  interface SessionStat {
    label: string;
    value: string;
    unit: string;
    color: string;
  }

  // Fixture placeholders — all zeros since DS-11 is empty
  const stats: SessionStat[] = [
    { label: 'Sessions today', value: '—', unit: '', color: 'rgba(255,255,255,.4)' },
    { label: 'Avg duration', value: '—', unit: 'min', color: 'rgba(255,255,255,.4)' },
    { label: 'Commands run', value: '—', unit: '', color: 'rgba(255,255,255,.4)' },
    { label: 'Tokens used', value: '—', unit: 'K', color: 'rgba(255,255,255,.4)' },
  ];
</script>

<section class="card session-card" aria-labelledby="sess-title">
  <header class="card-header">
    <h3 id="sess-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
      Session Intelligence
      <span class="badge badge-warn">F-GC-04</span>
    </h3>
    <span class="gap-chip" role="status" aria-label="Runnability gap: DS-11 missing">RUNNABILITY_GAP</span>
  </header>

  <div class="card-body">
    <!-- RUNNABILITY_GAP notice -->
    <div class="gap-notice" role="alert">
      <span class="gap-icon" aria-hidden="true">!</span>
      <div>
        <strong>Funcion pendiente de activacion.</strong> Las metricas de sesion se generaran cuando se habilite el logger de sesiones (<code>DS-11</code>).
      </div>
    </div>

    <p class="activation-hint">
      Para activar: ejecutar <code>/mais-learn</code> al final de cada sesion significativa.
    </p>

    <!-- Empty sparkline -->
    <div class="sparkline-wrap" aria-label="Session activity sparkline — no data available">
      <svg
        width={SPARKLINE_W}
        height={SPARKLINE_H}
        viewBox="0 0 {SPARKLINE_W} {SPARKLINE_H}"
        aria-hidden="true"
        role="img"
      >
        <defs>
          <linearGradient id="spark-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="rgba(50,205,50,.08)"/>
            <stop offset="100%" stop-color="rgba(50,205,50,0)"/>
          </linearGradient>
        </defs>
        <!-- Flat empty line -->
        <polyline
          points={polylinePoints}
          fill="none"
          stroke="rgba(255,255,255,.12)"
          stroke-width="1.5"
          stroke-dasharray="4 3"
        />
        <text x={SPARKLINE_W / 2} y={SPARKLINE_H / 2 + 4} text-anchor="middle"
          font-size="9" fill="rgba(255,255,255,.20)" font-family="'DM Sans', sans-serif">
          no data
        </text>
      </svg>
    </div>

    <!-- Stat placeholders -->
    <div class="stats-grid" role="list" aria-label="Session statistics">
      {#each stats as stat}
        <div class="stat-cell" role="listitem">
          <span class="stat-value" style="color:{stat.color}">{stat.value}</span>
          <span class="stat-unit">{stat.unit}</span>
          <span class="stat-label">{stat.label}</span>
        </div>
      {/each}
    </div>

    <p class="hint-text">
      Log path: <code>.claude/Framework/logs/session_metrics.jsonl</code>
    </p>
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid rgba(184, 134, 11, 0.15);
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
  .badge-warn { background: rgba(184, 134, 11, 0.15); color: #B8860B; }
  .gap-chip {
    font-size: 9px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 100px;
    background: rgba(184, 134, 11, 0.12);
    color: #B8860B;
    letter-spacing: 0.04em;
  }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
  }

  .gap-notice {
    display: flex;
    gap: var(--mais-space-2);
    align-items: flex-start;
    font-size: var(--mais-text-xs);
    color: rgba(168, 120, 8, 0.90);
    background: rgba(184, 134, 11, 0.07);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
    line-height: 1.4;
  }
  .gap-icon {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: rgba(184, 134, 11, 0.25);
    color: #B8860B;
    font-weight: 700;
    font-size: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .gap-notice strong { color: #B8860B; }
  .gap-notice code { font-family: 'Courier New', monospace; color: var(--mais-sky); }

  .activation-hint {
    font-size: 10px;
    color: var(--db-text-faint);
    margin: 0;
    padding: var(--mais-space-1) var(--mais-space-2);
    background: rgba(184, 134, 11, 0.05);
    border-radius: var(--mais-radius-sm);
  }
  .activation-hint code { font-family: 'Courier New', monospace; color: var(--mais-sky); }

  .sparkline-wrap {
    background: var(--db-sunken);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2);
    overflow: hidden;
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
</style>
