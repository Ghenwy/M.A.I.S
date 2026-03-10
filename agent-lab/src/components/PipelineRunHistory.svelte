<script lang="ts">
  import type { PipelineRunEntry } from '../types/eval';

  interface Props {
    entries: PipelineRunEntry[];
    agent: string;
  }

  let { entries = [], agent = '' }: Props = $props();

  let agentRuns = $derived(
    entries
      .filter(e => e.agent === agent)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
  );

  function fmt(ts: string): string {
    const d = new Date(ts);
    return d.toLocaleString('es-ES', {
      month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }

  function deltaLabel(n: number): string {
    if (n > 0) return `+${n}`;
    if (n < 0) return `${n}`;
    return '±0';
  }

  function deltaColor(n: number): string {
    if (n > 0) return 'var(--crt-green-bright, #00ff88)';
    if (n < 0) return 'var(--crt-error, #ff4444)';
    return 'var(--crt-text-dim)';
  }

  function statusColor(s: string): string {
    return s === 'IMPROVED' ? 'var(--crt-green-bright, #00ff88)' : 'var(--crt-text-dim)';
  }

  // Simple bar width: 0-100 mapped to 2-100% of container
  function barWidth(score: number): string {
    return `${Math.max(2, Math.min(100, score))}%`;
  }
</script>

<div class="panel run-history-panel" data-testid="pipeline-run-history">
  <div class="panel-header">
    PIPELINE RUNS
    {#if agentRuns.length > 0}
      <span class="count-pill">{agentRuns.length} run{agentRuns.length === 1 ? '' : 's'}</span>
    {/if}
  </div>

  {#if !agent}
    <div class="empty">Select an agent to see its pipeline run history.</div>
  {:else if agentRuns.length === 0}
    <div class="empty">No pipeline runs for {agent.replace('mais_', '')} yet.</div>
  {:else}
    <div class="runs-list">
      {#each agentRuns as run, i}
        <div class="run-row" class:improved={run.status === 'IMPROVED'}>
          <div class="run-meta">
            <span class="run-num">#{i + 1}</span>
            <span class="run-ts">{fmt(run.timestamp)}</span>
            <span class="run-status" style="color:{statusColor(run.status)}">{run.status}</span>
            <span class="run-loops">×{run.loop}L</span>
          </div>
          <div class="score-row">
            <div class="score-col">
              <span class="score-label">BEFORE</span>
              <div class="bar-wrap">
                <div class="bar before-bar" style="width:{barWidth(run.baselineScore)}"></div>
              </div>
              <span class="score-val">{run.baselineScore}</span>
            </div>
            <span class="arrow">→</span>
            <div class="score-col">
              <span class="score-label">AFTER</span>
              <div class="bar-wrap">
                <div class="bar after-bar" style="width:{barWidth(run.finalScore)}"></div>
              </div>
              <span class="score-val">{run.finalScore}</span>
            </div>
            <span class="delta-val" style="color:{deltaColor(run.delta)}">{deltaLabel(run.delta)}</span>
          </div>
        </div>
      {/each}
    </div>

    <!-- Score trend mini-chart -->
    {#if agentRuns.length > 1}
      <div class="trend-section">
        <div class="trend-label">SCORE TREND</div>
        <div class="trend-chart">
          {#each agentRuns as run, i}
            <div class="trend-col">
              <div class="trend-bar-wrap">
                <div
                  class="trend-bar"
                  style="height:{barWidth(run.finalScore)};background:{run.delta > 0 ? 'var(--crt-green-bright,#00ff88)' : run.delta < 0 ? 'var(--crt-error,#ff4444)' : 'var(--crt-text-dim)'}"
                  title="Run #{i+1}: {run.baselineScore}→{run.finalScore} ({deltaLabel(run.delta)})"
                ></div>
              </div>
              <span class="trend-tick">{i + 1}</span>
            </div>
          {/each}
        </div>
      </div>
    {/if}
  {/if}
</div>

<style>
  .panel-header {
    font-size: var(--font-size-sm, 11px);
    font-weight: bold;
    letter-spacing: 1px;
    color: var(--crt-text);
    padding-bottom: 6px;
    border-bottom: 1px solid rgba(255,255,255,0.06);
    margin-bottom: 6px;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .count-pill {
    font-size: 10px;
    color: var(--crt-text-dim);
    font-weight: normal;
  }

  .empty {
    color: var(--crt-text-dim);
    font-size: var(--font-size-sm, 11px);
    padding: 8px 0;
    text-align: center;
  }

  .runs-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    max-height: 240px;
    overflow-y: auto;
  }

  .run-row {
    background: rgba(255,255,255,0.03);
    border: 1px solid rgba(255,255,255,0.05);
    border-radius: 3px;
    padding: 6px 8px;
  }

  .run-row.improved {
    border-left: 2px solid var(--crt-green-bright, #00ff88);
  }

  .run-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 5px;
  }

  .run-num {
    font-size: 10px;
    color: var(--crt-text-dim);
    min-width: 16px;
    font-family: monospace;
  }

  .run-ts {
    font-size: 10px;
    color: var(--crt-text-dim);
    flex: 1;
    font-family: monospace;
  }

  .run-status {
    font-size: 10px;
    font-weight: bold;
    font-family: monospace;
  }

  .run-loops {
    font-size: 10px;
    color: var(--crt-text-dim);
  }

  .score-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .score-col {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .score-label {
    font-size: 9px;
    color: var(--crt-text-dim);
    letter-spacing: 0.5px;
  }

  .bar-wrap {
    width: 100%;
    height: 4px;
    background: rgba(255,255,255,0.06);
    border-radius: 2px;
    overflow: hidden;
  }

  .bar {
    height: 100%;
    border-radius: 2px;
    transition: width 0.3s ease;
  }

  .before-bar { background: var(--crt-warning, #ffaa00); }
  .after-bar  { background: var(--crt-green-bright, #00ff88); }

  .score-val {
    font-size: var(--font-size-sm, 11px);
    font-weight: bold;
    font-family: monospace;
    color: var(--crt-text);
  }

  .arrow {
    font-size: 12px;
    color: var(--crt-text-dim);
    flex-shrink: 0;
  }

  .delta-val {
    font-size: var(--font-size-sm, 11px);
    font-weight: bold;
    font-family: monospace;
    min-width: 32px;
    text-align: right;
  }

  /* Trend mini-chart */
  .trend-section {
    margin-top: 8px;
    padding-top: 6px;
    border-top: 1px solid rgba(255,255,255,0.04);
  }

  .trend-label {
    font-size: 9px;
    color: var(--crt-text-dim);
    letter-spacing: 1px;
    margin-bottom: 4px;
  }

  .trend-chart {
    display: flex;
    align-items: flex-end;
    gap: 3px;
    height: 40px;
  }

  .trend-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    flex: 1;
  }

  .trend-bar-wrap {
    flex: 1;
    width: 100%;
    display: flex;
    align-items: flex-end;
  }

  .trend-bar {
    width: 100%;
    min-height: 2px;
    border-radius: 1px 1px 0 0;
    transition: height 0.3s ease;
  }

  .trend-tick {
    font-size: 8px;
    color: var(--crt-text-dim);
  }
</style>
