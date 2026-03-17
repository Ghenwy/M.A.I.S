<script lang="ts">
  interface Props {
    loading: boolean;
    error: string | null;
    isEmpty: boolean;
    onRetry: () => void;
  }

  const { loading, error, isEmpty, onRetry }: Props = $props();
</script>

{#if loading}
  <div class="file-tree-loading" aria-live="polite">Loading...</div>
{:else if error}
  <div class="file-tree-error" role="alert">
    <div class="file-tree-error-msg">{error}</div>
    <button class="file-tree-retry" onclick={onRetry} aria-label="Retry loading files">Retry</button>
  </div>
{:else if isEmpty}
  <div class="file-tree-empty">No files found</div>
{/if}
