<script lang="ts">
  import type { EventBus } from '../../../ipc/types';
  import { fetchWithCsrf } from '../../../services/CsrfService';
  import CiStatusBadge from './CiStatusBadge.svelte';
  import DoraDashboard from './DoraDashboard.svelte';
  import IssueVelocity from './IssueVelocity.svelte';
  import AnalyticsExport from './AnalyticsExport.svelte';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  type SubTab = 'ci' | 'issues' | 'prs' | 'branches' | 'milestones' | 'dora' | 'velocity' | 'analytics';
  let activeSubTab = $state<SubTab>('ci');

  // --------------- CI ---------------
  interface CiRun {
    id: number;
    name: string;
    head_branch: string;
    status: string;
    conclusion: string | null;
    created_at: string;
    html_url?: string;
  }
  let ciData = $state<CiRun[] | null>(null);
  let ciError = $state<string | null>(null);
  let ciLoading = $state(true);
  let ciNotConfigured = $state(false);

  // --------------- Issues ---------------
  interface Issue {
    number: number;
    title: string;
    state: string;
    created_at: string;
    html_url?: string;
    labels: { name: string; color: string }[];
  }
  let issuesData = $state<Issue[] | null>(null);
  let issuesError = $state<string | null>(null);
  let issuesLoading = $state(false);
  let issuesFetched = $state(false);

  // --------------- PRs ---------------
  interface PR {
    number: number;
    title: string;
    state: string;
    head: { ref: string };
    base: { ref: string };
    created_at: string;
    html_url?: string;
  }
  let prsData = $state<PR[] | null>(null);
  let prsError = $state<string | null>(null);
  let prsLoading = $state(false);
  let prsFetched = $state(false);

  // --------------- Branches ---------------
  interface Branch {
    name: string;
    protected: boolean;
    commit?: { sha: string };
  }
  let branchesData = $state<Branch[] | null>(null);
  let branchesError = $state<string | null>(null);
  let branchesLoading = $state(false);
  let branchesFetched = $state(false);

  // --------------- Milestones ---------------
  interface Milestone {
    number: number;
    title: string;
    state: string;
    open_issues: number;
    closed_issues: number;
    due_on: string | null;
  }
  let milestonesData = $state<Milestone[] | null>(null);
  let milestonesError = $state<string | null>(null);
  let milestonesLoading = $state(false);
  let milestonesFetched = $state(false);

  // --------------- DORA ---------------
  interface DoraData { deploymentFrequency: number; leadTime: number; changeFailureRate: number; mttr: number; grade: string; }
  let doraData = $state<DoraData | null>(null);
  let doraLoading = $state(false);
  let doraFetched = $state(false);

  // --------------- Issue Velocity ---------------
  interface WeekData { week: string; opened: number; closed: number; }
  let velocityData = $state<WeekData[] | null>(null);
  let velocityLoading = $state(false);
  let velocityFetched = $state(false);

  // --------------- Analytics ---------------
  let analyticsData = $state<Record<string, unknown>[] | null>(null);
  let analyticsLoading = $state(false);
  let analyticsFetched = $state(false);

  // --------------- CI Rerun (MR-13) ---------------
  let ciRerunLoading = $state<number | null>(null);

  function rerunWorkflow(runId: number): void {
    ciRerunLoading = runId;
    fetchWithCsrf(`/api/github/ci/${runId}/rerun`, { method: 'POST' })
      .then(r => r.json())
      .then((d: { ok?: boolean }) => {
        if (d.ok) { ciLoading = true; fetchCi(); }
        else { ciError = 'Rerun failed'; }
      })
      .catch((e: Error) => { ciError = e.message; })
      .finally(() => { ciRerunLoading = null; });
  }

  // --------------- Create Issue modal (MR-13) ---------------
  let issueModalOpen = $state(false);
  let issueFormTitle = $state('');
  let issueFormBody = $state('');
  let issueFormLabels = $state('');
  let issueFormLoading = $state(false);
  let issueFormError = $state<string | null>(null);

  function createIssue(): void {
    if (!issueFormTitle.trim()) { issueFormError = 'Title is required'; return; }
    issueFormLoading = true;
    issueFormError = null;
    fetchWithCsrf('/api/github/issues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: issueFormTitle.trim(),
        body: issueFormBody.trim() || undefined,
        labels: issueFormLabels.trim() || undefined
      })
    })
      .then(r => r.json())
      .then((d: { ok?: boolean; error?: string; data?: Issue }) => {
        if (d.ok === false) { issueFormError = d.error ?? 'Failed to create issue'; }
        else {
          issueModalOpen = false;
          issueFormTitle = '';
          issueFormBody = '';
          issueFormLabels = '';
          issuesFetched = false;
          fetchIssues();
        }
      })
      .catch((e: Error) => { issueFormError = e.message; })
      .finally(() => { issueFormLoading = false; });
  }

  // --------------- Helpers ---------------
  function formatDate(iso: string): string {
    try {
      return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch { return iso; }
  }

  function shortSha(sha: string | undefined): string {
    return sha ? sha.slice(0, 7) : '';
  }

  // --------------- Fetch functions ---------------
  function fetchCi(): void {
    ciLoading = true;
    ciError = null;
    ciNotConfigured = false;
    fetch('/api/github/ci')
      .then(r => r.json())
      .then((d: { ok?: boolean; configured?: boolean; error?: string; data?: CiRun[]; runs?: CiRun[] } | CiRun[]) => {
        if (!Array.isArray(d) && d.ok === false) {
          if (d.configured === false) { ciNotConfigured = true; }
          else { ciError = d.error ?? 'GitHub API error'; }
        } else {
          ciData = Array.isArray(d) ? d : (d.data ?? d.runs ?? []);
        }
      })
      .catch((e: Error) => { ciError = e.message; })
      .finally(() => { ciLoading = false; });
  }

  function fetchIssues(): void {
    if (issuesFetched) return;
    issuesFetched = true;
    issuesLoading = true;
    issuesError = null;
    fetch('/api/github/issues')
      .then(r => r.json())
      .then((d: { ok?: boolean; configured?: boolean; error?: string; data?: Issue[] } | Issue[]) => {
        if (!Array.isArray(d) && d.ok === false) {
          if ((d as { configured?: boolean }).configured === false) { issuesError = 'Configure GitHub token in settings.local.json -> secrets.github_token'; }
          else { issuesError = (d as { error?: string }).error ?? 'GitHub API error'; }
        } else {
          issuesData = Array.isArray(d) ? d : (d.data ?? []);
        }
      })
      .catch((e: Error) => { issuesError = e.message; })
      .finally(() => { issuesLoading = false; });
  }

  function fetchPRs(): void {
    if (prsFetched) return;
    prsFetched = true;
    prsLoading = true;
    prsError = null;
    fetch('/api/github/prs')
      .then(r => r.json())
      .then((d: { ok?: boolean; configured?: boolean; error?: string; data?: PR[] } | PR[]) => {
        if (!Array.isArray(d) && d.ok === false) {
          if ((d as { configured?: boolean }).configured === false) { prsError = 'Configure GitHub token in settings.local.json -> secrets.github_token'; }
          else { prsError = (d as { error?: string }).error ?? 'GitHub API error'; }
        } else {
          prsData = Array.isArray(d) ? d : (d.data ?? []);
        }
      })
      .catch((e: Error) => { prsError = e.message; })
      .finally(() => { prsLoading = false; });
  }

  function fetchBranches(): void {
    if (branchesFetched) return;
    branchesFetched = true;
    branchesLoading = true;
    branchesError = null;
    fetch('/api/github/branches')
      .then(r => r.json())
      .then((d: { ok?: boolean; configured?: boolean; error?: string; data?: Branch[] } | Branch[]) => {
        if (!Array.isArray(d) && d.ok === false) {
          if ((d as { configured?: boolean }).configured === false) { branchesError = 'Configure GitHub token in settings.local.json -> secrets.github_token'; }
          else { branchesError = (d as { error?: string }).error ?? 'GitHub API error'; }
        } else {
          branchesData = Array.isArray(d) ? d : (d.data ?? []);
        }
      })
      .catch((e: Error) => { branchesError = e.message; })
      .finally(() => { branchesLoading = false; });
  }

  function fetchMilestones(): void {
    if (milestonesFetched) return;
    milestonesFetched = true;
    milestonesLoading = true;
    milestonesError = null;
    fetch('/api/github/milestones')
      .then(r => r.json())
      .then((d: { ok?: boolean; configured?: boolean; error?: string; data?: Milestone[] } | Milestone[]) => {
        if (!Array.isArray(d) && d.ok === false) {
          if ((d as { configured?: boolean }).configured === false) { milestonesError = 'Configure GitHub token in settings.local.json -> secrets.github_token'; }
          else { milestonesError = (d as { error?: string }).error ?? 'GitHub API error'; }
        } else {
          milestonesData = Array.isArray(d) ? d : (d.data ?? []);
        }
      })
      .catch((e: Error) => { milestonesError = e.message; })
      .finally(() => { milestonesLoading = false; });
  }

  function fetchDora(): void {
    if (doraFetched) return;
    doraFetched = true;
    doraLoading = true;
    fetch('/api/github/dora')
      .then(r => r.json())
      .then((d: { ok?: boolean; error?: string; data?: DoraData }) => {
        if (d.ok === false) { doraData = null; }
        else { doraData = (d.data ?? null) as DoraData | null; }
      })
      .catch(() => { doraData = null; })
      .finally(() => { doraLoading = false; });
  }

  function fetchVelocity(): void {
    if (velocityFetched) return;
    velocityFetched = true;
    velocityLoading = true;
    fetch('/api/github/issue-velocity')
      .then(r => r.json())
      .then((d: { ok?: boolean; error?: string; data?: { weeks: WeekData[] } }) => {
        if (d.ok === false) { velocityData = null; }
        else { velocityData = d.data?.weeks ?? null; }
      })
      .catch(() => { velocityData = null; })
      .finally(() => { velocityLoading = false; });
  }

  function fetchAnalytics(): void {
    if (analyticsFetched) return;
    analyticsFetched = true;
    analyticsLoading = true;
    fetch('/api/github/analytics')
      .then(r => r.json())
      .then((d: { ok?: boolean; error?: string; data?: { rows: Record<string, unknown>[] } }) => {
        if (d.ok === false) { analyticsData = null; }
        else { analyticsData = d.data?.rows ?? null; }
      })
      .catch(() => { analyticsData = null; })
      .finally(() => { analyticsLoading = false; });
  }

  // --------------- Tab activation & lazy fetch ---------------
  function activateTab(tab: SubTab): void {
    activeSubTab = tab;
    if (tab === 'issues') fetchIssues();
    else if (tab === 'prs') fetchPRs();
    else if (tab === 'branches') fetchBranches();
    else if (tab === 'milestones') fetchMilestones();
    else if (tab === 'dora') fetchDora();
    else if (tab === 'velocity') fetchVelocity();
    else if (tab === 'analytics') fetchAnalytics();
  }

  // CI fetches on mount + auto-refresh every 30s (MR-03)
  $effect(() => {
    fetchCi();
    const timer = setInterval(fetchCi, 30000);
    return () => clearInterval(timer);
  });

  const SUB_TABS: { id: SubTab; label: string }[] = [
    { id: 'ci',         label: 'CI' },
    { id: 'issues',     label: 'Issues' },
    { id: 'prs',        label: 'PRs' },
    { id: 'branches',   label: 'Branches' },
    { id: 'milestones', label: 'Milestones' },
    { id: 'dora',       label: 'DORA' },
    { id: 'velocity',   label: 'Velocity' },
    { id: 'analytics',  label: 'Analytics' },
  ];

  const latestRun = $derived(ciData && ciData.length > 0 ? ciData[0] : null);

  // C-08: Ensure label chips with bright colors are darkened for WCAG AA compliance
  function ensureContrast(hex: string): string {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    // Relative luminance (WCAG formula)
    const lum = (v: number): number => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const L = 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);
    // If color is bright (luminance > 0.35), darken to 70% brightness
    if (L > 0.35) {
      const dr = Math.round(r * 0.55);
      const dg = Math.round(g * 0.55);
      const db = Math.round(b * 0.55);
      return `rgb(${dr},${dg},${db})`;
    }
    return `#${hex}`;
  }
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && issueModalOpen && !issueFormLoading) issueModalOpen = false; }} />

<section class="github-panel" aria-label="GitHub Panel">
  <header class="panel-header">
    <div class="panel-title-row">
      <svg class="icon-gh" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
      </svg>
      <h2 class="panel-title">GitHub</h2>
    </div>
    <nav class="sub-tabs" aria-label="GitHub sub-sections">
      {#each SUB_TABS as tab}
        <button
          class="sub-tab"
          class:active={activeSubTab === tab.id}
          role="tab"
          aria-selected={activeSubTab === tab.id}
          aria-controls="gh-panel-{tab.id}"
          onclick={() => activateTab(tab.id)}
        >{tab.label}</button>
      {/each}
    </nav>
  </header>

  <div class="panel-body">

    <!-- CI Tab -->
    {#if activeSubTab === 'ci'}
      <div id="gh-panel-ci" role="tabpanel" aria-label="CI Runs">
        {#if ciNotConfigured}
          <div class="config-notice" role="alert">
            Configure GitHub token in <code>settings.local.json</code> &rarr; <code>secrets.github_token</code>
          </div>
        {:else if ciLoading}
          <div class="loading-state" role="status" aria-live="polite">Loading CI runs&hellip;</div>
        {:else if ciError}
          <div class="error-state" role="alert">{ciError}</div>
        {:else if ciData && ciData.length > 0}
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
                {#each ciData as run (run.id)}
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
                          disabled={ciRerunLoading === run.id}
                          aria-label="Rerun workflow {run.name}"
                        >
                          {ciRerunLoading === run.id ? 'Rerunning...' : 'Rerun'}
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

    <!-- Issues Tab -->
    {:else if activeSubTab === 'issues'}
      <div id="gh-panel-issues" role="tabpanel" aria-label="Issues">
        <div class="tab-toolbar">
          <button class="btn-new-issue" onclick={() => { issueModalOpen = true; issueFormError = null; }} aria-label="Create new issue">+ New Issue</button>
        </div>
        {#if issuesLoading}
          <div class="loading-state" role="status" aria-live="polite">Loading&hellip;</div>
        {:else if issuesError}
          <div class="error-state" role="alert">{issuesError}</div>
        {:else if issuesData && issuesData.length > 0}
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
                {#each issuesData as issue (issue.number)}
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
        {:else if issuesData}
          <div class="empty-state" role="status">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9 9h.01M15 9h.01M9 13s1 2 3 2 3-2 3-2"/></svg>
            <span>No issues found.</span>
          </div>
        {/if}
      </div>

    <!-- PRs Tab -->
    {:else if activeSubTab === 'prs'}
      <div id="gh-panel-prs" role="tabpanel" aria-label="Pull Requests">
        {#if prsLoading}
          <div class="loading-state" role="status" aria-live="polite">Loading&hellip;</div>
        {:else if prsError}
          <div class="error-state" role="alert">{prsError}</div>
        {:else if prsData && prsData.length > 0}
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
                {#each prsData as pr (pr.number)}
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
        {:else if prsData}
          <div class="empty-state" role="status">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 9a9 9 0 0 0 9 9"/></svg>
            <span>No pull requests found.</span>
          </div>
        {/if}
      </div>

    <!-- Branches Tab -->
    {:else if activeSubTab === 'branches'}
      <div id="gh-panel-branches" role="tabpanel" aria-label="Branches">
        {#if branchesLoading}
          <div class="loading-state" role="status" aria-live="polite">Loading&hellip;</div>
        {:else if branchesError}
          <div class="error-state" role="alert">{branchesError}</div>
        {:else if branchesData && branchesData.length > 0}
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
                {#each branchesData as branch (branch.name)}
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
        {:else if branchesData}
          <div class="empty-state" role="status">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>
            <span>No branches found.</span>
          </div>
        {/if}
      </div>

    <!-- Milestones Tab -->
    {:else if activeSubTab === 'milestones'}
      <div id="gh-panel-milestones" role="tabpanel" aria-label="Milestones">
        {#if milestonesLoading}
          <div class="loading-state" role="status" aria-live="polite">Loading&hellip;</div>
        {:else if milestonesError}
          <div class="error-state" role="alert">{milestonesError}</div>
        {:else if milestonesData && milestonesData.length > 0}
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
                {#each milestonesData as ms (ms.number)}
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
        {:else if milestonesData}
          <div class="empty-state" role="status">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 6l9-4 9 4v6c0 5-4 9-9 10C7 21 3 17 3 12V6z"/></svg>
            <span>No milestones found.</span>
          </div>
        {/if}
      </div>

    <!-- DORA Tab -->
    {:else if activeSubTab === 'dora'}
      <div id="gh-panel-dora" role="tabpanel" aria-label="DORA Metrics">
        {#if doraLoading}
          <div class="loading-state" role="status" aria-live="polite">Loading DORA metrics&hellip;</div>
        {:else}
          <DoraDashboard data={doraData} loading={doraLoading} />
        {/if}
      </div>

    <!-- Velocity Tab -->
    {:else if activeSubTab === 'velocity'}
      <div id="gh-panel-velocity" role="tabpanel" aria-label="Issue Velocity">
        {#if velocityLoading}
          <div class="loading-state" role="status" aria-live="polite">Loading velocity data&hellip;</div>
        {:else}
          <IssueVelocity data={velocityData} loading={velocityLoading} />
        {/if}
      </div>

    <!-- Analytics Tab -->
    {:else if activeSubTab === 'analytics'}
      <div id="gh-panel-analytics" role="tabpanel" aria-label="Analytics Export">
        {#if analyticsLoading}
          <div class="loading-state" role="status" aria-live="polite">Loading analytics&hellip;</div>
        {:else}
          <AnalyticsExport data={analyticsData} loading={analyticsLoading} title="GitHub Analytics" />
        {/if}
      </div>
    {/if}

  </div>

  <!-- MR-13: Create Issue modal -->
  {#if issueModalOpen}
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Create new issue">
      <div class="modal-card">
        <h3 class="modal-title">New Issue</h3>
        {#if issueFormError}
          <p class="modal-error" role="alert">{issueFormError}</p>
        {/if}
        <label class="form-label" for="issue-title">Title <span class="req">*</span></label>
        <input id="issue-title" class="form-input" type="text" placeholder="Issue title" bind:value={issueFormTitle} disabled={issueFormLoading} />
        <label class="form-label" for="issue-body">Description</label>
        <textarea id="issue-body" class="form-textarea" placeholder="Describe the issue..." bind:value={issueFormBody} disabled={issueFormLoading} rows={4}></textarea>
        <label class="form-label" for="issue-labels">Labels <span class="form-hint">(comma-separated)</span></label>
        <input id="issue-labels" class="form-input" type="text" placeholder="bug, enhancement" bind:value={issueFormLabels} disabled={issueFormLoading} />
        <div class="modal-actions">
          <button class="btn-cancel" onclick={() => { issueModalOpen = false; }} disabled={issueFormLoading}>Cancel</button>
          <button class="btn-submit" onclick={createIssue} disabled={issueFormLoading || !issueFormTitle.trim()}>
            {issueFormLoading ? 'Creating...' : 'Create Issue'}
          </button>
        </div>
      </div>
    </div>
  {/if}
</section>

<style>
  .github-panel {
    background: var(--mais-bg-elevated-soft, rgba(22, 22, 52, 0.92));
    border: 1px solid var(--db-card-border, rgba(30, 144, 255, 0.14));
    border-radius: var(--mais-radius-md, 8px);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-height: 0;
    position: relative;
  }

  .panel-header {
    background: var(--mais-bg-elevated, rgba(16, 16, 40, 0.95));
    border-bottom: 1px solid var(--db-border, rgba(255, 255, 255, 0.12));
    padding: 10px 16px 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex-shrink: 0;
  }

  .panel-title-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .icon-gh { color: var(--db-text-dim, rgba(255, 255, 255, 0.70)); flex-shrink: 0; }

  .panel-title {
    font-family: 'DM Sans', sans-serif;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--db-text, rgba(255, 255, 255, 0.92));
    margin: 0;
  }

  .sub-tabs {
    display: flex;
    gap: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .sub-tabs::-webkit-scrollbar { display: none; }

  .sub-tab {
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    color: var(--db-text-mute, rgba(255, 255, 255, 0.45));
    font-family: 'DM Sans', sans-serif;
    font-size: 0.875rem;
    font-weight: 500;
    padding: 6px 12px;
    cursor: pointer;
    white-space: nowrap;
    transition: color 0.12s, border-color 0.12s;
  }
  .sub-tab:hover { color: var(--db-text, rgba(255, 255, 255, 0.92)); }
  .sub-tab.active {
    color: var(--mais-blue, #1E90FF);
    border-bottom-color: var(--mais-blue, #1E90FF);
    font-weight: 600;
  }
  .sub-tab:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--mais-blue, #1E90FF); }

  .panel-body {
    padding: 16px;
    overflow-y: auto;
    flex: 1;
    min-height: 0;
  }
  .panel-body::-webkit-scrollbar { width: 5px; }
  .panel-body::-webkit-scrollbar-track { background: transparent; }
  .panel-body::-webkit-scrollbar-thumb { background: var(--db-card-border, rgba(30, 144, 255, 0.14)); border-radius: 3px; }

  /* Config / error / loading / empty notices */
  .config-notice {
    font-size: 0.8rem;
    color: var(--os-warning-text);
    background: var(--os-warning-subtle);
    border: 1px solid var(--os-wash-warning);
    border-radius: var(--mais-radius-sm, 4px);
    padding: 10px 14px;
    line-height: 1.5;
  }
  .config-notice code {
    font-family: 'Courier New', monospace;
    color: var(--mais-blue);
    background: var(--os-accent-subtle);
    padding: 1px 4px;
    border-radius: 3px;
  }

  .loading-state {
    font-size: 0.8rem;
    color: var(--db-text-mute, rgba(255, 255, 255, 0.45));
    padding: 12px 0;
  }

  .error-state {
    font-size: 0.8rem;
    color: var(--mais-error, #E63946);
    background: var(--os-error-subtle);
    border: 1px solid var(--os-wash-error);
    border-radius: var(--mais-radius-sm, 4px);
    padding: 10px 14px;
  }

  .empty-state {
    font-size: 0.8rem;
    color: var(--db-text-mute, rgba(255, 255, 255, 0.62));
    padding: 20px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .empty-state svg { color: var(--db-text-faint, rgba(255, 255, 255, 0.45)); }

  /* Latest badge row */
  .latest-badge-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
  }
  .section-label {
    font-size: 0.75rem;
    color: var(--db-text-mute, rgba(255, 255, 255, 0.45));
    font-weight: 500;
  }

  /* Table */
  .table-wrap {
    overflow-x: auto;
    border-radius: var(--mais-radius-sm, 4px);
    border: 1px solid var(--db-border, rgba(255, 255, 255, 0.12));
  }

  .data-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.78rem;
    font-family: 'DM Sans', sans-serif;
  }

  .data-table th {
    text-align: left;
    padding: 8px 12px;
    color: var(--db-text-mute, rgba(255, 255, 255, 0.45));
    font-weight: 600;
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    background: var(--db-sunken, rgba(0, 0, 0, 0.15));
    border-bottom: 1px solid var(--db-border, rgba(255, 255, 255, 0.12));
    white-space: nowrap;
  }

  .data-table td {
    padding: 8px 12px;
    color: var(--db-text, rgba(255, 255, 255, 0.92));
    border-bottom: 1px solid var(--db-border-sub, rgba(255, 255, 255, 0.06));
    vertical-align: middle;
  }

  .data-table tbody tr:last-child td { border-bottom: none; }

  .data-table tbody tr:hover td {
    background: var(--db-hover, rgba(255, 255, 255, 0.05));
  }

  .td-name { max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .td-branch, .td-date { white-space: nowrap; }
  .td-num { color: var(--db-text-dim, rgba(255, 255, 255, 0.70)); text-align: right; font-variant-numeric: tabular-nums; }
  .td-labels { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }

  .mono {
    font-family: 'Courier New', monospace;
    font-size: 0.72rem;
    color: var(--mais-cyan);
    background: var(--os-cyan-subtle);
    padding: 1px 5px;
    border-radius: 3px;
  }
  .sha { color: var(--db-text-dim, rgba(255, 255, 255, 0.70)); background: rgba(255, 255, 255, 0.06); }

  .row-link {
    font-size: 0.72rem;
    color: var(--mais-blue, #1E90FF);
    text-decoration: none;
    border-bottom: 1px solid transparent;
    transition: border-color 0.12s;
  }
  .row-link:hover { border-bottom-color: var(--mais-blue, #1E90FF); }
  .row-link:focus-visible { outline: 2px solid var(--mais-blue, #1E90FF); outline-offset: 2px; border-radius: 2px; }

  /* State pills */
  .state-pill {
    display: inline-block;
    font-size: 0.68rem;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 100px;
    text-transform: lowercase;
    white-space: nowrap;
  }
  .state-open        { color: var(--mais-green, #22c55e); background: rgba(34, 197, 94, 0.12); }
  .state-closed      { color: var(--db-text-mute, rgba(255,255,255,0.45)); background: rgba(255,255,255,0.07); }
  .state-merged      { color: var(--mais-purple, #A78BFA); background: rgba(167, 139, 250, 0.12); }
  .state-protected   { color: var(--mais-amber, #FFCC44); background: rgba(255, 204, 68, 0.12); }
  .state-locked      { color: var(--mais-amber, #FFCC44); background: rgba(255, 204, 68, 0.12); display: inline-flex; align-items: center; gap: 4px; }
  .state-unprotected { color: var(--db-text-mute, rgba(255,255,255,0.62)); background: rgba(255,255,255,0.07); }

  /* Label chips */
  .lbl-chip {
    font-size: 0.65rem;
    font-weight: 600;
    padding: 1px 6px;
    border-radius: 100px;
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .sub-tab, .row-link { transition: none; }
  }

  /* MR-13: Create Issue toolbar + modal */
  .tab-toolbar {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 12px;
  }
  .btn-new-issue {
    background: var(--mais-blue, #1E90FF);
    color: var(--mais-white);
    border: none;
    border-radius: var(--mais-radius-sm, 4px);
    font-family: 'DM Sans', sans-serif;
    font-size: 0.75rem;
    font-weight: 600;
    padding: 5px 12px;
    cursor: pointer;
    transition: opacity 0.12s;
  }
  .btn-new-issue:hover { opacity: 0.85; }
  .btn-new-issue:focus-visible { outline: 2px solid var(--mais-blue, #1E90FF); outline-offset: 2px; }

  .modal-backdrop {
    position: absolute;
    inset: 0;
    background: var(--os-backdrop, rgba(0, 0, 0, 0.55));
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: var(--z-modal);
    border-radius: var(--mais-radius-md, 8px);
  }
  .modal-card {
    background: var(--mais-bg-elevated, rgba(16, 16, 40, 0.98));
    border: 1px solid var(--db-card-border, rgba(30, 144, 255, 0.22));
    border-radius: var(--mais-radius-md, 8px);
    padding: 20px 24px;
    width: min(400px, 90%);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .modal-title {
    font-family: 'DM Sans', sans-serif;
    font-size: 0.9rem;
    font-weight: 700;
    color: var(--db-text, rgba(255, 255, 255, 0.92));
    margin: 0 0 4px;
  }
  .modal-error {
    font-size: 0.75rem;
    color: var(--mais-error, #E63946);
    background: var(--os-error-subtle);
    border: 1px solid var(--os-wash-error);
    border-radius: 4px;
    padding: 6px 10px;
    margin: 0;
  }
  .form-label {
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--db-text-mute, rgba(255, 255, 255, 0.45));
    font-family: 'DM Sans', sans-serif;
  }
  .req { color: var(--mais-error, #E63946); }
  .form-hint { font-weight: 400; color: var(--db-text-faint, rgba(255, 255, 255, 0.28)); }
  .form-input, .form-textarea {
    background: var(--db-sunken, rgba(0, 0, 0, 0.25));
    border: 1px solid var(--db-border, rgba(255, 255, 255, 0.12));
    border-radius: 4px;
    color: var(--db-text, rgba(255, 255, 255, 0.92));
    font-family: 'DM Sans', sans-serif;
    font-size: 0.8rem;
    padding: 7px 10px;
    width: 100%;
    box-sizing: border-box;
    transition: border-color 0.12s;
  }
  .form-input:focus, .form-textarea:focus { outline: none; border-color: var(--mais-blue); }
  .form-input:disabled, .form-textarea:disabled { opacity: 0.5; cursor: not-allowed; }
  .form-textarea { resize: vertical; min-height: 80px; }
  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 4px;
  }
  .btn-cancel {
    background: transparent;
    border: 1px solid var(--db-border, rgba(255, 255, 255, 0.12));
    color: var(--db-text-mute, rgba(255, 255, 255, 0.45));
    border-radius: 4px;
    font-family: 'DM Sans', sans-serif;
    font-size: 0.75rem;
    font-weight: 500;
    padding: 6px 14px;
    cursor: pointer;
    transition: color 0.12s, border-color 0.12s;
  }
  .btn-cancel:hover { color: var(--db-text, rgba(255, 255, 255, 0.92)); border-color: rgba(255, 255, 255, 0.25); }
  .btn-submit {
    background: var(--mais-blue, #1E90FF);
    border: none;
    color: var(--mais-white);
    border-radius: 4px;
    font-family: 'DM Sans', sans-serif;
    font-size: 0.75rem;
    font-weight: 600;
    padding: 6px 14px;
    cursor: pointer;
    transition: opacity 0.12s;
  }
  .btn-submit:hover:not(:disabled) { opacity: 0.85; }
  .btn-submit:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    background: var(--db-border, rgba(255, 255, 255, 0.12));
    color: var(--db-text-mute, rgba(255, 255, 255, 0.62));
  }
  .btn-rerun {
    background: var(--os-surface-variant, #2a2a5a);
    color: var(--os-info, #1e90ff);
    border: 1px solid var(--os-info, #1e90ff);
    border-radius: 4px;
    padding: 2px 8px;
    font-size: 0.75rem;
    cursor: pointer;
    transition: background 0.15s;
  }
  .btn-rerun:hover:not(:disabled) { background: var(--os-info, #1e90ff); color: var(--mais-white); }
  .btn-rerun:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
