<script lang="ts">
  import type { GitTab, GitStatus } from '../domain/git';

  interface Props {
    activeTab: GitTab;
    onTabChange: (tab: GitTab) => void;
    gitStatus: GitStatus | null;
  }

  let { activeTab, onTabChange, gitStatus }: Props = $props();
</script>

<div class="git-tabs" role="tablist" aria-label="Git tabs">
  {#each (['status', 'diff', 'log', 'branches'] as const) as tab}
    <button
      class="git-tab"
      class:git-tab--active={activeTab === tab}
      role="tab"
      aria-selected={activeTab === tab}
      onclick={() => onTabChange(tab)}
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
