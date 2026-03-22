<script lang="ts">
  interface SignalItem {
    label: string;
    value: string;
  }

  interface SignalPanel {
    id: string;
    label: string;
    statusLabel: string;
    items: SignalItem[];
    warnings: string[];
  }

  interface Props {
    panels: SignalPanel[];
  }

  const { panels }: Props = $props();
</script>

<div class="signal-grid">
  {#each panels as panel}
    <article class="signal-card">
      <div class="section-header">
        <div>
          <h4>{panel.label}</h4>
          <p class="status-text">{panel.statusLabel}</p>
        </div>
      </div>
      <div class="signal-list">
        {#each panel.items as item}
          <div class="signal-row">
            <span class="metric-label">{item.label}</span>
            <span class="metric-value">{item.value}</span>
          </div>
        {/each}
      </div>
      {#if panel.warnings.length > 0}
        <ul class="warning-list">
          {#each panel.warnings as warning}
            <li>{warning}</li>
          {/each}
        </ul>
      {/if}
    </article>
  {/each}
</div>

<style>
  .signal-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--mais-space-4);
  }

  .signal-card {
    background: var(--mais-bg-elevated);
    border: 1px solid var(--db-border);
    border-radius: var(--mais-radius-md);
    padding: var(--mais-space-4);
  }

  .section-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--mais-space-3);
    margin-bottom: var(--mais-space-3);
  }

  .signal-card h4 {
    margin: 0;
    font-size: var(--mais-text-base);
    color: var(--db-text);
  }

  .status-text {
    margin: 0.2rem 0 0;
    font-size: 0.75rem;
    color: var(--db-text-mute);
  }

  .signal-list {
    display: grid;
    gap: 0.65rem;
  }

  .signal-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--mais-space-3);
    border-bottom: 1px solid var(--db-border-sub);
    padding-bottom: 0.45rem;
  }

  .metric-label {
    font-size: 0.78rem;
    color: var(--db-text-mute);
  }

  .metric-value {
    font-size: 0.82rem;
    color: var(--db-text);
    text-align: right;
    word-break: break-word;
  }

  .warning-list {
    margin: var(--mais-space-3) 0 0;
    padding-left: 1rem;
    color: #fbbf24;
    font-size: 0.75rem;
  }

  .warning-list li + li {
    margin-top: 0.35rem;
  }

  @media (max-width: 920px) {
    .signal-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
