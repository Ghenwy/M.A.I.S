<script lang="ts">
  import { onMount } from 'svelte';
  import { ImageTransform } from './ImageTransform';

  let imagePath = $state('');
  let imageUrl = $state('');
  let imageElement: HTMLImageElement | null = $state(null);
  let containerElement: HTMLDivElement | null = $state(null);
  let isLoading = $state(false);
  let loadError = $state('');

  const transform = new ImageTransform();
  let updateCounter = $state(0);

  $effect(() => {
    updateCounter; // touch dependency
  });

  let zoomPercentage = $derived(transform.getZoomPercentage());
  let cssTransform = $derived(transform.getCSSTransform());
  let canZoomIn = $derived(transform.canZoomIn());
  let canZoomOut = $derived(transform.canZoomOut());

  onMount(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -1 : 1;
        const rect = containerElement?.getBoundingClientRect();
        if (rect) {
          transform.zoom(
            delta,
            e.clientX - rect.left,
            e.clientY - rect.top
          );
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

    containerElement?.addEventListener('wheel', handleWheel, { passive: false });
    containerElement?.addEventListener('mousedown', handleDragStart);

    return () => {
      containerElement?.removeEventListener('wheel', handleWheel);
      containerElement?.removeEventListener('mousedown', handleDragStart);
    };
  });

  function handleImageLoad(): void {
    loadError = '';
    isLoading = false;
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
    imageUrl = path;
    updateCounter++;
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

  function handleKeydown(e: KeyboardEvent): void {
    if (e.key === '+' || e.key === '=') {
      zoomIn();
    } else if (e.key === '-') {
      zoomOut();
    } else if (e.key === '0') {
      resetZoom();
    } else if (e.key === 'r') {
      resetZoom();
    }
  }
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
    <button
      onclick={zoomOut}
      disabled={!canZoomOut}
      title="Zoom out (Ctrl+Scroll / - key)"
      class="toolbar-btn"
    >
      🔍− Zoom Out
    </button>

    <span class="zoom-percentage">{zoomPercentage}%</span>

    <button
      onclick={zoomIn}
      disabled={!canZoomIn}
      title="Zoom in (Ctrl+Scroll / + key)"
      class="toolbar-btn"
    >
      🔍+ Zoom In
    </button>

    <button
      onclick={resetZoom}
      title="Fit to window (R key)"
      class="toolbar-btn"
    >
      ⟲ Fit
    </button>

    {#if imagePath}
      <span class="image-info">
        {imagePath.split('/').pop()}
      </span>
    {/if}
  </div>

  <div class="viewer-container">
    {#if isLoading}
      <div class="loader">
        <div class="spinner"></div>
        <p>Loading image...</p>
      </div>
    {/if}

    {#if loadError}
      <div class="error-message">
        <p>⚠️ {loadError}</p>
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
        <p>📁 No image loaded</p>
        <p>Drag and drop an image or use File Explorer to open one</p>
      </div>
    {/if}
  </div>
</div>

<style>
  .image-viewer {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background: #000000;
    font-family: var(--os-font-ui);
    color: var(--os-text-inverse);
    outline: none;
  }

  .toolbar {
    display: flex;
    align-items: center;
    gap: var(--os-space-3);
    padding: var(--os-space-3);
    background: rgba(0, 0, 0, 0.8);
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    flex-shrink: 0;
  }

  .toolbar-btn {
    padding: var(--os-space-2) var(--os-space-3);
    background: rgba(30, 144, 255, 0.2);
    color: var(--os-text-inverse);
    border: 1px solid rgba(30, 144, 255, 0.3);
    border-radius: var(--os-radius-sm);
    cursor: pointer;
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-medium);
    transition:
      background-color var(--os-dur-fast) var(--os-ease-default),
      border-color var(--os-dur-fast) var(--os-ease-default);
  }

  .toolbar-btn:hover:not(:disabled) {
    background: rgba(30, 144, 255, 0.35);
    border-color: rgba(30, 144, 255, 0.5);
  }

  .toolbar-btn:active:not(:disabled) {
    background: rgba(30, 144, 255, 0.45);
  }

  .toolbar-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .zoom-percentage {
    font-family: var(--os-font-mono);
    font-weight: var(--os-weight-medium);
    min-width: 50px;
    text-align: center;
    font-size: var(--os-text-sm);
  }

  .image-info {
    font-size: var(--os-text-sm);
    opacity: 0.7;
    margin-left: auto;
    max-width: 200px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .viewer-container {
    flex: 1;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    background: #000000;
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
    width: 48px;
    height: 48px;
    border: 3px solid rgba(255, 255, 255, 0.2);
    border-top-color: rgba(30, 144, 255, 0.8);
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .loader p {
    font-size: var(--os-text-sm);
    opacity: 0.7;
  }

  .error-message {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--os-space-2);
    color: rgba(230, 57, 70, 0.8);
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
    color: rgba(255, 255, 255, 0.5);
  }

  .empty-state p {
    margin: 0;
    font-size: var(--os-text-md);
  }
</style>
