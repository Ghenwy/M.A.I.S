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
  @import './pipeline-panel.css';
</style>
