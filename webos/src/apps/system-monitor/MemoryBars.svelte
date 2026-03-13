<script lang="ts">
  interface Props {
    used: number;
    cache: number;
    free: number;
    total: number;
  }

  const { used, cache, free, total }: Props = $props();

  const usedPercent = $derived((used / total) * 100);
  const cachePercent = $derived((cache / total) * 100);
  const freePercent = $derived((free / total) * 100);

  function formatMemory(mb: number): string {
    if (mb >= 1024) {
      return (mb / 1024).toFixed(1) + ' GB';
    }
    return Math.round(mb) + ' MB';
  }
</script>

<div class="memory-container">
  <div class="memory-label-row">
    <span class="memory-title">Memory</span>
    <span class="memory-total">{formatMemory(total)}</span>
  </div>

  <div class="memory-bar-container">
    <div class="memory-bar">
      {#if usedPercent > 0}
        <div class="segment segment-used" style:width={`${usedPercent}%`} title="Used: {formatMemory(used)}"></div>
      {/if}
      {#if cachePercent > 0}
        <div class="segment segment-cache" style:width={`${cachePercent}%`} title="Cache: {formatMemory(cache)}"></div>
      {/if}
      {#if freePercent > 0}
        <div class="segment segment-free" style:width={`${freePercent}%`} title="Free: {formatMemory(free)}"></div>
      {/if}
    </div>
  </div>

  <div class="memory-stats">
    <div class="stat">
      <span class="stat-dot stat-used"></span>
      <span class="stat-label">Used</span>
      <span class="stat-value">{formatMemory(used)}</span>
    </div>
    <div class="stat">
      <span class="stat-dot stat-cache"></span>
      <span class="stat-label">Cache</span>
      <span class="stat-value">{formatMemory(cache)}</span>
    </div>
    <div class="stat">
      <span class="stat-dot stat-free"></span>
      <span class="stat-label">Free</span>
      <span class="stat-value">{formatMemory(free)}</span>
    </div>
  </div>
</div>

<style>
  .memory-container {
    display: flex;
    flex-direction: column;
    gap: var(--os-space-3);
    flex: 1;
  }

  .memory-label-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .memory-title {
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-semibold);
    color: var(--os-text-primary);
  }

  .memory-total {
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    font-weight: var(--os-weight-medium);
  }

  .memory-bar-container {
    width: 100%;
    padding: var(--os-space-2);
    background-color: var(--os-surface-raised);
    border: 1px solid var(--os-border-subtle);
    border-radius: 6px;
  }

  .memory-bar {
    display: flex;
    height: 24px;
    border-radius: 4px;
    overflow: hidden;
    gap: 0;
  }

  .segment {
    transition: width 0.4s ease;
    min-width: 0;
  }

  .segment-used {
    background-color: var(--os-accent);
  }

  .segment-cache {
    background-color: var(--os-info);
  }

  .segment-free {
    background-color: var(--os-border-default);
  }

  .memory-stats {
    display: flex;
    gap: var(--os-space-4);
    justify-content: space-between;
    padding: 0 var(--os-space-2);
  }

  .stat {
    display: flex;
    align-items: center;
    gap: var(--os-space-1);
  }

  .stat-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .stat-used {
    background-color: var(--os-accent);
  }

  .stat-cache {
    background-color: var(--os-info);
  }

  .stat-free {
    background-color: var(--os-border-default);
  }

  .stat-label {
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    min-width: 40px;
  }

  .stat-value {
    font-size: var(--os-text-xs);
    color: var(--os-text-primary);
    font-weight: var(--os-weight-semibold);
    text-align: right;
    min-width: 50px;
  }

  @media (prefers-reduced-motion: reduce) {
    .memory-bar-fill { transition: none; }
  }
</style>
