<script lang="ts">
  // G-8: Agent Workload — bar chart showing plans per agent

  interface AgentWorkloadData {
    agent_id: string;
    active_plans: number;
    completed_plans: number;
    success_rate: number;
    avg_duration: number;
  }

  interface Props {
    data: AgentWorkloadData[];
  }
  const { data }: Props = $props();

  const maxPlans = $derived(Math.max(1, ...data.map(d => d.active_plans + d.completed_plans)));
  const sortedData = $derived([...data].sort((a, b) => (b.active_plans + b.completed_plans) - (a.active_plans + a.completed_plans)).slice(0, 10));

  function barWidth(active: number, completed: number): number {
    return ((active + completed) / maxPlans) * 100;
  }
</script>

<div class="workload-container">
  {#if data.length === 0}
    <p class="empty-msg">No workload data available.</p>
  {:else}
    <div class="chart-legend">
      <span class="legend-item">
        <span class="legend-dot active"></span>
        Active
      </span>
      <span class="legend-item">
        <span class="legend-dot completed"></span>
        Completed
      </span>
    </div>

    <ul class="workload-list" role="list" aria-label="Agent workload chart">
      {#each sortedData as agent}
        <li class="workload-row">
          <div class="agent-info">
            <span class="agent-name" title={agent.agent_id}>
              {agent.agent_id.replace('mais_', '')}
            </span>
            <div class="bar-container">
              <div class="bar-stack" style="width: {barWidth(agent.active_plans, agent.completed_plans)}%">
                {#if agent.active_plans > 0}
                  <div class="bar-segment active" style="width: {(agent.active_plans / (agent.active_plans + agent.completed_plans)) * 100}%"></div>
                {/if}
                {#if agent.completed_plans > 0}
                  <div class="bar-segment completed" style="width: {(agent.completed_plans / (agent.active_plans + agent.completed_plans)) * 100}%"></div>
                {/if}
              </div>
            </div>
          </div>
          <div class="agent-stats">
            <span class="stat">
              <span class="stat-val active">{agent.active_plans}</span>
              <span class="stat-lbl">active</span>
            </span>
            <span class="stat">
              <span class="stat-val completed">{agent.completed_plans}</span>
              <span class="stat-lbl">done</span>
            </span>
            <span class="stat" title="Success rate">
              <span class="stat-val">{Math.round(agent.success_rate * 100)}%</span>
              <span class="stat-lbl">success</span>
            </span>
          </div>
        </li>
      {/each}
    </ul>

    <div class="summary-row">
      <div class="summary-item">
        <span class="summary-val">{data.reduce((s, d) => s + d.active_plans, 0)}</span>
        <span class="summary-lbl">Total Active</span>
      </div>
      <div class="summary-item">
        <span class="summary-val">{data.reduce((s, d) => s + d.completed_plans, 0)}</span>
        <span class="summary-lbl">Total Completed</span>
      </div>
      <div class="summary-item">
        <span class="summary-val">{(data.reduce((s, d) => s + d.success_rate, 0) / Math.max(1, data.length) * 100).toFixed(0)}%</span>
        <span class="summary-lbl">Avg Success</span>
      </div>
    </div>
  {/if}
</div>

<style>
  .workload-container {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
  }

  .empty-msg {
    font-size: var(--mais-text-xs);
    color: var(--db-text-mute);
    text-align: center;
    padding: var(--mais-space-6);
    margin: 0;
  }

  .chart-legend {
    display: flex;
    gap: var(--mais-space-4);
    justify-content: flex-end;
  }
  .legend-item {
    display: flex;
    align-items: center;
    gap: var(--mais-space-1);
    font-size: var(--mais-text-xs);
    color: var(--db-text-dim);
  }
  .legend-dot {
    width: 8px;
    height: 8px;
    border-radius: 2px;
  }
  .legend-dot.active { background: var(--mais-blue); }
  .legend-dot.completed { background: var(--mais-green); }

  .workload-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
  }

  .workload-row {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: var(--mais-space-3);
    padding: var(--mais-space-2) 0;
    border-bottom: 1px solid var(--db-border-sub);
  }
  .workload-row:last-child { border-bottom: none; }

  .agent-info {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .agent-name {
    font-size: var(--mais-text-xs);
    font-weight: 600;
    color: var(--db-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .bar-container {
    height: 8px;
    background: var(--db-sunken);
    border-radius: 4px;
    overflow: hidden;
  }

  .bar-stack {
    height: 100%;
    display: flex;
    border-radius: 4px;
    overflow: hidden;
    min-width: 4px;
  }

  .bar-segment { height: 100%; }
  .bar-segment.active { background: var(--mais-blue); }
  .bar-segment.completed { background: var(--mais-green); }

  .agent-stats {
    display: flex;
    gap: var(--mais-space-3);
    flex-shrink: 0;
  }

  .stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0;
  }
  .stat-val {
    font-size: var(--mais-text-sm);
    font-weight: 700;
    color: var(--db-text);
  }
  .stat-val.active { color: var(--mais-blue); }
  .stat-val.completed { color: var(--mais-green); }
  .stat-lbl {
    font-size: 9px;
    color: var(--db-text-mute);
    text-transform: uppercase;
  }

  .summary-row {
    display: flex;
    justify-content: space-around;
    padding: var(--mais-space-3);
    background: var(--mais-bg-elevated);
    border-radius: var(--mais-radius-sm);
    border: 1px solid var(--db-border-sub);
  }

  .summary-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }
  .summary-val {
    font-size: var(--mais-text-lg);
    font-weight: 700;
    color: var(--mais-purple);
  }
  .summary-lbl {
    font-size: 10px;
    color: var(--db-text-mute);
    text-transform: uppercase;
  }
</style>
