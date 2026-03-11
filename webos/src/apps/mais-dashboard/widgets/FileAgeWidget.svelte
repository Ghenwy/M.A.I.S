<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';

  interface FileAgeData {
    risk: 'low' | 'medium' | 'high' | 'critical';
    count: number;
  }

  interface OldFile {
    path: string;
    age: number; // in days
    lastModified: string;
  }

  let distribution = $state<FileAgeData[]>([]);
  let oldestFiles = $state<OldFile[]>([]);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let isInitialLoad = $state(true);

  const RISK_COLORS: Record<string, string> = {
    low: 'var(--mais-green)',
    medium: '#FFD700',
    high: '#FF8C00',
    critical: '#FF6B6B',
  };

  const RISK_LABELS: Record<string, string> = {
    low: 'Fresh',
    medium: 'Moderate',
    high: 'Stale',
    critical: 'Critical',
  };

  const TOTAL_W = 400;
  const PAD_L = 80;

  const maxCount = $derived(
    distribution.length > 0
      ? Math.max(...distribution.map(d => d.count))
      : 1
  );

  function barWidth(count: number): number {
    return (count / maxCount) * (TOTAL_W - PAD_L - 60);
  }

  function formatAge(days: number): string {
    if (days < 30) return `${days}d`;
    if (days < 365) return `${Math.round(days / 30)}mo`;
    return `${Math.round(days / 365)}y`;
  }

  function formatFilePath(path: string): string {
    // Show last 2-3 segments
    const parts = path.split('/');
    if (parts.length <= 2) return path;
    return '.../' + parts.slice(-2).join('/');
  }

  async function fetchData() {
    if (isInitialLoad) loading = true;
    error = null;
    try {
      const res = await fetch('/api/token/file-ages');
      if (!res.ok) throw new Error('Failed to fetch file ages');
      const json = await res.json();
      if (json.ok && json.data) {
        distribution = json.data.distribution || [];
        oldestFiles = json.data.oldestFiles || [];
      } else {
        // Fallback mock data
        generateMockData();
      }
    } catch (err) {
      error = err instanceof Error ? err.message : 'Unknown error';
      generateMockData();
    } finally {
      loading = false;
      isInitialLoad = false;
    }
  }

  function generateMockData() {
    distribution = [
      { risk: 'low', count: 45 },
      { risk: 'medium', count: 28 },
      { risk: 'high', count: 15 },
      { risk: 'critical', count: 8 },
    ];

    const now = Date.now();
    const dayMs = 86400000;
    oldestFiles = [
      {
        path: '/home/eco-user/projects/M.A.I.S/.claude/agents/mais_cto.md',
        age: 180,
        lastModified: new Date(now - 180 * dayMs).toISOString(),
      },
      {
        path: '/home/eco-user/projects/M.A.I.S/.claude/skills/mais-token-audit.md',
        age: 145,
        lastModified: new Date(now - 145 * dayMs).toISOString(),
      },
      {
        path: '/home/eco-user/projects/M.A.I.S/.claude/core/brandBook/MAIS-brandbook.md',
        age: 120,
        lastModified: new Date(now - 120 * dayMs).toISOString(),
      },
      {
        path: '/home/eco-user/projects/M.A.I.S/.claude/Memory/frameworkMemory.json',
        age: 90,
        lastModified: new Date(now - 90 * dayMs).toISOString(),
      },
      {
        path: '/home/eco-user/projects/M.A.I.S/.claude/CLAUDE.md',
        age: 75,
        lastModified: new Date(now - 75 * dayMs).toISOString(),
      },
    ];
  }

  const POLL_INTERVAL_MS = 90_000; // graceful degradation fallback
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  onMount(() => {
    fetchData();
    pollTimer = setInterval(() => { void fetchData(); }, POLL_INTERVAL_MS);
  });

  onDestroy(() => {
    if (pollTimer !== null) clearInterval(pollTimer);
  });
</script>

<section class="card file-age-card" aria-labelledby="fa-title">
  <header class="card-header">
    <h3 id="fa-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="12" y1="18" x2="12" y2="12"/>
        <line x1="9" y1="15" x2="15" y2="15"/>
      </svg>
      File Age Distribution
    </h3>
    <div class="total-badge">
      {distribution.reduce((sum, d) => sum + d.count, 0)} files
    </div>
  </header>

  <div class="card-body">
    {#if loading}
      <div class="sk-wrap" role="status" aria-label="Loading...">
        <div class="sk-section-label sk-block" style="height:11px;width:80px"></div>
        {#each [1,2,3,4] as _}
          <div class="sk-bar-row">
            <div class="sk-block" style="height:11px;width:70px"></div>
            <div class="sk-block" style="height:20px;flex:1"></div>
            <div class="sk-block" style="height:11px;width:24px"></div>
          </div>
        {/each}
        <div class="sk-section-label sk-block" style="height:11px;width:100px;margin-top:var(--mais-space-3)"></div>
        {#each [1,2,3,4,5] as _}
          <div class="sk-file-row">
            <div class="sk-block" style="height:10px;flex:1"></div>
            <div class="sk-block" style="height:10px;width:28px"></div>
          </div>
        {/each}
      </div>
    {:else if error && distribution.length === 0}
      <p class="state-msg state-err">{error}</p>
    {:else}
      <div transition:fade={{ duration: 150 }}>
      <!-- Distribution Bar Chart -->
      <div class="distribution-section" aria-label="File age distribution by risk level">
        <h4 class="section-title">By Risk Level</h4>
        <div class="bar-chart" role="list">
          {#each distribution as item}
            <div class="bar-row" role="listitem">
              <span class="bar-label">{RISK_LABELS[item.risk]}</span>
              <div class="bar-track">
                <div
                  class="bar-fill"
                  style="width: {barWidth(item.count)}px; background-color: {RISK_COLORS[item.risk]};"
                  aria-valuenow={item.count}
                  aria-valuemin={0}
                  aria-valuemax={maxCount}
                ></div>
              </div>
              <span class="bar-value">{item.count}</span>
            </div>
          {/each}
        </div>
      </div>

      <!-- Oldest Files List -->
      <div class="oldest-section" aria-label="Oldest files">
        <h4 class="section-title">Top 5 Oldest Files</h4>
        <ol class="file-list">
          {#each oldestFiles.slice(0, 5) as file}
            <li class="file-item">
              <div class="file-info">
                <span class="file-path" title={file.path}>{formatFilePath(file.path)}</span>
                <span class="file-age">{formatAge(file.age)}</span>
              </div>
            </li>
          {/each}
        </ol>
      </div>

      <!-- Risk Summary -->
      <div class="risk-summary">
        <div class="risk-indicator critical">
          <span class="risk-dot"></span>
          <span class="risk-text">{distribution.find(d => d.risk === 'critical')?.count || 0} Critical</span>
        </div>
        <div class="risk-indicator high">
          <span class="risk-dot"></span>
          <span class="risk-text">{distribution.find(d => d.risk === 'high')?.count || 0} High Risk</span>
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
  .total-badge {
    font-size: 10px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 100px;
    letter-spacing: 0.03em;
    background: rgba(135, 206, 235, 0.15);
    color: var(--mais-sky);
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
  .sk-wrap { display: flex; flex-direction: column; gap: var(--mais-space-2); padding: var(--mais-space-1) 0; }
  .sk-section-label { display: block; }
  .sk-bar-row { display: grid; grid-template-columns: 70px 1fr 40px; align-items: center; gap: var(--mais-space-2); }
  .sk-file-row { display: flex; justify-content: space-between; align-items: center; gap: var(--mais-space-2); padding: var(--mais-space-1) 0; border-bottom: 1px solid var(--db-border-sub); }

  .distribution-section,
  .oldest-section {
    margin-bottom: var(--mais-space-4);
  }
  .section-title {
    font-size: 11px;
    font-weight: 600;
    color: var(--db-text-dim);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin: 0 0 var(--mais-space-2);
  }

  /* Bar Chart */
  .bar-chart {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
  }
  .bar-row {
    display: grid;
    grid-template-columns: 70px 1fr 40px;
    align-items: center;
    gap: var(--mais-space-2);
  }
  .bar-label {
    font-size: 10px;
    font-weight: 600;
    color: var(--db-text);
    text-align: right;
  }
  .bar-track {
    width: 100%;
    height: 20px;
    background: var(--db-bg-elevated);
    border-radius: 4px;
    overflow: hidden;
    position: relative;
  }
  .bar-fill {
    height: 100%;
    border-radius: 4px;
    transition: width 0.3s ease;
    min-width: 2px;
  }
  .bar-value {
    font-size: 11px;
    font-weight: 600;
    color: var(--db-text);
    text-align: left;
    font-family: 'DM Sans', sans-serif;
  }

  /* File List */
  .file-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-1);
  }
  .file-item {
    display: flex;
    align-items: center;
    padding: var(--mais-space-1) 0;
    border-bottom: 1px solid var(--db-border-sub);
  }
  .file-item:last-child {
    border-bottom: none;
  }
  .file-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    gap: var(--mais-space-2);
  }
  .file-path {
    font-size: 10px;
    color: var(--db-text-dim);
    font-family: 'Courier New', monospace;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }
  .file-age {
    font-size: 10px;
    font-weight: 600;
    color: var(--db-text);
    font-family: 'DM Sans', sans-serif;
    flex-shrink: 0;
  }

  /* Risk Summary */
  .risk-summary {
    display: flex;
    gap: var(--mais-space-3);
    padding-top: var(--mais-space-2);
    border-top: 1px solid var(--db-border-sub);
  }
  .risk-indicator {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 10px;
    font-weight: 600;
  }
  .risk-indicator.critical {
    color: #FF6B6B;
  }
  .risk-indicator.high {
    color: #FF8C00;
  }
  .risk-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .risk-indicator.critical .risk-dot {
    background: #FF6B6B;
  }
  .risk-indicator.high .risk-dot {
    background: #FF8C00;
  }
</style>
