<script lang="ts">
  import type { AppManifest } from '../apps/types';
  import DockIcon from './DockIcon.svelte';

  interface Props {
    apps: AppManifest[];
    activeWindows?: string[];
    onLaunch?: (payload: { appId: string }) => void;
  }

  let {
    apps,
    activeWindows = [],
    onLaunch,
  }: Props = $props();

  let activeSet = $derived(new Set(activeWindows));
</script>

<div class="dock os-glass-dock" role="toolbar" aria-label="Application Dock">
  {#each apps as app (app.id)}
    <DockIcon
      manifest={app}
      isActive={activeSet.has(app.id)}
      isRunning={activeSet.has(app.id)}
      onLaunch={(e) => onLaunch?.(e)}
    />
  {/each}
</div>

<style>
  .dock {
    display: flex;
    align-items: flex-end;
    gap: var(--os-space-2);
    padding: var(--os-space-2) var(--os-space-3);
  }
</style>
