<script lang="ts">
  import type { GitStatus, GitFile } from '../providers/ShellGitAdapter';

  interface Props {
    gitStatus: GitStatus;
    onStage: (file: GitFile) => void;
    onUnstage: (file: GitFile) => void;
    onViewDiff: (file: string) => void;
    opLoading: boolean;
  }
  const { gitStatus, onStage, onUnstage, onViewDiff, opLoading }: Props = $props();
</script>

<div class="git-status-panel" data-testid="git-status-panel">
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
              onclick={() => onUnstage(file)}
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
              onclick={() => onStage(file)}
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
              onclick={() => onStage({ path, status: '?' })}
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

<style>
  .git-status-panel { padding: 4px 8px; }
  .git-section { padding: 6px 0; }

  .git-section-header {
    padding: 8px 10px 4px;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ms-text-tertiary);
  }

  .git-file-list {
    list-style: none;
    margin: 0;
    padding: 2px 8px;
  }

  .git-file-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    min-height: 26px;
    background: var(--ms-surface);
    border: 1px solid var(--ms-border);
    border-radius: 6px;
    box-shadow: var(--ms-neuro-subtle);
    margin-bottom: 2px;
    transition: box-shadow var(--ms-transition), border-color var(--ms-transition);
  }

  .git-file-item:hover {
    box-shadow: var(--ms-neuro-raised);
    border-color: var(--ms-border-hover);
  }

  .git-file-status {
    font-size: 10px;
    font-weight: 700;
    font-family: var(--ms-font-mono);
    width: 14px;
    text-align: center;
    flex-shrink: 0;
  }

  .git-file-status--M { color: var(--mais-warning); }
  .git-file-status--A { color: var(--os-success); }
  .git-file-status--D { color: var(--os-error); }
  .git-file-status--R { color: var(--os-info); }
  .git-file-status--\? { color: var(--ms-text-secondary); }

  .git-file-path {
    flex: 1;
    font-size: 11px;
    font-family: var(--ms-font-mono);
    background: transparent;
    border: none;
    color: var(--ms-text);
    text-align: left;
    cursor: pointer;
    padding: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  .git-file-path:hover { text-decoration: underline; color: var(--ms-orange); }
  .git-file-path:focus-visible { outline: 2px solid var(--ms-orange); border-radius: 2px; }
  .git-file-path--text { cursor: default; }
  .git-file-path--text:hover { text-decoration: none; color: var(--ms-text); }

  .git-file-action {
    font-size: 10px;
    font-weight: 600;
    padding: 2px 8px;
    background: var(--ms-surface-alt);
    border: 1px solid var(--ms-border);
    border-radius: 20px;
    color: var(--ms-text-secondary);
    cursor: pointer;
    flex-shrink: 0;
    transition: background var(--ms-transition), border-color var(--ms-transition), color var(--ms-transition);
  }

  .git-file-action:hover {
    background: var(--ms-orange-dim);
    border-color: var(--ms-orange-border);
    color: var(--ms-orange);
  }

  .git-file-action:disabled { opacity: 0.4; cursor: not-allowed; }
  .git-file-action:focus-visible { outline: 2px solid var(--ms-orange); outline-offset: 1px; }

  .git-file-item--staged .git-file-path { color: var(--os-success); }
  .git-empty { padding: 20px 12px; text-align: center; color: var(--ms-text-secondary); font-size: 12px; }
</style>
