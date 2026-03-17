<script lang="ts">
  /**
   * FindingRow.svelte - Single violation finding display
   * Reusable component for violation list items
   */
  import type { ViolationRule } from '../domain/cleancode/types';

  interface Props {
    finding: ViolationRule;
  }

  let { finding }: Props = $props();
</script>

<li class="finding-row">
  <span class="rule-id">{finding.rule_id}</span>
  <span class="rule-count">{finding.count}</span>
  <span class="severity-badge severity-{finding.severity.toLowerCase()}">
    {finding.severity}
  </span>
</li>
