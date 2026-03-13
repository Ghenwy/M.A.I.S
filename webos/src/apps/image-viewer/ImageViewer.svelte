<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { ImageTransform } from './ImageTransform';

  interface Props {
    imageList?: string[];
  }

  let { imageList = [] }: Props = $props();

  let imagePath = $state('');
  let imageUrl = $state('');
  let imageElement: HTMLImageElement | null = $state(null);
  let containerElement: HTMLDivElement | null = $state(null);
  let isLoading = $state(false);
  let loadError = $state('');
  let currentIndex = $state(0);

  // Info panel state
  let showInfo = $state(false);
  let imageNaturalWidth = $state(0);
  let imageNaturalHeight = $state(0);

  // Slideshow state
  let isSlideshow = $state(false);
  let slideshowTimer: ReturnType<typeof setInterval> | null = null;
  const SLIDESHOW_INTERVAL_MS = 3000;

  // Fullscreen state
  let isFullscreen = $state(false);

  const transform = new ImageTransform();
  let updateCounter = $state(0);

  $effect(() => {
    updateCounter; // touch dependency
  });

  let zoomPercentage = $derived(transform.getZoomPercentage());
  let cssTransform = $derived(transform.getCSSTransform());
  let canZoomIn = $derived(transform.canZoomIn());
  let canZoomOut = $derived(transform.canZoomOut());
  let hasPrev = $derived(imageList.length > 1 && currentIndex > 0);
  let hasNext = $derived(imageList.length > 1 && currentIndex < imageList.length - 1);
  let imageFormat = $derived(imagePath ? imagePath.split('.').pop()?.toUpperCase() || 'IMG' : '');

  onMount(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -1 : 1;
        const rect = containerElement?.getBoundingClientRect();
        if (rect) {
          transform.zoom(delta, e.clientX - rect.left, e.clientY - rect.top);
          updateCounter++;
        }
      }
    };

    const handleDragStart = (e: MouseEvent) => {
      if (transform.getTransform().zoom === 1) return;

      let startX = e.clientX;
      let startY = e.clientY;

      const handleDragMove = (moveEvent: MouseEvent) => {
        const deltaX = moveEvent.clientX - startX;
        const deltaY = moveEvent.clientY - startY;
        transform.pan(deltaX, deltaY);
        updateCounter++;
        startX = moveEvent.clientX;
        startY = moveEvent.clientY;
      };

      const handleDragEnd = () => {
        document.removeEventListener('mousemove', handleDragMove);
        document.removeEventListener('mouseup', handleDragEnd);
      };

      document.addEventListener('mousemove', handleDragMove);
      document.addEventListener('mouseup', handleDragEnd);
    };

    const handleFullscreenChange = () => {
      isFullscreen = !!document.fullscreenElement;
    };

    containerElement?.addEventListener('wheel', handleWheel, { passive: false });
    containerElement?.addEventListener('mousedown', handleDragStart);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    // Load first image if imageList is provided
    if (imageList.length > 0) {
      currentIndex = 0;
      loadImage(imageList[0]);
    }

    return () => {
      containerElement?.removeEventListener('wheel', handleWheel);
      containerElement?.removeEventListener('mousedown', handleDragStart);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      stopSlideshow();
    };
  });

  function handleImageLoad(): void {
    loadError = '';
    isLoading = false;
    if (imageElement) {
      imageNaturalWidth = imageElement.naturalWidth;
      imageNaturalHeight = imageElement.naturalHeight;
    }
    if (imageElement && containerElement) {
      const rect = containerElement.getBoundingClientRect();
      transform.fitToWindow(
        imageElement.naturalWidth,
        imageElement.naturalHeight,
        rect.width,
        rect.height
      );
      updateCounter++;
    }
  }

  function handleImageError(): void {
    loadError = 'Failed to load image';
    isLoading = false;
  }

  export function loadImage(path: string): void {
    imagePath = path;
    isLoading = true;
    loadError = '';
    transform.reset();
    imageUrl = '/api/fs/raw?path=' + encodeURIComponent(path);
    updateCounter++;
  }

  function loadByIndex(index: number): void {
    if (index < 0 || index >= imageList.length) return;
    currentIndex = index;
    loadImage(imageList[index]);
  }

  function navigatePrev(): void {
    if (hasPrev) loadByIndex(currentIndex - 1);
  }

  function navigateNext(): void {
    if (hasNext) loadByIndex(currentIndex + 1);
  }

  function zoomIn(): void {
    if (canZoomIn && containerElement) {
      const rect = containerElement.getBoundingClientRect();
      transform.zoom(1, rect.width / 2, rect.height / 2);
      updateCounter++;
    }
  }

  function zoomOut(): void {
    if (canZoomOut && containerElement) {
      const rect = containerElement.getBoundingClientRect();
      transform.zoom(-1, rect.width / 2, rect.height / 2);
      updateCounter++;
    }
  }

  function resetZoom(): void {
    transform.reset();
    if (imageElement && containerElement) {
      const rect = containerElement.getBoundingClientRect();
      transform.fitToWindow(
        imageElement.naturalWidth,
        imageElement.naturalHeight,
        rect.width,
        rect.height
      );
    }
    updateCounter++;
  }

  function actualSize(): void {
    transform.reset();
    updateCounter++;
  }

  // Slideshow controls
  function startSlideshow(): void {
    if (imageList.length < 2) return;
    isSlideshow = true;
    slideshowTimer = setInterval(() => {
      if (currentIndex < imageList.length - 1) {
        loadByIndex(currentIndex + 1);
      } else {
        loadByIndex(0);
      }
    }, SLIDESHOW_INTERVAL_MS);
  }

  function stopSlideshow(): void {
    isSlideshow = false;
    if (slideshowTimer !== null) {
      clearInterval(slideshowTimer);
      slideshowTimer = null;
    }
  }

  function toggleSlideshow(): void {
    if (isSlideshow) {
      stopSlideshow();
    } else {
      startSlideshow();
    }
  }

  // Fullscreen toggle
  function toggleFullscreen(): void {
    if (!document.fullscreenElement && containerElement) {
      containerElement.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function handleKeydown(e: KeyboardEvent): void {
    if (e.key === '+' || e.key === '=') {
      zoomIn();
    } else if (e.key === '-') {
      zoomOut();
    } else if (e.key === '0') {
      resetZoom();
    } else if (e.key === 'r') {
      resetZoom();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      navigatePrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      navigateNext();
    } else if (e.key === 'i' || e.key === 'I') {
      showInfo = !showInfo;
    } else if (e.key === 'f' || e.key === 'F') {
      toggleFullscreen();
    } else if (e.key === 's' || e.key === 'S') {
      toggleSlideshow();
    } else if (e.key === '1') {
      actualSize();
    }
  }

  onDestroy(() => {
    stopSlideshow();
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  class="image-viewer"
  bind:this={containerElement}
  onkeydown={handleKeydown}
  role="application"
  aria-label="Image viewer"
  tabindex="-1"
>
  <div class="toolbar">
    <!-- Prev/Next navigation -->
    {#if imageList.length > 1}
      <button
        onclick={navigatePrev}
        disabled={!hasPrev}
        title="Previous image (ArrowLeft)"
        class="toolbar-btn"
        aria-label="Previous image"
      >
        &lt; Prev
      </button>
      <span class="nav-counter">{currentIndex + 1} / {imageList.length}</span>
      <button
        onclick={navigateNext}
        disabled={!hasNext}
        title="Next image (ArrowRight)"
        class="toolbar-btn"
        aria-label="Next image"
      >
        Next &gt;
      </button>
      <div class="toolbar-divider"></div>
    {/if}

    <button
      onclick={zoomOut}
      disabled={!canZoomOut}
      title="Zoom out (- key)"
      class="toolbar-btn"
    >
      - Zoom
    </button>

    <span class="zoom-percentage">{zoomPercentage}%</span>

    <button
      onclick={zoomIn}
      disabled={!canZoomIn}
      title="Zoom in (+ key)"
      class="toolbar-btn"
    >
      + Zoom
    </button>

    <button
      onclick={resetZoom}
      title="Fit to window (R key)"
      class="toolbar-btn"
    >
      Fit
    </button>

    <button
      onclick={actualSize}
      title="Actual size 1:1 (1 key)"
      class="toolbar-btn"
    >
      1:1
    </button>

    <div class="toolbar-divider"></div>

    <button
      onclick={() => (showInfo = !showInfo)}
      title="Image info (I key)"
      class="toolbar-btn"
      class:active={showInfo}
    >
      Info
    </button>

    {#if imageList.length > 1}
      <button
        onclick={toggleSlideshow}
        title="Slideshow (S key)"
        class="toolbar-btn"
        class:active={isSlideshow}
      >
        {isSlideshow ? 'Stop' : 'Slideshow'}
      </button>
    {/if}

    <button
      onclick={toggleFullscreen}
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

  <div class="viewer-area">
    <div class="viewer-container">
      {#if isLoading}
        <div class="loader">
          <div class="spinner"></div>
          <p>Loading image...</p>
        </div>
      {/if}

      {#if loadError}
        <div class="error-message">
          <p>Error: {loadError}</p>
          <p class="error-detail">Could not display image</p>
        </div>
      {/if}

      {#if imageUrl}
        <div class="image-wrapper" style="transform: {cssTransform}">
          <img
            bind:this={imageElement}
            src={imageUrl}
            alt=""
            onload={handleImageLoad}
            onerror={handleImageError}
            class="image"
          />
        </div>
      {:else}
        <div class="empty-state">
          <p>No image loaded</p>
          <p class="empty-hint">Use File Explorer to open an image</p>
        </div>
      {/if}
    </div>

    <!-- Info panel sidebar -->
    {#if showInfo && imageUrl}
      <aside class="info-panel" aria-label="Image information">
        <h3>Image Info</h3>
        <dl class="info-list">
          <dt>File</dt>
          <dd>{imagePath.split('/').pop() || '-'}</dd>
          <dt>Dimensions</dt>
          <dd>{imageNaturalWidth} x {imageNaturalHeight} px</dd>
          <dt>Format</dt>
          <dd>{imageFormat}</dd>
          <dt>Zoom</dt>
          <dd>{zoomPercentage}%</dd>
          {#if imageList.length > 1}
            <dt>Index</dt>
            <dd>{currentIndex + 1} of {imageList.length}</dd>
          {/if}
        </dl>
      </aside>
    {/if}
  </div>
</div>

<style>
  .image-viewer {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background: var(--mais-black);
    font-family: var(--os-font-ui);
    color: var(--os-text-inverse);
    outline: none;
  }

  .toolbar {
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
    padding: var(--os-space-2) var(--os-space-3);
    background: rgba(0, 0, 0, 0.85);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    flex-shrink: 0;
    flex-wrap: wrap;
  }

  .toolbar-btn {
    padding: var(--os-space-1) var(--os-space-3);
    background: var(--os-accent-subtle);
    color: var(--os-text-inverse);
    border: 1px solid var(--os-wash-accent);
    border-radius: var(--os-radius-sm);
    cursor: pointer;
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-medium);
    transition:
      background-color var(--os-dur-fast) var(--os-ease-default),
      border-color var(--os-dur-fast) var(--os-ease-default);
  }

  .toolbar-btn:hover:not(:disabled) {
    background: var(--os-accent-subtle);
    border-color: var(--os-accent);
    filter: brightness(1.2);
  }

  .toolbar-btn:focus-visible {
    /* WCAG 2.4.7: visible focus indicator for keyboard users */
    outline: none;
    box-shadow: var(--os-shadow-focus);
  }

  .toolbar-btn:active:not(:disabled) {
    background: var(--os-accent-subtle);
    filter: brightness(1.3);
  }

  .toolbar-btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .toolbar-btn.active {
    background: var(--os-accent);
    border-color: var(--os-accent);
    color: var(--os-text-inverse);
  }

  .toolbar-divider {
    width: 1px;
    height: 20px;
    background: rgba(255, 255, 255, 0.15);
    flex-shrink: 0;
  }

  .nav-counter {
    font-family: var(--os-font-mono);
    font-size: var(--os-text-xs);
    opacity: 0.7;
    min-width: 40px;
    text-align: center;
  }

  .zoom-percentage {
    font-family: var(--os-font-mono);
    font-weight: var(--os-weight-medium);
    min-width: 46px;
    text-align: center;
    font-size: var(--os-text-sm);
  }

  .image-info-name {
    font-size: var(--os-text-sm);
    opacity: 0.65;
    margin-left: auto;
    max-width: 180px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Viewer area: image container + optional info panel */
  .viewer-area {
    flex: 1;
    display: flex;
    overflow: hidden;
  }

  .viewer-container {
    flex: 1;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    background: var(--mais-black);
  }

  .image-wrapper {
    transform-origin: top left;
    will-change: transform;
  }

  .image {
    display: block;
    max-width: 100%;
    max-height: 100%;
    user-select: none;
    -webkit-user-drag: none;
  }

  .loader {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--os-space-4);
  }

  .spinner {
    width: 44px;
    height: 44px;
    border: 3px solid rgba(255, 255, 255, 0.15);
    border-top-color: var(--os-accent);
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .loader p {
    font-size: var(--os-text-sm);
    opacity: 0.65;
  }

  .error-message {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--os-space-2);
    color: var(--os-error);
    opacity: 0.85;
  }

  .error-message p {
    margin: 0;
    font-size: var(--os-text-sm);
  }

  .error-detail {
    opacity: 0.6;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--os-space-2);
    color: rgba(255, 255, 255, 0.45);
  }

  .empty-state p {
    margin: 0;
    font-size: var(--os-text-md);
  }

  .empty-hint {
    /* AP-STY-003 exception: !important overrides inherited .empty-state p font-size
     * from parent selector. No other selector is available to raise specificity
     * without restructuring the HTML. Reviewed and justified 2026-03-12. */
    font-size: var(--os-text-sm) !important;
    opacity: 0.6;
  }

  /* Info panel */
  .info-panel {
    width: 200px;
    flex-shrink: 0;
    background: rgba(10, 10, 30, 0.92);
    border-left: 1px solid rgba(255, 255, 255, 0.08);
    padding: var(--os-space-4);
    overflow-y: auto;
  }

  .info-panel h3 {
    margin: 0 0 var(--os-space-3) 0;
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-semibold);
    color: var(--os-accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .info-list {
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--os-space-1) var(--os-space-3);
    font-size: var(--os-text-xs);
  }

  .info-list dt {
    color: rgba(255, 255, 255, 0.45);
    font-weight: var(--os-weight-medium);
    white-space: nowrap;
  }

  .info-list dd {
    margin: 0;
    color: rgba(255, 255, 255, 0.85);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--os-font-mono);
  }

  @media (prefers-reduced-motion: reduce) {
    .spinner { animation: none; }
    .toolbar-btn { transition: none; }
  }
</style>
