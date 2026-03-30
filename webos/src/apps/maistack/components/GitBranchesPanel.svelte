<script lang="ts">
  import type { GitBranchInfo } from '../providers/ShellGitAdapter';

  interface Props {
    branchInfo: GitBranchInfo;
    onSwitchBranch: (name: string) => void;
    onCreateBranch: (name: string) => void;
    opLoading: boolean;
  }
  const { branchInfo, onSwitchBranch, onCreateBranch, opLoading }: Props = $props();

  let newBranchName = $state('');
</script>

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
              onclick={() => onSwitchBranch(branch)}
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
      onsubmit={(e) => { e.preventDefault(); onCreateBranch(newBranchName); }}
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

<style>
  .git-branches-panel { padding: 4px 8px; }
  .git-section { padding: 6px 0; }

  .git-section-header {
    padding: 8px 10px 4px;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ms-text-tertiary);
  }

  .git-branch-list { list-style: none; margin: 0; padding: 0; }

  .git-branch-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 5px 10px;
    gap: 8px;
    transition: background var(--ms-transition);
  }

  .git-branch-item:hover { background: var(--ms-surface-hover); }

  .git-branch-item--current {
    background: var(--ms-orange-dim);
    border: 1px solid var(--ms-orange-border);
    border-radius: 6px;
    box-shadow: var(--ms-neuro-subtle);
  }

  .git-branch-name {
    font-family: var(--ms-font-mono);
    font-size: 11px;
    color: var(--ms-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
    flex: 1;
  }

  .git-branch-name--remote { color: var(--ms-text-secondary); }

  .git-branch-current-badge {
    font-size: 10px;
    font-weight: 600;
    padding: 1px 8px;
    background: var(--ms-orange-dim);
    color: var(--ms-accent-warm-deep, #c0440c);
    border: 1px solid var(--ms-orange-border);
    border-radius: 12px;
    flex-shrink: 0;
  }

  .git-new-branch-form {
    display: flex;
    gap: 6px;
    padding: 6px 10px;
    align-items: center;
  }

  .git-input {
    flex: 1;
    padding: 8px 12px;
    background: rgba(255,255,255,0.85);
    border: 1px solid var(--ms-border);
    border-radius: 8px;
    color: var(--ms-text);
    font-size: 12px;
    font-family: var(--ms-font-mono);
    outline: none;
    transition: border-color var(--ms-transition), box-shadow var(--ms-transition);
  }

  .git-input:focus {
    border-color: var(--ms-orange);
    box-shadow: 0 0 0 3px var(--ms-orange-dim);
  }

  .git-btn {
    padding: 4px 10px;
    background: var(--ms-surface);
    border: 1px solid var(--ms-border);
    border-radius: 4px;
    color: var(--ms-text);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: var(--ms-neuro-subtle);
    transition: box-shadow var(--ms-transition), transform var(--ms-transition), opacity var(--ms-transition);
    white-space: nowrap;
  }

  .git-btn:hover {
    box-shadow: var(--ms-neuro-raised);
    transform: translateY(-1px);
  }

  .git-btn:active {
    box-shadow: var(--ms-neuro-pressed);
    transform: translateY(0);
  }

  .git-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; box-shadow: none; }
  .git-btn:focus-visible { outline: 2px solid var(--ms-orange); outline-offset: 1px; }

  .git-btn--primary {
    background: var(--ms-orange-gradient);
    color: #fff;
    border: none;
    box-shadow: 3px 3px 8px rgba(194,65,12,0.3), -1px -1px 4px rgba(255,130,50,0.2);
  }

  .git-btn--primary:hover {
    transform: translateY(-1px);
    box-shadow: 4px 4px 12px rgba(194,65,12,0.4), -1px -1px 4px rgba(255,130,50,0.25);
    opacity: 1;
  }

  .git-btn--primary:active {
    transform: translateY(0);
    box-shadow: var(--ms-neuro-pressed);
  }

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
    color: var(--ms-accent-warm-deep, #c0440c);
  }

  .git-file-action:disabled { opacity: 0.4; cursor: not-allowed; }
  .git-file-action:focus-visible { outline: 2px solid var(--ms-orange); outline-offset: 1px; }
</style>
