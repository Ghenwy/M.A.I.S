<script lang="ts">
  import type { AgentState } from '../domain/dispatch/types';

  interface Props {
    agentState: AgentState;
  }

  let { agentState }: Props = $props();

  // Alias for backward compatibility
  const state = $derived(agentState);
</script>

<div
  class="dispatch-card"
  class:dispatch-card--done={state.tone === 'done'}
  class:dispatch-card--error={state.tone === 'error'}
>
  <div class="dispatch-card-icon" aria-hidden="true">
    {#if state.tone === 'done'}
      <svg viewBox="0 0 14 14" fill="none" width="14" height="14" class="dispatch-tick">
        <circle cx="7" cy="7" r="6" fill="currentColor"/>
        <path
          d="M4.5 7l2 2 3-3"
          stroke="white"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    {:else if state.tone === 'error'}
      <svg viewBox="0 0 14 14" fill="none" width="14" height="14" class="dispatch-cross">
        <circle cx="7" cy="7" r="6" fill="currentColor"/>
        <path
          d="M4.8 4.8l4.4 4.4M9.2 4.8L4.8 9.2"
          stroke="white"
          stroke-width="1.4"
          stroke-linecap="round"
        />
      </svg>
    {:else}
      <span class="dispatch-spinner"></span>
    {/if}
  </div>

  <div class="dispatch-card-body">
    <div class="dispatch-card-row">
      <div class="dispatch-card-copy">
        <span class="dispatch-card-name">{state.name}</span>
        {#if state.summary}
          <span class="dispatch-card-desc">{state.summary}</span>
        {/if}
      </div>

      <span class="dispatch-card-elapsed">
        {state.elapsed}
      </span>
    </div>

    <div class="dispatch-bar-track">
      <div
        class="dispatch-bar-fill"
        class:dispatch-bar-fill--running={state.tone === 'running'}
        class:dispatch-bar-fill--done={state.tone === 'done'}
        class:dispatch-bar-fill--error={state.tone === 'error'}
        style:width={`${state.progressWidth}%`}
      >
        <span class="dispatch-bar-glow" aria-hidden="true"></span>
      </div>
    </div>
  </div>
</div>
