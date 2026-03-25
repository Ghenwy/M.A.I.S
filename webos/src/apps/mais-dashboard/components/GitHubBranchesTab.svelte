<script lang="ts">
  import type { Branch } from '../api/githubApi';
  import { shortSha } from '../api/githubApi';

  interface Props {
    branches: Branch[] | null;
    loading: boolean;
    error: string | null;
  }
  const { branches, loading, error }: Props = $props();
</script>

<div id="gh-panel-branches" role="tabpanel" aria-label="Branches">
  {#if loading}
    <div class="loading-state" role="status" aria-live="polite">Loading&hellip;</div>
  {:else if error}
    <div class="error-state" role="alert">{error}</div>
  {:else if branches && branches.length > 0}
    <div class="table-wrap">
      <table class="data-table" aria-label="Branches">
        <thead>
          <tr>
            <th scope="col">Branch</th>
            <th scope="col">Protected</th>
            <th scope="col">Commit SHA</th>
          </tr>
        </thead>
        <tbody>
          {#each branches as branch (branch.name)}
            <tr>
              <td class="td-name"><code class="mono">{branch.name}</code></td>
              <td>
                {#if branch.protected}
                  <span class="state-pill state-locked">
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                    Protected
                  </span>
                {:else}
                  <span class="state-pill state-unprotected">Unprotected</span>
                {/if}
              </td>
              <td><code class="mono sha">{shortSha(branch.commit?.sha)}</code></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if branches}
    <div class="empty-state" role="status">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>
      <span>No branches found.</span>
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
  .td-name { white-space: nowrap; }
  .mono { font-family: monospace; font-size: 10px; }
  .sha { color: var(--db-text-dim); }
  .state-pill { padding: 2px 8px; border-radius: 12px; font-size: 10px; font-weight: 600; display: flex; align-items: center; gap: 4px; }
  .state-locked { background: rgba(245,158,11,0.15); color: #92400e; }
  .state-unprotected { background: rgba(107,114,128,0.15); color: #4b5563; }
</style>
