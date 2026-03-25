<script lang="ts">
  interface Violation {
    id: string;
    category: string;
    severity: string;
    type: string;
    message: string;
    file?: string;
    line?: number;
  }

  interface Props {
    violations: Violation[];
  }

  let { violations }: Props = $props();

  let localFilter = $state<string>('all');

  const filteredViolations = $derived(() => {
    if (localFilter === 'all') return violations;
    return violations.filter(v => v.severity.toLowerCase() === localFilter);
  });
</script>

<div>
  <div class="violations-header">
    <h3 id="violations-heading">Violations ({violations.length})</h3>
    <label for="filter-violation-severity" class="sr-only">Filter by severity</label>
    <select id="filter-violation-severity" bind:value={localFilter} class="filter-select" aria-labelledby="violations-heading">
      <option value="all">All severities</option>
      <option value="critical">Critical</option>
      <option value="high">High</option>
      <option value="medium">Medium</option>
      <option value="low">Low</option>
    </select>
  </div>

  <div class="violations-list">
    {#each filteredViolations().slice(0, 20) as v}
      <div class="violation-row" class:critical={v.severity === 'critical'} class:high={v.severity === 'high'}>
        <span class="v-severity">{v.severity}</span>
        <div class="v-content">
          <span class="v-message">{v.message}</span>
          <span class="v-location">{v.file}:{v.line}</span>
        </div>
        <span class="v-category">{v.category}</span>
      </div>
    {:else}
      <p class="empty-hint">No violations found</p>
    {/each}
  </div>
</div>
