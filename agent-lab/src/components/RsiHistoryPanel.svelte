<script lang="ts">
  import type { RsiHistoryEntry } from '../types/eval';

  interface Props {
    entries: RsiHistoryEntry[];
  }

  let { entries = [] }: Props = $props();

  let recent = $derived(
    [...entries].reverse().slice(0, 20)
  );

  function statusColor(status: string): string {
    if (status === 'IMPROVED') return 'var(--crt-green-bright)';
    if (status === 'STABLE') return 'var(--crt-warning)';
    if (status === 'REVERT') return 'var(--crt-error)';
    return 'var(--crt-text-dim)';
  }
</script>

<div class="panel history-panel" data-testid="rsi-history-panel">
  <div class="panel-header">RSI HISTORY ({entries.length} entries)</div>
  <div class="history-scroll">
    {#each recent as entry}
      <div class="history-item" data-testid="history-item">
        <span class="agent">{entry.agent.replace('mais_', '')}</span>
        <span class="status" style="color: {statusColor(entry.status)}">{entry.status}</span>
        <span class="delta">{entry.delta > 0 ? '+' : ''}{entry.delta}</span>
        <span class="utility">u={entry.utility.toFixed(2)}</span>
      </div>
    {/each}
    {#if entries.length === 0}
      <div class="empty">No RSI history yet. Run a cycle to generate data.</div>
    {/if}
  </div>
</div>

<style>
  .history-scroll { overflow-y: auto; max-height: 300px; }
  .history-item { display: flex; gap: var(--space-sm); padding: var(--space-xs) 0; font-size: var(--font-size-sm); border-bottom: 1px solid rgba(255,255,255,0.03); }
  .agent { color: var(--crt-text); min-width: 100px; }
  .status { min-width: 70px; font-weight: bold; }
  .delta { min-width: 40px; color: var(--crt-text-dim); }
  .utility { color: var(--crt-text-dim); }
  .empty { color: var(--crt-text-dim); font-size: var(--font-size-sm); padding: var(--space-md); }
</style>
