<script lang="ts">
  interface Props {
    currentStep: number; // 0=none, 1=ANALYZE, 2=DIAGNOSE, 3=RSI, 4=RE-EVAL, 5=GATE
    stepStatus: 'idle' | 'running' | 'done' | 'failed';
    statusMessage: string;
    elapsedMs: number;
  }

  let { currentStep = 0, stepStatus = 'idle', statusMessage = '', elapsedMs = 0 }: Props = $props();

  const STEPS = ['ANALYZE', 'DIAGNOSE', 'RSI', 'RE-EVAL', 'GATE'];

  function stepState(index: number): 'pending' | 'running' | 'done' | 'failed' {
    const stepNum = index + 1;
    if (currentStep === 0) return 'pending';
    if (stepNum < currentStep) return 'done';
    if (stepNum === currentStep) return stepStatus === 'idle' ? 'pending' : stepStatus;
    return 'pending';
  }

  function elapsedLabel(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    return `${Math.floor(ms / 1000)}s`;
  }
</script>

<div class="pipeline-progress" data-testid="pipeline-progress">
  <div class="steps-row">
    {#each STEPS as step, i}
      {#if i > 0}
        <div class="connector" class:filled={currentStep > i}></div>
      {/if}
      <div class="step step--{stepState(i)}" data-testid="pipeline-step-{i + 1}">
        <div class="step-circle">
          {#if stepState(i) === 'done'}
            <span class="step-icon done">&#10003;</span>
          {:else if stepState(i) === 'failed'}
            <span class="step-icon failed">&#10007;</span>
          {:else if stepState(i) === 'running'}
            <span class="step-icon running pulse">&#9679;</span>
          {:else}
            <span class="step-icon pending">&#9675;</span>
          {/if}
        </div>
        <span class="step-label">{step}</span>
      </div>
    {/each}
  </div>

  {#if currentStep > 0 && statusMessage}
    <div class="status-line">
      <span class="status-msg">{statusMessage}</span>
      {#if stepStatus === 'running' && elapsedMs > 0}
        <span class="elapsed">({elapsedLabel(elapsedMs)} elapsed)</span>
      {/if}
    </div>
  {/if}
</div>

<style>
  .pipeline-progress {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: var(--space-xs) var(--space-md);
    border-bottom: 1px solid var(--crt-border);
  }

  .steps-row {
    display: flex;
    align-items: center;
    gap: 0;
  }

  .step {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 64px;
  }

  .step-circle {
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .step-icon {
    font-size: 14px;
    line-height: 1;
  }

  .step-icon.pending  { color: var(--crt-text-dim); }
  .step-icon.done     { color: var(--crt-success); }
  .step-icon.failed   { color: var(--crt-error); }
  .step-icon.running  { color: var(--crt-warning); }

  .step-label {
    font-size: 9px;
    letter-spacing: 0.5px;
    white-space: nowrap;
  }

  .step--pending  .step-label { color: var(--crt-text-dim); }
  .step--done     .step-label { color: var(--crt-success); }
  .step--failed   .step-label { color: var(--crt-error); }
  .step--running  .step-label { color: var(--crt-warning); }

  .connector {
    flex: 1;
    height: 1px;
    background: var(--crt-border);
    margin-bottom: 12px;
    min-width: 12px;
  }

  .connector.filled {
    background: var(--crt-success);
  }

  .status-line {
    display: flex;
    gap: var(--space-sm);
    align-items: center;
    font-size: var(--font-size-sm);
    padding-left: 2px;
  }

  .status-msg { color: var(--crt-text); }
  .elapsed    { color: var(--crt-text-dim); }

  .pulse {
    animation: pulse-dot 1.0s ease-in-out infinite;
  }

  @keyframes pulse-dot {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.3; }
  }
</style>
