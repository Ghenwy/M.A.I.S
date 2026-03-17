<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    hint?: string;
    children: Snippet;
  }

  let { title, hint, children }: Props = $props();
</script>

<div class="section">
  <h3 class="section-title">
    {title}
  </h3>
  {@render children()}
  {#if hint}
    <p class="hint">{hint}</p>
  {/if}
</div>

<style>
  .section {
    display: flex;
    flex-direction: column;
    gap: var(--os-space-3);
  }

  .section-title {
    margin: 0;
    font-size: var(--os-text-xs);
    font-weight: var(--os-weight-semibold);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--os-text-secondary);
    display: flex;
    align-items: center;
    gap: var(--os-space-2);
  }

  .hint {
    margin: 0;
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    line-height: 1.5;
  }
</style>
