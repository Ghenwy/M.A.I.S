<script lang="ts">
  import { onMount } from 'svelte';
  import {
    fetchProjectHealth,
    clearHealthCache,
    type HealthState,
  } from '../domain/state/useProjectHealth';

  let healthState = $state<HealthState>({
    data: null,
    loading: true,
    error: null,
  });

  async function loadHealth(): Promise<void> {
    healthState = { ...healthState, loading: true, error: null };
    healthState = await fetchProjectHealth();
  }

  async function handleRetry(): Promise<void> {
    clearHealthCache();
    await loadHealth();
  }

  // Load on mount
  onMount(() => {
    loadHealth();
  });
</script>

<div class="health-panel">
  {#if healthState.loading}
    <div class="health-loading">
      <div class="health-skeleton"></div>
      <div class="health-skeleton"></div>
      <div class="health-skeleton"></div>
    </div>
  {:else if healthState.error}
    <div class="health-error">
      <p class="health-error-msg">{healthState.error}</p>
      <button class="health-retry-btn" onclick={handleRetry}>Retry</button>
    </div>
  {:else if healthState.data}
    <div class="health-score">
      <span class="health-score-num">{healthState.data.score}</span>
      <span class="health-grade-badge">{healthState.data.grade}</span>
    </div>
    <div class="health-dims">
      {#each healthState.data.dimensions as dim (dim.name)}
        <div class="health-dim">
          <div class="health-dim-header">
            <span class="health-dim-name">{dim.name}</span>
            <span class="health-dim-score">{dim.score}</span>
          </div>
          <div class="health-dim-bar">
            <div
              class="health-dim-fill"
              style="width: {dim.score}%"
              role="progressbar"
              aria-valuenow={dim.score}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="{dim.name} score"
            ></div>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .health-panel {
    padding: 12px;
    font-size: 13px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  /* Score section */
  .health-score {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 4px;
  }

  .health-score-num {
    font-size: 36px;
    font-weight: 700;
    color: var(--ms-text, #2a2931);
    line-height: 1;
  }

  .health-grade-badge {
    padding: 2px 8px;
    border-radius: 4px;
    font-weight: 600;
    font-size: 14px;
    background: var(--ms-accent-warm, #f26522);
    color: white;
  }

  /* Dimensions section */
  .health-dims {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .health-dim {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .health-dim-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .health-dim-name {
    color: var(--ms-text-secondary, #5c5966);
    font-size: 12px;
    font-weight: 500;
  }

  .health-dim-score {
    color: var(--ms-text, #2a2931);
    font-weight: 600;
    font-size: 12px;
  }

  .health-dim-bar {
    height: 6px;
    background: var(--ms-border, rgba(78, 89, 108, 0.13));
    border-radius: 3px;
    overflow: hidden;
  }

  .health-dim-fill {
    height: 100%;
    background: var(--ms-accent-warm, #f26522);
    border-radius: 3px;
    transition: width 0.3s ease-out;
  }

  /* Loading state */
  .health-loading {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .health-skeleton {
    height: 20px;
    background: var(--ms-border, rgba(78, 89, 108, 0.13));
    border-radius: 4px;
    animation: pulse 1.5s ease-in-out infinite;
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 0.4;
    }
    50% {
      opacity: 1;
    }
  }

  /* Error state */
  .health-error {
    text-align: center;
    padding: 16px 0;
  }

  .health-error-msg {
    color: var(--ms-danger, #d93636);
    margin-bottom: 8px;
    font-size: 12px;
  }

  .health-retry-btn {
    padding: 4px 12px;
    border: 1px solid var(--ms-border, rgba(78, 89, 108, 0.13));
    border-radius: 4px;
    background: transparent;
    color: var(--ms-text, #2a2931);
    cursor: pointer;
    font-size: 12px;
    font-weight: 500;
    transition: all 0.2s ease;
  }

  .health-retry-btn:hover {
    background: var(--ms-surface-hover, rgba(255, 255, 255, 0.68));
    border-color: var(--ms-text, #2a2931);
  }

  .health-retry-btn:focus-visible {
    outline: 2px solid var(--ms-accent-warm, #f26522);
    outline-offset: 2px;
  }
</style>
