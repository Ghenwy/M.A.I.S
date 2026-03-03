<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { AppManifest } from '../apps/types';
  import DockIcon from './DockIcon.svelte';

  interface Props {
    apps: AppManifest[];
    activeWindows?: string[];
  }

  let {
    apps,
    activeWindows = [],
  }: Props = $props();

  const dispatch = createEventDispatcher<{
    launch: { appId: string };
  }>();

  let activeSet = $derived(new Set(activeWindows));

  function onLaunch(appId: string) {
    dispatch('launch', { appId });
  }
</script>

<div class="dock os-glass-dock" role="toolbar" aria-label="Application Dock">
  {#each apps as app (app.id)}
    <DockIcon
      manifest={app}
      isActive={activeSet.has(app.id)}
      isRunning={activeSet.has(app.id)}
      on:launch={(e) => onLaunch(e.detail.appId)}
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
