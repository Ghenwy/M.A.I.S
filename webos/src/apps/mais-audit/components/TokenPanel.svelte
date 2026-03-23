<script lang="ts">
  /**
   * TokenPanel - Token health audit panel
   *
   * Consumes existing /api/token/* endpoints:
   * - GET /api/token/audit-status
   * - GET /api/token/file-ages
   * - GET /api/token/usage-trends
   * - POST /api/token/snapshot
   *
   * TODO(P3): Refactor to use TokenAdapter instead of direct endpoint calls.
   * This component bypasses the hexagonal adapter layer (AP-FRONT-HEX-001).
   */
  import type { EventBus } from '../../../ipc/types';
  import type { AuditRunState, AuditOrchestrator } from '../domain/audit-model';
  import { onMount } from 'svelte';
  import { fetchWithCsrf } from '../../../services/CsrfService';

  interface Props {
    bus: EventBus;
    runState: AuditRunState;
    orchestrator: AuditOrchestrator | null;
  }
  const { bus: _bus, runState: _runState, orchestrator: _orchestrator }: Props = $props();

  // Token data from API
  let fileAges = $state<Record<string, { count: number; risk: string }>>({});
  let usageTrends = $state<Array<{ date: string; tokens: number }>>([]);
  let schedulerStatus = $state<{
    enabled: boolean;
    mode: string;
    nextRun: string | null;
    lastRun: string | null;
  } | null>(null);

  let loading = $state(true);
  let error = $state<string | null>(null);

  // Load token data on mount
  onMount(async () => {
    await loadTokenData();
  });

  async function loadTokenData() {
    loading = true;
    error = null;

    try {
      const [agesRes, trendsRes, statusRes] = await Promise.all([
        fetchWithCsrf('/api/token/file-ages'),
        fetchWithCsrf('/api/token/usage-trends?period=30d'),
        fetchWithCsrf('/api/token/audit-status')
      ]);

      if (agesRes.ok) {
        const data = await agesRes.json();
        fileAges = data.data?.categories ?? {};
      }

      if (trendsRes.ok) {
        const data = await trendsRes.json();
        usageTrends = data.data?.data ?? [];
      }

      if (statusRes.ok) {
        const data = await statusRes.json();
        schedulerStatus = {
          enabled: data.data?.scheduler_enabled ?? false,
          mode: data.data?.mode ?? 'unknown',
          nextRun: data.data?.next_run,
          lastRun: data.data?.last_run
        };
      }
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to load token data';
    } finally {
      loading = false;
    }
  }

  async function triggerSnapshot() {
    try {
      const res = await fetchWithCsrf('/api/token/snapshot', { method: 'POST' });
      if (res.ok) {
        await loadTokenData();
      }
    } catch (err) {
      console.error('Snapshot failed:', err);
    }
  }

  // Calculate totals
  const totalFiles = $derived(Object.values(fileAges).reduce((sum, cat) => sum + cat.count, 0));
  const totalTokens = $derived(usageTrends.reduce((sum, t) => sum + t.tokens, 0));
</script>

<div class="token-panel">
  {#if loading}
    <div class="loading-state">Loading token data...</div>
  {:else if error}
    <div class="error-state">
      <p>{error}</p>
      <button onclick={loadTokenData}>Retry</button>
    </div>
  {:else}
    <!-- Scheduler Status -->
    <section class="section">
      <h3>Scheduler Status</h3>
      <div class="status-grid">
        <div class="status-item">
          <span class="label">Mode</span>
          <span class="value">{schedulerStatus?.mode ?? 'unknown'}</span>
        </div>
        <div class="status-item">
          <span class="label">Enabled</span>
          <span class="value" class:enabled={schedulerStatus?.enabled} class:disabled={!schedulerStatus?.enabled}>
            {schedulerStatus?.enabled ? 'Yes' : 'No'}
          </span>
        </div>
        <div class="status-item">
          <span class="label">Last Run</span>
          <span class="value">{schedulerStatus?.lastRun ?? 'Never'}</span>
        </div>
        <div class="status-item">
          <span class="label">Next Run</span>
          <span class="value">{schedulerStatus?.nextRun ?? 'Not scheduled'}</span>
        </div>
      </div>
    </section>

    <!-- File Age Distribution -->
    <section class="section">
      <h3>File Age Distribution</h3>
      <div class="file-ages-grid">
        {#each Object.entries(fileAges) as [category, data]}
          <div class="age-card" class:risk-high={data.risk === 'high'} class:risk-critical={data.risk === 'critical'}>
            <span class="age-category">{category}</span>
            <span class="age-count">{data.count}</span>
            <span class="age-risk">{data.risk}</span>
          </div>
        {/each}
      </div>
      <div class="summary-row">
        <span>Total Files: <strong>{totalFiles}</strong></span>
      </div>
    </section>

    <!-- Usage Trends -->
    <section class="section">
      <h3>Usage Trends (30d)</h3>
      {#if usageTrends.length > 0}
        <div class="trends-chart">
          {#each usageTrends.slice(-10) as trend}
            <div class="trend-bar" style="--height: {Math.min(100, trend.tokens / 1000)}%">
              <span class="trend-value">{Math.round(trend.tokens / 1000)}k</span>
            </div>
          {/each}
        </div>
        <div class="summary-row">
          <span>Total Tokens: <strong>{totalTokens.toLocaleString()}</strong></span>
        </div>
      {:else}
        <p class="empty-hint">No usage trend data available</p>
      {/if}
    </section>

    <!-- Actions -->
    <section class="section actions">
      <button class="btn-primary" onclick={triggerSnapshot}>
        Create Snapshot
      </button>
      <button class="btn-secondary" onclick={loadTokenData}>
        Refresh
      </button>
    </section>
  {/if}
</div>

<style>
  .token-panel {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .loading-state, .error-state {
    padding: 32px;
    text-align: center;
    color: var(--mais-text-dim);
  }

  .error-state {
    color: var(--mais-error);
  }

  .section {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--mais-border);
    border-radius: 8px;
    padding: 16px;
  }

  .section h3 {
    font-size: 0.875rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--mais-text-dim);
    margin: 0 0 12px 0;
  }

  .status-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .status-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .status-item .label {
    font-size: 0.75rem;
    color: var(--mais-text-mute);
    text-transform: uppercase;
  }

  .status-item .value {
    font-weight: 600;
  }

  .status-item .value.enabled {
    color: var(--mais-success);
  }

  .status-item .value.disabled {
    color: var(--mais-text-mute);
  }

  .file-ages-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 12px;
  }

  .age-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 12px;
    background: var(--mais-bg);
    border-radius: 6px;
    border: 1px solid var(--mais-border);
  }

  .age-card.risk-high {
    border-left: 3px solid var(--mais-warning);
  }

  .age-card.risk-critical {
    border-left: 3px solid var(--mais-error);
  }

  .age-category {
    font-size: 0.75rem;
    color: var(--mais-text-dim);
    text-transform: capitalize;
  }

  .age-count {
    font-size: 1.25rem;
    font-weight: 700;
  }

  .age-risk {
    font-size: 0.625rem;
    text-transform: uppercase;
    padding: 2px 6px;
    border-radius: 4px;
    background: var(--mais-border);
    color: var(--mais-text-dim);
  }

  .trends-chart {
    display: flex;
    align-items: flex-end;
    gap: 4px;
    height: 100px;
    padding: 8px 0;
  }

  .trend-bar {
    flex: 1;
    background: var(--mais-accent);
    border-radius: 4px 4px 0 0;
    height: calc(var(--height, 50) * 1%);
    min-height: 8px;
    display: flex;
    align-items: flex-start;
    justify-content: center;
  }

  .trend-value {
    font-size: 0.625rem;
    color: white;
    padding-top: 4px;
  }

  .summary-row {
    margin-top: 12px;
    font-size: 0.875rem;
    color: var(--mais-text-dim);
  }

  .empty-hint {
    color: var(--mais-text-mute);
    font-size: 0.875rem;
  }

  .actions {
    display: flex;
    gap: 12px;
  }

  .btn-primary, .btn-secondary {
    padding: 8px 16px;
    border-radius: 6px;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    border: none;
  }

  .btn-primary {
    background: var(--mais-accent);
    color: white;
  }

  .btn-secondary {
    background: var(--mais-border);
    color: var(--mais-text);
  }
</style>
