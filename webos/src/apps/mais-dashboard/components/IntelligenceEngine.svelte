<script lang="ts">
  // F-GC-01 RESOLVED: reads /api/session/intelligence (current CLI session + memory files)
  // No external API calls. Data sourced from ~/.claude/projects session JSONL + .claude/Memory/
  import type { EventBus } from '../../../ipc/types';
  import { onDestroy } from 'svelte';

  interface SessionData {
    sessionId: string;
    sessionAgeMs: number;
    sessionMessages: number;
    userTurns: number;
    assistantTurns: number;
    memory: {
      agentEntries: number;
      frameworkEntries: number;
      maisPositive: number;
      maisNegative: number;
    };
    resolvedAt: string;
  }

  interface Props { bus: EventBus; }
  const { bus }: Props = $props();

  let data = $state<SessionData | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  async function fetchIntelligence(): Promise<void> {
    try {
      const res = await fetch('/api/session/intelligence');
      const json = await res.json();
      if (json.ok) {
        data = json.data as SessionData;
        error = null;
      } else {
        error = 'Endpoint returned error';
      }
    } catch {
      error = 'Cannot reach /api/session/intelligence';
    } finally {
      loading = false;
    }
  }

  fetchIntelligence();
  pollTimer = setInterval(fetchIntelligence, 30_000);

  onDestroy(() => {
    if (pollTimer) clearInterval(pollTimer);
  });

  function formatAge(ms: number): string {
    const s = Math.floor(ms / 1000);
    if (s < 60) return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ago`;
    return `${Math.floor(m / 60)}h ago`;
  }

  function shortId(id: string): string {
    return id ? id.substring(0, 8) + '...' : '-';
  }
</script>

<section class="card engine-card" aria-labelledby="engine-title">
  <header class="card-header">
    <h3 id="engine-title" class="card-title">
      <span class="engine-icon" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="3"/>
          <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/>
        </svg>
      </span>
      Intelligence Engine
    </h3>
    {#if loading}
      <span class="status-chip status-loading" role="status">POLLING</span>
    {:else if error}
      <span class="status-chip status-degraded" role="status">DEGRADED</span>
    {:else}
      <span class="status-chip status-live" role="status">LIVE</span>
    {/if}
  </header>

  <div class="card-body">
    {#if loading}
      <div class="placeholder-row">
        <div class="placeholder-bar w-full"></div>
        <div class="placeholder-bar w-3q"></div>
        <div class="placeholder-bar w-half"></div>
      </div>

    {:else if error}
      <div class="gap-banner" role="alert" aria-label="Session endpoint unavailable">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <span class="gap-text">{error} — Dev server may need restart.</span>
      </div>

    {:else if data}
      <div class="section-label">Active Session</div>
      <div class="stat-grid">
        <div class="stat-cell">
          <span class="stat-val">{data.sessionMessages}</span>
          <span class="stat-key">Messages</span>
        </div>
        <div class="stat-cell">
          <span class="stat-val">{data.userTurns}</span>
          <span class="stat-key">User turns</span>
        </div>
        <div class="stat-cell">
          <span class="stat-val">{data.assistantTurns}</span>
          <span class="stat-key">Assistant turns</span>
        </div>
        <div class="stat-cell">
          <span class="stat-val">{formatAge(data.sessionAgeMs)}</span>
          <span class="stat-key">Last activity</span>
        </div>
      </div>

      <div class="divider" aria-hidden="true"></div>

      <div class="section-label">Memory System</div>
      <div class="stat-grid">
        <div class="stat-cell">
          <span class="stat-val">{data.memory.agentEntries}</span>
          <span class="stat-key">Agent logs</span>
        </div>
        <div class="stat-cell">
          <span class="stat-val">{data.memory.frameworkEntries}</span>
          <span class="stat-key">Knowledge (K-)</span>
        </div>
        <div class="stat-cell accent-pos">
          <span class="stat-val">{data.memory.maisPositive}</span>
          <span class="stat-key">Patterns (P+)</span>
        </div>
        <div class="stat-cell accent-neg">
          <span class="stat-val">{data.memory.maisNegative}</span>
          <span class="stat-key">Patterns (N-)</span>
        </div>
      </div>

      <div class="session-footer">
        <span class="session-id" title={data.sessionId}>ID: {shortId(data.sessionId)}</span>
        <span class="refresh-note">Refreshes every 30s</span>
      </div>
    {/if}
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid rgba(30, 144, 255, 0.15);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
  }
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-3) var(--mais-space-4);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }
  .card-title {
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-sm);
    font-weight: 600;
    color: var(--mais-white);
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    margin: 0;
  }
  .engine-icon { color: var(--mais-blue); display: flex; align-items: center; }

  .status-chip {
    font-size: 10px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 100px;
    letter-spacing: 0.05em;
  }
  .status-loading  { background: rgba(135, 206, 235, 0.12); color: var(--mais-sky); }
  .status-degraded { background: rgba(255, 107, 107, 0.15); color: #FF6B6B; }
  .status-live     { background: rgba(50, 205, 50, 0.15);   color: var(--mais-green); }

  .card-body {
    padding: var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
  }

  .section-label {
    font-size: var(--mais-text-xs);
    font-weight: 600;
    color: rgba(255, 255, 255, 0.40);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .stat-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--mais-space-2);
  }
  .stat-cell {
    background: rgba(0, 0, 0, 0.18);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .stat-cell.accent-pos { border-left: 2px solid rgba(50, 205, 50, 0.40); }
  .stat-cell.accent-neg { border-left: 2px solid rgba(255, 107, 107, 0.40); }
  .stat-val {
    font-size: var(--mais-text-base);
    font-weight: 700;
    color: var(--mais-white);
    font-variant-numeric: tabular-nums;
  }
  .stat-key {
    font-size: 10px;
    color: rgba(255, 255, 255, 0.40);
  }

  .divider {
    height: 1px;
    background: rgba(255, 255, 255, 0.06);
    margin: var(--mais-space-1) 0;
  }

  .session-footer {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    color: rgba(255, 255, 255, 0.25);
    padding-top: var(--mais-space-1);
  }

  .gap-banner {
    display: flex;
    gap: var(--mais-space-2);
    align-items: flex-start;
    background: rgba(255, 107, 107, 0.08);
    border: 1px solid rgba(255, 107, 107, 0.20);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-3);
    font-size: var(--mais-text-xs);
    color: #FF9B9B;
  }
  .gap-banner svg { flex-shrink: 0; color: #FF6B6B; margin-top: 1px; }

  /* Loading placeholders */
  .placeholder-row { display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .placeholder-bar {
    height: 12px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.06);
    animation: shimmer 1.6s infinite ease-in-out;
  }
  .w-full { width: 100%; }
  .w-3q   { width: 75%; }
  .w-half { width: 50%; }

  @keyframes shimmer {
    0%, 100% { opacity: 0.4; }
    50%       { opacity: 0.8; }
  }

  @media (prefers-reduced-motion: reduce) { .placeholder-bar { animation: none; } }
</style>
