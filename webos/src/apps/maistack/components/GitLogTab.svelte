<script lang="ts">
  import type { GitCommit } from '../domain/git';

  interface Props {
    commits: GitCommit[];
  }

  let { commits }: Props = $props();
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
