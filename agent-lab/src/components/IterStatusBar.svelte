<script lang="ts">
  import type { IterStatus } from '../types/eval';

  interface Props {
    iterations: IterStatus[];
  }

  let { iterations = [] }: Props = $props();

  function statusColor(status: string): string {
    if (status === 'done') return 'var(--crt-green-bright)';
    if (status === 'running') return 'var(--crt-warning)';
    if (status === 'error') return 'var(--crt-error)';
    return 'var(--crt-text-dim)';
  }
</script>

<div class="panel iter-bar" data-testid="iter-status-bar">
  <div class="panel-header">ITERATION STATUS</div>
  <div class="iter-grid">
    {#each iterations as iter}
      <div class="iter-item" data-testid="iter-item-{iter.iteration}" style="border-color: {statusColor(iter.status)}">
        <span class="iter-num">ITER-{iter.iteration}</span>
        <span class="iter-status" style="color: {statusColor(iter.status)}">{iter.status.toUpperCase()}</span>
        {#if iter.progress > 0}
          <div class="progress-bar">
            <div class="progress-fill" style="width: {iter.progress}%"></div>
          </div>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .iter-grid { display: flex; gap: var(--space-sm); flex-wrap: wrap; }
  .iter-item { padding: var(--space-xs) var(--space-sm); border: 1px solid var(--crt-border); border-radius: var(--radius-sm); min-width: 80px; text-align: center; }
  .iter-num { font-size: var(--font-size-sm); color: var(--crt-text-dim); display: block; }
  .iter-status { font-size: var(--font-size-sm); font-weight: bold; }
  .progress-bar { height: 3px; background: var(--crt-bg); margin-top: var(--space-xs); border-radius: 2px; }
  .progress-fill { height: 100%; background: var(--crt-green-bright); border-radius: 2px; transition: width 0.3s; }
</style>
