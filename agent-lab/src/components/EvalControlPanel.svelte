<script lang="ts">
  interface Props {
    running: boolean;
    selectedAgent?: string;
    onRunPipeline?: () => void;
    onRunEval?: () => void;
    onRunRsi?: () => void;
    onDiagnoseOnly?: () => void;
    onRunBenchmark?: () => void;
  }

  let { running = false, selectedAgent = '', onRunPipeline, onRunEval, onRunRsi, onDiagnoseOnly, onRunBenchmark }: Props = $props();

  let canPipeline = $derived(!!selectedAgent && !running);
</script>

<div class="control-panel" data-testid="control-panel">
  <div class="pipeline-section">
    <button
      class="btn-pipeline"
      data-testid="btn-pipeline"
      disabled={!canPipeline}
      title={!selectedAgent ? 'Select an agent first' : running ? 'Pipeline is running...' : 'Run full pipeline for selected agent'}
      onclick={() => onRunPipeline?.()}
    >
      {running ? 'RUNNING...' : 'PIPELINE'}
    </button>
    {#if !selectedAgent}
      <span class="hint">Select an agent first</span>
    {/if}
  </div>

  <details class="advanced-section" data-testid="advanced-section">
    <summary class="advanced-toggle" data-testid="advanced-toggle">advanced</summary>
    <div class="advanced-grid">
      <button class="btn btn-primary" data-testid="btn-run-eval" disabled={running} onclick={() => onRunEval?.()}>
        RUN EVAL
      </button>
      <button class="btn btn-secondary" data-testid="btn-rsi-cycle" disabled={running} onclick={() => onRunRsi?.()}>
        RSI CYCLE
      </button>
      <button class="btn btn-tertiary" data-testid="btn-diagnose" disabled={running} onclick={() => onDiagnoseOnly?.()}>
        DIAGNOSE
      </button>
      <button class="btn btn-warning" data-testid="btn-benchmark" disabled={running} onclick={() => onRunBenchmark?.()}>
        REAL BENCH
      </button>
    </div>
  </details>
</div>

<style>
  .control-panel {
    display: flex;
    align-items: center;
    gap: var(--space-md);
    flex-wrap: wrap;
  }

  .pipeline-section {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
  }

  .btn-pipeline {
    font-family: var(--font-mono);
    font-size: var(--font-size-md, 14px);
    font-weight: bold;
    padding: var(--space-sm) var(--space-lg, 24px);
    border: 2px solid var(--crt-success);
    border-radius: var(--radius-sm);
    background: rgba(0, 255, 100, 0.08);
    color: var(--crt-success);
    cursor: pointer;
    transition: background 0.15s, box-shadow 0.15s;
    letter-spacing: 1px;
    white-space: nowrap;
  }

  .btn-pipeline:hover:not(:disabled) {
    background: rgba(0, 255, 100, 0.18);
    box-shadow: 0 0 8px rgba(0, 255, 100, 0.25);
  }

  .btn-pipeline:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .hint {
    font-size: var(--font-size-sm);
    color: var(--crt-text-dim);
    white-space: nowrap;
  }

  .advanced-section {
    margin-left: auto;
  }

  .advanced-toggle {
    font-family: var(--font-mono);
    font-size: var(--font-size-sm);
    color: var(--crt-text-dim);
    cursor: pointer;
    list-style: none;
    padding: var(--space-xs) var(--space-sm);
    border: 1px solid var(--crt-border);
    border-radius: var(--radius-sm);
    user-select: none;
  }

  .advanced-toggle:hover { color: var(--crt-text); }

  .advanced-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-xs);
    margin-top: var(--space-xs);
    padding: var(--space-xs);
    border: 1px solid var(--crt-border);
    border-radius: var(--radius-sm);
    background: var(--crt-bg);
  }

  .btn {
    font-family: var(--font-mono);
    font-size: var(--font-size-sm);
    padding: var(--space-xs) var(--space-sm);
    border: 1px solid;
    border-radius: var(--radius-sm);
    cursor: pointer;
    background: transparent;
    transition: background 0.15s;
    white-space: nowrap;
  }

  .btn:disabled { opacity: 0.4; cursor: not-allowed; }

  .btn-primary  { color: var(--crt-green-bright); border-color: var(--crt-green-bright); }
  .btn-primary:hover:not(:disabled) { background: rgba(0, 255, 65, 0.1); }

  .btn-secondary { color: var(--crt-info); border-color: var(--crt-info); }
  .btn-secondary:hover:not(:disabled) { background: rgba(0, 204, 255, 0.1); }

  .btn-tertiary { color: var(--crt-warning); border-color: var(--crt-warning); }
  .btn-tertiary:hover:not(:disabled) { background: rgba(255, 204, 0, 0.1); }

  .btn-warning  { color: var(--crt-warning); border-color: var(--crt-warning); }
  .btn-warning:hover:not(:disabled) { background: rgba(255, 204, 0, 0.1); }
</style>
