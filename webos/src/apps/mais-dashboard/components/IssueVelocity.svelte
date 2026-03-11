<script lang="ts">
  interface WeekData { week: string; opened: number; closed: number; }
  interface Props { data: WeekData[] | null; loading?: boolean; }
  const { data, loading = false }: Props = $props();

  const VIEW_W = 400;
  const VIEW_H = 160;
  const PAD_L = 28;
  const PAD_R = 10;
  const PAD_T = 12;
  const PAD_B = 32;

  const chartW = $derived(VIEW_W - PAD_L - PAD_R);
  const chartH = $derived(VIEW_H - PAD_T - PAD_B);

  const maxVal = $derived(
    data && data.length > 0
      ? Math.max(...data.flatMap(d => [d.opened, d.closed]), 1)
      : 1
  );

  const yTicks = $derived(() => {
    const step = Math.ceil(maxVal / 4);
    return [0, step, step * 2, step * 3, step * 4].filter(v => v <= maxVal + step);
  });

  function barX(weekIdx: number, barIdx: number, count: number): number {
    const slotW = chartW / count;
    const barW = slotW * 0.36;
    const gap = slotW * 0.04;
    return PAD_L + weekIdx * slotW + slotW * 0.12 + barIdx * (barW + gap);
  }

  function barWidth(count: number): number {
    const slotW = chartW / count;
    return slotW * 0.36;
  }

  function barY(val: number): number {
    return PAD_T + chartH - (val / maxVal) * chartH;
  }

  function barH(val: number): number {
    return (val / maxVal) * chartH;
  }

  function labelX(weekIdx: number, count: number): number {
    const slotW = chartW / count;
    return PAD_L + weekIdx * slotW + slotW / 2;
  }

  function yTickY(val: number): number {
    return PAD_T + chartH - (val / maxVal) * chartH;
  }

  function shortWeek(week: string): string {
    // Accept "2025-W12" or "W12" or "Jan 6" etc — return last segment
    const parts = week.split(/[-\s]/);
    return parts[parts.length - 1] ?? week.slice(-3);
  }
</script>

<section class="velocity-card" aria-labelledby="velocity-title">
  <header class="card-header">
    <h3 id="velocity-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
      Issue Velocity
    </h3>
    <div class="legend" aria-label="Chart legend">
      <span class="legend-item">
        <span class="legend-dot dot-blue" aria-hidden="true"></span>
        Opened
      </span>
      <span class="legend-item">
        <span class="legend-dot dot-green" aria-hidden="true"></span>
        Closed
      </span>
    </div>
  </header>

  <div class="card-body">
    {#if loading}
      <div class="state-msg" role="status" aria-live="polite">
        <div class="shimmer-block">
          <span class="shimmer-line shimmer-long"></span>
          <span class="shimmer-line shimmer-med"></span>
        </div>
        <span class="state-label">Loading issue velocity...</span>
      </div>

    {:else if !data || data.length === 0}
      <div class="state-msg" role="status">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" class="empty-icon">
          <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="8" y1="12" x2="16" y2="12"/>
        </svg>
        <span class="state-label">No velocity data available</span>
      </div>

    {:else}
      <svg
        viewBox="0 0 {VIEW_W} {VIEW_H}"
        width="100%"
        height="{VIEW_H}"
        role="img"
        aria-label="Issue velocity bar chart"
        class="chart-svg"
      >
        <!-- Y-axis grid lines and tick labels -->
        {#each yTicks() as tick}
          <line
            x1={PAD_L}
            y1={yTickY(tick)}
            x2={VIEW_W - PAD_R}
            y2={yTickY(tick)}
            class="grid-line"
          />
          <text
            x={PAD_L - 4}
            y={yTickY(tick) + 3.5}
            class="tick-label"
            text-anchor="end"
            aria-hidden="true"
          >{tick}</text>
        {/each}

        <!-- Bars -->
        {#each data as week, i}
          <!-- Opened bar (blue) -->
          <rect
            x={barX(i, 0, data.length)}
            y={barY(week.opened)}
            width={barWidth(data.length)}
            height={barH(week.opened)}
            class="bar bar-opened"
            rx="2"
            aria-label="{week.week}: {week.opened} opened"
          />
          <!-- Closed bar (green) -->
          <rect
            x={barX(i, 1, data.length)}
            y={barY(week.closed)}
            width={barWidth(data.length)}
            height={barH(week.closed)}
            class="bar bar-closed"
            rx="2"
            aria-label="{week.week}: {week.closed} closed"
          />
          <!-- X-axis label -->
          <text
            x={labelX(i, data.length)}
            y={VIEW_H - 8}
            class="x-label"
            text-anchor="middle"
            aria-hidden="true"
          >{shortWeek(week.week)}</text>
        {/each}

        <!-- X-axis baseline -->
        <line
          x1={PAD_L}
          y1={PAD_T + chartH}
          x2={VIEW_W - PAD_R}
          y2={PAD_T + chartH}
          class="axis-line"
        />
      </svg>
    {/if}
  </div>
</section>

<style>
  .velocity-card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
    flex: 1;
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

  .legend {
    display: flex;
    align-items: center;
    gap: var(--mais-space-3);
  }

  .legend-item {
    display: flex;
    align-items: center;
    gap: 5px;
    font-family: 'DM Sans', sans-serif;
    font-size: 10px;
    color: var(--db-text-mute);
  }

  .legend-dot {
    width: 8px;
    height: 8px;
    border-radius: 2px;
    flex-shrink: 0;
  }

  .dot-blue { background: var(--mais-blue); }
  .dot-green { background: var(--mais-green); }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
  }

  /* States */
  .state-msg {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--mais-space-3);
    min-height: 120px;
  }

  .state-label {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    color: var(--db-text-mute);
  }

  .empty-icon {
    color: var(--db-text-faint);
  }

  /* Shimmer */
  .shimmer-block { display: flex; flex-direction: column; gap: var(--mais-space-2); width: 100%; }
  .shimmer-line {
    height: 10px;
    border-radius: 5px;
    background: linear-gradient(90deg, var(--db-hover) 25%, rgba(255,255,255,.06) 50%, var(--db-hover) 75%);
    background-size: 200% 100%;
    animation: shimmer 1.4s infinite;
  }
  .shimmer-long { width: 75%; }
  .shimmer-med { width: 50%; }
  @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

  /* SVG chart */
  .chart-svg { display: block; overflow: visible; }

  :global(.grid-line) {
    stroke: var(--db-border-sub, rgba(255, 255, 255, 0.06));
    stroke-width: 1;
  }

  :global(.axis-line) {
    stroke: var(--db-border, rgba(255, 255, 255, 0.14));
    stroke-width: 1;
  }

  :global(.tick-label) {
    fill: var(--db-text-faint, rgba(255, 255, 255, 0.45));
    font-family: 'DM Sans', sans-serif;
    font-size: 9px;
  }

  :global(.x-label) {
    fill: var(--db-text-mute, rgba(255, 255, 255, 0.62));
    font-family: 'DM Sans', sans-serif;
    font-size: 9px;
  }

  :global(.bar-opened) {
    fill: var(--mais-blue);
    opacity: 0.85;
    transition: opacity 0.15s;
  }

  :global(.bar-opened:hover) { opacity: 1; }

  :global(.bar-closed) {
    fill: var(--mais-green);
    opacity: 0.85;
    transition: opacity 0.15s;
  }

  :global(.bar-closed:hover) { opacity: 1; }

  @media (prefers-reduced-motion: reduce) {
    .shimmer-line { animation: none; }
    :global(.bar-opened), :global(.bar-closed) { transition: none; }
  }
</style>
