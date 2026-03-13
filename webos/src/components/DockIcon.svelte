<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { AppManifest } from '../apps/types';

  interface Props {
    manifest: AppManifest;
    isActive?: boolean;
    isRunning?: boolean;
  }

  let {
    manifest,
    isActive = false,
    isRunning = false,
  }: Props = $props();

  const dispatch = createEventDispatcher<{
    launch: { appId: string };
  }>();

  let bouncing = $state(false);

  function handleClick() {
    bouncing = true;
    dispatch('launch', { appId: manifest.id });
  }

  function handleAnimationEnd() {
    bouncing = false;
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="dock-icon-wrapper"
  role="button"
  tabindex="0"
  aria-label="Launch {manifest.name}"
  aria-pressed={isActive}
  onclick={handleClick}
  onkeydown={handleKeyDown}
>
  <div
    class="dock-icon"
    class:bouncing
    class:active={isActive}
    onanimationend={handleAnimationEnd}
  >
    <span class="dock-icon-label" aria-hidden="true">{manifest.icon.charAt(0).toUpperCase()}</span>
  </div>

  <span class="dock-icon-name">{manifest.name}</span>

  {#if isRunning}
    <div class="running-dot" aria-hidden="true"></div>
  {/if}
</div>

<style>
  .dock-icon-wrapper {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    cursor: pointer;
    /* outline suppressed; :focus-visible replaces with box-shadow ring below */
    outline: none;
  }

  .dock-icon {
    width: var(--os-icon-dock);
    height: var(--os-icon-dock);
    border-radius: var(--os-radius-md);
    background: var(--os-accent-subtle);
    border: 1px solid var(--os-border-subtle);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--os-accent);
    font-size: var(--os-text-xl);
    font-weight: var(--os-weight-bold);
    transition: transform var(--os-dur-fast) var(--os-ease-spring);
    will-change: transform;
  }

  .dock-icon:hover {
    transform: scale(1.2);
  }

  .dock-icon.active {
    background: var(--os-accent-subtle);
    border-color: var(--os-accent);
  }

  .dock-icon.bouncing {
    animation: os-dock-bounce var(--os-dur-dock-bounce) var(--os-ease-bounce);
  }

  .dock-icon-wrapper:focus-visible .dock-icon {
    outline: 2px solid var(--os-border-focus);
    outline-offset: 2px;
  }

  .dock-icon-name {
    font-size: var(--os-text-xs);
    color: var(--os-text-secondary);
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    transition: opacity var(--os-dur-fast) var(--os-ease-default);
  }

  .dock-icon-wrapper:hover .dock-icon-name {
    opacity: 1;
  }

  .running-dot {
    position: absolute;
    bottom: -2px;
    left: 50%;
    transform: translateX(-50%);
    width: 4px;
    height: 4px;
    border-radius: var(--os-radius-full);
    background: var(--os-text-primary);
  }

  @media (prefers-reduced-motion: reduce) {
    .dock-icon { transition: none; }
    .dock-icon:hover { transform: none; }
    .dock-icon.bouncing { animation: none; }
    .dock-icon-name { transition: none; }
  }
</style>
