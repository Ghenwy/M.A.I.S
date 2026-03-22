<script lang="ts">
  interface Props {
    dimensions: Record<string, number>;
  }

  let { dimensions }: Props = $props();
</script>

<div class="dimensions-grid">
  <div class="dimension">
    <span class="dim-label">Profile Coverage</span>
    <div class="dim-bar">
      <div class="dim-fill" style="width: {dimensions.profileCoverage}%"></div>
    </div>
    <span class="dim-value">{dimensions.profileCoverage}%</span>
  </div>
  <div class="dimension">
    <span class="dim-label">Enrichment Level</span>
    <div class="dim-bar">
      <div class="dim-fill" style="width: {dimensions.enrichmentLevel}%"></div>
    </div>
    <span class="dim-value">{dimensions.enrichmentLevel}%</span>
  </div>
  <div class="dimension">
    <span class="dim-label">Violation Rate</span>
    <div class="dim-bar">
      <div class="dim-fill warning" style="width: {dimensions.violationRate}%"></div>
    </div>
    <span class="dim-value">{dimensions.violationRate}%</span>
  </div>
  <div class="dimension">
    <span class="dim-label">Agent Compliance</span>
    <div class="dim-bar">
      <div class="dim-fill" style="width: {dimensions.agentCompliance}%"></div>
    </div>
    <span class="dim-value">{dimensions.agentCompliance}%</span>
  </div>
</div>
