<script lang="ts">
  import type { EventBus } from '../../../ipc/types';
  import { type CiRun, type Issue, type PR, type Branch, type Milestone, type DoraData, type WeekData } from '../api/githubApi';
  import DoraDashboard from './DoraDashboard.svelte';
  import IssueVelocity from './IssueVelocity.svelte';
  import AnalyticsExport from './AnalyticsExport.svelte';
  import GitHubCiTab from './GitHubCiTab.svelte';
  import GitHubIssuesTab from './GitHubIssuesTab.svelte';
  import GitHubPrsTab from './GitHubPrsTab.svelte';
  import GitHubBranchesTab from './GitHubBranchesTab.svelte';
  import GitHubMilestonesTab from './GitHubMilestonesTab.svelte';

  interface Props { bus: EventBus; }
  const { bus: _bus }: Props = $props();

  type SubTab = 'ci' | 'issues' | 'prs' | 'branches' | 'milestones' | 'dora' | 'velocity' | 'analytics';
  let activeSubTab = $state<SubTab>('ci');

  const SUB_TABS: { id: SubTab; label: string }[] = [
    { id: 'ci', label: 'CI' },
    { id: 'issues', label: 'Issues' },
    { id: 'prs', label: 'PRs' },
    { id: 'branches', label: 'Branches' },
    { id: 'milestones', label: 'Milestones' },
    { id: 'dora', label: 'DORA' },
    { id: 'velocity', label: 'Velocity' },
    { id: 'analytics', label: 'Analytics' },
  ];

  type FetchState<T> = { data: T | null; error: string | null; loading: boolean; fetched: boolean };
  type CiState = { data: CiRun[] | null; error: string | null; loading: boolean; notConfigured: boolean };

  const ci = $state<CiState>({ data: null, error: null, loading: true, notConfigured: false });
  const issues = $state<FetchState<Issue[]>>({ data: null, error: null, loading: false, fetched: false });
  const prs = $state<FetchState<PR[]>>({ data: null, error: null, loading: false, fetched: false });
  const branches = $state<FetchState<Branch[]>>({ data: null, error: null, loading: false, fetched: false });
  const milestones = $state<FetchState<Milestone[]>>({ data: null, error: null, loading: false, fetched: false });
  const dora = $state<FetchState<DoraData>>({ data: null, error: null, loading: false, fetched: false });
  const velocity = $state<FetchState<WeekData[]>>({ data: null, error: null, loading: false, fetched: false });
  const analytics = $state<FetchState<Record<string, unknown>[]>>({ data: null, error: null, loading: false, fetched: false });

  async function fetchCi(): Promise<void> {
    ci.loading = true;
    ci.error = null;
    ci.notConfigured = false;
    try {
      const res = await fetch('/api/github/ci');
      const d = (await res.json()) as { ok?: boolean; configured?: boolean; error?: string; data?: CiRun[]; runs?: CiRun[] } | CiRun[];
      if (!Array.isArray(d) && d.ok === false) {
        if (d.configured === false) ci.notConfigured = true;
        else ci.error = d.error ?? 'GitHub API error';
      } else {
        ci.data = Array.isArray(d) ? d : (d.data ?? d.runs ?? []);
      }
    } catch (e) {
      ci.error = e instanceof Error ? e.message : 'Failed to fetch';
    } finally {
      ci.loading = false;
    }
  }

  async function fetchGeneric<T>(url: string, state: FetchState<T>): Promise<void> {
    if (state.fetched) return;
    state.fetched = true;
    state.loading = true;
    state.error = null;
    try {
      const res = await fetch(url);
      const d = await res.json() as T | { ok?: boolean; configured?: boolean; error?: string; data?: T };
      if (!Array.isArray(d) && d && typeof d === 'object' && 'ok' in d && d.ok === false) {
        state.data = null;
        state.error = d.error
          ?? (d.configured === false ? 'GitHub token not configured' : 'GitHub API error');
        return;
      }
      state.data = (Array.isArray(d) ? (d as unknown as T) : (d as { data?: T }).data ?? null);
    } catch (e) {
      state.error = e instanceof Error ? e.message : 'Failed to fetch';
    } finally {
      state.loading = false;
    }
  }

  async function fetchDora(): Promise<void> {
    if (dora.fetched) return;
    dora.fetched = true;
    dora.loading = true;
    try {
      const res = await fetch('/api/github/dora');
      dora.data = (await res.json()) as DoraData | null;
    } catch {
      dora.data = null;
    } finally {
      dora.loading = false;
    }
  }

  async function fetchVelocity(): Promise<void> {
    if (velocity.fetched) return;
    velocity.fetched = true;
    velocity.loading = true;
    try {
      const res = await fetch('/api/github/issue-velocity');
      const d = (await res.json()) as { weeks?: WeekData[] };
      velocity.data = d?.weeks ?? null;
    } catch {
      velocity.data = null;
    } finally {
      velocity.loading = false;
    }
  }

  async function fetchAnalytics(): Promise<void> {
    if (analytics.fetched) return;
    analytics.fetched = true;
    analytics.loading = true;
    try {
      const res = await fetch('/api/github/analytics');
      const d = (await res.json()) as { rows?: Record<string, unknown>[] };
      analytics.data = d?.rows ?? null;
    } catch {
      analytics.data = null;
    } finally {
      analytics.loading = false;
    }
  }

  function activateTab(tab: SubTab): void {
    activeSubTab = tab;
    if (tab === 'ci') fetchCi();
    else if (tab === 'issues') fetchGeneric('/api/github/issues', issues);
    else if (tab === 'prs') fetchGeneric('/api/github/prs', prs);
    else if (tab === 'branches') fetchGeneric('/api/github/branches', branches);
    else if (tab === 'milestones') fetchGeneric('/api/github/milestones', milestones);
    else if (tab === 'dora') fetchDora();
    else if (tab === 'velocity') fetchVelocity();
    else if (tab === 'analytics') fetchAnalytics();
  }

  $effect(() => {
    fetchCi();
    const timer = setInterval(fetchCi, 30000);
    return () => clearInterval(timer);
  });
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') { e.preventDefault(); activateTab('ci'); } }} />

<section class="github-panel" aria-label="GitHub Panel">
  <header class="panel-header">
    <div class="panel-title-row">
      <svg class="icon-gh" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
      </svg>
      <h2 class="panel-title">GitHub</h2>
    </div>
    <nav class="sub-tabs" role="tablist" aria-label="GitHub sub-sections">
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
    {#if activeSubTab === 'ci'}
      <GitHubCiTab runs={ci.data} loading={ci.loading} error={ci.error} notConfigured={ci.notConfigured} onRefresh={fetchCi} />
    {:else if activeSubTab === 'issues'}
      <GitHubIssuesTab issues={issues.data} loading={issues.loading} error={issues.error} onRefresh={() => fetchGeneric('/api/github/issues', issues)} />
    {:else if activeSubTab === 'prs'}
      <GitHubPrsTab prs={prs.data} loading={prs.loading} error={prs.error} />
    {:else if activeSubTab === 'branches'}
      <GitHubBranchesTab branches={branches.data} loading={branches.loading} error={branches.error} />
    {:else if activeSubTab === 'milestones'}
      <GitHubMilestonesTab milestones={milestones.data} loading={milestones.loading} error={milestones.error} />
    {:else if activeSubTab === 'dora'}
      <div id="gh-panel-dora" role="tabpanel" aria-label="DORA Metrics">
        {#if dora.loading}
          <div class="loading-state" role="status" aria-live="polite">Loading DORA metrics&hellip;</div>
        {:else}
          <DoraDashboard data={dora.data} loading={dora.loading} />
        {/if}
      </div>
    {:else if activeSubTab === 'velocity'}
      <div id="gh-panel-velocity" role="tabpanel" aria-label="Issue Velocity">
        {#if velocity.loading}
          <div class="loading-state" role="status" aria-live="polite">Loading velocity data&hellip;</div>
        {:else}
          <IssueVelocity data={velocity.data} loading={velocity.loading} />
        {/if}
      </div>
    {:else if activeSubTab === 'analytics'}
      <div id="gh-panel-analytics" role="tabpanel" aria-label="Analytics Export">
        {#if analytics.loading}
          <div class="loading-state" role="status" aria-live="polite">Loading analytics&hellip;</div>
        {:else}
          <AnalyticsExport data={analytics.data} loading={analytics.loading} title="GitHub Analytics" />
        {/if}
      </div>
    {/if}
  </div>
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
  .panel-title-row { display: flex; align-items: center; gap: 8px; }
  .icon-gh { color: var(--db-text-dim, rgba(255, 255, 255, 0.70)); flex-shrink: 0; }
  .panel-title {
    font-family: 'DM Sans', sans-serif;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--db-text, rgba(255, 255, 255, 0.92));
    margin: 0;
  }
  .sub-tabs { display: flex; gap: 0; overflow-x: auto; scrollbar-width: none; }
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
  .loading-state {
    padding: 20px 12px;
    text-align: center;
    color: var(--db-text-dim);
    font-size: var(--mais-text-sm);
  }
</style>
