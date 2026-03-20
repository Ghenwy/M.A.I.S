<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { WMState } from '../../wm/types';
  import type { EventBus } from '../../ipc/types';
  import CpuRing from './CpuRing.svelte';
  import MemoryBars from './MemoryBars.svelte';
  import ProcessList from './ProcessList.svelte';
  import { SystemMetricsGenerator, type ProcessMetric, type DiskMetrics } from './SystemMetrics';

  interface Props {
    wmState?: WMState;
    bus?: EventBus;
  }

  const { wmState, bus }: Props = $props();

  let cpuMetric = $state(45);
  let memoryMetrics = $state({
    cpu: 45,
    memoryUsed: 2048,
    memoryCache: 512,
    memoryFree: 5632,
    memoryTotal: 8192,
  });
  let processes: ProcessMetric[] = $state([]);
  let diskMetrics: DiskMetrics = $state({ used: 204800, total: 512000 });
  let isMiniMode = $state(false);
  let refreshInterval: ReturnType<typeof setInterval> | null = null;

  // L1 - Error handling state
  let metricsError: string = $state('');

  // L2 - Stale data detection
  let lastUpdateTime: number = $state(0);
  const STALE_THRESHOLD_MS = 10000;
  let now: number = $state(Date.now());
  let clockInterval: ReturnType<typeof setInterval> | null = null;
  let isStale = $derived(lastUpdateTime > 0 && (now - lastUpdateTime) > STALE_THRESHOLD_MS);

  // L3 - Bus/connection state
  let isDisconnected = $derived(!bus);

  const metricsGenerator = new SystemMetricsGenerator();

  async function updateMetrics() {
    try {
      // Fetch real metrics from server API
      await metricsGenerator.fetchFromServer();

      const windowCount = wmState?.windows.size ?? 0;
      metricsGenerator.setWindowCount(windowCount);

      cpuMetric = metricsGenerator.getCpuMetrics();
      memoryMetrics = metricsGenerator.getMemoryMetrics();
      diskMetrics = metricsGenerator.getDiskMetrics();

      const windows = wmState
        ? Array.from(wmState.windows.values()).map((w) => ({ id: w.id, title: w.title }))
        : [];
      processes = metricsGenerator.getProcessMetrics(windows);

      lastUpdateTime = Date.now();
      metricsError = '';
    } catch (err) {
      metricsError = err instanceof Error ? err.message : 'Unknown metrics error';
    }
  }

  function handleKillProcess(pid: string) {
    if (!wmState) return;

    const windowIndex = parseInt(pid) - 100;
    const windows = Array.from(wmState.windows.values());

    if (windowIndex >= 0 && windowIndex < windows.length) {
      const windowToClose = windows[windowIndex];
      if (bus) {
        bus.emit('window:close', {
          windowId: windowToClose.id,
          appId: windowToClose.appId,
        });
      }
    }
  }

  function toggleMiniMode() {
    isMiniMode = !isMiniMode;
  }

  onMount(() => {
    updateMetrics();
    refreshInterval = setInterval(updateMetrics, 2000);

    // L2 - Update "now" every second to compute staleness
    clockInterval = setInterval(() => {
      now = Date.now();
    }, 1000);
  });

  onDestroy(() => {
    if (refreshInterval) {
      clearInterval(refreshInterval);
    }
    if (clockInterval) {
      clearInterval(clockInterval);
    }
  });
</script>

<div class="system-monitor" class:mini-mode={isMiniMode}>
  <div class="monitor-header">
    <h2>System Monitor</h2>
    <div class="header-badges">
      <!-- L2 - Stale data badge -->
      {#if isStale}
        <span class="badge badge-warn" title="Metrics have not updated recently">Stale data</span>
      {/if}
      <!-- L3 - Disconnected badge -->
      {#if isDisconnected}
        <span class="badge badge-error" title="Event bus not connected">Disconnected</span>
      {/if}
    </div>
    <button class="mini-toggle" onclick={toggleMiniMode} title={isMiniMode ? 'Expand' : 'Collapse'}>
      {isMiniMode ? '[]' : '<>'}
    </button>
  </div>

  <div class="monitor-content">
    <div class="gauges-section">
      <!-- L1 - Error overlay in gauges section -->
      {#if metricsError}
        <div class="metrics-error" role="alert">
          <span class="error-label">Metrics error:</span>
          <span class="error-text">{metricsError}</span>
        </div>
      {:else}
        <div class="gauge-container">
          <CpuRing cpu={cpuMetric} />
        </div>

        <div class="memory-section">
          <MemoryBars
            used={memoryMetrics.memoryUsed}
            cache={memoryMetrics.memoryCache}
            free={memoryMetrics.memoryFree}
            total={memoryMetrics.memoryTotal}
          />
        </div>
      {/if}
    </div>

    <div class="disk-section">
      <h3>Disk</h3>
      <div class="disk-bar-container">
        <div class="disk-bar-fill" style="width: {Math.round(diskMetrics.used / diskMetrics.total * 100)}%; background: {diskMetrics.used / diskMetrics.total > 0.85 ? 'var(--os-error)' : diskMetrics.used / diskMetrics.total > 0.65 ? 'var(--os-warning)' : 'var(--os-success)'}"></div>
      </div>
      <div class="disk-stats">
        <span>{Math.round(diskMetrics.used / 1024)} / {Math.round(diskMetrics.total / 1024)} GB</span>
        <span class="disk-usage-pct">{Math.round(diskMetrics.used / diskMetrics.total * 100)}% used</span>
      </div>
    </div>

    {#if !isMiniMode}
      <div class="processes-section">
        <!-- L3 - Disconnected state in processes area -->
        {#if isDisconnected}
          <div class="disconnected-notice" role="status">
            <span class="disconnected-text">Disconnected</span>
            <span class="disconnected-hint">Process management requires an active event bus</span>
          </div>
        {:else}
          <ProcessList {processes} onKillProcess={handleKillProcess} />
        {/if}
      </div>
    {/if}
  </div>
</div>

<style>
  @import './system-monitor.css';
</style>
