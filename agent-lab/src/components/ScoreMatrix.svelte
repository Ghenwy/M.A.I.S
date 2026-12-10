<script lang="ts">
  import type { AgentScore, AgentHistoryPoint, ImprovementMap, AgentTaskScore } from '../types/eval';
  import SparklineChart from './SparklineChart.svelte';

  interface Props {
    agents: AgentScore[];
    selectedAgent?: string;
    onSelect?: (agent: string) => void;
    trends?: Record<string, AgentHistoryPoint[]>;
    improvements?: Record<string, ImprovementMap>;
    taskScores?: Record<string, AgentTaskScore>;
  }

  let { agents = [], selectedAgent = '', onSelect, trends = {}, improvements = {}, taskScores = {} }: Props = $props();

  function gradeClass(grade: string): string {
    const map: Record<string, string> = {
      'S+': 'grade-s-plus', S: 'grade-s', A: 'grade-a',
      B: 'grade-b', C: 'grade-c', D: 'grade-d', CR: 'grade-cr'
    };
    return map[grade] || '';
  }

  function tierBadgeClass(tier: string): string {
    const t = (tier || '').toLowerCase();
    if (t === 'challenger') return 'tier-c';
    if (t === 'master')     return 'tier-m';
    if (t === 'diamond')    return 'tier-d';
    return 'tier-e';
  }

  function tierShort(tier: string): string {
    const t = (tier || '').toLowerCase();
    if (t === 'challenger') return 'CHL';
    if (t === 'master')     return 'MST';
    if (t === 'diamond')    return 'DIA';
    return 'EMR';
  }

  let sorted = $derived(
    [...agents].sort((a, b) => b.total - a.total)
  );
</script>

<div class="panel score-matrix" data-testid="score-matrix">
  <div class="panel-header" data-testid="score-matrix-header">AGENTS</div>
  <div class="agent-list">
    {#each sorted as agent}
      <div
        class="agent-row"
        class:selected={agent.agent === selectedAgent}
        data-testid="agent-row-{agent.agent}"
        role="button"
        tabindex="0"
        onclick={() => onSelect?.(agent.agent)}
        onkeydown={(e) => e.key === 'Enter' && onSelect?.(agent.agent)}
      >
        <span class="agent-name" data-testid="agent-name-{agent.agent}">{agent.agent.replace('mais_', '')}</span>
        <span class="tier-badge {tierBadgeClass(agent.tier)}" data-testid="agent-tier-{agent.agent}">{tierShort(agent.tier)}</span>
        <span class="score-num" data-testid="agent-total-{agent.agent}">{agent.total}</span>
        <span class="grade-letter {gradeClass(agent.grade)}" data-testid="agent-grade-{agent.agent}">{agent.grade}</span>
        <span class="task-score">
          {#if taskScores[agent.agent]}
            <span style="color: var(--crt-warning)">{taskScores[agent.agent].task_score ?? 'n/a'}</span>
          {:else}
            <span class="dim">--</span>
          {/if}
        </span>
        <span class="trend-col">
          {#if trends[agent.agent] && trends[agent.agent].length >= 2}
            <SparklineChart
              data={trends[agent.agent].map(h => h.total)}
              highlightImprovement={improvements[agent.agent]?.total ?? false}
            />
          {:else}
            <span class="dim">--</span>
          {/if}
        </span>
      </div>
    {/each}
  </div>
</div>

<style>
  .score-matrix { overflow: hidden; display: flex; flex-direction: column; }

  .agent-list {
    overflow-y: auto;
    flex: 1;
  }

  .agent-row {
    display: flex;
    align-items: center;
    gap: var(--space-xs);
    padding: 6px var(--space-sm);
    border-bottom: 1px solid rgba(255,255,255,0.03);
    border-left: 3px solid transparent;
    cursor: pointer;
    transition: background 0.15s, border-left-color 0.15s;
    font-size: var(--font-size-sm);
  }

  .agent-row:hover { background: rgba(0, 255, 65, 0.05); }
  .agent-row.selected {
    background: rgba(0, 255, 65, 0.08);
    border-left-color: var(--crt-success);
  }

  .agent-name {
    flex: 1;
    color: var(--crt-green-bright);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
    font-family: var(--font-mono);
  }

  .tier-badge {
    font-size: 9px;
    font-weight: bold;
    padding: 1px 4px;
    border-radius: 2px;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .tier-c { background: rgba(255,180,0,0.2); color: #ffb400; }
  .tier-m { background: rgba(0,204,255,0.2); color: var(--crt-info); }
  .tier-d { background: rgba(0,255,65,0.15); color: var(--crt-green-bright); }
  .tier-e { background: rgba(255,255,255,0.08); color: var(--crt-text-dim); }

  .score-num {
    font-weight: bold;
    min-width: 28px;
    text-align: right;
    flex-shrink: 0;
  }

  .grade-letter {
    font-weight: bold;
    min-width: 22px;
    text-align: center;
    flex-shrink: 0;
    font-size: var(--font-size-sm);
  }

  .task-score {
    min-width: 26px;
    text-align: right;
    font-size: var(--font-size-sm);
    flex-shrink: 0;
  }

  .trend-col {
    flex-shrink: 0;
    width: 62px;
    display: flex;
    justify-content: flex-end;
  }

  .dim { color: var(--crt-text-dim); font-size: 10px; }

  /* Grade colors */
  :global(.grade-s-plus) { color: #ffd700; }
  :global(.grade-s)      { color: var(--crt-green-bright); }
  :global(.grade-a)      { color: var(--crt-success); }
  :global(.grade-b)      { color: var(--crt-info); }
  :global(.grade-c)      { color: var(--crt-warning); }
  :global(.grade-d)      { color: var(--crt-text-dim); }
  :global(.grade-cr)     { color: var(--crt-error); }
</style>
