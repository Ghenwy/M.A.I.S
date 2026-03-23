<script lang="ts">
  import type { DiagnoseEntry, DiagnoseResult } from '../types/eval';

  interface Props {
    refreshTrigger?: number;
  }

  let { refreshTrigger = 0 }: Props = $props();

  let entries: DiagnoseEntry[] = $state([]);
  let loading: boolean = $state(false);
  let error: string = $state('');

  async function fetchDiagnosis() {
    loading = true;
    error = '';
    try {
      const res = await fetch('/api/v2/rsi/diagnosis');
      if (!res.ok) {
        error = `Fetch failed: ${res.status}`;
        return;
      }
      const data: DiagnoseResult | DiagnoseEntry[] = await res.json();
      if (Array.isArray(data)) {
        entries = (data as DiagnoseEntry[]).filter(e => e.gaps && e.gaps.length > 0);
      } else if (data && Array.isArray((data as DiagnoseResult).agents)) {
        entries = ((data as DiagnoseResult).agents ?? []).filter(e => e.gaps && e.gaps.length > 0);
      } else {
        entries = [];
      }
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : 'Unknown error';
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    void refreshTrigger;
    fetchDiagnosis();
  });
</script>

<div class="panel" data-testid="diagnose-panel">
  <div class="panel-header">DIAGNOSIS</div>
  {#if loading}
    <div class="diagnose-status">Loading...</div>
  {:else if error}
    <div class="diagnose-status diagnose-error">{error}</div>
  {:else if entries.length === 0}
    <div class="diagnose-status">No diagnosis data. Run DIAGNOSE to generate.</div>
  {:else}
    <div class="diagnose-table-wrap">
      <table class="diagnose-table">
        <thead>
          <tr>
            <th>Agent</th>
            <th>Score</th>
            <th>Top Gap</th>
            <th>Recommendation</th>
          </tr>
        </thead>
        <tbody>
          {#each entries as entry}
            {@const topGap = entry.gaps[0]}
            <tr>
              <td class="agent-name">{entry.agent}</td>
              <td class="agent-score">{entry.score}</td>
              <td class="gap-field">{topGap.field}</td>
              <td class="gap-rec">{topGap.recommendation}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>

<style>
  .diagnose-status {
    padding: var(--space-sm);
    color: var(--crt-text-dim);
    font-size: var(--font-size-sm);
  }

  .diagnose-error {
    color: var(--crt-error);
  }

  .diagnose-table-wrap {
    overflow-x: auto;
    padding: var(--space-xs);
  }

  .diagnose-table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-sm);
  }

  .diagnose-table th {
    color: var(--crt-text-dim);
    text-align: left;
    padding: var(--space-xs) var(--space-sm);
    border-bottom: 1px solid var(--crt-border);
    white-space: nowrap;
  }

  .diagnose-table td {
    padding: var(--space-xs) var(--space-sm);
    border-bottom: 1px solid var(--crt-border);
    vertical-align: top;
  }

  .agent-name {
    color: var(--crt-green-bright);
    white-space: nowrap;
  }

  .agent-score {
    color: var(--crt-warning);
    text-align: right;
    white-space: nowrap;
  }

  .gap-field {
    color: var(--crt-text-dim);
    white-space: nowrap;
  }

  .gap-rec {
    color: var(--crt-green-bright);
    max-width: 220px;
    word-break: break-word;
  }
</style>
