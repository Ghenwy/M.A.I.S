<script lang="ts">
  import { onMount, onDestroy } from 'svelte';

  interface Props {
    target?: HTMLElement | null;
  }

  let { target = null }: Props = $props();

  let trackEl = $state<HTMLElement | null>(null);
  let thumbEl = $state<HTMLElement | null>(null);
  let thumbTop = $state(0);
  let thumbHeight = $state(0);
  let visible = $state(false);
  let dragging = $state(false);
  let dragStartY = 0;
  let dragStartScrollTop = 0;
  let hideTimer: ReturnType<typeof setTimeout> | null = null;

  function updateThumb() {
    if (!target || !trackEl) return;
    const { scrollTop, scrollHeight, clientHeight } = target;
    if (scrollHeight <= clientHeight) {
      visible = false;
      return;
    }
    visible = true;
    const ratio = clientHeight / scrollHeight;
    const trackH = trackEl.clientHeight;
    thumbHeight = Math.max(20, trackH * ratio);
    thumbTop = (scrollTop / (scrollHeight - clientHeight)) * (trackH - thumbHeight);
  }

  function showTransient() {
    visible = true;
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { visible = false; }, 1200);
  }

  function onScroll() {
    updateThumb();
    showTransient();
  }

  function onThumbMousedown(e: MouseEvent) {
    if (!target) return;
    e.preventDefault();
    dragging = true;
    dragStartY = e.clientY;
    dragStartScrollTop = target.scrollTop;
    document.addEventListener('mousemove', onMousemove);
    document.addEventListener('mouseup', onMouseup);
  }

  function onMousemove(e: MouseEvent) {
    if (!dragging || !target || !trackEl) return;
    const dy = e.clientY - dragStartY;
    const trackH = trackEl.clientHeight;
    const { scrollHeight, clientHeight } = target;
    const scrollRange = scrollHeight - clientHeight;
    const thumbRange = trackH - thumbHeight;
    const ratio = thumbRange > 0 ? dy / thumbRange : 0;
    target.scrollTop = dragStartScrollTop + ratio * scrollRange;
  }

  function onMouseup() {
    dragging = false;
    document.removeEventListener('mousemove', onMousemove);
    document.removeEventListener('mouseup', onMouseup);
  }

  $effect(() => {
    if (!target) return;
    target.addEventListener('scroll', onScroll, { passive: true });
    updateThumb();
    return () => {
      target?.removeEventListener('scroll', onScroll);
    };
  });

  onDestroy(() => {
    if (hideTimer) clearTimeout(hideTimer);
    document.removeEventListener('mousemove', onMousemove);
    document.removeEventListener('mouseup', onMouseup);
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  bind:this={trackEl}
  class="scrollbar-track"
  class:visible
  role="scrollbar"
  aria-hidden="true"
>
  <div
    bind:this={thumbEl}
    class="scrollbar-thumb"
    class:dragging
    style="top: {thumbTop}px; height: {thumbHeight}px;"
    onmousedown={onThumbMousedown}
  ></div>
</div>

<style>
  .scrollbar-track {
    position: absolute;
    right: 2px;
    top: 0;
    bottom: 0;
    width: 6px;
    border-radius: var(--os-radius-full);
    background: var(--os-border-subtle);
    opacity: 0;
    transition: opacity var(--os-dur-fast);
    pointer-events: none;
    z-index: 10;
  }

  .scrollbar-track.visible {
    opacity: 1;
    pointer-events: all;
  }

  .scrollbar-thumb {
    position: absolute;
    left: 0;
    right: 0;
    border-radius: var(--os-radius-full);
    background: var(--os-accent);
    opacity: 0.55;
    cursor: pointer;
    transition: opacity var(--os-dur-fast);
  }

  .scrollbar-thumb:hover,
  .scrollbar-thumb.dragging {
    opacity: 0.85;
  }
</style>
