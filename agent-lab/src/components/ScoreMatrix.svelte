<script lang="ts">
  import type { AgentScore, AgentHistoryPoint, ImprovementMap, AgentTaskScore } from '../types/eval';
  import SparklineChart from './SparklineChart.svelte';

  interface Props {
    agents: AgentScore[];
    selectedAgent?: string;
    onSelect?: (agent: string) => void;
    // UC-10: historical trend data keyed by agent name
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

  function handleClick(agent: string) {
    onSelect?.(agent);
  }

  let sorted = $derived(
    [...agents].sort((a, b) => b.total - a.total)
  );
</script>

<div class="panel score-matrix" data-testid="score-matrix">
  <div class="panel-header">AGENT SCORE MATRIX</div>
  <div class="matrix-scroll">
    <table>
      <thead>
        <tr>
          <th>Agent</th>
          <th>Tier</th>
          <th>SC</th>
          <th>CQ</th>
          <th>TD</th>
          <th>OP</th>
          <th>Total</th>
          <th>Grade</th>
          <th>Task</th>
          <th class="trend-col" title="Score history (last sessions)">Trend</th>
        </tr>
      </thead>
      <tbody>
        {#each sorted as agent}
          <tr
            class:selected={agent.agent === selectedAgent}
            data-testid="agent-row-{agent.agent}"
            onclick={() => handleClick(agent.agent)}
          >
            <td class="agent-name">{agent.agent.replace('mais_', '')}</td>
            <td class="tier">{agent.tier}</td>
            <td>{agent.sc}</td>
            <td>{agent.cq}</td>
            <td>{agent.td}</td>
            <td>{agent.op}</td>
            <td class="total">{agent.total}</td>
            <td class="grade {gradeClass(agent.grade)}">{agent.grade}</td>
            <td class="task">
              {#if taskScores[agent.agent]}
                <span class="task-score" style="color: var(--crt-warning)">{taskScores[agent.agent].task_score}</span>
              {:else}
                <span class="no-task">--</span>
              {/if}
            </td>
            <td class="trend-col">
              {#if trends[agent.agent] && trends[agent.agent].length >= 2}
                <SparklineChart
                  data={trends[agent.agent].map(h => h.total)}
                  highlightImprovement={improvements[agent.agent]?.total ?? false}
                />
              {:else}
                <span class="no-trend">--</span>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</div>

<style>
  .score-matrix { overflow: hidden; }
  .matrix-scroll { overflow-y: auto; max-height: calc(100vh - 200px); }
  table { width: 100%; border-collapse: collapse; font-size: var(--font-size-sm); }
  th { text-align: left; color: var(--crt-text-dim); padding: var(--space-xs) var(--space-sm); border-bottom: 1px solid var(--crt-border); }
  td { padding: var(--space-xs) var(--space-sm); border-bottom: 1px solid rgba(255,255,255,0.03); }
  tr:hover { background: rgba(0, 255, 65, 0.05); cursor: pointer; }
  tr.selected { background: rgba(0, 255, 65, 0.1); }
  .agent-name { color: var(--crt-green-bright); }
  .tier { color: var(--crt-text-dim); }
  .total { font-weight: bold; }
  .grade { font-weight: bold; }
  .task { text-align: center; }
  .task-score { font-weight: bold; }
  .no-task { color: var(--crt-text-dim); font-size: 10px; }
  .trend-col { padding-left: var(--space-xs); white-space: nowrap; }
  .no-trend { color: var(--crt-text-dim); font-size: 10px; }
</style>
