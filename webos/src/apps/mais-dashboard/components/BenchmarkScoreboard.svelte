<script lang="ts">
  // BenchmarkScoreboard.svelte — Sortable agent score table (subcomponent of AgentBenchmarkPanel)
  interface AgentScore {
    agent: string;
    tier: string;
    sc: number;
    cq: number;
    td: number;
    op: number;
    total: number;
    grade: string;
    classification: string;
  }

  interface Props {
    agents: AgentScore[];
  }

  const { agents }: Props = $props();

  const GRADE_COLORS: Record<string, string> = {
    'S+': '#ffd700', S: '#c084fc', A: '#22c55e', B: '#3b82f6',
    C: '#eab308', D: '#f97316', CR: '#ef4444',
  };

  const TIER_COLORS: Record<string, string> = {
    challenger: '#ef4444', master: '#8b5cf6', diamond: '#3b82f6', emerald: '#22c55e',
  };
</script>

<div class="table-scroll">
  <table class="scoreboard-table" aria-label="Agent benchmark scores sorted by total descending">
    <thead>
      <tr>
        <th scope="col">Agent</th>
        <th scope="col">Tier</th>
        <th scope="col">Score</th>
        <th scope="col">Grade</th>
        <th scope="col" title="Spec Compliance">sc</th>
        <th scope="col" title="Code Quality">cq</th>
        <th scope="col" title="Task Depth">td</th>
        <th scope="col" title="Operational Practice">op</th>
      </tr>
    </thead>
    <tbody>
      {#each agents as agent}
        <tr>
          <td class="agent-name">{agent.agent}</td>
          <td>
            <span class="tier-badge"
              style="color: {TIER_COLORS[agent.tier] ?? '#888'}; background: {TIER_COLORS[agent.tier] ?? '#888'}1a">
              {agent.tier}
            </span>
          </td>
          <td class="score-cell">{agent.total}</td>
          <td>
            <span class="grade-badge"
              style="color: {GRADE_COLORS[agent.grade] ?? '#888'}; background: {GRADE_COLORS[agent.grade] ?? '#888'}1a">
              {agent.grade}
            </span>
          </td>
          <td class="sub-score">{agent.sc}</td>
          <td class="sub-score">{agent.cq}</td>
          <td class="sub-score">{agent.td}</td>
          <td class="sub-score">{agent.op}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .table-scroll {
    overflow-x: auto;
    border-radius: 6px;
    border: 1px solid var(--db-card-border, rgba(30, 144, 255, 0.22));
  }
  .table-scroll::-webkit-scrollbar { height: 4px; }
  .table-scroll::-webkit-scrollbar-thumb { background: var(--db-card-border, rgba(30, 144, 255, 0.22)); border-radius: 2px; }

  .scoreboard-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.75rem;
  }

  .scoreboard-table thead tr {
    background: var(--db-sunken, rgba(0, 0, 0, 0.18));
  }

  .scoreboard-table th {
    padding: 0.5rem 0.75rem;
    text-align: left;
    font-weight: 600;
    font-size: 0.6875rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--db-text-mute, rgba(255, 255, 255, 0.62));
    white-space: nowrap;
    border-bottom: 1px solid var(--db-card-border, rgba(30, 144, 255, 0.22));
  }

  .scoreboard-table tbody tr {
    border-bottom: 1px solid var(--db-border-sub, rgba(255, 255, 255, 0.06));
    transition: background 0.1s;
  }
  .scoreboard-table tbody tr:last-child { border-bottom: none; }
  .scoreboard-table tbody tr:hover { background: var(--db-hover, rgba(255, 255, 255, 0.05)); }

  .scoreboard-table td {
    padding: 0.4375rem 0.75rem;
    color: var(--db-text, rgba(255, 255, 255, 0.92));
    white-space: nowrap;
  }

  .agent-name {
    font-family: 'Courier New', monospace;
    font-size: 0.6875rem;
    color: var(--db-text-dim, rgba(255, 255, 255, 0.7));
  }

  .score-cell { font-weight: 700; font-size: 0.875rem; }

  .sub-score { color: var(--db-text-mute, rgba(255, 255, 255, 0.62)); font-size: 0.6875rem; }

  .tier-badge,
  .grade-badge {
    display: inline-block;
    font-size: 0.625rem;
    font-weight: 700;
    padding: 0.125rem 0.375rem;
    border-radius: 3px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  @media (prefers-reduced-motion: reduce) {
    .scoreboard-table tbody tr { transition: none; }
  }
</style>
