<script lang="ts">
  import type { AgentTaskScore } from '../types/eval';

  interface Props {
    taskScore: AgentTaskScore | null;
  }

  let { taskScore = null }: Props = $props();

  function gradeClass(grade: string | null): string {
    if (grade === null) return '';
    const map: Record<string, string> = {
      'S+': 'grade-s-plus', S: 'grade-s', A: 'grade-a',
      B: 'grade-b', C: 'grade-c', D: 'grade-d', CR: 'grade-cr'
    };
    return map[grade] || '';
  }

  function barWidth(value: number | null): string {
    if (value === null) return '0%';
    return `${Math.min(100, Math.max(0, value))}%`;
  }

  function scoreText(value: number | null): string {
    return value === null ? 'n/a' : String(value);
  }

  function costText(value: number | null | undefined): string | null {
    if (value === null || value === undefined) return null;
    const amount = value.toFixed(4);
    return `USD ${amount}`;
  }

  function samplesText(scores: number[] | undefined, spread: number | null | undefined): string | null {
    if (!scores || scores.length < 2) return null;
    const list = scores.join(', ');
    return `samples: ${list} (spread ${spread ?? 0})`;
  }
</script>

<div class="panel task-pane" data-testid="task-evidence">
  <div class="panel-header">TASK EVIDENCE</div>
  {#if taskScore}
    <div class="task-header">
      <span class="mode-badge" class:real={taskScore.mode === 'REAL'} class:doc-only={taskScore.mode === 'DOC_ONLY'}>
        {taskScore.mode}
      </span>
      <span class="grade {gradeClass(taskScore.grade)}">{taskScore.grade ?? 'n/a'}</span>
    </div>
    {#if taskScore.harness_error}
      <div class="harness-error" role="status" data-testid="task-harness-error">Task not run: {taskScore.harness_error}</div>
    {/if}

    <div class="scores">
      <div class="score-row">
        <span class="score-label">Task Score</span>
        <div class="score-bar">
          <div class="score-fill" style="width: {barWidth(taskScore.task_score)}; background: var(--crt-warning)"></div>
        </div>
        <span class="score-value">{scoreText(taskScore.task_score)}</span>
      </div>
      <div class="score-row">
        <span class="score-label">Doc Score</span>
        <div class="score-bar">
          <div class="score-fill" style="width: {barWidth(taskScore.doc_score)}; background: var(--crt-text-dim)"></div>
        </div>
        <span class="score-value">{scoreText(taskScore.doc_score)}</span>
      </div>
      <div class="score-row">
        <span class="score-label">Combined</span>
        <div class="score-bar">
          <div class="score-fill" style="width: {barWidth(taskScore.combined)}; background: var(--crt-green-bright)"></div>
        </div>
        <span class="score-value crt-glow">{scoreText(taskScore.combined)}</span>
      </div>
    </div>

    <div class="evidence-section">
      <div class="evidence-header">PATTERNS HIT</div>
      <div class="pattern-list">
        {#each taskScore.task_evidence.patterns_hit as pattern}
          <div class="pattern-item success">{pattern}</div>
        {/each}
        {#if taskScore.task_evidence.patterns_hit.length === 0}
          <span class="empty-list">No patterns matched</span>
        {/if}
      </div>

      <div class="evidence-header">PATTERNS MISSED</div>
      <div class="pattern-list">
        {#each taskScore.task_evidence.patterns_missed as pattern}
          <div class="pattern-item missed">{pattern}</div>
        {/each}
        {#if taskScore.task_evidence.patterns_missed.length === 0}
          <span class="empty-list">No patterns missed</span>
        {/if}
      </div>

      <div class="evidence-header">ANTI-PATTERNS</div>
      <div class="pattern-list">
        {#each taskScore.task_evidence.anti_found as anti}
          <div class="pattern-item error">{anti}</div>
        {/each}
        {#if taskScore.task_evidence.anti_found.length === 0}
          <span class="empty-list">No anti-patterns found</span>
        {/if}
      </div>
    </div>

    <div class="evidence-footer">
      <span class="elapsed">{taskScore.task_evidence.elapsed_ms}ms</span>
      {#if costText(taskScore.cost_usd) !== null}
        <span class="elapsed" data-testid="task-cost">{costText(taskScore.cost_usd)}</span>
      {/if}
      {#if samplesText(taskScore.sample_scores, taskScore.task_score_spread) !== null}
        <span class="elapsed" data-testid="task-samples">{samplesText(taskScore.sample_scores, taskScore.task_score_spread)}</span>
      {/if}
    </div>
  {:else}
    <div class="empty" data-testid="task-evidence-empty">Run REAL BENCH to view task evidence</div>
  {/if}
</div>

<style>
  .task-header { display: flex; align-items: center; gap: var(--space-md); margin-bottom: var(--space-md); }
  .mode-badge { font-size: var(--font-size-sm); padding: var(--space-xs) var(--space-sm); border-radius: var(--radius-sm); font-weight: bold; }
  .mode-badge.real { background: rgba(50, 205, 50, 0.2); color: var(--crt-success); }
  .harness-error { color: var(--crt-warning); font-size: var(--font-size-sm); margin-bottom: var(--space-sm); }
  .mode-badge.doc-only { background: rgba(128, 128, 128, 0.2); color: var(--crt-text-dim); }
  .grade { font-weight: bold; font-size: var(--font-size-lg); }

  .scores { display: flex; flex-direction: column; gap: var(--space-sm); margin-bottom: var(--space-md); }
  .score-row { display: flex; align-items: center; gap: var(--space-sm); }
  .score-label { min-width: 110px; font-size: var(--font-size-sm); color: var(--crt-text-dim); }
  .score-bar { flex: 1; height: 8px; background: var(--crt-bg); border-radius: 4px; overflow: hidden; }
  .score-fill { height: 100%; border-radius: 4px; transition: width 0.3s; }
  .score-value { min-width: 30px; text-align: right; font-size: var(--font-size-sm); }

  .evidence-section { margin-bottom: var(--space-md); }
  .evidence-header { font-size: var(--font-size-sm); color: var(--crt-text-dim); margin-top: var(--space-sm); margin-bottom: var(--space-xs); font-weight: bold; letter-spacing: 1px; }
  .pattern-list { display: flex; flex-direction: column; gap: var(--space-xs); }
  .pattern-item { font-size: var(--font-size-sm); padding: var(--space-xs) var(--space-sm); border-radius: var(--radius-sm); }
  .pattern-item.success { color: var(--crt-success); }
  .pattern-item.missed { color: var(--crt-text-dim); }
  .pattern-item.error { color: var(--crt-error); }
  .empty-list { color: var(--crt-text-dim); font-size: var(--font-size-sm); }

  .evidence-footer { display: flex; justify-content: flex-end; margin-top: var(--space-md); padding-top: var(--space-sm); border-top: 1px solid var(--crt-border); }
  .elapsed { color: var(--crt-text-dim); font-size: var(--font-size-sm); }

  .empty { color: var(--crt-text-dim); font-size: var(--font-size-sm); padding: var(--space-md); }
</style>
