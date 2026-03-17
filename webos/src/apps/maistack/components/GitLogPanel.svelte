<script lang="ts">
  import type { GitCommit } from '../providers/ShellGitAdapter';

  interface Props {
    commits: GitCommit[];
  }
  const { commits }: Props = $props();
</script>

<div class="git-log-panel">
  {#if commits.length === 0}
    <div class="git-empty">No commits found</div>
  {:else}
    <ul class="git-log-list" role="list">
      {#each commits as commit (commit.hash)}
        <li class="git-log-item" role="listitem">
          <span class="git-log-hash">{commit.shortHash}</span>
          <span class="git-log-message">{commit.message}</span>
          <span class="git-log-meta">{commit.author} &middot; {new Date(commit.timestamp).toLocaleDateString()}</span>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .git-log-panel { padding: 4px 8px; }
  .git-log-list { list-style: none; margin: 0; padding: 4px 8px; }

  .git-log-item {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 12px;
    background: var(--ms-surface);
    border: 1px solid var(--ms-border);
    border-radius: 6px;
    box-shadow: var(--ms-neuro-subtle);
    margin-bottom: 4px;
    transition: box-shadow var(--ms-transition), border-color var(--ms-transition);
  }

  .git-log-item:hover {
    box-shadow: var(--ms-neuro-raised);
    border-color: var(--ms-border-hover);
  }

  .git-log-hash {
    font-family: var(--ms-font-mono);
    font-size: 10px;
    color: var(--ms-orange);
    font-weight: 600;
  }

  .git-log-message {
    font-size: 12px;
    color: var(--ms-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .git-log-meta {
    font-size: 10px;
    color: var(--ms-text-secondary);
  }

  .git-empty { padding: 20px 12px; text-align: center; color: var(--ms-text-secondary); font-size: 12px; }
</style>
