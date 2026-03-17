<script lang="ts">
  import type { GitStatus, GitFile } from '../domain/git';

  interface Props {
    gitStatus: GitStatus;
    onStageFile: (file: GitFile) => void;
    onUnstageFile: (file: GitFile) => void;
    onViewDiff: (path: string) => void;
    opLoading: boolean;
  }

  let { gitStatus, onStageFile, onUnstageFile, onViewDiff, opLoading }: Props = $props();
</script>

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
              onclick={() => onViewDiff(file.path)}
              aria-label="View diff for {file.path}"
              title={file.path}
            >{file.path}</button>
            <button
              class="git-file-action"
              onclick={() => onUnstageFile(file)}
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
              onclick={() => onViewDiff(file.path)}
              aria-label="View diff for {file.path}"
              title={file.path}
            >{file.path}</button>
            <button
              class="git-file-action"
              onclick={() => onStageFile(file)}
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
              onclick={() => onStageFile({ path, status: '?' })}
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
