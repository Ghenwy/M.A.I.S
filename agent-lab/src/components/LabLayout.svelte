<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    sidebar: Snippet;
    main: Snippet;
    bottom: Snippet;
  }

  let { sidebar, main, bottom }: Props = $props();
</script>

<div class="lab-layout">
  <aside class="lab-sidebar">
    {@render sidebar()}
  </aside>
  <div class="lab-main">
    {@render main()}
  </div>
  <div class="lab-bottom">
    {@render bottom()}
  </div>
</div>

<style>
  .lab-layout {
    display: grid;
    grid-template-columns: 340px 1fr;
    grid-template-rows: 1fr 200px;
    grid-template-areas:
      "sidebar main"
      "bottom bottom";
    height: 100vh;
    gap: 1px;
    background: var(--crt-border);
  }
  .lab-sidebar { grid-area: sidebar; overflow-y: auto; background: var(--crt-bg); padding: var(--space-sm); }
  .lab-main { grid-area: main; overflow-y: auto; background: var(--crt-bg); padding: var(--space-sm); }
  .lab-bottom { grid-area: bottom; background: var(--crt-bg); padding: 0; overflow: hidden; }
</style>
