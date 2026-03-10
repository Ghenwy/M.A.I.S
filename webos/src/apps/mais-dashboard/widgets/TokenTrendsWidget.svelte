<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';

  interface TrendDataPoint {
    date: string;
    input: number;
    output: number;
    total: number;
  }

  let data = $state<TrendDataPoint[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let isInitialLoad = $state(true);
  let selectedPeriod = $state<'7d' | '30d' | '90d'>('30d');
  let refreshInterval: ReturnType<typeof setInterval> | null = null;

  const VIEW_W = 400;
  const VIEW_H = 180;
  const PAD_L = 40;
  const PAD_R = 10;
  const PAD_T = 12;
  const PAD_B = 32;

  const chartW = $derived(VIEW_W - PAD_L - PAD_R);
  const chartH = $derived(VIEW_H - PAD_T - PAD_B);

  const maxVal = $derived(
    data.length > 0
      ? Math.max(...data.flatMap(d => [d.input, d.output, d.total]), 1)
      : 1000
  );

  function x(index: number): number {
    return PAD_L + (index / (data.length - 1 || 1)) * chartW;
  }

  function y(val: number): number {
    return PAD_T + chartH - (val / maxVal) * chartH;
  }

  function formatDate(dateStr: string): string {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function formatNumber(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  }

  async function fetchData(period: '7d' | '30d' | '90d') {
    if (isInitialLoad) loading = true;
    error = null;
    try {
      const res = await fetch(`/api/token/usage-trends?period=${period}`);
      if (!res.ok) throw new Error('Failed to fetch trends');
      const json = await res.json();
      if (json.ok && json.data) {
        data = json.data;
      } else {
        // Fallback mock data
        generateMockData(period);
      }
    } catch (err) {
      error = err instanceof Error ? err.message : 'Unknown error';
      generateMockData(period);
    } finally {
      loading = false;
      isInitialLoad = false;
    }
  }

  function generateMockData(period: '7d' | '30d' | '90d') {
    const points = period === '7d' ? 7 : period === '30d' ? 15 : 30;
    const now = Date.now();
    const dayMs = 86400000;
    const interval = period === '7d' ? dayMs : period === '30d' ? dayMs * 2 : dayMs * 3;

    data = Array.from({ length: points }, (_, i) => {
      const date = new Date(now - (points - 1 - i) * interval);
      const input = Math.floor(50000 + Math.random() * 150000);
      const output = Math.floor(input * (0.3 + Math.random() * 0.4));
      return {
        date: date.toISOString(),
        input,
        output,
        total: input + output,
      };
    });
  }

  function setPeriod(period: '7d' | '30d' | '90d') {
    selectedPeriod = period;
    fetchData(period);
  }

  function getPath(points: number[], key: keyof TrendDataPoint): string {
    if (points.length === 0) return '';
    return points
      .map((idx, i) => `${i === 0 ? 'M' : 'L'} ${x(idx)} ${y(data[idx][key] as number)}`)
      .join(' ');
  }

  onMount(() => {
    fetchData(selectedPeriod);
    refreshInterval = setInterval(() => fetchData(selectedPeriod), 5 * 60 * 1000);
  });

  onDestroy(() => {
    if (refreshInterval) clearInterval(refreshInterval);
  });
</script>

<section class="card token-trends-card" aria-labelledby="tt-title">
  <header class="card-header">
    <h3 id="tt-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
        <polyline points="17 6 23 6 23 12"/>
      </svg>
      Token Trends
    </h3>
    <div class="period-selector" role="group" aria-label="Time period selector">
      {#each ['7d', '30d', '90d'] as period}
        <button
          class="period-btn"
          class:active={selectedPeriod === period}
          onclick={() => setPeriod(period as '7d' | '30d' | '90d')}
          aria-pressed={selectedPeriod === period}
        >
          {period}
        </button>
      {/each}
    </div>
  </header>

  <div class="card-body">
    {#if loading}
      <div class="sk-wrap" role="status" aria-label="Loading...">
        <div class="sk-legend-row">
          {#each [1,2,3] as _}
            <div class="sk-block" style="height:10px;width:48px"></div>
          {/each}
        </div>
        <div class="sk-block sk-chart-area"></div>
        <div class="sk-summary-row">
          {#each [1,2,3] as _}
            <div class="sk-summary-item">
              <div class="sk-block" style="height:9px;width:60px"></div>
              <div class="sk-block" style="height:13px;width:40px"></div>
            </div>
          {/each}
        </div>
      </div>
    {:else if error}
      <p class="state-msg state-err">{error}</p>
    {:else}
      <div transition:fade={{ duration: 150 }}>
      <div class="legend" aria-label="Chart legend">
        <span class="legend-item">
          <span class="legend-dot dot-blue" aria-hidden="true"></span>
          Input
        </span>
        <span class="legend-item">
          <span class="legend-dot dot-cyan" aria-hidden="true"></span>
          Output
        </span>
        <span class="legend-item">
          <span class="legend-dot dot-green" aria-hidden="true"></span>
          Total
        </span>
      </div>

      <svg class="chart-svg" viewBox="0 0 {VIEW_W} {VIEW_H}" aria-label="Token usage trends line chart">
        <!-- Y-axis grid lines -->
        {#each [0, 0.25, 0.5, 0.75, 1] as pct}
          {@const yVal = PAD_T + chartH * (1 - pct)}
          <line
            x1={PAD_L}
            y1={yVal}
            x2={PAD_L + chartW}
            y2={yVal}
            class="grid-line"
            aria-hidden="true"
          />
          <text
            x={PAD_L - 5}
            y={yVal}
            class="y-label"
            text-anchor="end"
            dominant-baseline="middle"
          >
            {formatNumber(Math.round(maxVal * pct))}
          </text>
        {/each}

        <!-- X-axis labels -->
        {#each data.filter((_, i) => i % Math.ceil(data.length / 5) === 0) as point}
          {@const i = data.indexOf(point)}
          <text
            x={x(i)}
            y={PAD_T + chartH + 15}
            class="x-label"
            text-anchor="middle"
          >
            {formatDate(point.date)}
          </text>
        {/each}

        <!-- Input line -->
        <path
          d={getPath(data.map((_, i) => i), 'input')}
          class="line line-input"
          fill="none"
        />

        <!-- Output line -->
        <path
          d={getPath(data.map((_, i) => i), 'output')}
          class="line line-output"
          fill="none"
        />

        <!-- Total line -->
        <path
          d={getPath(data.map((_, i) => i), 'total')}
          class="line line-total"
          fill="none"
        />

        <!-- Data points -->
        {#each data as point, i}
          <circle
            cx={x(i)}
            cy={y(point.input)}
            r="3"
            class="dot dot-input"
          />
          <circle
            cx={x(i)}
            cy={y(point.output)}
            r="3"
            class="dot dot-output"
          />
        {/each}
      </svg>

      <div class="chart-summary">
        <div class="summary-item">
          <span class="summary-label">Latest Input</span>
          <span class="summary-value">{data.length > 0 ? formatNumber(data[data.length - 1].input) : '-'}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">Latest Output</span>
          <span class="summary-value">{data.length > 0 ? formatNumber(data[data.length - 1].output) : '-'}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">Peak Total</span>
          <span class="summary-value">{data.length > 0 ? formatNumber(Math.max(...data.map(d => d.total))) : '-'}</span>
        </div>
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
  .period-selector {
    display: flex;
    gap: var(--mais-space-1);
  }
  .period-btn {
    padding: 2px 8px;
    font-size: 10px;
    font-weight: 600;
    border: 1px solid var(--db-border-sub);
    background: var(--db-bg-elevated);
    color: var(--db-text-dim);
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.2s;
  }
  .period-btn:hover {
    border-color: var(--mais-blue);
    color: var(--db-text);
  }
  .period-btn.active {
    background: var(--mais-blue);
    color: white;
    border-color: var(--mais-blue);
  }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
  }

  .state-msg {
    font-size: var(--mais-text-xs);
    color: var(--db-text-mute);
    margin: 0;
    text-align: center;
    padding: var(--mais-space-4);
  }
  .state-err {
    color: #FF6B6B;
  }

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
  .sk-legend-row { display: flex; gap: var(--mais-space-3); }
  .sk-chart-area { height: 148px; width: 100%; }
  .sk-summary-row { display: flex; justify-content: space-around; padding-top: var(--mais-space-3); border-top: 1px solid var(--db-border-sub); }
  .sk-summary-item { display: flex; flex-direction: column; align-items: center; gap: 4px; }

  .legend {
    display: flex;
    gap: var(--mais-space-3);
    margin-bottom: var(--mais-space-3);
    font-size: 10px;
    color: var(--db-text-dim);
  }
  .legend-item {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .legend-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .dot-blue { background: var(--mais-blue); }
  .dot-cyan { background: var(--mais-cyan); }
  .dot-green { background: var(--mais-green); }

  .chart-svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }
  .grid-line {
    stroke: var(--db-border-sub);
    stroke-width: 1;
    stroke-dasharray: 2 2;
  }
  .y-label {
    font-size: 9px;
    fill: var(--db-text-faint);
    font-family: 'DM Sans', sans-serif;
  }
  .x-label {
    font-size: 9px;
    fill: var(--db-text-faint);
    font-family: 'DM Sans', sans-serif;
  }
  .line {
    fill: none;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .line-input {
    stroke: var(--mais-blue);
  }
  .line-output {
    stroke: var(--mais-cyan);
  }
  .line-total {
    stroke: var(--mais-green);
    stroke-dasharray: 4 2;
  }
  .dot {
    fill: var(--db-bg-elevated);
    stroke-width: 2;
  }
  .dot-input { stroke: var(--mais-blue); }
  .dot-output { stroke: var(--mais-cyan); }

  .chart-summary {
    display: flex;
    justify-content: space-around;
    margin-top: var(--mais-space-3);
    padding-top: var(--mais-space-3);
    border-top: 1px solid var(--db-border-sub);
  }
  .summary-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }
  .summary-label {
    font-size: 9px;
    color: var(--db-text-faint);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .summary-value {
    font-size: 13px;
    font-weight: 600;
    color: var(--db-text);
    font-family: 'DM Sans', sans-serif;
  }
</style>
