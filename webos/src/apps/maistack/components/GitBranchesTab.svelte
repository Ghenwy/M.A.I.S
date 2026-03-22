<script lang="ts">
  import type { GitBranchInfo } from '../domain/git';

  interface Props {
    branchInfo: GitBranchInfo | null;
    onSwitchBranch: (name: string) => void;
    onCreateBranch: () => void;
    newBranchName: string;
    onNewBranchNameChange: (name: string) => void;
    opLoading: boolean;
  }

  let {
    branchInfo,
    onSwitchBranch,
    onCreateBranch,
    newBranchName,
    onNewBranchNameChange,
    opLoading
  }: Props = $props();
</script>

<div class="git-branches-panel">
  {#if branchInfo}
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
        onsubmit={(e) => { e.preventDefault(); onCreateBranch(); }}
      >
        <input
          class="git-input"
          type="text"
          value={newBranchName}
          oninput={(e) => onNewBranchNameChange(e.currentTarget.value)}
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
  {:else}
    <div class="git-empty">No branch data</div>
  {/if}
</div>
