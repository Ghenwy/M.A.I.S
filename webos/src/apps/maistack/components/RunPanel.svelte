<script lang="ts">
  // RunPanel: shows running processes spawned by the AI.
  // Each process displays name, status, scrollable output, and kill/clear controls.

  import type { RunProcess } from '../domain/run/RunLauncher';

  interface Props {
    processes: RunProcess[];
    onKill?: (processId: string) => void;
    onClearCompleted?: () => void;
  }

  const { processes, onKill, onClearCompleted }: Props = $props();

  let selectedProcessId = $state<string | null>(null);

  const selectedProcess = $derived(
    processes.find((p) => p.id === selectedProcessId) ?? processes[0] ?? null,
  );

  const hasCompleted = $derived(
    processes.some((p) => p.status === 'done' || p.status === 'error'),
  );

  function selectProcess(id: string): void {
    selectedProcessId = id;
  }

  function formatDuration(proc: RunProcess): string {
    const end = proc.endedAt ?? Date.now();
    const ms = end - proc.startedAt;
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  }

  function statusLabel(status: RunProcess['status']): string {
    switch (status) {
      case 'pending': return 'Pending';
      case 'running': return 'Running';
      case 'done': return 'Done';
      case 'error': return 'Error';
    }
  }
</script>

<div class="run-panel" role="region" aria-label="Run panel">
  <!-- Header -->
  <div class="run-header">
    <span class="run-header-title">Processes ({processes.length})</span>
    {#if hasCompleted}
      <button
        class="run-btn run-btn--clear"
        onclick={onClearCompleted}
        aria-label="Clear completed processes"
      >Clear done</button>
    {/if}
  </div>

  {#if processes.length === 0}
    <div class="run-empty">No processes running</div>
  {:else}
    <div class="run-layout">
      <!-- Process list -->
      <ul class="run-process-list" role="list" aria-label="Process list">
        {#each processes as proc (proc.id)}
          <li
            class="run-process-item"
            class:run-process-item--selected={proc.id === selectedProcess?.id}
            role="listitem"
          >
            <button
              class="run-process-btn"
              onclick={() => selectProcess(proc.id)}
              aria-label="Select process: {proc.command}"
              aria-current={proc.id === selectedProcess?.id ? 'true' : 'false'}
            >
              <span class="run-status-dot run-status-dot--{proc.status}" aria-hidden="true"></span>
              <span class="run-process-cmd">{proc.command} {proc.args.join(' ')}</span>
              <span class="run-process-meta">{statusLabel(proc.status)} &middot; {formatDuration(proc)}</span>
            </button>
            {#if proc.status === 'running'}
              <button
                class="run-kill-btn"
                onclick={() => onKill?.(proc.id)}
                aria-label="Kill process: {proc.command}"
                title="Kill"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            {/if}
          </li>
        {/each}
      </ul>

      <!-- Output display -->
      {#if selectedProcess}
        <div
          class="run-output"
          role="log"
          aria-label="Process output for {selectedProcess.command}"
          aria-live="polite"
          data-testid="run-output"
        >
          <div class="run-output-header">
            <code class="run-output-cmd">{selectedProcess.command} {selectedProcess.args.join(' ')}</code>
            <span class="run-output-status run-output-status--{selectedProcess.status}">
              {statusLabel(selectedProcess.status)}
              {#if selectedProcess.exitCode !== undefined}
                (exit {selectedProcess.exitCode})
              {/if}
            </span>
          </div>
          <div class="run-output-lines">
            {#if selectedProcess.output.length === 0}
              <div class="run-output-empty">No output yet</div>
            {:else}
              {#each selectedProcess.output as line, i (i)}
                <div class="run-output-line">{line}</div>
              {/each}
            {/if}
          </div>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .run-panel {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: var(--os-surface);
    border-top: 1px solid var(--os-border);
    font-size: 12px;
    font-family: var(--os-font-ui, system-ui, sans-serif);
    overflow: hidden;
  }

  .run-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 5px 10px;
    border-bottom: 1px solid var(--os-border);
    flex-shrink: 0;
  }

  .run-header-title {
    font-size: 11px;
    font-weight: 600;
    color: var(--os-text-secondary, #888);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .run-btn {
    font-size: 10px;
    padding: 2px 8px;
    border-radius: 4px;
    border: 1px solid var(--os-border);
    background: transparent;
    color: var(--os-text-secondary, #888);
    cursor: pointer;
    transition: background 0.1s;
  }

  .run-btn:hover { background: color-mix(in srgb, var(--os-accent) 10%, transparent); color: var(--os-text); }
  .run-btn:focus-visible { outline: 2px solid var(--os-accent); outline-offset: 1px; }

  .run-empty {
    padding: 12px;
    text-align: center;
    color: var(--os-text-secondary, #888);
    font-size: 11px;
  }

  .run-layout {
    display: flex;
    flex: 1;
    overflow: hidden;
    min-height: 0;
  }

  /* Process list */
  .run-process-list {
    list-style: none;
    margin: 0;
    padding: 4px 0;
    width: 180px;
    min-width: 140px;
    max-width: 240px;
    border-right: 1px solid var(--os-border);
    overflow-y: auto;
    flex-shrink: 0;
  }

  .run-process-item {
    display: flex;
    align-items: stretch;
    transition: background 0.1s;
  }

  .run-process-item--selected {
    background: color-mix(in srgb, var(--os-accent) 10%, transparent);
  }

  .run-process-btn {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 5px 8px;
    background: transparent;
    border: none;
    text-align: left;
    cursor: pointer;
    min-width: 0;
  }

  .run-process-btn:focus-visible { outline: 2px solid var(--os-accent); outline-offset: -2px; }

  .run-process-cmd {
    font-family: var(--os-font-mono, monospace);
    font-size: 10px;
    color: var(--os-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .run-process-meta {
    font-size: 10px;
    color: var(--os-text-secondary, #888);
  }

  .run-status-dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .run-status-dot--pending { background: var(--os-text-secondary, #888); }
  .run-status-dot--running {
    background: var(--os-info, #3b82f6);
    animation: ms-pulse 1.2s ease-in-out infinite;
  }
  .run-status-dot--done { background: var(--os-success, #22c55e); }
  .run-status-dot--error { background: var(--os-error, #ef4444); }

  /* pulse removed — uses global ms-pulse from maistack.css */

  .run-kill-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4px;
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--os-error, #ef4444);
    opacity: 0.6;
    transition: opacity 0.1s;
    flex-shrink: 0;
  }

  .run-kill-btn:hover { opacity: 1; }
  .run-kill-btn:focus-visible { outline: 2px solid var(--os-accent); }

  /* Output display */
  .run-output {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-width: 0;
  }

  .run-output-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 10px;
    border-bottom: 1px solid var(--os-border);
    flex-shrink: 0;
    gap: 8px;
  }

  .run-output-cmd {
    font-family: var(--os-font-mono, monospace);
    font-size: 10px;
    color: var(--os-text-secondary, #888);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  .run-output-status {
    font-size: 10px;
    font-weight: 600;
    flex-shrink: 0;
  }

  .run-output-status--pending { color: var(--os-text-secondary, #888); }
  .run-output-status--running { color: var(--os-info, #3b82f6); }
  .run-output-status--done { color: var(--os-success, #22c55e); }
  .run-output-status--error { color: var(--os-error, #ef4444); }

  .run-output-lines {
    flex: 1;
    overflow-y: auto;
    padding: 4px 0;
    font-family: var(--os-font-mono, monospace);
    font-size: 11px;
    line-height: 1.5;
  }

  .run-output-line {
    padding: 0 10px;
    white-space: pre-wrap;
    word-break: break-all;
    color: var(--os-text);
  }

  .run-output-empty {
    padding: 12px;
    text-align: center;
    color: var(--os-text-secondary, #888);
    font-size: 11px;
  }
</style>
