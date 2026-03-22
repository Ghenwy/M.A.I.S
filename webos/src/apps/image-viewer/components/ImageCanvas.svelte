<!-- ImageCanvas.svelte — Main image display area with loading/error states -->
<script lang="ts">
  import type { ImageState } from '../domain/types';

  interface Props {
    imageState: ImageState;
    cssTransform: string;
    onImageLoad: () => void;
    onImageError: () => void;
  }

  let {
    imageState,
    cssTransform,
    onImageLoad,
    onImageError
  }: Props = $props();

  let imageElement: HTMLImageElement | null = $state(null);
  let containerElement: HTMLDivElement | null = $state(null);

  // Derive accessible filename from path for alt text
  const filename = $derived(
    imageState.path
      ? imageState.path.split('/').pop() ?? imageState.path
      : 'Image'
  );

  export { imageElement, containerElement };
</script>

<div class="viewer-container" bind:this={containerElement}>
  {#if imageState.loading}
    <div class="loader">
      <div class="spinner"></div>
      <p>Loading image...</p>
    </div>
  {/if}

  {#if imageState.error}
    <div class="error-message">
      <p>Error: {imageState.error}</p>
      <p class="error-detail">Could not display image</p>
    </div>
  {/if}

  {#if imageState.url}
    <div class="image-wrapper" style="transform: {cssTransform}">
      <img
        bind:this={imageElement}
        src={imageState.url}
        alt={filename}
        onload={onImageLoad}
        onerror={onImageError}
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
