<script lang="ts">
  import { onMount } from 'svelte';
  import {
    PIPELINE_TEMPLATES,
    executePipelineStep,
    type PipelineTemplate,
    type StepResult,
    type StepStatus,
  } from '../domain/pipeline/PipelineEngine';

  const MAX_OUTPUT_LINES = 50;

  let selectedTemplate = $state<PipelineTemplate | null>(null);
  let stepResults = $state<Record<string, StepResult>>({});
  let isRunning = $state(false);
  let outputLines = $state<string[]>([]);
  let outputEl = $state<HTMLElement | null>(null);

  let abortController: AbortController | null = null;

  function selectTemplate(template: PipelineTemplate): void {
    if (isRunning) return;
    selectedTemplate = template;
    stepResults = {};

    outputLines = [];
  }

  function getStepStatus(stepId: string): StepStatus {
    return stepResults[stepId]?.status ?? 'pending';
  }

  function appendOutput(lines: string): void {
    const incoming = lines.split('\n').filter((l) => l.length > 0);
    outputLines = [...outputLines, ...incoming].slice(-MAX_OUTPUT_LINES);
    // scroll to bottom after DOM update
    setTimeout(() => {
      if (outputEl) {
        outputEl.scrollTop = outputEl.scrollHeight;
      }
    }, 0);
  }

  async function runPipeline(): Promise<void> {
    if (!selectedTemplate || isRunning) return;

    abortController = new AbortController();
    isRunning = true;
    stepResults = {};
    outputLines = [];

    const steps = selectedTemplate.steps;

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      // Mark as running
      stepResults = {
        ...stepResults,
        [step.id]: { stepId: step.id, status: 'running', output: '', duration: 0 },
      };

      const result = await executePipelineStep(step, abortController.signal);
      stepResults = { ...stepResults, [step.id]: result };

      if (result.output) {
        appendOutput(result.output);
      }

      if (result.status === 'cancelled') {
        // Mark remaining steps as cancelled
        for (let j = i + 1; j < steps.length; j++) {
          stepResults = {
            ...stepResults,
            [steps[j].id]: { stepId: steps[j].id, status: 'cancelled', output: '', duration: 0 },
          };
        }
        break;
      }

      if (result.status === 'failed') {
        break;
      }
    }

    isRunning = false;

    abortController = null;
  }

  function cancelPipeline(): void {
    abortController?.abort();
  }

  onMount(() => {
    return () => {
      abortController?.abort();
    };
  });
</script>

<div class="pipeline-panel" aria-label="Pipeline builder">
  <!-- Template picker -->
  <div class="pipeline-templates" aria-label="Pipeline templates">
    {#each PIPELINE_TEMPLATES as template (template.id)}
      <button
        class="pipeline-template-card"
        class:pipeline-template-card--selected={selectedTemplate?.id === template.id}
        onclick={() => selectTemplate(template)}
        aria-pressed={selectedTemplate?.id === template.id}
        disabled={isRunning}
      >
        <span class="pipeline-template-name">{template.name}</span>
        <span class="pipeline-template-desc">{template.description}</span>
      </button>
    {/each}
  </div>

  {#if selectedTemplate}
    <!-- Step list -->
    <ol class="pipeline-step-list" aria-label="Pipeline steps">
      {#each selectedTemplate.steps as step, idx (step.id)}
        {@const status = getStepStatus(step.id)}
        <li class="pipeline-step" aria-label="{step.name}: {status}">
          <span
            class="step-status step-status--{status}"
            aria-label="Status: {status}"
            role="img"
          >
            {#if status === 'running'}
              <span class="step-spinner" aria-hidden="true"></span>
            {:else if status === 'done'}
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                <path d="M2 6l3 3 5-5" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            {:else if status === 'failed'}
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" />
              </svg>
            {:else if status === 'cancelled'}
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round" opacity="0.4" />
              </svg>
            {:else}
              <span class="step-dot" aria-hidden="true"></span>
            {/if}
          </span>
          <span class="step-label">{idx + 1}. {step.name}</span>
          <code class="step-command">{step.command}</code>
        </li>
      {/each}
    </ol>

    <!-- Action buttons -->
    <div class="pipeline-actions">
      {#if isRunning}
        <button
          class="pipeline-cancel-btn"
          onclick={cancelPipeline}
          aria-label="Cancel pipeline"
        >
          Cancel
        </button>
      {:else}
        <button
          class="pipeline-run-btn"
          onclick={runPipeline}
          aria-label="Run {selectedTemplate.name} pipeline"
        >
          Run Pipeline
        </button>
      {/if}
    </div>

    <!-- Output console -->
    {#if outputLines.length > 0}
      <div class="pipeline-output-wrapper">
        <div
          class="pipeline-output"
          bind:this={outputEl}
          role="log"
          aria-label="Pipeline output"
          aria-live="polite"
        >
          {#each outputLines as line, i (i)}
            <div class="pipeline-output-line">{line}</div>
          {/each}
        </div>
      </div>
    {/if}
  {/if}
</div>

<style>
  .pipeline-panel {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.75rem;
    height: 100%;
    overflow-y: auto;
  }

  .pipeline-templates {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .pipeline-template-card {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    padding: 0.6rem 0.75rem;
    border: 1px solid var(--ms-border, rgba(78, 89, 108, 0.13));
    border-radius: 6px;
    background: var(--ms-surface, rgba(255, 255, 255, 0.94));
    cursor: pointer;
    text-align: left;
    transition: border-color 0.15s, background 0.15s;
  }

  .pipeline-template-card:hover:not(:disabled) {
    border-color: var(--ms-accent-warm, #f26522);
  }

  .pipeline-template-card--selected {
    border-color: var(--ms-accent-warm, #f26522);
    background: var(--ms-accent-warm-soft, rgba(242, 101, 34, 0.12));
  }

  .pipeline-template-card:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .pipeline-template-name {
    font-weight: 600;
    font-size: 0.8rem;
    color: var(--ms-text, #2a2931);
  }

  .pipeline-template-desc {
    font-size: 0.72rem;
    color: var(--ms-text-meta, #8c8896);
  }

  .pipeline-step-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  .pipeline-step {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.78rem;
    color: var(--ms-text, #2a2931);
  }

  .step-status {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    border-radius: 50%;
  }

  .step-status--pending {
    color: var(--ms-text-meta, #8c8896);
    border: 1.5px solid currentColor;
  }

  .step-status--running {
    color: var(--ms-info-muted, #65748a);
  }

  .step-status--done {
    color: var(--ms-success, #16924f);
    border: 1.5px solid currentColor;
  }

  .step-status--failed {
    color: var(--ms-danger, #d93636);
    border: 1.5px solid currentColor;
  }

  .step-status--cancelled {
    color: var(--ms-text-meta, #8c8896);
    border: 1.5px solid currentColor;
  }

  .step-dot {
    display: block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .step-spinner {
    display: block;
    width: 10px;
    height: 10px;
    border: 1.5px solid currentColor;
    border-top-color: transparent;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
  }

  .step-label {
    flex: 1;
    font-weight: 500;
  }

  .step-command {
    font-size: 0.68rem;
    font-family: monospace;
    color: var(--ms-text-meta, #8c8896);
    background: var(--ms-code-bg, #eef3f8);
    padding: 0.1rem 0.3rem;
    border-radius: 3px;
    max-width: 130px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pipeline-actions {
    display: flex;
    gap: 0.5rem;
  }

  .pipeline-run-btn,
  .pipeline-cancel-btn {
    padding: 0.4rem 0.9rem;
    border-radius: 5px;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    border: none;
    transition: background 0.15s;
  }

  .pipeline-run-btn {
    background: var(--ms-accent-warm, #f26522);
    color: #fff;
  }

  .pipeline-run-btn:hover {
    background: var(--ms-accent-warm-deep, #c95114);
  }

  .pipeline-cancel-btn {
    background: var(--ms-danger, #d93636);
    color: #fff;
  }

  .pipeline-cancel-btn:hover {
    background: var(--ms-danger, #d93636);
  }

  .pipeline-output-wrapper {
    flex: 1;
    min-height: 80px;
    max-height: 180px;
  }

  .pipeline-output {
    height: 100%;
    overflow-y: auto;
    background: var(--ms-code-bg, #eef3f8);
    color: var(--ms-code-text, #221f27);
    font-family: monospace;
    font-size: 0.7rem;
    padding: 0.5rem;
    border-radius: 5px;
  }

  .pipeline-output-line {
    white-space: pre-wrap;
    word-break: break-all;
    line-height: 1.5;
  }
</style>
