<script lang="ts">
  /**
   * DimensionBars.svelte - Health dimension bars display
   * Shows 4 dimensions: profileCoverage, enrichmentLevel, violationRate, agentCompliance
   */
  import type { HealthScore } from '../domain/cleancode/types';

  interface Props {
    health: HealthScore;
  }

  let { health }: Props = $props();

  const dimensions = $derived([
    { key: 'profileCoverage', label: 'Profile Coverage' },
    { key: 'enrichmentLevel', label: 'Enrichment Level' },
    { key: 'violationRate', label: 'Violation Rate' },
    { key: 'agentCompliance', label: 'Agent Compliance' }
  ] as const);
</script>

<div class="dimension-bars">
  {#each dimensions as dim}
    {@const value = health.dimensions[dim.key]}
    <div class="dimension">
      <span class="dim-label">{dim.label}</span>
      <div class="dim-bar">
        <div class="dim-fill" style="width: {value}%"></div>
      </div>
      <span class="dim-value">{value}/25</span>
    </div>
  {/each}
</div>
