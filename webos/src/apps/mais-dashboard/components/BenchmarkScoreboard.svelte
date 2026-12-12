<script lang="ts">
  // BenchmarkScoreboard.svelte — Sortable agent score table (LLM benchmark: P1/P2/P3/Final)
  import {
    SCOREBOARD_PAGE_SIZE,
    clampScoreboardPage,
    getScoreboardPageRows,
    getTotalScoreboardPages,
    type BenchmarkAgentRow as AgentScore,
  } from '../benchmark-scoreboard-pagination';

  interface Props {
    agents: AgentScore[];
  }

  const { agents }: Props = $props();
  let currentPage = $state(1);

  const GRADE_COLORS: Record<string, string> = {
    'S+': 'var(--mais-gold)', S: 'var(--mais-purple)', A: 'var(--mais-green)', B: 'var(--mais-blue)',
    C: 'var(--mais-amber)', D: 'var(--mais-orange)', CR: 'var(--os-error)',
  };

  const TIER_COLORS: Record<string, string> = {
    specialist: 'var(--mais-blue)', 'skill-scoped': 'var(--mais-green)',
    // Labels the behavioural benchmark reports still carry (agent-benchmark-runner.js).
    challenger: 'var(--os-error)', master: 'var(--mais-purple)', diamond: 'var(--mais-blue)', emerald: 'var(--mais-green)',
  };

  const totalPages = $derived(getTotalScoreboardPages(agents, SCOREBOARD_PAGE_SIZE));
  const visibleAgents = $derived(getScoreboardPageRows(agents, currentPage, SCOREBOARD_PAGE_SIZE));

  $effect(() => {
    currentPage = clampScoreboardPage(currentPage, agents, SCOREBOARD_PAGE_SIZE);
  });

  function goToPreviousPage(): void {
    currentPage = clampScoreboardPage(currentPage - 1, agents, SCOREBOARD_PAGE_SIZE);
  }

  function goToNextPage(): void {
    currentPage = clampScoreboardPage(currentPage + 1, agents, SCOREBOARD_PAGE_SIZE);
  }
</script>

<div class="table-scroll">
  <table class="scoreboard-table" aria-label="Agent LLM benchmark scores sorted by final descending">
    <thead>
      <tr>
        <th scope="col">Agent</th>
        <th scope="col">Tier</th>
        <th scope="col">Final</th>
        <th scope="col">Grade</th>
        <th scope="col" title="Phase 1 — Static analysis">P1</th>
        <th scope="col" title="Phase 2 — Content review">P2</th>
        <th scope="col" title="Phase 3 — Task execution">P3</th>
      </tr>
    </thead>
    <tbody>
      {#each visibleAgents as agent}
        <tr>
          <td class="agent-name">{agent.agent}</td>
          <td>
            <span class="tier-badge"
              style="color: {TIER_COLORS[agent.tier] ?? 'var(--os-text-muted)'}; background: {TIER_COLORS[agent.tier] ? TIER_COLORS[agent.tier] + '1a' : 'var(--os-wash-neutral)'}">
              {agent.tier}
            </span>
          </td>
          <td class="score-cell">{agent.final}</td>
          <td>
            <span class="grade-badge"
              style="color: {GRADE_COLORS[agent.grade] ?? 'var(--os-text-muted)'}; background: {GRADE_COLORS[agent.grade] ? GRADE_COLORS[agent.grade] + '1a' : 'var(--os-wash-neutral)'}">
              {agent.grade}
            </span>
          </td>
          <td class="sub-score">{agent.p1}</td>
          <td class="sub-score">{agent.p2}</td>
          <td class="sub-score">{agent.p3}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

{#if agents.length > SCOREBOARD_PAGE_SIZE}
  <div class="pagination-bar" aria-label="Scoreboard pagination">
    <button
      class="pagination-btn"
      type="button"
      onclick={goToPreviousPage}
      disabled={currentPage <= 1}
    >
      Previous
    </button>
    <span class="pagination-status">Page {currentPage} of {totalPages}</span>
    <button
      class="pagination-btn"
      type="button"
      onclick={goToNextPage}
      disabled={currentPage >= totalPages}
    >
      Next
    </button>
  </div>
{/if}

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

  .pagination-bar {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.75rem;
    margin-top: 0.75rem;
  }

  .pagination-btn {
    background: none;
    border: 1px solid var(--db-border, rgba(255, 255, 255, 0.12));
    border-radius: 4px;
    color: var(--db-text-dim, rgba(255,255,255,0.7));
    cursor: pointer;
    font-size: 0.75rem;
    font-weight: 600;
    padding: 0.35rem 0.65rem;
  }

  .pagination-btn:hover:not(:disabled) {
    background: var(--db-hover, rgba(255, 255, 255, 0.05));
    color: var(--mais-green, #22c55e);
  }

  .pagination-btn:disabled {
    cursor: default;
    opacity: 0.45;
  }

  .pagination-status {
    color: var(--db-text-mute, rgba(255, 255, 255, 0.62));
    font-size: 0.75rem;
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .scoreboard-table tbody tr { transition: none; }
    .pagination-btn { transition: none; }
  }

  @media (max-width: 640px) {
    .pagination-bar {
      justify-content: space-between;
      gap: 0.5rem;
    }
  }
</style>
