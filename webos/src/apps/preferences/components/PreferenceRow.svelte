<script lang="ts">
  interface Props {
    label: string;
    value: string;
    mono?: boolean;
  }

  let { label, value, mono = false }: Props = $props();
</script>

<div class="info-row">
  <dt>{label}</dt>
  <dd class:mono={mono}>{value}</dd>
</div>

<style>
  .info-row {
    display: flex;
    align-items: baseline;
    padding: var(--os-space-2) var(--os-space-3);
    gap: var(--os-space-3);
    border-bottom: 1px solid var(--os-border-subtle);
  }

  .info-row:last-child {
    border-bottom: none;
  }

  dt {
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    min-width: 80px;
    flex-shrink: 0;
    font-weight: var(--os-weight-medium);
  }

  dd {
    margin: 0;
    font-size: var(--os-text-sm);
    color: var(--os-text-primary);
    word-break: break-all;
  }

  .mono {
    font-family: var(--os-font-mono);
    font-size: var(--os-text-xs) !important;
  }
</style>
