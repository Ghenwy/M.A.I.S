<script lang="ts">
  // F-GC-05: Report Generator — generate framework reports
  import type { EventBus } from '../../../ipc/types';

  interface Props { bus: EventBus; }
  const { bus }: Props = $props();

  type ReportType = 'health' | 'release-gate' | 'changelog' | 'memory-audit';
  type GenState = 'idle' | 'generating' | 'done' | 'error';

  let reportType = $state<ReportType>('health');
  let genState = $state<GenState>('idle');
  let outputPath = $state<string>('');
  let errorMsg = $state<string>('');

  const REPORT_CONFIGS: Record<ReportType, { label: string; cmd: string; output: string }> = {
    'health': {
      label: 'Framework Health',
      cmd: 'node .claude/core/scripts/hardening/framework-health.js --check all --output json',
      output: '.claude/Framework/reports/hardening/latest/framework_health_report.json',
    },
    'release-gate': {
      label: 'Release Gate',
      cmd: 'node .claude/core/scripts/hardening/release-gate.js --profile production --output json',
      output: '.claude/Framework/reports/hardening/latest/release_gate_report.json',
    },
    'changelog': {
      label: 'Changelog',
      cmd: 'node .claude/core/scripts/changelog/generate.js',
      output: '.claude/Framework/reports/changelog/activity-report.md',
    },
    'memory-audit': {
      label: 'Memory Audit',
      cmd: 'node .claude/core/scripts/shared/preflight-protocol.js',
      output: '.claude/Framework/temp/memory-audit.json',
    },
  };

  const selected = $derived(REPORT_CONFIGS[reportType]);
  let copiedCmd = $state(false);

  function copyCommand(): void {
    navigator.clipboard.writeText(selected.cmd).then(() => {
      copiedCmd = true;
      setTimeout(() => { copiedCmd = false; }, 1500);
    }).catch(() => { /* unavailable */ });
  }

  function openTerminal(): void {
    bus.emit('app:launch', { appId: 'terminal' });
  }

  function selectType(t: ReportType): void { reportType = t; genState = 'idle'; }
</script>

<section class="card report-card" aria-labelledby="rpt-title">
  <header class="card-header">
    <h3 id="rpt-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
      </svg>
      Report Generator
      <span class="badge badge-sky">F-GC-05</span>
    </h3>
  </header>

  <div class="card-body">
    <!-- Report type selector -->
    <fieldset class="type-group" aria-label="Select report type">
      <legend class="type-legend">Report type</legend>
      <div class="type-options" role="radiogroup">
        {#each Object.entries(REPORT_CONFIGS) as [key, cfg]}
          <label class="type-option" class:selected={reportType === key}>
            <input
              type="radio"
              name="report-type"
              value={key}
              checked={reportType === key}
              onchange={() => selectType(key as ReportType)}
              class="sr-only"
            />
            {cfg.label}
          </label>
        {/each}
      </div>
    </fieldset>

    <!-- Command preview -->
    <div class="cmd-preview">
      <p class="cmd-label">Command to run:</p>
      <div class="cmd-row">
        <code class="cmd-text">{selected.cmd}</code>
        <button class="icon-btn" onclick={copyCommand} aria-label="Copy command">
          {#if copiedCmd}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
          {:else}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
          {/if}
        </button>
      </div>
      <p class="output-hint">Output: <code>{selected.output}</code></p>
    </div>

    <!-- Action -->
    <button class="btn-run" onclick={openTerminal} aria-label="Open terminal to run {selected.label} report">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
      </svg>
      Run in Terminal
    </button>

    {#if genState === 'done' && outputPath}
      <p class="done-msg" role="status">Generated: <code>{outputPath}</code></p>
    {:else if genState === 'error'}
      <p class="err-msg" role="alert">{errorMsg}</p>
    {/if}
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
  }
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid var(--db-border-sub);
  }
  .card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--db-text);
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    margin: 0;
  }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-sky { background: rgba(135, 206, 235, 0.12); color: var(--mais-sky); }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
    overflow-y: auto;
    max-height: 340px;
  }

  .type-group { border: none; padding: 0; margin: 0; }
  .type-legend { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin-bottom: var(--mais-space-2); }
  .type-options { display: flex; flex-direction: column; gap: var(--mais-space-1); }
  .type-option {
    font-size: var(--mais-text-xs);
    color: var(--db-text-mute);
    padding: var(--mais-space-2) var(--mais-space-3);
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    border: 1px solid transparent;
    transition: all 0.12s;
  }
  .type-option:hover { background: rgba(255, 255, 255, 0.05); color: var(--db-text); }
  .type-option.selected {
    background: var(--os-success-subtle);
    border-color: var(--os-wash-success);
    color: var(--mais-green);
    font-weight: 600;
  }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; }

  .cmd-preview { display: flex; flex-direction: column; gap: var(--mais-space-1); }
  .cmd-label { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin: 0; }
  .cmd-row {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    background: var(--db-sunken);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
  }
  .cmd-text {
    flex: 1;
    font-family: 'Courier New', monospace;
    font-size: 10px;
    color: var(--db-text-dim);
    white-space: pre-wrap;
    word-break: break-all;
  }
  .output-hint { font-size: 10px; color: var(--db-text-faint); margin: 0; }
  .output-hint code { font-family: 'Courier New', monospace; }
  .icon-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--db-text-mute);
    padding: 2px;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    transition: color 0.12s;
  }
  .icon-btn:hover { color: var(--mais-green); }
  .icon-btn:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .btn-run {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    background: var(--os-success-subtle);
    border: 1px solid var(--os-wash-success);
    color: var(--mais-green);
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    font-weight: 600;
    padding: var(--mais-space-2) var(--mais-space-3);
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    width: fit-content;
    transition: background 0.12s;
  }
  .btn-run:hover { background: var(--os-success-subtle); filter: brightness(1.1); }
  .btn-run:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .done-msg { font-size: var(--mais-text-xs); color: var(--mais-green); margin: 0; }
  .done-msg code { font-family: 'Courier New', monospace; }
  .err-msg { font-size: var(--mais-text-xs); color: var(--os-error); margin: 0; }

  @media (prefers-reduced-motion: reduce) { .type-option, .icon-btn, .btn-run { transition: none; } }
</style>
