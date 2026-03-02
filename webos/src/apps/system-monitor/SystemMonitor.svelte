<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { WMState } from '../../wm/types';
  import type { EventBus } from '../../ipc/types';
  import CpuRing from './CpuRing.svelte';
  import MemoryBars from './MemoryBars.svelte';
  import ProcessList from './ProcessList.svelte';
  import { SystemMetricsGenerator, type ProcessMetric } from './SystemMetrics';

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
  let isMiniMode = $state(false);
  let refreshInterval: ReturnType<typeof setInterval> | null = null;

  const metricsGenerator = new SystemMetricsGenerator();

  function updateMetrics() {
    // Update CPU with random walk
    cpuMetric = metricsGenerator.getCpuMetrics();

    // Update memory based on window count
    const windowCount = wmState?.windows.size ?? 0;
    metricsGenerator.setWindowCount(windowCount);
    memoryMetrics = metricsGenerator.getMemoryMetrics();

    // Get virtual processes from WM windows + system processes
    const windows = wmState ? Array.from(wmState.windows.values()).map((w) => ({ id: w.id, title: w.title })) : [];
    processes = metricsGenerator.getProcessMetrics(windows);
  }

  function handleKillProcess(pid: string) {
    // Find corresponding window ID from processes
    if (!wmState) return;

    const windowIndex = parseInt(pid) - 100;
    const windows = Array.from(wmState.windows.values());

    if (windowIndex >= 0 && windowIndex < windows.length) {
      const windowToClose = windows[windowIndex];
      // Emit close event via bus if available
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
  });

  onDestroy(() => {
    if (refreshInterval) {
      clearInterval(refreshInterval);
    }
  });
</script>

<div class="system-monitor" class:mini-mode={isMiniMode}>
  <div class="monitor-header">
    <h2>System Monitor</h2>
    <button class="mini-toggle" onclick={toggleMiniMode} title={isMiniMode ? 'Expand' : 'Collapse'}>
      {isMiniMode ? '□' : '◊'}
    </button>
  </div>

  <div class="monitor-content">
    <div class="gauges-section">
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
    </div>

    {#if !isMiniMode}
      <div class="processes-section">
        <ProcessList {processes} onKillProcess={handleKillProcess} />
      </div>
    {/if}
  </div>
</div>

<style>
  .system-monitor {
    display: flex;
    flex-direction: column;
    height: 100%;
    background-color: var(--os-surface-base);
    color: var(--os-text-primary);
    padding: var(--os-space-4);
    gap: var(--os-space-4);
    font-family: var(--os-font-sans);
  }

  .monitor-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--os-border-subtle);
    padding-bottom: var(--os-space-3);
  }

  .monitor-header h2 {
    margin: 0;
    font-size: var(--os-text-lg);
    font-weight: var(--os-weight-bold);
  }

  .mini-toggle {
    width: 32px;
    height: 32px;
    border: 1px solid var(--os-border-subtle);
    background-color: var(--os-surface-raised);
    color: var(--os-text-primary);
    border-radius: 4px;
    cursor: pointer;
    font-size: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }

  .mini-toggle:hover {
    background-color: var(--os-surface-hover);
    border-color: var(--os-border-default);
  }

  .monitor-content {
    display: flex;
    flex-direction: column;
    gap: var(--os-space-4);
    flex: 1;
    min-height: 0;
  }

  .gauges-section {
    display: flex;
    gap: var(--os-space-4);
    align-items: flex-start;
    background-color: var(--os-surface-raised);
    border: 1px solid var(--os-border-subtle);
    border-radius: 8px;
    padding: var(--os-space-4);
  }

  .gauge-container {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .memory-section {
    flex: 1;
    display: flex;
    flex-direction: column;
  }

  .processes-section {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .system-monitor.mini-mode {
    padding: var(--os-space-3);
  }

  .system-monitor.mini-mode .monitor-header {
    padding-bottom: var(--os-space-2);
    margin-bottom: 0;
  }

  .system-monitor.mini-mode .monitor-header h2 {
    font-size: var(--os-text-md);
  }

  .system-monitor.mini-mode .gauges-section {
    padding: var(--os-space-3);
    gap: var(--os-space-3);
  }
</style>
