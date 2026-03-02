<script lang="ts">
  import { createEventDispatcher } from 'svelte';

  const dispatch = createEventDispatcher<{
    close: void;
    minimize: void;
    maximize: void;
  }>();

  let hovered = $state(false);
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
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
        <path d="M1 1l4 4M5 1L1 5" stroke="#4D0000" stroke-width="1.2" stroke-linecap="round"/>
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
        <path d="M1 3h4" stroke="#7A4500" stroke-width="1.2" stroke-linecap="round"/>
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
        <path d="M1 3.5L3 1.5L5 3.5M1 2.5L3 4.5L5 2.5" stroke="#0A3D00" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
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

  .tl-close    { background: #FF5F57; }
  .tl-minimize { background: #FEBC2E; }
  .tl-maximize { background: #28C840; }

  .tl-btn:hover {
    filter: brightness(0.9);
  }

  .tl-btn:active {
    filter: brightness(0.75);
  }
</style>
