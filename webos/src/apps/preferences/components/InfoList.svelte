<script lang="ts">
  import PreferenceRow from './PreferenceRow.svelte';
  import type { InfoRow } from '../domain/types';

  interface Props {
    rows: InfoRow[];
  }

  let { rows }: Props = $props();
</script>

<dl class="info-list">
  {#each rows as row}
    <PreferenceRow label={row.label} value={row.value} mono={row.mono} />
  {/each}
</dl>

<style>
  .info-list {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0;
    background: var(--os-surface-raised);
    border: 1px solid var(--os-border-subtle);
    border-radius: var(--os-radius-md);
    overflow: hidden;
  }
</style>
