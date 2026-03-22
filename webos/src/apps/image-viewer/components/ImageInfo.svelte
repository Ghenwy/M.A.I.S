<!-- ImageInfo.svelte — File info sidebar -->
<script lang="ts">
  import type { ImageState, ZoomControls, NavigationState } from '../domain/types';

  interface Props {
    imageState: ImageState;
    zoom: ZoomControls;
    navigation: NavigationState;
  }

  let { imageState, zoom, navigation }: Props = $props();

  let fileName = $derived(imageState.path.split('/').pop() || '-');
  let imageFormat = $derived(imageState.path ? imageState.path.split('.').pop()?.toUpperCase() || 'IMG' : '');
</script>

<aside class="info-panel" aria-label="Image information">
  <h3>Image Info</h3>
  <dl class="info-list">
    <dt>File</dt>
    <dd>{fileName}</dd>
    <dt>Dimensions</dt>
    <dd>{imageState.naturalWidth} x {imageState.naturalHeight} px</dd>
    <dt>Format</dt>
    <dd>{imageFormat}</dd>
    <dt>Zoom</dt>
    <dd>{zoom.zoomPercentage}%</dd>
    {#if navigation.totalCount > 1}
      <dt>Index</dt>
      <dd>{navigation.currentIndex + 1} of {navigation.totalCount}</dd>
    {/if}
  </dl>
</aside>
