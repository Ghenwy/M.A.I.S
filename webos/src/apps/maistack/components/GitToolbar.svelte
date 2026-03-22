<script lang="ts">
  import type { GitStatus } from '../domain/git';

  interface Props {
    gitStatus: GitStatus | null;
    onPull: () => void;
    onPush: () => void;
    onRefresh: () => void;
    opLoading: boolean;
    loading: boolean;
  }

  let { gitStatus, onPull, onPush, onRefresh, opLoading, loading }: Props = $props();
</script>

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
      onclick={onPull}
      disabled={opLoading}
      title="Pull"
      aria-label="Pull"
    >Pull</button>
    <button
      class="git-btn"
      onclick={onPush}
      disabled={opLoading}
      title="Push"
      aria-label="Push"
    >Push</button>
    <button
      class="git-btn git-btn--icon"
      onclick={onRefresh}
      disabled={loading}
      aria-label="Refresh"
      title="Refresh"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
    </button>
  </div>
</div>
