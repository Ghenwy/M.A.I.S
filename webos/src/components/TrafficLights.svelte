<script lang="ts">
  import { createEventDispatcher } from 'svelte';

  const dispatch = createEventDispatcher<{
    close: void;
    minimize: void;
    maximize: void;
  }>();

  let hovered = $state(false);
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="traffic-lights"
  role="group"
  aria-label="Window controls"
  onmouseenter={() => (hovered = true)}
  onmouseleave={() => (hovered = false)}
>
  <button
    class="tl-btn tl-close"
    aria-label="Close"
    onclick={() => dispatch('close')}
  >
    {#if hovered}
      <svg width="6" height="6" viewBox="0 0 6 6" aria-hidden="true">
        <path d="M1 1l4 4M5 1L1 5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
      </svg>
    {/if}
  </button>

  <button
    class="tl-btn tl-minimize"
    aria-label="Minimize"
    onclick={() => dispatch('minimize')}
  >
    {#if hovered}
      <svg width="6" height="6" viewBox="0 0 6 6" aria-hidden="true">
        <path d="M1 3h4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
      </svg>
    {/if}
  </button>

  <button
    class="tl-btn tl-maximize"
    aria-label="Maximize"
    onclick={() => dispatch('maximize')}
  >
    {#if hovered}
      <svg width="6" height="6" viewBox="0 0 6 6" aria-hidden="true">
        <path d="M1 3.5L3 1.5L5 3.5M1 2.5L3 4.5L5 2.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    {/if}
  </button>
</div>

<style>
  .traffic-lights {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .tl-btn {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: none;
    padding: 0;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: filter var(--os-dur-fast) var(--os-ease-default);
    flex-shrink: 0;
  }

  .tl-btn:focus-visible {
    outline: 2px solid var(--os-border-focus);
    outline-offset: 2px;
  }

  /* color sets SVG glyph stroke via currentColor (macOS-style dark icon marks) */
  .tl-close    { background: var(--os-traffic-close);    color: var(--os-traffic-close-icon); }
  .tl-minimize { background: var(--os-traffic-min);      color: var(--os-traffic-min-icon); }
  .tl-maximize { background: var(--os-traffic-max);      color: var(--os-traffic-max-icon); }

  .tl-btn:hover {
    filter: brightness(0.9);
  }

  .tl-btn:active {
    filter: brightness(0.75);
  }

  @media (prefers-reduced-motion: reduce) {
    .tl-btn { transition: none; }
  }
</style>
