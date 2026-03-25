<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { ImageViewerDomain } from './domain/ImageViewerDomain';
  import { createInputHandlers, type KeyboardActions } from './domain/InputHandlers';
  import ImageToolbar from './components/ImageToolbar.svelte';
  import ImageCanvas from './components/ImageCanvas.svelte';
  import ImageInfo from './components/ImageInfo.svelte';
  import './image-viewer.css';

  interface Props {
    imageList?: string[];
  }

  let { imageList = [] }: Props = $props();

  // Domain layer
  const domain = new ImageViewerDomain([]);

  // UI state
  let isFullscreen = $state(false);
  let updateCounter = $state(0);

  // Canvas ref
  let canvasRef: { imageElement: HTMLImageElement | null; containerElement: HTMLDivElement | null } = $state({
    imageElement: null,
    containerElement: null
  });

  // Derived state
  $effect(() => { updateCounter; });
  let cssTransform = $derived(domain.zoom.cssTransform);

  $effect(() => {
    domain.state.setImageList(imageList);
  });

  // Actions
  const navigatePrev = () => { if (domain.state.hasPrev) domain.state.loadByIndex(domain.state.currentIndex - 1); };
  const navigateNext = () => { if (domain.state.hasNext) domain.state.loadByIndex(domain.state.currentIndex + 1); };

  const zoomIn = () => {
    if (!canvasRef.containerElement) return;
    const rect = canvasRef.containerElement.getBoundingClientRect();
    domain.zoom.zoomIn(rect.width, rect.height);
    updateCounter++;
  };

  const zoomOut = () => {
    if (!canvasRef.containerElement) return;
    const rect = canvasRef.containerElement.getBoundingClientRect();
    domain.zoom.zoomOut(rect.width, rect.height);
    updateCounter++;
  };

  const resetZoom = () => {
    if (!canvasRef.imageElement || !canvasRef.containerElement) return;
    const rect = canvasRef.containerElement.getBoundingClientRect();
    domain.zoom.fitToWindow(
      canvasRef.imageElement.naturalWidth,
      canvasRef.imageElement.naturalHeight,
      rect.width,
      rect.height
    );
    updateCounter++;
  };

  const actualSize = () => { domain.zoom.actualSize(); updateCounter++; };
  const toggleInfo = () => { domain.state.showInfo = !domain.state.showInfo; };

  const toggleSlideshow = () => {
    domain.slideshow.toggle(() => {
      domain.state.loadByIndex(
        domain.state.currentIndex < domain.state.navigationState.totalCount - 1
          ? domain.state.currentIndex + 1
          : 0
      );
    });
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && canvasRef.containerElement) {
      canvasRef.containerElement.requestFullscreen().catch((error: unknown) => {
        console.warn('[ImageViewer] requestFullscreen failed', error);
      });
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch((error: unknown) => {
        console.warn('[ImageViewer] exitFullscreen failed', error);
      });
    }
  };

  // Image handlers
  const handleImageLoad = () => {
    if (!canvasRef.imageElement) return;
    domain.state.handleImageLoad(
      canvasRef.imageElement.naturalWidth,
      canvasRef.imageElement.naturalHeight
    );
    if (canvasRef.containerElement) {
      const rect = canvasRef.containerElement.getBoundingClientRect();
      domain.zoom.fitToWindow(
        canvasRef.imageElement.naturalWidth,
        canvasRef.imageElement.naturalHeight,
        rect.width,
        rect.height
      );
    }
    updateCounter++;
  };

  const handleImageError = () => { domain.state.handleImageError('Failed to load image'); };

  // Input handlers
  const actions: KeyboardActions = {
    zoomIn, zoomOut, resetZoom, navigatePrev, navigateNext,
    toggleInfo, toggleFullscreen, toggleSlideshow, actualSize
  };

  const handlers = createInputHandlers({
    transform: domain.transform,
    getContainerRect: () => canvasRef.containerElement?.getBoundingClientRect(),
    onUpdate: () => updateCounter++,
    actions
  });

  // Lifecycle
  onMount(() => {
    const handleFullscreenChange = () => { isFullscreen = !!document.fullscreenElement; };

    canvasRef.containerElement?.addEventListener('wheel', handlers.wheel, { passive: false });
    canvasRef.containerElement?.addEventListener('mousedown', handlers.drag);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    if (domain.state.navigationState.totalCount > 0) domain.state.loadByIndex(0);

    return () => {
      canvasRef.containerElement?.removeEventListener('wheel', handlers.wheel);
      canvasRef.containerElement?.removeEventListener('mousedown', handlers.drag);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  });

  onDestroy(() => {
    domain.destroy();
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  class="image-viewer"
  bind:this={canvasRef.containerElement}
  onkeydown={handlers.keyboard}
  role="application"
  tabindex="-1"
  aria-label="Image viewer"
>
  <ImageToolbar
    navigation={domain.state.navigationState}
    zoom={domain.zoom.controls}
    imagePath={domain.state.imageState.path}
    isSlideshow={domain.slideshow.isRunning()}
    isFullscreen={isFullscreen}
    showInfo={domain.state.showInfo}
    onPrev={navigatePrev}
    onNext={navigateNext}
    onZoomIn={zoomIn}
    onZoomOut={zoomOut}
    onResetZoom={resetZoom}
    onActualSize={actualSize}
    onToggleInfo={toggleInfo}
    onToggleSlideshow={toggleSlideshow}
    onToggleFullscreen={toggleFullscreen}
  />

  <div class="viewer-area">
    <ImageCanvas
      imageState={domain.state.imageState}
      cssTransform={cssTransform}
      onImageLoad={handleImageLoad}
      onImageError={handleImageError}
      bind:this={canvasRef}
    />

    {#if domain.state.showInfo && domain.state.imageState.url}
      <ImageInfo
        imageState={domain.state.imageState}
        zoom={domain.zoom.controls}
        navigation={domain.state.navigationState}
      />
    {/if}
  </div>
</div>
