<script lang="ts">
  import type { CiRun } from '../api/githubApi';
  import { githubApi, formatDate } from '../api/githubApi';
  import CiStatusBadge from './CiStatusBadge.svelte';

  interface Props {
    runs: CiRun[] | null;
    loading: boolean;
    error: string | null;
    notConfigured: boolean;
    onRefresh: () => void;
  }
  const { runs, loading, error, notConfigured, onRefresh }: Props = $props();

  let rerunLoading = $state<number | null>(null);

  async function rerunWorkflow(runId: number): Promise<void> {
    rerunLoading = runId;
    try {
      await githubApi.rerunCi(runId);
      onRefresh();
    } finally {
      rerunLoading = null;
    }
  }

  const latestRun = $derived(runs && runs.length > 0 ? runs[0] : null);
</script>

<div id="gh-panel-ci" role="tabpanel" aria-label="CI Runs">
  {#if notConfigured}
    <div class="config-notice" role="alert">
      Configure GitHub token in <code>settings.local.json</code> &rarr; <code>secrets.github_token</code>
    </div>
  {:else if loading}
    <div class="loading-state" role="status" aria-live="polite">Loading CI runs&hellip;</div>
  {:else if error}
    <div class="error-state" role="alert">{error}</div>
  {:else if runs && runs.length > 0}
    <div class="latest-badge-row">
      <span class="section-label">Latest run:</span>
      <CiStatusBadge run={latestRun} />
    </div>
    <div class="table-wrap">
      <table class="data-table" aria-label="Recent CI runs">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Branch</th>
            <th scope="col">Status</th>
            <th scope="col">Date</th>
            <th scope="col">Link</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {#each runs as run (run.id)}
            <tr>
              <td class="td-name" title={run.name}>{run.name}</td>
              <td class="td-branch"><code class="mono">{run.head_branch}</code></td>
              <td>
                <CiStatusBadge run={run} />
              </td>
              <td class="td-date">{formatDate(run.created_at)}</td>
              <td>
                {#if run.html_url}
                  <a href={run.html_url} target="_blank" rel="noopener noreferrer" class="row-link" aria-label="View run on GitHub">view</a>
                {/if}
              </td>
              <td>
                {#if run.status === 'completed' && (run.conclusion === 'failure' || run.conclusion === 'cancelled')}
                  <button
                    class="btn-rerun"
                    onclick={() => rerunWorkflow(run.id)}
                    disabled={rerunLoading === run.id}
                    aria-label="Rerun workflow {run.name}"
                  >
                    {rerunLoading === run.id ? 'Rerunning...' : 'Rerun'}
                  </button>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <div class="empty-state" role="status">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
      <span>No CI runs found.</span>
    </div>
  {/if}
</div>

<style>
  .config-notice, .loading-state, .error-state, .empty-state {
    padding: 20px 12px;
    text-align: center;
    color: var(--db-text-dim);
    font-size: var(--mais-text-sm);
  }
  .error-state { color: #ef4444; }
  .empty-state { display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .latest-badge-row {
    padding: 8px 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: var(--mais-text-xs);
    color: var(--db-text-dim);
  }
  .table-wrap { overflow: auto; min-height: 0; }
  .data-table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--mais-text-xs);
  }
  .data-table th {
    background: var(--mais-bg-elevated);
    color: var(--db-text-dim);
    font-weight: 600;
    text-align: left;
    padding: 8px 12px;
    border-bottom: 1px solid var(--db-border-sub);
    position: sticky;
    top: 0;
  }
  .data-table td {
    padding: 8px 12px;
    border-bottom: 1px solid var(--db-border-sub);
    color: var(--db-text);
  }
  .td-name { max-width: 200px; overflow: hidden; text-overflow: ellipsis; }
  .td-branch { white-space: nowrap; }
  .td-date { white-space: nowrap; color: var(--db-text-dim); }
  .mono { font-family: monospace; font-size: 10px; }
  .row-link {
    color: var(--mais-purple);
    text-decoration: none;
    font-size: 11px;
  }
  .row-link:hover { text-decoration: underline; }
  .btn-rerun {
    background: var(--os-accent-subtle);
    border: 1px solid var(--mais-purple);
    color: var(--mais-purple);
    border-radius: 4px;
    padding: 2px 8px;
    font-size: 10px;
    cursor: pointer;
  }
  .btn-rerun:disabled { opacity: 0.5; cursor: not-allowed; }
  .section-label { font-weight: 600; text-transform: uppercase; font-size: 10px; }
</style>
