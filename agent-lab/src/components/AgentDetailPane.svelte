<script lang="ts">
  import type { AgentScore } from '../types/eval';

  interface Props {
    agent: AgentScore | null;
  }

  let { agent = null }: Props = $props();

  function gradeClass(grade: string): string {
    const map: Record<string, string> = {
      'S+': 'grade-s-plus', S: 'grade-s', A: 'grade-a',
      B: 'grade-b', C: 'grade-c', D: 'grade-d', CR: 'grade-cr'
    };
    return map[grade] || '';
  }

  function barWidth(value: number): string {
    return `${Math.min(100, Math.max(0, value))}%`;
  }
</script>

<div class="panel detail-pane" data-testid="agent-detail">
  <div class="panel-header">AGENT DETAIL</div>
  {#if agent}
    <div class="detail-header">
      <span class="agent-name crt-glow">{agent.agent}</span>
      <span class="grade {gradeClass(agent.grade)}">{agent.grade}</span>
      <span class="classification">{agent.classification}</span>
    </div>
    <div class="dimensions">
      {#each [
        { key: 'sc', label: 'Structure', value: agent.sc },
        { key: 'cq', label: 'Content Quality', value: agent.cq },
        { key: 'td', label: 'Tech Depth', value: agent.td },
        { key: 'op', label: 'Operations', value: agent.op }
      ] as dim}
        <div class="dim-row">
          <span class="dim-label">{dim.label}</span>
          <div class="dim-bar">
            <div class="dim-fill" style="width: {barWidth(dim.value)}"></div>
          </div>
          <span class="dim-value">{dim.value}</span>
        </div>
      {/each}
    </div>
    <div class="total-row">
      <span>TOTAL</span>
      <span class="total-value crt-glow">{agent.total}</span>
    </div>
  {:else}
    <div class="empty" data-testid="agent-detail-empty">Select an agent from the matrix</div>
  {/if}
</div>

<style>
  .detail-header { display: flex; align-items: center; gap: var(--space-md); margin-bottom: var(--space-md); }
  .agent-name { font-size: var(--font-size-lg); color: var(--crt-green-bright); }
  .classification { color: var(--crt-text-dim); font-size: var(--font-size-sm); }
  .dimensions { display: flex; flex-direction: column; gap: var(--space-sm); }
  .dim-row { display: flex; align-items: center; gap: var(--space-sm); }
  .dim-label { min-width: 120px; font-size: var(--font-size-sm); color: var(--crt-text-dim); }
  .dim-bar { flex: 1; height: 8px; background: var(--crt-bg); border-radius: 4px; overflow: hidden; }
  .dim-fill { height: 100%; background: var(--crt-green-dim); border-radius: 4px; transition: width 0.3s; }
  .dim-value { min-width: 30px; text-align: right; font-size: var(--font-size-sm); }
  .total-row { display: flex; justify-content: space-between; margin-top: var(--space-md); padding-top: var(--space-sm); border-top: 1px solid var(--crt-border); }
  .total-value { font-size: var(--font-size-xl); font-weight: bold; }
  .empty { color: var(--crt-text-dim); font-size: var(--font-size-sm); padding: var(--space-md); }
  .grade { font-weight: bold; font-size: var(--font-size-lg); }
</style>
