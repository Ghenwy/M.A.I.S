<script lang="ts">
  import type { ToolGroup } from '../domain/chat/Message';
  import { statusTone } from '../domain/chat/ToolGrouper';

  interface Props {
    toolGroups: ToolGroup[];
  }

  const { toolGroups }: Props = $props();
</script>

<div class="tool-summary" aria-label="Tools used">
  {#each toolGroups as group (group.groupKey)}
    {@const tone = statusTone(group.status)}
    <span
      class="tool-chip"
      class:tool-chip--running={tone === 'running'}
      class:tool-chip--done={tone === 'done'}
      class:tool-chip--error={tone === 'error'}
    >
      <span class="tool-chip-icon" aria-hidden="true">
        <svg
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          stroke-width="1.2"
          width="10"
          height="10"
        >
          <circle cx="6" cy="6" r="2.5" />
          <path d="M6 1v1M6 10v1M1 6h1M10 6h1M2.5 2.5l.7.7M8.8 8.8l.7.7M2.5 9.5l.7-.7M8.8 3.2l.7-.7" />
        </svg>
      </span>
      <span class="tool-chip-label">{group.displayName}</span>
      {#if group.count > 1}
        <span class="tool-chip-count">x{group.count}</span>
      {/if}
      {#if tone === 'running'}
        <span class="tool-chip-spin" aria-hidden="true"></span>
      {:else if tone === 'done'}
        <span class="tool-chip-check" aria-hidden="true">&#10003;</span>
      {:else}
        <span class="tool-chip-error" aria-hidden="true">&#10005;</span>
      {/if}
    </span>
  {/each}
</div>
