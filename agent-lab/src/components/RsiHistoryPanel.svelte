<script lang="ts">
  import type { RsiHistoryEntry } from '../types/eval';

  interface Props {
    entries: RsiHistoryEntry[];
  }

  let { entries = [] }: Props = $props();

  interface AgentSummary {
    agent: string;
    shortName: string;
    grade: string;
    cycles: number;
    netDelta: number;
    recent: string[]; // last 5 statuses
  }

  const STATUS_ORDER = ['IMPROVED', 'STABLE', 'REVERT', 'SKIP'];

  let summaries = $derived((): AgentSummary[] => {
    const map = new Map<string, RsiHistoryEntry[]>();
    for (const e of entries) {
      if (!map.has(e.agent)) map.set(e.agent, []);
      map.get(e.agent)!.push(e);
    }
    return [...map.entries()].map(([agent, rows]) => {
      const sorted = [...rows].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      const last = sorted[sorted.length - 1];
      return {
        agent,
        shortName: agent.replace('mais_', '').replace(/_/g, '_'),
        grade: last.grade ?? '?',
        cycles: rows.length,
        netDelta: rows.reduce((s, r) => s + (r.delta ?? 0), 0),
        recent: sorted.slice(-5).map(r => r.status),
      };
    }).sort((a, b) => b.cycles - a.cycles);
  });

  function dotColor(status: string): string {
    if (status === 'IMPROVED') return 'var(--crt-green-bright)';
    if (status === 'STABLE')   return 'var(--crt-warning)';
    if (status === 'REVERT')   return 'var(--crt-error, #ff4444)';
    return 'var(--crt-text-dim)';
  }

  function deltaLabel(n: number): string {
    if (n > 0) return `+${n}`;
    if (n < 0) return `${n}`;
    return '±0';
  }

  function deltaColor(n: number): string {
    if (n > 0) return 'var(--crt-green-bright)';
    if (n < 0) return 'var(--crt-error, #ff4444)';
    return 'var(--crt-text-dim)';
  }
</script>

<div class="panel history-panel" data-testid="rsi-history-panel">
  <div class="panel-header">
    RSI HISTORY
    {#if entries.length > 0}
      <span class="count-pill">{entries.length} runs · {summaries().length} agents</span>
    {/if}
  </div>

  <div class="history-scroll">
    {#if summaries().length === 0}
      <div class="empty" data-testid="rsi-history-empty">No RSI history. Run a cycle to see results here.</div>
    {:else}
      {#each summaries() as s}
        <div class="agent-row" data-testid="history-item">
          <div class="row-top">
            <span class="agent-name">{s.shortName}</span>
            <span class="grade-pill">{s.grade}</span>
            <span class="cycles">×{s.cycles}</span>
            <span class="net-delta" style="color:{deltaColor(s.netDelta)}">{deltaLabel(s.netDelta)}</span>
          </div>
          <div class="status-dots">
            {#each s.recent as st}
              <span class="dot" style="background:{dotColor(st)}" title={st}></span>
            {/each}
          </div>
        </div>
      {/each}
    {/if}
  </div>

  <div class="legend">
    <span class="leg"><span class="dot" style="background:var(--crt-green-bright)"></span>IMPROVED</span>
    <span class="leg"><span class="dot" style="background:var(--crt-warning)"></span>STABLE</span>
    <span class="leg"><span class="dot" style="background:var(--crt-error,#ff4444)"></span>REVERT</span>
  </div>
</div>

<style>
  .history-scroll { overflow-y: auto; max-height: 260px; }

  .count-pill {
    font-size: 10px;
    color: var(--crt-text-dim);
    font-weight: normal;
    margin-left: 6px;
  }

  .agent-row {
    padding: 5px 0;
    border-bottom: 1px solid rgba(255,255,255,0.04);
  }
  .row-top {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 4px;
  }

  .agent-name {
    font-size: var(--font-size-sm);
    color: var(--crt-text);
    flex: 1;
    font-family: monospace;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .grade-pill {
    font-size: 10px;
    font-weight: bold;
    background: rgba(255,255,255,0.07);
    border-radius: 3px;
    padding: 1px 5px;
    color: var(--crt-text);
  }

  .cycles {
    font-size: 10px;
    color: var(--crt-text-dim);
    min-width: 24px;
  }

  .net-delta {
    font-size: var(--font-size-sm);
    font-weight: bold;
    min-width: 36px;
    text-align: right;
  }

  .status-dots {
    display: flex;
    gap: 4px;
    padding-left: 2px;
  }

  .dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .empty {
    color: var(--crt-text-dim);
    font-size: var(--font-size-sm);
    padding: var(--space-md);
    text-align: center;
  }

  .legend {
    display: flex;
    gap: 10px;
    padding: 6px 0 2px;
    border-top: 1px solid rgba(255,255,255,0.04);
    margin-top: 4px;
  }
  .leg {
    display: flex;
    align-items: center;
    gap: 3px;
    font-size: 10px;
    color: var(--crt-text-dim);
  }
  .leg .dot { width: 6px; height: 6px; }
</style>
