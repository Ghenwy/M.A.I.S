<script lang="ts">
  interface Props {
    loading: boolean;
    onRefresh: () => void;
  }

  const { loading, onRefresh }: Props = $props();
</script>

<div class="file-tree-toolbar">
  <span class="file-tree-title">Files</span>
  <button
    class="file-tree-refresh"
    onclick={onRefresh}
    disabled={loading}
    aria-label="Refresh file tree"
    title="Refresh"
  >&#8635;</button>
</div>
