<script lang="ts">
  interface IterationRow {
    iteration: string;
    version: string;
    passRate: string;
    timestamp: string;
    origin: string;
    confidence: string;
  }

  interface IterationPanel {
    id: string;
    label: string;
    statusLabel: string;
    rows: IterationRow[];
    warnings: string[];
  }

  interface Props {
    panels: IterationPanel[];
  }

  const { panels }: Props = $props();
</script>

<div class="iteration-grid">
  {#each panels as panel}
    <article class="iteration-panel">
      <div class="section-header">
        <div>
          <h4>{panel.label}</h4>
          <p class="status-text">{panel.statusLabel}</p>
        </div>
      </div>

      {#if panel.rows.length > 0}
        <div class="table-wrap">
          <table class="iteration-table">
            <thead>
              <tr>
                <th>Iter</th>
                <th>Version</th>
                <th>Pass</th>
                <th>Timestamp</th>
                <th>Origin</th>
                <th>Conf</th>
              </tr>
            </thead>
            <tbody>
              {#each panel.rows as row}
                <tr>
                  <td>{row.iteration}</td>
                  <td>{row.version}</td>
                  <td>{row.passRate}</td>
                  <td>{row.timestamp}</td>
                  <td>{row.origin}</td>
                  <td>{row.confidence}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        <p class="empty-copy">No iteration data available.</p>
      {/if}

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
  .iteration-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--mais-space-4);
  }

  .iteration-panel {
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

  .iteration-panel h4 {
    margin: 0;
    font-size: var(--mais-text-base);
    color: var(--db-text);
  }

  .status-text {
    margin: 0.2rem 0 0;
    font-size: 0.75rem;
    color: var(--db-text-mute);
  }

  .table-wrap {
    overflow-x: auto;
  }

  .iteration-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.78rem;
  }

  .iteration-table th,
  .iteration-table td {
    text-align: left;
    padding: 0.55rem 0.45rem;
    border-bottom: 1px solid var(--db-border-sub);
    color: var(--db-text);
    white-space: nowrap;
  }

  .iteration-table th {
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--db-text-mute);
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

  .empty-copy {
    margin: 0;
    color: var(--db-text-mute);
    font-size: 0.8rem;
  }

  @media (max-width: 920px) {
    .iteration-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
