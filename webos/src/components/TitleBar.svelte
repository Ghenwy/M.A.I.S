<script lang="ts">
  import type { Snippet } from 'svelte';
  import { createEventDispatcher } from 'svelte';
  import TrafficLights from './TrafficLights.svelte';

  interface Props {
    title: string;
    isDraggable?: boolean;
    showTrafficLights?: boolean;
    toolbar?: Snippet;
  }

  let {
    title,
    isDraggable = true,
    showTrafficLights = true,
    toolbar,
  }: Props = $props();

  const dispatch = createEventDispatcher<{
    close: void;
    minimize: void;
    maximize: void;
    dragstart: MouseEvent;
  }>();

  function onMouseDown(e: MouseEvent) {
    if (!isDraggable) return;
    if ((e.target as HTMLElement).closest('.traffic-lights')) return;
    dispatch('dragstart', e);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  class="titlebar"
  class:draggable={isDraggable}
  onmousedown={onMouseDown}
  role="toolbar"
  tabindex="-1"
>
  {#if showTrafficLights}
    <div class="titlebar-controls">
      <TrafficLights
        on:close={() => dispatch('close')}
        on:minimize={() => dispatch('minimize')}
        on:maximize={() => dispatch('maximize')}
      />
    </div>
  {/if}

  <span class="titlebar-title">{title}</span>

  <div class="titlebar-right">
    {#if toolbar}{@render toolbar()}{/if}
  </div>
</div>

<style>
  .titlebar {
    display: flex;
    align-items: center;
    height: var(--os-height-titlebar);
    padding: 0 var(--os-space-3);
    gap: var(--os-space-3);
    border-bottom: 1px solid var(--os-border-subtle);
    background: transparent;
    flex-shrink: 0;
    border-radius: var(--os-radius-window) var(--os-radius-window) 0 0;
    position: relative;
  }

  .titlebar.draggable {
    cursor: default;
  }

  .titlebar-controls {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }

  .titlebar-title {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-medium);
    color: var(--os-text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 60%;
    pointer-events: none;
  }

  .titlebar-right {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
    flex-shrink: 0;
  }
</style>
