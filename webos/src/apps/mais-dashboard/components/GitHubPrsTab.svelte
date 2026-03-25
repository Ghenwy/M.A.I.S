<script lang="ts">
  import type { PR } from '../api/githubApi';
  import { formatDate } from '../api/githubApi';

  interface Props {
    prs: PR[] | null;
    loading: boolean;
    error: string | null;
  }
  const { prs, loading, error }: Props = $props();
</script>

<div id="gh-panel-prs" role="tabpanel" aria-label="Pull Requests">
  {#if loading}
    <div class="loading-state" role="status" aria-live="polite">Loading&hellip;</div>
  {:else if error}
    <div class="error-state" role="alert">{error}</div>
  {:else if prs && prs.length > 0}
    <div class="table-wrap">
      <table class="data-table" aria-label="Pull Requests">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Title</th>
            <th scope="col">State</th>
            <th scope="col">Head</th>
            <th scope="col">Base</th>
            <th scope="col">Opened</th>
            <th scope="col">Link</th>
          </tr>
        </thead>
        <tbody>
          {#each prs as pr (pr.number)}
            <tr>
              <td class="td-num">#{pr.number}</td>
              <td class="td-name" title={pr.title}>{pr.title}</td>
              <td>
                <span class="state-pill state-{pr.state}">{pr.state}</span>
              </td>
              <td><code class="mono">{pr.head.ref}</code></td>
              <td><code class="mono">{pr.base.ref}</code></td>
              <td class="td-date">{formatDate(pr.created_at)}</td>
              <td>
                {#if pr.html_url}
                  <a href={pr.html_url} target="_blank" rel="noopener noreferrer" class="row-link" aria-label="View PR #{pr.number} on GitHub">view</a>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if prs}
    <div class="empty-state" role="status">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 9a9 9 0 0 0 9 9"/></svg>
      <span>No pull requests found.</span>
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
  .mono { font-family: monospace; font-size: 10px; }
  .state-pill { padding: 2px 8px; border-radius: 12px; font-size: 10px; font-weight: 600; text-transform: capitalize; }
  .state-open { background: rgba(34,197,94,0.15); color: #166534; }
  .state-closed { background: rgba(239,68,68,0.15); color: #991b1b; }
  .row-link { color: var(--mais-purple); text-decoration: none; font-size: 11px; }
  .row-link:hover { text-decoration: underline; }
</style>
