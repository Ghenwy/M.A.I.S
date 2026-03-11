<script lang="ts">
  import type { IterStatus } from '../types/eval';

  interface Props {
    iterations: IterStatus[];
    mode?: 'eval' | 'rsi' | 'diagnose' | 'benchmark' | 'pipeline';
  }

  let { iterations = [], mode = 'rsi' }: Props = $props();

  const LABELS: Record<string, string[]> = {
    eval: ['Static Analysis', 'Contract Compliance', 'Content Quality', 'Benchmark'],
    rsi: ['OBSERVE', 'REFLECT', 'JUDGE', 'WRITE', 'VERIFY', 'LEARN'],
    diagnose: ['OBSERVE', 'REFLECT', 'JUDGE'],
    pipeline: ['ANALYZE', 'DIAGNOSE', 'RSI', 'RE-EVAL', 'GATE'],
  };

  function getLabel(m: string, idx: number): string {
    return (LABELS[m] ?? LABELS.rsi)[idx] ?? `ITER-${idx + 1}`;
  }

  function statusColor(status: string): string {
    if (status === 'done') return 'var(--crt-green-bright)';
    if (status === 'running') return 'var(--crt-warning)';
    if (status === 'error') return 'var(--crt-error)';
    return 'var(--crt-text-dim)';
  }
</script>

<div class="panel iter-bar mode-{mode}" data-testid="iter-status-bar">
  <div class="panel-header">
    ITERATION STATUS
    {#if iterations.some(i => i.status === 'running')}
      <span class="header-pulse">● ACTIVE</span>
    {/if}
  </div>
  <div class="iter-grid">
    {#each iterations as iter}
      <div
        class="iter-item iter-item--{iter.status}"
        data-testid="iter-item-{iter.iteration}"
      >
        <span class="iter-num">{getLabel(mode, iter.iteration - 1)}</span>
        <span class="iter-badge">
          {#if iter.status === 'running'}
            <span class="spinner">▊</span> RUNNING
          {:else if iter.status === 'done'}
            ✓ DONE
          {:else if iter.status === 'error'}
            ✗ ERROR
          {:else}
            —
          {/if}
        </span>
        {#if iter.status === 'running'}
          <div class="progress-bar">
            <div class="progress-indeterminate"></div>
          </div>
        {:else if iter.status === 'done'}
          <div class="progress-bar">
            <div class="progress-fill" style="width:100%"></div>
          </div>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .iter-grid { display: flex; gap: var(--space-sm); flex-wrap: wrap; }

  .iter-item {
    padding: var(--space-xs) var(--space-sm);
    border: 1px solid var(--crt-border);
    border-radius: var(--radius-sm);
    min-width: 84px;
    text-align: center;
    transition: border-color 0.2s, background 0.2s;
  }

  .iter-item--running {
    border-color: var(--crt-warning);
    background: rgba(255, 200, 0, 0.06);
    animation: pulse-border 1.4s ease-in-out infinite;
  }
  .iter-item--done {
    border-color: var(--crt-green-bright);
  }
  .iter-item--error {
    border-color: var(--crt-error, #ff4444);
  }

  .iter-num  { font-size: var(--font-size-sm); color: var(--crt-text-dim); display: block; margin-bottom: 2px; }
  .iter-badge { font-size: var(--font-size-sm); font-weight: bold; display: flex; align-items: center; justify-content: center; gap: 3px; }

  .iter-item--running  .iter-badge { color: var(--crt-warning); }
  .iter-item--done     .iter-badge { color: var(--crt-green-bright); }
  .iter-item--error    .iter-badge { color: var(--crt-error, #ff4444); }
  .iter-item--pending  .iter-badge { color: var(--crt-text-dim); }

  /* Blinking block cursor for running */
  .spinner { animation: blink 0.8s step-end infinite; }

  /* Header active indicator */
  .header-pulse {
    font-size: 10px;
    color: var(--crt-warning);
    margin-left: 8px;
    animation: blink 1s step-end infinite;
    font-weight: normal;
  }

  .progress-bar { height: 3px; background: var(--crt-bg); margin-top: 4px; border-radius: 2px; overflow: hidden; }
  .progress-fill { height: 100%; background: var(--crt-green-bright); border-radius: 2px; }

  /* Indeterminate bar for running state */
  .progress-indeterminate {
    height: 100%;
    width: 40%;
    background: var(--crt-warning);
    border-radius: 2px;
    animation: slide 1.2s ease-in-out infinite;
  }

  @keyframes pulse-border {
    0%, 100% { box-shadow: 0 0 0 0 rgba(255,200,0,0); }
    50%       { box-shadow: 0 0 6px 1px rgba(255,200,0,0.3); }
  }
  @keyframes blink {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0; }
  }
  @keyframes slide {
    0%   { transform: translateX(-100%); }
    100% { transform: translateX(350%); }
  }
</style>
