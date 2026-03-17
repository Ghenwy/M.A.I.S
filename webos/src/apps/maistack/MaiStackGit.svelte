<script lang="ts">
  // MaiStackGit: standalone WebOS window app for Git operations.
  // Tabs: Status | Diff | Log | Branches
  // Refactored: state in useGitState, UI split into sub-components.

  import { onMount } from 'svelte';
  import type { EventBus } from '../../ipc/types';
  import { SettingsService } from '../../services/SettingsService';
  import { createGitState, type ThemeMode } from './providers/useGitState';
  import { type GitFile } from './providers/ShellGitAdapter';
  import GitToolbar from './components/GitToolbar.svelte';
  import GitTabs from './components/GitTabs.svelte';
  import GitStatusPanel from './components/GitStatusPanel.svelte';
  import GitDiffPanel from './components/GitDiffPanel.svelte';
  import GitLogPanel from './components/GitLogPanel.svelte';
  import GitBranchesPanel from './components/GitBranchesPanel.svelte';
  import GitCommitPanel from './components/GitCommitPanel.svelte';
  import './maistack.css';

  interface Props {
    bus: EventBus;
    windowId?: string;
  }

  const { bus, windowId }: Props = $props();

  // Theme
  let theme = $state<ThemeMode>((SettingsService.getSync('theme') as ThemeMode | null) ?? 'light');

  $effect(() => {
    const unsubTheme = bus.on('theme:change', (ev: { mode: ThemeMode }) => { theme = ev.mode; });
    return unsubTheme;
  });

  // Git state
  const git = createGitState();
  const s = $derived(git.state);

  // Lifecycle
  onMount(() => { git.loadStatus(); });
</script>

<div
  class="maistack-git maistack-app"
  class:dark={theme === 'dark'}
  data-window-id={windowId}
  role="application"
  aria-label="MaiStack Git"
>
  <!-- Toolbar -->
  <GitToolbar
    gitStatus={s.gitStatus}
    onPull={() => git.pull()}
    onPush={() => git.push()}
    onRefresh={() => git.switchTab(s.activeTab)}
    loading={s.loading}
    opLoading={s.opLoading}
  />

  <!-- Tab bar -->
  <GitTabs
    activeTab={s.activeTab}
    gitStatus={s.gitStatus}
    onTabChange={(tab) => git.switchTab(tab)}
  />

  <!-- Operation error banner -->
  {#if s.opError}
    <div class="git-op-error" role="alert">{s.opError}</div>
  {/if}

  <!-- Content -->
  <div class="git-content">
    {#if s.loading}
      <div class="git-loading" role="status" aria-live="polite">Loading...</div>
    {:else if s.error}
      <div class="git-error" role="alert">{s.error}</div>
    {:else}
      <!-- Status tab -->
      {#if s.activeTab === 'status' && s.gitStatus}
        <GitStatusPanel
          gitStatus={s.gitStatus}
          onStage={(f) => git.stage([f.path])}
          onUnstage={(f) => git.unstage([f.path])}
          onViewDiff={(file) => git.loadDiff(file)}
          opLoading={s.opLoading}
        />
      {/if}

      <!-- Diff tab -->
      {#if s.activeTab === 'diff'}
        <GitDiffPanel
          diffOutput={s.diffOutput}
          selectedFile={s.diffSelectedFile}
        />
      {/if}

      <!-- Log tab -->
      {#if s.activeTab === 'log'}
        <GitLogPanel commits={s.logCommits} />
      {/if}

      <!-- Branches tab -->
      {#if s.activeTab === 'branches' && s.branchInfo}
        <GitBranchesPanel
          branchInfo={s.branchInfo}
          onSwitchBranch={(name) => git.switchBranch(name)}
          onCreateBranch={(name) => git.createBranch(name)}
          opLoading={s.opLoading}
        />
      {:else if s.activeTab === 'branches' && !s.branchInfo}
        <div class="git-empty">No branch data</div>
      {/if}
    {/if}
  </div>

  <!-- Commit panel — always visible at bottom -->
  <GitCommitPanel
    message={s.commitMessage}
    onCommit={() => git.commit(s.commitMessage)}
    onMessageChange={(msg) => { s.commitMessage = msg; }}
    opLoading={s.opLoading}
  />
</div>

<style>
  /* ── Root ─────────────────────────────────────────────────────────────── */
  .maistack-git {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background: var(--ms-bg);
    color: var(--ms-text);
    font-family: var(--ms-font-ui);
    font-size: var(--ms-font-size-ui);
    overflow: hidden;
  }

  /* ── Op error ─────────────────────────────────────────────────────────── */
  .git-op-error {
    padding: 4px 10px;
    background: rgba(239, 68, 68, 0.10);
    color: #ef4444;
    font-size: 11px;
    flex-shrink: 0;
  }

  /* ── Content ──────────────────────────────────────────────────────────── */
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
    color: var(--ms-text-secondary);
    font-size: 12px;
  }

  .git-error { color: #ef4444; }
</style>
