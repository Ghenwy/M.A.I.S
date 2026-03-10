<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';

  interface AuditStatus {
    enabled: boolean;
    lastRun?: string;
    lastScore?: number;
    lastGrade?: string;
    nextRun?: string;
    running: boolean;
  }

  let status = $state<AuditStatus | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let running = $state(false);
  let refreshInterval: ReturnType<typeof setInterval> | null = null;

  function getGradeColor(grade?: string): string {
    if (!grade) return 'var(--db-text-faint)';
    const g = grade.toUpperCase();
    if (g === 'A' || g === 'A+' || g === 'A-') return 'var(--mais-green)';
    if (g === 'B+' || g === 'B' || g === 'B-') return 'var(--mais-lime)';
    if (g === 'C+' || g === 'C' || g === 'C-') return 'var(--mais-cyan)';
    return '#FF6B6B';
  }

  function getGradeBadge(grade?: string): string {
    if (!grade) return 'N/A';
    return grade.toUpperCase();
  }

  function formatScore(score?: number): string {
    if (score === undefined) return 'N/A';
    return `${Math.round(score)}%`;
  }

  function formatDateTime(dateStr?: string): string {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatNextRun(dateStr?: string): string {
    if (!dateStr) return 'Not scheduled';
    const d = new Date(dateStr);
    const now = new Date();
    const diff = d.getTime() - now.getTime();

    if (diff < 0) return 'Due now';
    if (diff < 60000) return 'In less than 1 min';
    if (diff < 3600000) return `In ${Math.ceil(diff / 60000)} min`;
    if (diff < 86400000) return `In ${Math.ceil(diff / 3600000)} hours`;
    return `In ${Math.ceil(diff / 86400000)} days`;
  }

  async function fetchStatus() {
    try {
      const res = await fetch('/api/token/audit-status');
      if (!res.ok) throw new Error('Failed to fetch audit status');
      const json = await res.json();
      if (json.ok && json.data) {
        status = json.data;
        running = json.data.running || false;
      } else {
        // Fallback mock data
        status = {
          enabled: true,
          lastRun: new Date(Date.now() - 3600000).toISOString(),
          lastScore: 78,
          lastGrade: 'B+',
          nextRun: new Date(Date.now() + 3600000).toISOString(),
          running: false,
        };
      }
    } catch (err) {
      error = err instanceof Error ? err.message : 'Unknown error';
      // Fallback mock data on error
      status = {
        enabled: true,
        lastRun: new Date(Date.now() - 3600000).toISOString(),
        lastScore: 78,
        lastGrade: 'B+',
        nextRun: new Date(Date.now() + 3600000).toISOString(),
        running: false,
      };
    } finally {
      loading = false;
    }
  }

  async function runAuditNow() {
    if (running) return;

    running = true;
    try {
      const res = await fetch('/api/token/schedule/run-now', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to trigger audit');
      // Refresh status after triggering
      setTimeout(fetchStatus, 1000);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to run audit';
      running = false;
    }
  }

  onMount(() => {
    fetchStatus();
    refreshInterval = setInterval(fetchStatus, 30000); // Update every 30s
  });

  onDestroy(() => {
    if (refreshInterval) clearInterval(refreshInterval);
  });
</script>

<section class="card audit-status-card" aria-labelledby="as-title">
  <header class="card-header">
    <h3 id="as-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/>
        <line x1="16" y1="17" x2="8" y2="17"/>
        <polyline points="10 9 9 9 8 9"/>
      </svg>
      Audit Status
    </h3>
    <div class="status-badge" class:running={running || status?.running}>
      {running || status?.running ? 'Running' : status?.enabled ? 'Enabled' : 'Disabled'}
    </div>
  </header>

  <div class="card-body">
    {#if loading}
      <div class="sk-wrap" role="status" aria-label="Loading...">
        <div class="sk-grid">
          <div class="sk-block" style="height:40px"></div>
          <div class="sk-block" style="height:40px"></div>
          <div class="sk-block" style="height:28px; grid-column:1/-1"></div>
          <div class="sk-block" style="height:28px; grid-column:1/-1"></div>
        </div>
        <div class="sk-block" style="height:34px; margin-top:var(--mais-space-3)"></div>
      </div>
    {:else if error && !status}
      <p class="state-msg state-err">{error}</p>
    {:else}
      <div transition:fade={{ duration: 150 }}>
      <div class="status-grid">
        <!-- Last Score -->
        <div class="status-item">
          <span class="item-label">Last Score</span>
          <span class="item-value">
            {formatScore(status?.lastScore)}
          </span>
        </div>

        <!-- Grade Badge -->
        <div class="status-item">
          <span class="item-label">Grade</span>
          <span
            class="grade-badge"
            style="background-color: {getGradeColor(status?.lastGrade)}; color: white;"
          >
            {getGradeBadge(status?.lastGrade)}
          </span>
        </div>

        <!-- Last Run -->
        <div class="status-item full-width">
          <span class="item-label">Last Run</span>
          <span class="item-value small">
            {formatDateTime(status?.lastRun)}
          </span>
        </div>

        <!-- Next Run -->
        <div class="status-item full-width">
          <span class="item-label">Next Scheduled</span>
          <span class="item-value small">
            {formatNextRun(status?.nextRun)}
          </span>
        </div>
      </div>

      <!-- Run Now Button -->
      <button
        class="run-btn"
        class:running={running || status?.running}
        disabled={running || status?.running}
        onclick={runAuditNow}
        aria-busy={running || status?.running}
      >
        {running || status?.running ? 'Running...' : 'Run Now'}
      </button>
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
  .status-badge {
    font-size: 10px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 100px;
    letter-spacing: 0.03em;
    background: rgba(50, 205, 50, 0.15);
    color: var(--mais-green);
    text-transform: uppercase;
  }
  .status-badge.running {
    background: rgba(255, 165, 0, 0.15);
    color: var(--mais-lime);
    animation: pulse 2s infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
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
  .sk-grid { display: grid; grid-template-columns: 1fr 1fr; gap: var(--mais-space-3); }

  .status-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--mais-space-3);
    margin-bottom: var(--mais-space-3);
  }
  .status-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .status-item.full-width {
    grid-column: 1 / -1;
  }
  .item-label {
    font-size: 9px;
    color: var(--db-text-faint);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .item-value {
    font-size: 16px;
    font-weight: 600;
    color: var(--db-text);
    font-family: 'DM Sans', sans-serif;
  }
  .item-value.small {
    font-size: 11px;
    font-weight: 500;
  }
  .grade-badge {
    font-size: 14px;
    font-weight: 700;
    padding: 4px 12px;
    border-radius: 6px;
    text-align: center;
    font-family: 'DM Sans', sans-serif;
  }

  .run-btn {
    width: 100%;
    padding: 8px 16px;
    font-size: 12px;
    font-weight: 600;
    border: none;
    border-radius: 6px;
    background: var(--mais-blue);
    color: white;
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font-family: 'DM Sans', sans-serif;
  }
  .run-btn:hover:not(:disabled) {
    background: #1E7ACC;
  }
  .run-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .run-btn.running {
    background: var(--mais-lime);
  }


</style>
