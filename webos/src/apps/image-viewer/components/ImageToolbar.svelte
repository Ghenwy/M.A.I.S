<!-- ImageToolbar.svelte — Navigation, zoom, slideshow, fullscreen controls -->
<script lang="ts">
  import type { NavigationState, ZoomControls } from '../domain/types';

  interface Props {
    navigation: NavigationState;
    zoom: ZoomControls;
    imagePath: string;
    isSlideshow: boolean;
    isFullscreen: boolean;
    showInfo: boolean;
    onPrev: () => void;
    onNext: () => void;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onResetZoom: () => void;
    onActualSize: () => void;
    onToggleInfo: () => void;
    onToggleSlideshow: () => void;
    onToggleFullscreen: () => void;
  }

  let {
    navigation,
    zoom,
    imagePath,
    isSlideshow,
    isFullscreen,
    showInfo,
    onPrev,
    onNext,
    onZoomIn,
    onZoomOut,
    onResetZoom,
    onActualSize,
    onToggleInfo,
    onToggleSlideshow,
    onToggleFullscreen
  }: Props = $props();
</script>

<div class="toolbar">
  {#if navigation.totalCount > 1}
    <button
      onclick={onPrev}
      disabled={!navigation.hasPrev}
      title="Previous image (ArrowLeft)"
      class="toolbar-btn"
      aria-label="Previous image"
    >
      &lt; Prev
    </button>
    <span class="nav-counter">{navigation.currentIndex + 1} / {navigation.totalCount}</span>
    <button
      onclick={onNext}
      disabled={!navigation.hasNext}
      title="Next image (ArrowRight)"
      class="toolbar-btn"
      aria-label="Next image"
    >
      Next &gt;
    </button>
    <div class="toolbar-divider"></div>
  {/if}

  <button
    onclick={onZoomOut}
    disabled={!zoom.canZoomOut}
    title="Zoom out (- key)"
    class="toolbar-btn"
  >
    - Zoom
  </button>

  <span class="zoom-percentage">{zoom.zoomPercentage}%</span>

  <button
    onclick={onZoomIn}
    disabled={!zoom.canZoomIn}
    title="Zoom in (+ key)"
    class="toolbar-btn"
  >
    + Zoom
  </button>

  <button
    onclick={onResetZoom}
    title="Fit to window (R key)"
    class="toolbar-btn"
  >
    Fit
  </button>

  <button
    onclick={onActualSize}
    title="Actual size 1:1 (1 key)"
    class="toolbar-btn"
  >
    1:1
  </button>

  <div class="toolbar-divider"></div>

  <button
    onclick={onToggleInfo}
    title="Image info (I key)"
    class="toolbar-btn"
    class:active={showInfo}
  >
    Info
  </button>

  {#if navigation.totalCount > 1}
    <button
      onclick={onToggleSlideshow}
      title="Slideshow (S key)"
      class="toolbar-btn"
      class:active={isSlideshow}
    >
      {isSlideshow ? 'Stop' : 'Slideshow'}
    </button>
  {/if}

  <button
    onclick={onToggleFullscreen}
    title="Fullscreen (F key)"
    class="toolbar-btn"
    class:active={isFullscreen}
  >
    {isFullscreen ? 'Exit FS' : 'Fullscreen'}
  </button>

  {#if imagePath}
    <span class="image-info-name">
      {imagePath.split('/').pop()}
    </span>
  {/if}
</div>
