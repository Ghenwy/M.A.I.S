<script lang="ts">
  interface Props {
    running: boolean;
    onRunEval?: () => void;
    onRunRsi?: () => void;
    onDiagnoseOnly?: () => void;
    onRunBenchmark?: () => void;
    onRunPipeline?: () => void;
  }

  let { running = false, onRunEval, onRunRsi, onDiagnoseOnly, onRunBenchmark, onRunPipeline }: Props = $props();
</script>

<div class="panel control-panel" data-testid="control-panel">
  <div class="panel-header">CONTROL</div>
  <div class="controls">
    <button class="btn btn-primary" data-testid="btn-run-eval" disabled={running} onclick={() => onRunEval?.()}>
      {running ? 'RUNNING...' : 'RUN EVAL'}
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
    <button class="btn btn-pipeline" data-testid="btn-pipeline" disabled={running} onclick={() => onRunPipeline?.()}>
      PIPELINE
    </button>
  </div>
</div>

<style>
  .controls { display: flex; gap: var(--space-sm); flex-wrap: wrap; }
  .btn { font-family: var(--font-mono); font-size: var(--font-size-sm); padding: var(--space-xs) var(--space-md); border: 1px solid; border-radius: var(--radius-sm); cursor: pointer; background: transparent; transition: all 0.2s; }
  .btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .btn-primary { color: var(--crt-green-bright); border-color: var(--crt-green-bright); }
  .btn-primary:hover:not(:disabled) { background: rgba(0, 255, 65, 0.1); }
  .btn-secondary { color: var(--crt-info); border-color: var(--crt-info); }
  .btn-secondary:hover:not(:disabled) { background: rgba(0, 204, 255, 0.1); }
  .btn-tertiary { color: var(--crt-warning); border-color: var(--crt-warning); }
  .btn-tertiary:hover:not(:disabled) { background: rgba(255, 204, 0, 0.1); }
  .btn-warning { color: var(--crt-warning); border-color: var(--crt-warning); }
  .btn-warning:hover:not(:disabled) { background: rgba(255, 204, 0, 0.1); }
  .btn-pipeline { color: var(--crt-success); border-color: var(--crt-success); }
  .btn-pipeline:hover:not(:disabled) { background: rgba(0, 255, 100, 0.1); }
</style>
