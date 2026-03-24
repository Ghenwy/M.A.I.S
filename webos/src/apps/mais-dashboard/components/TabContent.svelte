<script lang="ts">
  import type { EventBus } from '../../../ipc/types';
  import type { SvelteComponentModule } from '../domain/dashboard/types';

  interface Props {
    panelPromise: Promise<SvelteComponentModule> | null;
    loadingLabel: string;
    errorMessage: string;
    bus?: EventBus;
    windowId?: string;
  }

  let { panelPromise, loadingLabel, errorMessage, bus, windowId }: Props = $props();
</script>

{#if panelPromise}
  {#await panelPromise}
    <div class="panel-skeleton" aria-busy="true" aria-label={loadingLabel}></div>
  {:then mod}
    {#if mod.default}
      {@const Comp = mod.default}
      <Comp {bus} {windowId} />
    {:else}
      <p class="panel-error">{errorMessage}</p>
    {/if}
  {:catch}
    <p class="panel-error">{errorMessage}</p>
  {/await}
{/if}

<style>
  .panel-skeleton {
    background: linear-gradient(90deg, var(--db-hover) 25%, var(--db-border-sub) 50%, var(--db-hover) 75%);
    background-size: 200% 100%;
    animation: skeleton-shimmer 1.4s ease infinite;
    border-radius: var(--mais-radius-md);
    min-height: 120px;
    width: 100%;
  }

  @media (prefers-reduced-motion: reduce) {
    .panel-skeleton {
      animation: none;
      background: var(--db-hover);
    }
  }

  @keyframes skeleton-shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  .panel-error {
    color: var(--mais-blue);
    font-size: var(--mais-text-sm);
    padding: var(--mais-space-4);
    border: 1px solid var(--db-border);
    border-radius: var(--mais-radius-md);
    background: var(--db-sunken);
  }
</style>
