<script lang="ts">
  interface Props {
    staleThreshold: number;
    archiving: boolean;
    archiveResult: string | null;
    onThresholdChange: (v: number) => void;
    onArchive: () => void;
  }
  const { staleThreshold, archiving, archiveResult, onThresholdChange, onArchive }: Props = $props();
</script>

<div class="stale-controls">
  {#if archiveResult}
    <span class="archive-result">{archiveResult}</span>
  {/if}
  <select id="stale-threshold" name="stale-threshold" class="threshold-select" bind:value={staleThreshold} onchange={(e) => onThresholdChange(parseInt(e.currentTarget.value))} aria-label="Stale threshold">
    <option value={30}>30d</option>
    <option value={60}>60d</option>
    <option value={90}>90d</option>
    <option value={180}>180d</option>
  </select>
  <button class="archive-btn" onclick={onArchive} disabled={archiving}>
    {archiving ? 'Archiving...' : 'Archive Stale'}
  </button>
</div>

<style>
  .stale-controls {
    display: flex;
    gap: var(--mais-space-1);
    align-items: center;
    margin-left: auto;
  }
  .archive-result {
    font-size: 10px;
    font-weight: 600;
    color: var(--mais-green);
    white-space: nowrap;
  }
  .threshold-select {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--db-border-sub);
    border-radius: var(--mais-radius-sm);
    color: var(--db-text-mute);
    font-size: 10px;
    padding: 3px 6px;
    cursor: pointer;
    font-family: 'DM Sans', sans-serif;
  }
  .threshold-select:focus { outline: none; border-color: var(--os-warning); }
  .threshold-select:focus-visible { border-color: var(--os-warning); box-shadow: 0 0 0 2px var(--os-warning-subtle); }
  .archive-btn {
    background: var(--os-warning-subtle);
    border: 1px solid var(--os-warning-subtle);
    color: var(--os-warning);
    font-size: 10px;
    font-weight: 600;
    padding: 3px 8px;
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;
    font-family: 'DM Sans', sans-serif;
  }
  .archive-btn:hover:not(:disabled) {
    background: var(--os-warning-subtle);
    border-color: var(--os-warning);
    color: var(--os-warning);
    filter: brightness(1.1);
  }
  .archive-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
