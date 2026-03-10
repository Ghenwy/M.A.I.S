<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    header?: Snippet;
    sidebar?: Snippet;
    main: Snippet;
    bottom: Snippet;
  }

  let { header, sidebar, main, bottom }: Props = $props();
</script>

<div class="lab-layout" class:has-header={!!header} class:has-sidebar={!!sidebar}>
  {#if header}
    <div class="lab-header">
      {@render header()}
    </div>
  {/if}

  <div class="lab-body">
    {#if sidebar}
      <aside class="lab-sidebar">
        {@render sidebar()}
      </aside>
    {/if}
    <div class="lab-main">
      {@render main()}
    </div>
  </div>

  <div class="lab-bottom">
    {@render bottom()}
  </div>
</div>

<style>
  .lab-layout {
    display: grid;
    grid-template-rows: auto 1fr 200px;
    grid-template-areas:
      "header"
      "body"
      "bottom";
    height: 100vh;
    gap: 1px;
    background: var(--crt-border);
  }

  .lab-layout:not(.has-header) {
    grid-template-rows: 1fr 200px;
    grid-template-areas:
      "body"
      "bottom";
  }

  .lab-header {
    grid-area: header;
    background: var(--crt-bg);
    border-bottom: 1px solid var(--crt-border);
  }

  .lab-body {
    grid-area: body;
    display: grid;
    grid-template-columns: 280px 1fr;
    overflow: hidden;
    gap: 1px;
    background: var(--crt-border);
  }

  .lab-layout:not(.has-sidebar) .lab-body {
    grid-template-columns: 1fr;
  }

  .lab-sidebar {
    overflow-y: auto;
    background: var(--crt-bg);
    padding: var(--space-sm);
  }

  .lab-main {
    overflow-y: auto;
    background: var(--crt-bg);
    padding: var(--space-sm);
  }

  .lab-bottom {
    grid-area: bottom;
    background: var(--crt-bg);
    padding: 0;
    overflow: hidden;
  }
</style>
