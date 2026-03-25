<script lang="ts">
  import type { Milestone } from '../api/githubApi';
  import { formatDate } from '../api/githubApi';

  interface Props {
    milestones: Milestone[] | null;
    loading: boolean;
    error: string | null;
  }
  const { milestones, loading, error }: Props = $props();
</script>

<div id="gh-panel-milestones" role="tabpanel" aria-label="Milestones">
  {#if loading}
    <div class="loading-state" role="status" aria-live="polite">Loading&hellip;</div>
  {:else if error}
    <div class="error-state" role="alert">{error}</div>
  {:else if milestones && milestones.length > 0}
    <div class="table-wrap">
      <table class="data-table" aria-label="Milestones">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Title</th>
            <th scope="col">State</th>
            <th scope="col">Open</th>
            <th scope="col">Closed</th>
            <th scope="col">Due</th>
          </tr>
        </thead>
        <tbody>
          {#each milestones as ms (ms.number)}
            <tr>
              <td class="td-num">#{ms.number}</td>
              <td class="td-name">{ms.title}</td>
              <td>
                <span class="state-pill state-{ms.state}">{ms.state}</span>
              </td>
              <td class="td-num">{ms.open_issues}</td>
              <td class="td-num">{ms.closed_issues}</td>
              <td class="td-date">{ms.due_on ? formatDate(ms.due_on) : '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if milestones}
    <div class="empty-state" role="status">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 6l9-4 9 4v6c0 5-4 9-9 10C7 21 3 17 3 12V6z"/></svg>
      <span>No milestones found.</span>
    </div>
  {/if}
</div>

<style>
  .loading-state, .error-state, .empty-state { padding: 20px 12px; text-align: center; color: var(--db-text-dim); font-size: var(--mais-text-sm); }
  .error-state { color: #ef4444; }
  .empty-state { display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .table-wrap { overflow: auto; min-height: 0; }
  .data-table { width: 100%; border-collapse: collapse; font-size: var(--mais-text-xs); }
  .data-table th { background: var(--mais-bg-elevated); color: var(--db-text-dim); font-weight: 600; text-align: left; padding: 8px 12px; border-bottom: 1px solid var(--db-border-sub); }
  .data-table td { padding: 8px 12px; border-bottom: 1px solid var(--db-border-sub); color: var(--db-text); }
  .td-num { font-family: monospace; color: var(--db-text-dim); }
  .td-name { max-width: 200px; overflow: hidden; text-overflow: ellipsis; }
  .td-date { white-space: nowrap; color: var(--db-text-dim); }
  .state-pill { padding: 2px 8px; border-radius: 12px; font-size: 10px; font-weight: 600; text-transform: capitalize; }
  .state-open { background: rgba(34,197,94,0.15); color: #166534; }
  .state-closed { background: rgba(239,68,68,0.15); color: #991b1b; }
</style>
