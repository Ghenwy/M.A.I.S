<script lang="ts">
  // F-GC-03: Remediation Co-Pilot — queued issues from analyst/fixer loop
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import { getMaisRoot } from '../../../services/MaisPathService';

  interface Props { bus: EventBus; }
  const { bus }: Props = $props();

  interface RemediationIssue {
    id: string;
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    type: string;
    description: string;
    file?: string;
    status: 'open' | 'in_progress' | 'resolved';
  }

  let issues = $state<RemediationIssue[]>([]);
  let loading = $state(true);

  const SEV_COLOR: Record<string, string> = {
    CRITICAL: '#FF4444',
    HIGH: '#FF8C00',
    MEDIUM: 'var(--mais-lime)',
    LOW: 'var(--mais-sky)',
  };

  const POLL_INTERVAL_MS = 90_000; // graceful degradation fallback
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  async function loadData(): Promise<void> {
    try {
      // Try to read latest analyst report for issues
      const reportPath = `${getMaisRoot()}/.claude/Framework/reports/hardening/latest/framework_health_report.json`;
      const res = await fetch(`/api/fs/read?path=${encodeURIComponent(reportPath)}`);
      const json = await res.json() as { ok: boolean; data?: string };
      if (json.ok && json.data) {
        const report = JSON.parse(json.data) as { issues?: { id: string; severity: string; type: string; description: string; file?: string }[] };
        issues = (report.issues ?? []).map(i => ({ ...i, status: 'open' } as RemediationIssue));
      }
    } catch { /* no issues file */ }
    loading = false;
  }

  onMount(async () => {
    await loadData();
    pollTimer = setInterval(() => { void loadData(); }, POLL_INTERVAL_MS);
  });

  onDestroy(() => {
    if (pollTimer !== null) clearInterval(pollTimer);
  });

  function launchFixer(): void {
    bus.emit('app:launch', { appId: 'terminal' });
  }
</script>

<section class="card remediation-card" aria-labelledby="rem-title">
  <header class="card-header">
    <h3 id="rem-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z"/>
      </svg>
      Remediation Co-Pilot
      <span class="badge badge-green">F-GC-03</span>
    </h3>
    {#if issues.length > 0}
      <span class="count-chip">{issues.filter(i => i.status === 'open').length} open</span>
    {/if}
  </header>

  <div class="card-body">
    {#if loading}
      <div class="sk-wrap" role="status" aria-label="Loading...">
        {#each [1,2,3] as _}
          <div class="sk-issue-row">
            <div class="sk-block" style="height:18px;width:56px"></div>
            <div class="sk-issue-info">
              <div class="sk-block" style="height:10px;width:80px"></div>
              <div class="sk-block" style="height:10px;flex:1"></div>
            </div>
            <div class="sk-block" style="height:10px;width:48px"></div>
          </div>
        {/each}
      </div>
    {:else if issues.length === 0}
      <div class="empty-state" role="status">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" style="color:var(--mais-green);opacity:.6">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
        <p class="empty-msg">No issues in queue.</p>
        <p class="empty-hint">Run <code>/mais_analyst_debug</code> to detect issues, then <code>/mais_fixer</code> to remediate.</p>
        <button class="btn-action" onclick={launchFixer} aria-label="Open terminal to run analyst">
          Open Terminal
        </button>
      </div>
    {:else}
      <ol class="issue-list" aria-label="Remediation queue" transition:fade={{ duration: 150 }}>
        {#each issues as issue}
          <li class="issue-item" class:resolved={issue.status === 'resolved'}>
            <span class="sev-badge" style="background:{SEV_COLOR[issue.severity]}22;color:{SEV_COLOR[issue.severity]}">{issue.severity}</span>
            <div class="issue-info">
              <span class="issue-type">{issue.type}</span>
              <span class="issue-desc" title={issue.description}>{issue.description}</span>
              {#if issue.file}
                <code class="issue-file">{issue.file}</code>
              {/if}
            </div>
            <span class="issue-status" class:open={issue.status === 'open'} class:resolved={issue.status === 'resolved'}>
              {issue.status}
            </span>
          </li>
        {/each}
      </ol>
    {/if}
  </div>
</section>

<style>
  .card {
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
  }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-green { background: rgba(50, 205, 50, 0.15); color: var(--mais-green); }
  .count-chip { font-size: 11px; font-weight: 600; color: #FF8C00; background: rgba(255, 140, 0, 0.12); padding: 1px 8px; border-radius: 100px; }

  .card-body { padding: var(--mais-space-3) var(--mais-space-4); }
  .state-msg { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin: 0; }

  @keyframes sk-shimmer {
    0%   { background-position: -300px 0; }
    100% { background-position: calc(300px + 100%) 0; }
  }
  .sk-block {
    background: linear-gradient(
      90deg,
      var(--db-border-sub) 25%,
      rgba(255,255,255,0.06) 50%,
      var(--db-border-sub) 75%
    );
    background-size: 300px 100%;
    animation: sk-shimmer 1.5s ease-in-out infinite;
    border-radius: 4px;
  }
  .sk-wrap { display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .sk-issue-row { display: grid; grid-template-columns: auto 1fr auto; gap: var(--mais-space-2); align-items: start; padding: var(--mais-space-2); background: rgba(255,255,255,0.03); border-radius: var(--mais-radius-sm); }
  .sk-issue-info { display: flex; flex-direction: column; gap: 4px; }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--mais-space-3);
    padding: var(--mais-space-6) var(--mais-space-4);
    text-align: center;
  }
  .empty-msg { font-size: var(--mais-text-sm); color: var(--db-text-dim); margin: 0; }
  .empty-hint { font-size: var(--mais-text-xs); color: var(--db-text-faint); margin: 0; line-height: 1.5; }
  .empty-hint code { font-family: 'Courier New', monospace; color: var(--mais-cyan); }
  .btn-action {
    background: rgba(50, 205, 50, 0.10);
    border: 1px solid rgba(50, 205, 50, 0.25);
    color: var(--mais-green);
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    font-weight: 600;
    padding: var(--mais-space-2) var(--mais-space-4);
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
  }
  .btn-action:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .issue-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .issue-item {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: var(--mais-space-2);
    align-items: start;
    font-size: var(--mais-text-xs);
    padding: var(--mais-space-2);
    border-radius: var(--mais-radius-sm);
    background: rgba(255, 255, 255, 0.03);
  }
  .issue-item.resolved { opacity: 0.45; }
  .sev-badge { font-size: 9px; font-weight: 700; padding: 1px 5px; border-radius: 3px; white-space: nowrap; flex-shrink: 0; }
  .issue-info { display: flex; flex-direction: column; gap: 2px; overflow: hidden; }
  .issue-type { font-weight: 600; color: var(--db-text-dim); }
  .issue-desc { color: var(--db-text-mute); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .issue-file { font-family: 'Courier New', monospace; color: var(--db-text-faint); font-size: 10px; }
  .issue-status { font-size: 10px; white-space: nowrap; }
  .issue-status.open { color: #FF8C00; }
  .issue-status.resolved { color: var(--mais-green); }
</style>
