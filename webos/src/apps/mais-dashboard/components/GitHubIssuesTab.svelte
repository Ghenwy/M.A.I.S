<script lang="ts">
  import type { Issue } from '../api/githubApi';
  import { githubApi, formatDate, ensureContrast } from '../api/githubApi';

  interface Props {
    issues: Issue[] | null;
    loading: boolean;
    error: string | null;
    onRefresh: () => void;
  }
  const { issues, loading, error, onRefresh }: Props = $props();

  // Modal state
  let modalOpen = $state(false);
  let formTitle = $state('');
  let formBody = $state('');
  let formLabels = $state('');
  let formLoading = $state(false);
  let formError = $state<string | null>(null);

  async function createIssue(): Promise<void> {
    if (!formTitle.trim()) { formError = 'Title is required'; return; }
    formLoading = true;
    formError = null;
    try {
      await githubApi.createIssue(formTitle, formBody, formLabels);
      modalOpen = false;
      formTitle = '';
      formBody = '';
      formLabels = '';
      onRefresh();
    } catch (e) {
      formError = e instanceof Error ? e.message : 'Failed to create issue';
    } finally {
      formLoading = false;
    }
  }
</script>

<div id="gh-panel-issues" role="tabpanel" aria-label="Issues">
  <div class="tab-toolbar">
    <button class="btn-new-issue" onclick={() => { modalOpen = true; formError = null; }} aria-label="Create new issue">+ New Issue</button>
  </div>
  {#if loading}
    <div class="loading-state" role="status" aria-live="polite">Loading&hellip;</div>
  {:else if error}
    <div class="error-state" role="alert">{error}</div>
  {:else if issues && issues.length > 0}
    <div class="table-wrap">
      <table class="data-table" aria-label="GitHub Issues">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Title</th>
            <th scope="col">State</th>
            <th scope="col">Labels</th>
            <th scope="col">Opened</th>
            <th scope="col">Link</th>
          </tr>
        </thead>
        <tbody>
          {#each issues as issue (issue.number)}
            <tr>
              <td class="td-num">#{issue.number}</td>
              <td class="td-name" title={issue.title}>{issue.title}</td>
              <td>
                <span class="state-pill state-{issue.state}">{issue.state}</span>
              </td>
              <td>
                <div class="td-labels">
                  {#each issue.labels as lbl}
                    <span class="lbl-chip" style="background: #{lbl.color}22; color: {ensureContrast(lbl.color)};">{lbl.name}</span>
                  {/each}
                </div>
              </td>
              <td class="td-date">{formatDate(issue.created_at)}</td>
              <td>
                {#if issue.html_url}
                  <a href={issue.html_url} target="_blank" rel="noopener noreferrer" class="row-link" aria-label="View issue #{issue.number} on GitHub">view</a>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if issues}
    <div class="empty-state" role="status">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9 9h.01M15 9h.01M9 13s1 2 3 2 3-2 3-2"/></svg>
      <span>No issues found.</span>
    </div>
  {/if}
</div>

{#if modalOpen}
  <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Create new issue">
    <div class="modal-card">
      <h3 class="modal-title">New Issue</h3>
      {#if formError}
        <p class="modal-error" role="alert">{formError}</p>
      {/if}
      <label class="form-label" for="issue-title">Title <span class="req">*</span></label>
      <input id="issue-title" class="form-input" type="text" placeholder="Issue title" bind:value={formTitle} disabled={formLoading} />
      <label class="form-label" for="issue-body">Description</label>
      <textarea id="issue-body" class="form-textarea" placeholder="Describe the issue..." bind:value={formBody} disabled={formLoading} rows={4}></textarea>
      <label class="form-label" for="issue-labels">Labels <span class="form-hint">(comma-separated)</span></label>
      <input id="issue-labels" class="form-input" type="text" placeholder="bug, enhancement" bind:value={formLabels} disabled={formLoading} />
      <div class="modal-actions">
        <button class="btn-cancel" onclick={() => { modalOpen = false; }} disabled={formLoading}>Cancel</button>
        <button class="btn-submit" onclick={createIssue} disabled={formLoading || !formTitle.trim()}>
          {formLoading ? 'Creating...' : 'Create Issue'}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .tab-toolbar { padding: 8px 12px; display: flex; justify-content: flex-end; }
  .btn-new-issue {
    background: var(--mais-purple);
    color: #fff;
    border: none;
    border-radius: 6px;
    padding: 6px 12px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }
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
  .td-labels { display: flex; gap: 4px; flex-wrap: wrap; }
  .lbl-chip { padding: 1px 6px; border-radius: 4px; font-size: 9px; font-weight: 600; }
  .row-link { color: var(--mais-purple); text-decoration: none; font-size: 11px; }
  .row-link:hover { text-decoration: underline; }
  .modal-backdrop {
    position: fixed; inset: 0; background: rgba(0,0,0,0.6);
    display: flex; align-items: center; justify-content: center; z-index: var(--z-modal);
  }
  .modal-card {
    background: var(--mais-bg-elevated); border: 1px solid var(--db-border-sub);
    border-radius: 12px; padding: 20px; width: 400px; max-width: 90vw;
  }
  .modal-title { margin: 0 0 16px; font-size: 16px; font-weight: 600; color: var(--db-text); }
  .modal-error { color: #ef4444; font-size: 12px; margin: -8px 0 12px; }
  .form-label { display: block; font-size: 11px; font-weight: 600; color: var(--db-text); margin: 8px 0 4px; }
  .form-input, .form-textarea {
    width: 100%; background: var(--mais-bg-elevated); border: 1px solid var(--db-border-sub);
    border-radius: 6px; padding: 8px; color: var(--db-text); font-size: 12px;
  }
  .form-textarea { resize: vertical; min-height: 80px; }
  .req { color: #ef4444; }
  .form-hint { color: var(--db-text-dim); font-weight: 400; }
  .modal-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 16px; }
  .btn-cancel, .btn-submit { padding: 6px 12px; border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer; }
  .btn-cancel { background: transparent; border: 1px solid var(--db-border-sub); color: var(--db-text); }
  .btn-submit { background: var(--mais-purple); border: none; color: #fff; }
  .btn-submit:disabled, .btn-cancel:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
