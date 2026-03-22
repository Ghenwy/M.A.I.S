<script lang="ts">
  interface ProcessMetric {
    pid: string;
    name: string;
    cpu: number;
    memory: number;
    status: string;
  }

  interface Props {
    processes: ProcessMetric[];
    onKillProcess?: (pid: string) => void;
  }

  const { processes, onKillProcess }: Props = $props();
  let sortColumn: 'name' | 'cpu' | 'memory' = $state('cpu');
  let sortDescending: boolean = $state(true);

  const sortedProcesses = $derived([...processes].sort((a, b) => {
    let aVal: string | number;
    let bVal: string | number;

    switch (sortColumn) {
      case 'name':
        aVal = a.name.toLowerCase();
        bVal = b.name.toLowerCase();
        break;
      case 'cpu':
        aVal = a.cpu;
        bVal = b.cpu;
        break;
      case 'memory':
        aVal = a.memory;
        bVal = b.memory;
        break;
    }

    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortDescending ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
    }

    return sortDescending ? (bVal as number) - (aVal as number) : (aVal as number) - (bVal as number);
  }));

  function handleSort(column: 'name' | 'cpu' | 'memory') {
    if (sortColumn === column) {
      sortDescending = !sortDescending;
    } else {
      sortColumn = column;
      sortDescending = true;
    }
  }

  function getSortIndicator(column: string): string {
    if (sortColumn !== column) return '';
    return sortDescending ? ' ▼' : ' ▲';
  }

  function handleHeaderKeydown(event: KeyboardEvent, column: 'name' | 'cpu' | 'memory') {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleSort(column);
    }
  }
</script>

<div class="process-list-container">
  <div class="process-header">
    <h3>Processes</h3>
    <span class="process-count">{processes.length} processes</span>
  </div>

  <div class="table-wrapper">
    <table class="process-table" aria-label="Process list">
      <thead>
        <tr>
          <th class="col-pid">PID</th>
          <th class="col-name" onclick={() => handleSort('name')} onkeydown={(e) => handleHeaderKeydown(e, 'name')} role="button" tabindex="0">
            Name{getSortIndicator('name')}
          </th>
          <th class="col-cpu" onclick={() => handleSort('cpu')} onkeydown={(e) => handleHeaderKeydown(e, 'cpu')} role="button" tabindex="0">
            CPU%{getSortIndicator('cpu')}
          </th>
          <th class="col-mem" onclick={() => handleSort('memory')} onkeydown={(e) => handleHeaderKeydown(e, 'memory')} role="button" tabindex="0">
            Memory{getSortIndicator('memory')}
          </th>
          <th class="col-status">Status</th>
          <th class="col-action">Action</th>
        </tr>
      </thead>
      <tbody>
        {#each sortedProcesses as process (process.pid)}
          <tr class="process-row">
            <td class="col-pid">{process.pid}</td>
            <td class="col-name">{process.name}</td>
            <td class="col-cpu">{process.cpu.toFixed(1)}%</td>
            <td class="col-mem">{Math.round(process.memory)} MB</td>
            <td class="col-status">
              <span class="status-badge status-{process.status}">{process.status}</span>
            </td>
            <td class="col-action">
              {#if process.pid !== '1' && process.pid !== '2'}
                <button class="kill-btn" onclick={() => onKillProcess?.(process.pid)} title="Kill process" aria-label="Kill process {process.name}">
                  ✕
                </button>
              {:else}
                <span class="no-kill">—</span>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</div>

<style>
  .process-list-container {
    display: flex;
    flex-direction: column;
    gap: var(--os-space-2);
    flex: 1;
    min-height: 0;
  }

  .process-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 var(--os-space-2);
  }

  .process-header h3 {
    margin: 0;
    font-size: var(--os-text-sm);
    font-weight: var(--os-weight-semibold);
    color: var(--os-text-primary);
  }

  .process-count {
    font-size: var(--os-text-xs);
    color: var(--os-text-muted);
    font-weight: var(--os-weight-medium);
  }

  .table-wrapper {
    flex: 1;
    overflow: auto;
    background-color: var(--os-surface-raised);
    border: 1px solid var(--os-border-subtle);
    border-radius: 6px;
  }

  .process-table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--os-text-xs);
    background-color: var(--os-surface-raised);
  }

  thead {
    position: sticky;
    top: 0;
    background-color: var(--os-surface-base);
    border-bottom: 1px solid var(--os-border-subtle);
    z-index: var(--z-sticky);
  }

  th {
    padding: var(--os-space-2);
    text-align: left;
    font-weight: var(--os-weight-semibold);
    color: var(--os-text-muted);
    white-space: nowrap;
    user-select: none;
  }

  th.col-name,
  th.col-cpu,
  th.col-mem {
    cursor: pointer;
    transition: background-color 0.2s;
  }

  th.col-name:hover,
  th.col-cpu:hover,
  th.col-mem:hover {
    background-color: var(--os-surface-hover);
  }

  tbody tr {
    border-bottom: 1px solid var(--os-border-subtle);
    transition: background-color 0.2s;
  }

  tbody tr:hover {
    background-color: var(--os-surface-hover);
  }

  td {
    padding: var(--os-space-2);
    color: var(--os-text-primary);
    word-break: break-word;
  }

  .col-pid {
    font-family: var(--os-font-mono);
    color: var(--os-text-muted);
    width: 50px;
    text-align: right;
  }

  .col-name {
    flex: 1;
    min-width: 100px;
  }

  .col-cpu {
    width: 60px;
    text-align: right;
  }

  .col-mem {
    width: 80px;
    text-align: right;
  }

  .col-status {
    width: 70px;
    text-align: center;
  }

  .col-action {
    width: 40px;
    text-align: center;
  }

  .status-badge {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 3px;
    font-size: 10px;
    font-weight: var(--os-weight-semibold);
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .status-running {
    background-color: var(--os-success-subtle);
    color: var(--os-success);
  }

  .status-sleeping {
    background-color: var(--os-accent-subtle);
    color: var(--os-info);
  }

  .status-stopped {
    background-color: var(--os-error-subtle);
    color: var(--os-error);
  }

  .kill-btn {
    width: 24px;
    height: 24px;
    padding: 0;
    border: 1px solid var(--os-border-subtle);
    background-color: transparent;
    color: var(--os-text-primary);
    border-radius: 3px;
    cursor: pointer;
    font-size: 12px;
    font-weight: var(--os-weight-bold);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }

  .kill-btn:hover {
    background-color: var(--os-error);
    color: var(--os-surface-base);
    border-color: var(--os-error);
  }

  .no-kill {
    color: var(--os-text-muted);
    font-size: 14px;
  }

  @media (prefers-reduced-motion: reduce) {
    .kill-btn, .process-row { transition: none; }
  }
</style>
