<script lang="ts">
  // MaiStackGit: standalone WebOS window app for Git operations.
  // Tabs: Status | Diff | Log | Branches
  // Adapter: ShellGitAdapter (PORT-004) via /api/shell/exec with explicit timeouts.

  import { onMount, onDestroy } from 'svelte';
  import type { EventBus } from '../../ipc/types';
  import { SettingsService } from '../../services/SettingsService';
  import { getMaisRoot } from '../../services/MaisPathService';
  import { ShellGitAdapter } from './providers/ShellGitAdapter';
  import type { GitStatus, GitCommit, GitBranchInfo, GitFile } from './providers/ShellGitAdapter';
  import './maistack.css';

  interface Props {
    bus: EventBus;
    windowId?: string;
  }

  const { bus, windowId }: Props = $props();

  type ThemeMode = 'light' | 'dark';
  type GitTab = 'status' | 'diff' | 'log' | 'branches';

  // ── Theme ─────────────────────────────────────────────────────────────────
  let theme = $state<ThemeMode>((SettingsService.getSync('theme') as ThemeMode | null) ?? 'light');
  const unsubTheme = bus.on('theme:change', (ev: { mode: ThemeMode }) => { theme = ev.mode; });

  // ── State ─────────────────────────────────────────────────────────────────
  let activeTab = $state<GitTab>('status');
  let gitStatus = $state<GitStatus | null>(null);
  let diffOutput = $state<string>('');
  let diffSelectedFile = $state<string | null>(null);
  let logCommits = $state<GitCommit[]>([]);
  let branchInfo = $state<GitBranchInfo | null>(null);
  let commitMessage = $state('');
  let newBranchName = $state('');

  let loading = $state(false);
  let error = $state<string | null>(null);
  let opLoading = $state(false);
  let opError = $state<string | null>(null);

  const maisRoot = getMaisRoot();
  const adapter = new ShellGitAdapter(maisRoot);

  // ── Data loading ──────────────────────────────────────────────────────────
  async function loadStatus(): Promise<void> {
    loading = true;
    error = null;
    try {
      gitStatus = await adapter.status();
    } catch (e) {
      error = e instanceof Error ? e.message : 'Failed to load git status';
    } finally {
      loading = false;
    }
  }

  async function loadDiff(file?: string): Promise<void> {
    loading = true;
    error = null;
    try {
      diffOutput = await adapter.diff(file);
      if (file) diffSelectedFile = file;
    } catch (e) {
      error = e instanceof Error ? e.message : 'Failed to load diff';
    } finally {
      loading = false;
    }
  }

  async function loadLog(): Promise<void> {
    loading = true;
    error = null;
    try {
      logCommits = await adapter.log(20);
    } catch (e) {
      error = e instanceof Error ? e.message : 'Failed to load log';
    } finally {
      loading = false;
    }
  }

  async function loadBranches(): Promise<void> {
    loading = true;
    error = null;
    try {
      branchInfo = await adapter.branches();
    } catch (e) {
      error = e instanceof Error ? e.message : 'Failed to load branches';
    } finally {
      loading = false;
    }
  }

  // ── Tab switching ─────────────────────────────────────────────────────────
  function switchTab(tab: GitTab): void {
    activeTab = tab;
    switch (tab) {
      case 'status': loadStatus(); break;
      case 'diff': loadDiff(); break;
      case 'log': loadLog(); break;
      case 'branches': loadBranches(); break;
    }
  }

  // ── Operations ────────────────────────────────────────────────────────────
  async function handleStage(file: GitFile): Promise<void> {
    opLoading = true;
    opError = null;
    try {
      await adapter.stage([file.path]);
      await loadStatus();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Stage failed';
    } finally {
      opLoading = false;
    }
  }

  async function handleUnstage(file: GitFile): Promise<void> {
    opLoading = true;
    opError = null;
    try {
      await adapter.unstage([file.path]);
      await loadStatus();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Unstage failed';
    } finally {
      opLoading = false;
    }
  }

  async function handleCommit(): Promise<void> {
    if (!commitMessage.trim()) return;
    opLoading = true;
    opError = null;
    try {
      await adapter.commit(commitMessage.trim());
      commitMessage = '';
      await loadStatus();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Commit failed';
    } finally {
      opLoading = false;
    }
  }

  async function handlePush(): Promise<void> {
    opLoading = true;
    opError = null;
    try {
      await adapter.push();
      await loadStatus();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Push failed';
    } finally {
      opLoading = false;
    }
  }

  async function handlePull(): Promise<void> {
    opLoading = true;
    opError = null;
    try {
      await adapter.pull();
      await loadStatus();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Pull failed';
    } finally {
      opLoading = false;
    }
  }

  async function handleSwitchBranch(name: string): Promise<void> {
    if (!branchInfo || name === branchInfo.current) return;
    opLoading = true;
    opError = null;
    try {
      await adapter.switchBranch(name);
      await loadBranches();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Switch branch failed';
    } finally {
      opLoading = false;
    }
  }

  async function handleCreateBranch(): Promise<void> {
    if (!newBranchName.trim()) return;
    opLoading = true;
    opError = null;
    try {
      await adapter.createBranch(newBranchName.trim());
      newBranchName = '';
      await loadBranches();
    } catch (e) {
      opError = e instanceof Error ? e.message : 'Create branch failed';
    } finally {
      opLoading = false;
    }
  }

  // ── Diff line coloring ────────────────────────────────────────────────────
  function getDiffLineClass(line: string): string {
    if (line.startsWith('+') && !line.startsWith('+++')) return 'diff-add';
    if (line.startsWith('-') && !line.startsWith('---')) return 'diff-del';
    if (line.startsWith('@@')) return 'diff-hunk';
    if (line.startsWith('diff ') || line.startsWith('index ')) return 'diff-meta';
    return '';
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  onMount(() => { loadStatus(); });
  onDestroy(() => { unsubTheme(); });
</script>

<div
  class="maistack-git maistack-app"
  class:dark={theme === 'dark'}
  data-window-id={windowId}
  role="application"
  aria-label="MaiStack Git"
>
  <!-- Toolbar -->
  <div class="git-toolbar">
    <span class="git-toolbar-title">
      {#if gitStatus}
        <strong>{gitStatus.branch}</strong>
        {#if gitStatus.ahead > 0}
          <span class="git-badge git-badge--ahead">+{gitStatus.ahead}</span>
        {/if}
        {#if gitStatus.behind > 0}
          <span class="git-badge git-badge--behind">-{gitStatus.behind}</span>
        {/if}
      {:else}
        Git
      {/if}
    </span>
    <div class="git-toolbar-actions">
      <button
        class="git-btn"
        onclick={handlePull}
        disabled={opLoading}
        title="Pull"
        aria-label="Pull"
      >Pull</button>
      <button
        class="git-btn"
        onclick={handlePush}
        disabled={opLoading}
        title="Push"
        aria-label="Push"
      >Push</button>
      <button
        class="git-btn git-btn--icon"
        onclick={() => switchTab(activeTab)}
        disabled={loading}
        aria-label="Refresh"
        title="Refresh"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
      </button>
    </div>
  </div>

  <!-- Tab bar -->
  <div class="git-tabs" role="tablist" aria-label="Git tabs">
    {#each (['status', 'diff', 'log', 'branches'] as const) as tab}
      <button
        class="git-tab"
        class:git-tab--active={activeTab === tab}
        role="tab"
        aria-selected={activeTab === tab}
        onclick={() => switchTab(tab)}
      >
        {tab.charAt(0).toUpperCase() + tab.slice(1)}
        {#if tab === 'status' && gitStatus}
          <span class="git-tab-count">
            {gitStatus.staged.length + gitStatus.unstaged.length + gitStatus.untracked.length}
          </span>
        {/if}
      </button>
    {/each}
  </div>

  <!-- Operation error banner -->
  {#if opError}
    <div class="git-op-error" role="alert">{opError}</div>
  {/if}

  <!-- Content -->
  <div class="git-content">
    {#if loading}
      <div class="git-loading" role="status" aria-live="polite">Loading...</div>
    {:else if error}
      <div class="git-error" role="alert">{error}</div>
    {:else}
      <!-- Status tab -->
      {#if activeTab === 'status' && gitStatus}
        <div class="git-status-panel">
          {#if gitStatus.staged.length > 0}
            <div class="git-section">
              <div class="git-section-header">Staged ({gitStatus.staged.length})</div>
              <ul class="git-file-list" role="list">
                {#each gitStatus.staged as file (file.path)}
                  <li class="git-file-item git-file-item--staged" role="listitem">
                    <span class="git-file-status git-file-status--{file.status}">{file.status}</span>
                    <button
                      class="git-file-path"
                      onclick={() => loadDiff(file.path)}
                      aria-label="View diff for {file.path}"
                      title={file.path}
                    >{file.path}</button>
                    <button
                      class="git-file-action"
                      onclick={() => handleUnstage(file)}
                      disabled={opLoading}
                      aria-label="Unstage {file.path}"
                    >Unstage</button>
                  </li>
                {/each}
              </ul>
            </div>
          {/if}

          {#if gitStatus.unstaged.length > 0}
            <div class="git-section">
              <div class="git-section-header">Modified ({gitStatus.unstaged.length})</div>
              <ul class="git-file-list" role="list">
                {#each gitStatus.unstaged as file (file.path)}
                  <li class="git-file-item" role="listitem">
                    <span class="git-file-status git-file-status--{file.status}">{file.status}</span>
                    <button
                      class="git-file-path"
                      onclick={() => loadDiff(file.path)}
                      aria-label="View diff for {file.path}"
                      title={file.path}
                    >{file.path}</button>
                    <button
                      class="git-file-action"
                      onclick={() => handleStage(file)}
                      disabled={opLoading}
                      aria-label="Stage {file.path}"
                    >Stage</button>
                  </li>
                {/each}
              </ul>
            </div>
          {/if}

          {#if gitStatus.untracked.length > 0}
            <div class="git-section">
              <div class="git-section-header">Untracked ({gitStatus.untracked.length})</div>
              <ul class="git-file-list" role="list">
                {#each gitStatus.untracked as path (path)}
                  <li class="git-file-item" role="listitem">
                    <span class="git-file-status git-file-status--?">?</span>
                    <span class="git-file-path git-file-path--text" title={path}>{path}</span>
                    <button
                      class="git-file-action"
                      onclick={() => handleStage({ path, status: '?' })}
                      disabled={opLoading}
                      aria-label="Stage {path}"
                    >Stage</button>
                  </li>
                {/each}
              </ul>
            </div>
          {/if}

          {#if gitStatus.staged.length === 0 && gitStatus.unstaged.length === 0 && gitStatus.untracked.length === 0}
            <div class="git-empty">Working tree clean</div>
          {/if}
        </div>
      {/if}

      <!-- Diff tab -->
      {#if activeTab === 'diff'}
        <div class="git-diff-panel">
          {#if diffOutput}
            <div class="git-diff-header">
              {#if diffSelectedFile}
                <span class="git-diff-file">{diffSelectedFile}</span>
              {:else}
                <span class="git-diff-file">All changes</span>
              {/if}
            </div>
            <div class="git-diff-content" role="region" aria-label="Diff output">
              {#each diffOutput.split('\n') as line, i (i)}
                <div class="git-diff-line {getDiffLineClass(line)}">{line || ' '}</div>
              {/each}
            </div>
          {:else}
            <div class="git-empty">No diff. Select a file from Status tab.</div>
          {/if}
        </div>
      {/if}

      <!-- Log tab -->
      {#if activeTab === 'log'}
        <div class="git-log-panel">
          {#if logCommits.length === 0}
            <div class="git-empty">No commits found</div>
          {:else}
            <ul class="git-log-list" role="list">
              {#each logCommits as commit (commit.hash)}
                <li class="git-log-item" role="listitem">
                  <span class="git-log-hash">{commit.shortHash}</span>
                  <span class="git-log-message">{commit.message}</span>
                  <span class="git-log-meta">{commit.author} &middot; {new Date(commit.timestamp).toLocaleDateString()}</span>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      {/if}

      <!-- Branches tab -->
      {#if activeTab === 'branches' && branchInfo}
        <div class="git-branches-panel">
          <div class="git-section">
            <div class="git-section-header">Local branches</div>
            <ul class="git-branch-list" role="list">
              {#each branchInfo.local as branch (branch)}
                <li
                  class="git-branch-item"
                  class:git-branch-item--current={branch === branchInfo.current}
                  role="listitem"
                >
                  <span class="git-branch-name">{branch}</span>
                  {#if branch !== branchInfo.current}
                    <button
                      class="git-file-action"
                      onclick={() => handleSwitchBranch(branch)}
                      disabled={opLoading}
                      aria-label="Switch to {branch}"
                    >Switch</button>
                  {:else}
                    <span class="git-branch-current-badge">current</span>
                  {/if}
                </li>
              {/each}
            </ul>
          </div>

          {#if branchInfo.remote.length > 0}
            <div class="git-section">
              <div class="git-section-header">Remote branches</div>
              <ul class="git-branch-list" role="list">
                {#each branchInfo.remote as branch (branch)}
                  <li class="git-branch-item" role="listitem">
                    <span class="git-branch-name git-branch-name--remote">{branch}</span>
                  </li>
                {/each}
              </ul>
            </div>
          {/if}

          <div class="git-section">
            <div class="git-section-header">New branch</div>
            <form
              class="git-new-branch-form"
              onsubmit={(e) => { e.preventDefault(); handleCreateBranch(); }}
            >
              <input
                class="git-input"
                type="text"
                bind:value={newBranchName}
                placeholder="branch-name"
                aria-label="New branch name"
              />
              <button
                class="git-btn git-btn--primary"
                type="submit"
                disabled={opLoading || !newBranchName.trim()}
              >Create</button>
            </form>
          </div>
        </div>
      {:else if activeTab === 'branches' && !branchInfo}
        <div class="git-empty">No branch data</div>
      {/if}
    {/if}
  </div>

  <!-- Commit panel — always visible at bottom -->
  <div class="git-commit-panel">
    <textarea
      class="git-commit-input"
      bind:value={commitMessage}
      placeholder="Commit message..."
      rows={2}
      aria-label="Commit message"
    ></textarea>
    <button
      class="git-btn git-btn--primary git-btn--commit"
      onclick={handleCommit}
      disabled={opLoading || !commitMessage.trim()}
      aria-label="Commit"
    >Commit</button>
  </div>
</div>

<style>
  .maistack-git {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background: var(--os-bg);
    color: var(--os-text);
    font-family: var(--os-font-ui, system-ui, sans-serif);
    font-size: 12px;
    overflow: hidden;
  }

  /* Toolbar */
  .git-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 10px;
    background: var(--os-surface);
    border-bottom: 1px solid var(--os-border);
    flex-shrink: 0;
    gap: 8px;
  }

  .git-toolbar-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--os-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  .git-toolbar-actions {
    display: flex;
    gap: 6px;
    flex-shrink: 0;
  }

  .git-badge {
    font-size: 10px;
    font-weight: 600;
    padding: 1px 5px;
    border-radius: 10px;
  }

  .git-badge--ahead { background: var(--os-success); color: var(--os-text-inverse, var(--os-bg)); }
  .git-badge--behind { background: var(--os-warning); color: var(--os-text-inverse, var(--os-bg)); }

  /* Tabs */
  .git-tabs {
    display: flex;
    border-bottom: 1px solid var(--os-border);
    flex-shrink: 0;
    background: var(--os-surface);
  }

  .git-tab {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 7px 12px;
    border: none;
    background: transparent;
    color: var(--os-text-secondary, #888);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    border-bottom: 2px solid transparent;
    transition: color 0.15s, border-color 0.15s;
    white-space: nowrap;
  }

  .git-tab:hover { color: var(--os-text); }
  .git-tab--active { color: var(--os-accent); border-bottom-color: var(--os-accent); }
  .git-tab:focus-visible { outline: 2px solid var(--os-accent); outline-offset: -2px; }

  .git-tab-count {
    font-size: 10px;
    background: var(--os-accent);
    color: var(--os-text-inverse, #fff);
    border-radius: 8px;
    padding: 0 5px;
    min-width: 16px;
    text-align: center;
  }

  /* Op error */
  .git-op-error {
    padding: 4px 10px;
    background: color-mix(in srgb, var(--os-error, #ef4444) 15%, transparent);
    color: var(--os-error, #ef4444);
    font-size: 11px;
    flex-shrink: 0;
  }

  /* Content */
  .git-content {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    min-height: 0;
  }

  .git-loading,
  .git-error,
  .git-empty {
    padding: 20px 12px;
    text-align: center;
    color: var(--os-text-secondary, #888);
    font-size: 12px;
  }

  .git-error { color: var(--os-error, #ef4444); }

  /* Sections */
  .git-section { padding: 6px 0; }

  .git-section-header {
    padding: 4px 10px;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--os-text-secondary, #888);
    background: color-mix(in srgb, var(--os-surface) 60%, transparent);
  }

  /* File list */
  .git-file-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .git-file-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px;
    min-height: 26px;
    transition: background 0.1s;
  }

  .git-file-item:hover { background: color-mix(in srgb, var(--os-accent) 6%, transparent); }

  .git-file-status {
    font-size: 10px;
    font-weight: 700;
    font-family: var(--os-font-mono, monospace);
    width: 14px;
    text-align: center;
    flex-shrink: 0;
  }

  .git-file-status--M { color: var(--os-warning, #f59e0b); }
  .git-file-status--A { color: var(--os-success, #22c55e); }
  .git-file-status--D { color: var(--os-error, #ef4444); }
  .git-file-status--R { color: var(--os-info, #3b82f6); }
  .git-file-status--\? { color: var(--os-text-secondary, #888); }

  .git-file-path {
    flex: 1;
    font-size: 11px;
    font-family: var(--os-font-mono, monospace);
    background: transparent;
    border: none;
    color: var(--os-text);
    text-align: left;
    cursor: pointer;
    padding: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  .git-file-path:hover { text-decoration: underline; color: var(--os-accent); }
  .git-file-path:focus-visible { outline: 2px solid var(--os-accent); border-radius: 2px; }
  .git-file-path--text { cursor: default; }
  .git-file-path--text:hover { text-decoration: none; color: var(--os-text); }

  .git-file-action {
    font-size: 10px;
    padding: 2px 7px;
    background: color-mix(in srgb, var(--os-accent) 15%, transparent);
    border: 1px solid var(--os-accent);
    border-radius: 4px;
    color: var(--os-accent);
    cursor: pointer;
    flex-shrink: 0;
    transition: background 0.1s;
  }

  .git-file-action:hover { background: color-mix(in srgb, var(--os-accent) 25%, transparent); }
  .git-file-action:disabled { opacity: 0.4; cursor: not-allowed; }
  .git-file-action:focus-visible { outline: 2px solid var(--os-accent); outline-offset: 1px; }

  /* Status panel staged */
  .git-file-item--staged .git-file-path { color: var(--os-success, #22c55e); }

  /* Diff panel */
  .git-diff-panel {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .git-diff-header {
    padding: 6px 10px;
    background: var(--os-surface);
    border-bottom: 1px solid var(--os-border);
    flex-shrink: 0;
  }

  .git-diff-file {
    font-family: var(--os-font-mono, monospace);
    font-size: 11px;
    color: var(--os-text-secondary, #888);
  }

  .git-diff-content {
    flex: 1;
    overflow: auto;
    padding: 4px 0;
    font-family: var(--os-font-mono, monospace);
    font-size: 11px;
    line-height: 1.5;
  }

  .git-diff-line {
    padding: 0 10px;
    white-space: pre;
    min-height: 16px;
  }

  .diff-add { background: color-mix(in srgb, var(--os-success, #22c55e) 12%, transparent); color: var(--os-success, #22c55e); }
  .diff-del { background: color-mix(in srgb, var(--os-error, #ef4444) 12%, transparent); color: var(--os-error, #ef4444); }
  .diff-hunk { color: var(--os-info, #3b82f6); }
  .diff-meta { color: var(--os-text-secondary, #888); }

  /* Log panel */
  .git-log-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .git-log-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 7px 10px;
    border-bottom: 1px solid var(--os-border);
    transition: background 0.1s;
  }

  .git-log-item:hover { background: color-mix(in srgb, var(--os-accent) 6%, transparent); }

  .git-log-hash {
    font-family: var(--os-font-mono, monospace);
    font-size: 10px;
    color: var(--os-accent);
    font-weight: 600;
  }

  .git-log-message {
    font-size: 12px;
    color: var(--os-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .git-log-meta {
    font-size: 10px;
    color: var(--os-text-secondary, #888);
  }

  /* Branches panel */
  .git-branch-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .git-branch-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 5px 10px;
    gap: 8px;
    transition: background 0.1s;
  }

  .git-branch-item:hover { background: color-mix(in srgb, var(--os-accent) 6%, transparent); }

  .git-branch-item--current { background: color-mix(in srgb, var(--os-accent) 10%, transparent); }

  .git-branch-name {
    font-family: var(--os-font-mono, monospace);
    font-size: 11px;
    color: var(--os-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
    flex: 1;
  }

  .git-branch-name--remote { color: var(--os-text-secondary, #888); }

  .git-branch-current-badge {
    font-size: 10px;
    padding: 1px 6px;
    background: var(--os-accent);
    color: var(--os-text-inverse, #fff);
    border-radius: 8px;
    flex-shrink: 0;
  }

  .git-new-branch-form {
    display: flex;
    gap: 6px;
    padding: 6px 10px;
    align-items: center;
  }

  /* Inputs and buttons */
  .git-input {
    flex: 1;
    padding: 5px 8px;
    background: var(--os-input-bg, var(--os-bg));
    border: 1px solid var(--os-border);
    border-radius: 4px;
    color: var(--os-text);
    font-size: 12px;
    font-family: var(--os-font-mono, monospace);
    outline: none;
    transition: border-color 0.15s;
  }

  .git-input:focus { border-color: var(--os-accent); }

  .git-btn {
    padding: 4px 10px;
    background: var(--os-surface);
    border: 1px solid var(--os-border);
    border-radius: 4px;
    color: var(--os-text);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.1s, opacity 0.1s;
    white-space: nowrap;
  }

  .git-btn:hover { background: color-mix(in srgb, var(--os-accent) 10%, var(--os-surface)); }
  .git-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .git-btn:focus-visible { outline: 2px solid var(--os-accent); outline-offset: 1px; }

  .git-btn--primary {
    background: var(--os-accent);
    border-color: var(--os-accent);
    color: var(--os-text-inverse, #fff);
  }

  .git-btn--primary:hover { opacity: 0.88; background: var(--os-accent); }
  .git-btn--icon { display: flex; align-items: center; justify-content: center; padding: 4px 6px; }

  /* Commit panel */
  .git-commit-panel {
    display: flex;
    gap: 6px;
    padding: 8px 10px;
    border-top: 1px solid var(--os-border);
    background: var(--os-surface);
    flex-shrink: 0;
    align-items: flex-end;
  }

  .git-commit-input {
    flex: 1;
    padding: 5px 8px;
    background: var(--os-input-bg, var(--os-bg));
    border: 1px solid var(--os-border);
    border-radius: 4px;
    color: var(--os-text);
    font-size: 12px;
    font-family: var(--os-font-ui, system-ui, sans-serif);
    resize: none;
    outline: none;
    transition: border-color 0.15s;
    line-height: 1.4;
    min-width: 0;
  }

  .git-commit-input:focus { border-color: var(--os-accent); }
  .git-btn--commit { align-self: flex-end; height: 32px; }
</style>
