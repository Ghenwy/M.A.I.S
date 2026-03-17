<script lang="ts">
  import type { Snippet } from 'svelte';
  import { createEventDispatcher } from 'svelte';
  import type { WindowBounds, WindowState } from '../wm/types';
  import TitleBar from './TitleBar.svelte';

  interface Props {
    windowId: string;
    title: string;
    bounds: WindowBounds;
    state: WindowState;
    isResizable?: boolean;
    isDraggable?: boolean;
    zIndex?: number;
    children?: Snippet;
  }

  let {
    windowId,
    title,
    bounds,
    state,
    isResizable = true,
    isDraggable = true,
    zIndex,
    children,
  }: Props = $props();

  const dispatch = createEventDispatcher<{
    close: { windowId: string };
    minimize: { windowId: string };
    maximize: { windowId: string };
    focus: { windowId: string };
    dragstart: { windowId: string; event: MouseEvent };
    resizestart: { windowId: string; handle: string; event: MouseEvent };
  }>();

  const RESIZE_HANDLES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;

  const HANDLE_CURSOR: Record<string, string> = {
    n: 'ns-resize', s: 'ns-resize',
    e: 'ew-resize', w: 'ew-resize',
    ne: 'nesw-resize', sw: 'nesw-resize',
    nw: 'nwse-resize', se: 'nwse-resize',
  };

  let isVisible = $derived(state !== 'minimized');
  let isMaximized = $derived(state === 'maximized' || state === 'fullscreen');

  const windowStyle = $derived([
    `left: ${isMaximized ? 0 : bounds.x}px`,
    `top: ${isMaximized ? 0 : bounds.y}px`,
    `width: ${isMaximized ? '100vw' : `${bounds.width}px`}`,
    `height: ${isMaximized ? '100vh' : `${bounds.height}px`}`,
    `z-index: ${zIndex ?? 'var(--z-modal)'}`,
    `display: ${isVisible ? 'flex' : 'none'}`,
  ].join(';'));

  function onWindowMouseDown(_e: MouseEvent) {
    dispatch('focus', { windowId });
  }

  function onDragStart(e: MouseEvent) {
    if (isMaximized) return;
    dispatch('dragstart', { windowId, event: e });
  }

  function onResizeStart(handle: string, e: MouseEvent) {
    e.stopPropagation();
    dispatch('resizestart', { windowId, handle, event: e });
  }
</script>

<div
  id="window-{windowId}"
  class="os-window os-glass-shadow-window"
  class:state-closing={state === 'closing'}
  style={windowStyle}
  onmousedown={onWindowMouseDown}
  onkeydown={(e) => { if (e.key === 'Escape') dispatch('close', { windowId }); }}
  role="dialog"
  aria-label={title}
  tabindex="-1"
>
  <TitleBar
    {title}
    {isDraggable}
    on:close={() => dispatch('close', { windowId })}
    on:minimize={() => dispatch('minimize', { windowId })}
    on:maximize={() => dispatch('maximize', { windowId })}
    on:dragstart={(e) => onDragStart(e.detail)}
  />

  <div class="window-content">
    {#if children}{@render children()}{/if}
  </div>

  {#if isResizable && !isMaximized}
    {#each RESIZE_HANDLES as handle}
      <!-- Resize handles are interactive elements but implemented as div for positioning -->
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div
        class="resize-handle resize-{handle}"
        style="cursor: {HANDLE_CURSOR[handle]}"
        onmousedown={(e) => onResizeStart(handle, e)}
        role="region"
        aria-label="Resize window from {handle} edge"
        aria-roledescription="resize handle"
      ></div>
    {/each}
  {/if}
</div>

<style>
  .os-window {
    position: fixed;
    flex-direction: column;
    overflow: hidden;
    animation: os-window-open var(--os-dur-window-open) var(--os-ease-decelerate) forwards;
  }

  .os-window.state-closing {
    animation: os-window-close var(--os-dur-window-close) var(--os-ease-accelerate) forwards;
  }

  .window-content {
    flex: 1;
    overflow: auto;
    position: relative;
  }

  .resize-handle {
    position: absolute;
    z-index: var(--z-fixed);
  }

  .resize-n  { top: 0;    left: 4px;   right: 4px;  height: 4px; }
  .resize-s  { bottom: 0; left: 4px;   right: 4px;  height: 4px; }
  .resize-e  { right: 0;  top: 4px;    bottom: 4px; width: 4px;  }
  .resize-w  { left: 0;   top: 4px;    bottom: 4px; width: 4px;  }
  .resize-ne { top: 0;    right: 0;    width: 8px;  height: 8px; }
  .resize-nw { top: 0;    left: 0;     width: 8px;  height: 8px; }
  .resize-se { bottom: 0; right: 0;    width: 8px;  height: 8px; }
  .resize-sw { bottom: 0; left: 0;     width: 8px;  height: 8px; }

  @media (prefers-reduced-motion: reduce) {
    .window-frame { animation: none !important; /* AP-STY-003 exception: !important required to override
                    inline animation assignments from the window manager JS. Justified: no other
                    mechanism can override dynamic animation class without modifying TS wm code. */ }
  }
</style>
