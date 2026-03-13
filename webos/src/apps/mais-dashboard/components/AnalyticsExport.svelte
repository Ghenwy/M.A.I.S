<script lang="ts">
  interface Props {
    data: Record<string, unknown>[] | null;
    title?: string;
    loading?: boolean;
  }
  const { data, title = 'Analytics', loading = false }: Props = $props();

  const headers = $derived(
    data && data.length > 0 ? Object.keys(data[0]) : []
  );

  const DISPLAY_NAMES: Record<string, string> = {
    deploymentFrequency: 'Deployment Frequency',
    leadTime: 'Lead Time',
    changeFailureRate: 'Change Failure Rate',
    mttr: 'MTTR',
    grade: 'Grade',
  };

  function displayHeader(col: string): string {
    return DISPLAY_NAMES[col] ?? col.replace(/([A-Z])/g, ' $1').trim();
  }

  function cellValue(val: unknown): string {
    if (val === null || val === undefined) return '—';
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  }

  function downloadBlob(content: string, type: string, filename: string): void {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function exportJson(): void {
    if (!data) return;
    downloadBlob(JSON.stringify(data, null, 2), 'application/json', 'analytics.json');
  }

  function exportCsv(): void {
    if (!data || data.length === 0) return;
    const cols = Object.keys(data[0]);
    const escape = (v: unknown): string => {
      const s = cellValue(v);
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}`
        : s;
    };
    const rows = [cols.join(','), ...data.map(row => cols.map(c => escape(row[c])).join(','))];
    downloadBlob(rows.join('\n'), 'text/csv', 'analytics.csv');
  }
</script>

<section class="export-card" aria-labelledby="export-title">
  <header class="card-header">
    <h3 id="export-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/>
        <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>
      </svg>
      {title}
    </h3>
    {#if data && data.length > 0}
      <div class="export-actions">
        <button class="btn-export" onclick={exportJson} aria-label="Export data as JSON file">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          JSON
        </button>
        <button class="btn-export" onclick={exportCsv} aria-label="Export data as CSV file">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          CSV
        </button>
      </div>
    {/if}
  </header>

  <div class="card-body">
    {#if loading}
      <div class="state-msg" role="status" aria-live="polite">
        <span class="state-label">Loading...</span>
      </div>

    {:else if !data || data.length === 0}
      <div class="state-msg" role="status">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" class="empty-icon">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <path d="M3 9h18M9 21V9"/>
        </svg>
        <span class="state-label">No data available</span>
      </div>

    {:else}
      <div class="table-wrapper" role="region" aria-label="{title} data table">
        <table class="data-table" aria-label="{title}">
          <thead>
            <tr>
              {#each headers as col}
                <th scope="col">{displayHeader(col)}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each data as row, i}
              <tr class={i % 2 === 0 ? 'row-even' : 'row-odd'}>
                {#each headers as col}
                  <td>{cellValue(row[col])}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="row-count" aria-live="polite">{data.length} row{data.length !== 1 ? 's' : ''}</p>
    {/if}
  </div>
</section>

<style>
  .export-card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid var(--db-border-sub);
    gap: var(--mais-space-3);
  }

  .card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--db-text);
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    margin: 0;
    min-width: 0;
    flex: 1;
  }

  .export-actions {
    display: flex;
    gap: var(--mais-space-2);
    flex-shrink: 0;
  }

  .btn-export {
    display: flex;
    align-items: center;
    gap: 5px;
    background: var(--os-accent-subtle);
    border: 1px solid var(--os-wash-accent);
    color: var(--mais-blue);
    font-family: 'DM Sans', sans-serif;
    font-size: 10px;
    font-weight: 600;
    padding: 3px 8px;
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    transition: background 0.12s;
    line-height: 1.5;
  }

  .btn-export:hover { background: var(--os-accent-subtle); filter: brightness(1.15); }
  .btn-export:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
  }

  /* States */
  .state-msg {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--mais-space-3);
    min-height: 80px;
  }

  .state-label {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    color: var(--db-text-mute);
  }

  .empty-icon { color: var(--db-text-faint); }

  /* Table */
  .table-wrapper {
    overflow-x: auto;
    border-radius: var(--mais-radius-sm);
    border: 1px solid var(--db-border-sub);
    max-height: 240px;
    overflow-y: auto;
  }

  /* Keyboard-accessible scroll region */
  .table-wrapper:focus { outline: none; box-shadow: var(--mais-shadow-focus); }

  .data-table {
    width: 100%;
    border-collapse: collapse;
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
  }

  .data-table thead {
    position: sticky;
    top: 0;
    z-index: var(--z-sticky);
    background: rgba(0, 0, 0, 0.30);
  }

  .data-table th {
    padding: var(--mais-space-2) var(--mais-space-3);
    text-align: left;
    font-size: 10px;
    font-weight: 600;
    color: var(--db-text-mute);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    white-space: nowrap;
    border-bottom: 1px solid var(--db-border);
  }

  .data-table td {
    padding: var(--mais-space-2) var(--mais-space-3);
    color: var(--db-text-dim);
    border-bottom: 1px solid var(--db-border-sub);
    white-space: nowrap;
    max-width: 200px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .row-even { background: transparent; }
  .row-odd { background: rgba(255, 255, 255, 0.025); }

  .data-table tbody tr:hover { background: var(--db-hover); }
  .data-table tbody tr:last-child td { border-bottom: none; }

  .row-count {
    font-family: 'DM Sans', sans-serif;
    font-size: 10px;
    color: var(--db-text-faint);
    margin: 0;
    text-align: right;
  }

  @media (prefers-reduced-motion: reduce) {
    .btn-export { transition: none; }
  }
</style>
