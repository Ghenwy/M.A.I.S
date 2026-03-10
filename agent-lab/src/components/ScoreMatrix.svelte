<script lang="ts">
  import type { AgentScore } from '../types/eval';

  interface Props {
    agents: AgentScore[];
    selectedAgent?: string;
    onSelect?: (agent: string) => void;
  }

  let { agents = [], selectedAgent = '', onSelect }: Props = $props();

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

<div class="panel score-matrix">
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
        </tr>
      </thead>
      <tbody>
        {#each sorted as agent}
          <tr
            class:selected={agent.agent === selectedAgent}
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
</style>
