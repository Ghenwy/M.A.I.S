<script lang="ts">
  interface RegressionItem {
    agent: string;
    current: number;
    baseline: number;
    delta: number;
  }

  interface Props {
    regressions: RegressionItem[];
  }

  let { regressions = [] }: Props = $props();
</script>

{#if regressions.length > 0}
  <div class="panel alert-panel" data-testid="regression-alert">
    <div class="panel-header" style="color: var(--crt-error)">REGRESSION ALERT</div>
    {#each regressions as reg}
      <div class="alert-item">
        <span class="agent">{reg.agent.replace('mais_', '')}</span>
        <span class="delta" style="color: var(--crt-error)">{reg.delta}</span>
        <span class="scores">{reg.baseline} -> {reg.current}</span>
      </div>
    {/each}
  </div>
{/if}

<style>
  .alert-panel { border-color: var(--crt-error); }
  .alert-item { display: flex; gap: var(--space-md); padding: var(--space-xs) 0; font-size: var(--font-size-sm); }
  .agent { color: var(--crt-text); min-width: 120px; }
  .delta { font-weight: bold; min-width: 40px; }
  .scores { color: var(--crt-text-dim); }
</style>
