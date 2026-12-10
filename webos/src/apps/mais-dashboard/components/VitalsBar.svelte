<script lang="ts">
  import type { EventBus } from '../../../ipc/types';
  import { onDestroy } from 'svelte';
  import { MetricsService } from '../../../services/MetricsService';
  import { applyGlobalTheme } from '../../../services/ThemeService';
  import { getMaisRoot } from '../../../services/MaisPathService';
  import { optionalFileReadUrl } from '../../../services/FsReadUrl';

  interface Props { bus: EventBus; windowId?: string; theme: 'light' | 'dark'; }
  const { bus: _bus, windowId: _windowId, theme }: Props = $props();

  function toggleTheme(): void {
    const next: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    applyGlobalTheme(next);
  }

  // G-02: Session ID (generated once, persisted in sessionStorage)
  const sessionId: string = (() => {
    try {
      const stored = sessionStorage.getItem('mais-session-id');
      if (stored) return stored;
      const id = crypto.randomUUID();
      sessionStorage.setItem('mais-session-id', id);
      return id;
    } catch {
      return crypto.randomUUID();
    }
  })();

  let copyFeedback = $state(false);
  function copySessionId(): void {
    navigator.clipboard.writeText(sessionId).then(() => {
      copyFeedback = true;
      setTimeout(() => { copyFeedback = false; }, 1500);
    }).catch(() => { /* clipboard unavailable */ });
  }

  // G-08: Branch info (fixture from DS-14: git log --oneline -5 + git branch --show-current)
  const branchInfo = { branch: 'feature/dashboard', commit: 'f8fda19' };

  // G-07: Memory health check
  let memoryHealthy = $state<boolean | null>(null);

  async function checkMemoryHealth(): Promise<void> {
    try {
      const res = await fetch(
        optionalFileReadUrl(`${getMaisRoot()}/.claude/Memory/agentMemory.json`),
      );
      const json = await res.json() as { ok: boolean };
      memoryHealthy = json.ok;
    } catch {
      memoryHealthy = false;
    }
  }

  // G-01: System metrics — subscribed to MetricsService (shared singleton, no duplicate poll)
  let cpuPercent = $state<number | null>(null);
  let memPercent = $state<number | null>(null);
  let metricsOffline = $state(false);

  const cpuColor = $derived(
    cpuPercent === null ? 'rgba(255,255,255,.4)' :
    cpuPercent < 30 ? 'var(--mais-green)' :
    cpuPercent < 70 ? 'var(--mais-sky)' : 'var(--os-error)',
  );

  const memColor = $derived(
    memPercent === null ? 'rgba(255,255,255,.4)' :
    memPercent < 60 ? 'var(--mais-sky)' :
    memPercent < 85 ? 'var(--mais-lime)' : 'var(--os-error)',
  );

  const unsubMetrics = MetricsService.subscribe((m) => {
    cpuPercent = Math.round(m.cpu);
    memPercent = Math.round((m.memoryUsed / m.memoryTotal) * 100);
    metricsOffline = false;
  });

  // Initial health check + offline detection when MetricsService has no data yet
  if (!MetricsService.isOnline) metricsOffline = true;
  checkMemoryHealth();

  const POLL_INTERVAL_MS = 90_000; // graceful degradation fallback
  const memHealthTimer = setInterval(() => { void checkMemoryHealth(); }, POLL_INTERVAL_MS);

  onDestroy(() => {
    unsubMetrics();
    clearInterval(memHealthTimer);
  });
</script>

<header class="vitals-bar" aria-label="MAIS+ Dashboard vitals">
  <!-- Left: brand + G-01 vitals pills -->
  <div class="vitals-left">
    <span class="brand-mark" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
        <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
      </svg>
    </span>
    <span class="brand-name">MAIS+</span>

    <div class="vitals-pills" role="list" aria-label="System vitals">
      <!-- G-01: Agent count (fixture DS-05) -->
      <div class="pill" role="listitem">
        <span class="pill-lbl">Agents</span>
        <span class="pill-val" style="color:var(--mais-green)">34</span>
      </div>
      <!-- G-01: CPU -->
      {#if cpuPercent !== null}
        <div class="pill" role="listitem">
          <span class="pill-lbl">CPU</span>
          <span class="pill-val" style="color:{cpuColor}">{cpuPercent}%</span>
        </div>
      {/if}
      <!-- G-01: RAM -->
      {#if memPercent !== null}
        <div class="pill" role="listitem">
          <span class="pill-lbl">RAM</span>
          <span class="pill-val" style="color:{memColor}">{memPercent}%</span>
        </div>
      {/if}
      {#if metricsOffline}
        <div class="pill pill-warn" role="listitem" title="Metrics server offline">
          <span class="pill-val">metrics offline</span>
        </div>
      {/if}
    </div>
  </div>

  <!-- Right: G-08 branch | G-07 mem dot | G-02 session ID -->
  <div class="vitals-right">
    <!-- G-08: Branch widget -->
    <div class="branch-widget" aria-label="Git branch: {branchInfo.branch}, commit {branchInfo.commit}">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <line x1="6" y1="3" x2="6" y2="15"/>
        <circle cx="18" cy="6" r="3"/>
        <circle cx="6" cy="18" r="3"/>
        <path d="M18 9a9 9 0 0 1-9 9"/>
      </svg>
      <span class="branch-name">{branchInfo.branch}</span>
      <code class="commit-hash">{branchInfo.commit}</code>
    </div>

    <!-- G-07: Memory health dot -->
    <div
      class="health-wrap"
      role="status"
      aria-label="Memory: {memoryHealthy === null ? 'checking' : memoryHealthy ? 'healthy' : 'degraded'}"
    >
      <span
        class="health-dot"
        class:healthy={memoryHealthy === true}
        class:degraded={memoryHealthy === false}
        class:checking={memoryHealthy === null}
        aria-hidden="true"
      ></span>
      <span class="health-lbl">
        {#if memoryHealthy === null}mem…{:else if memoryHealthy}mem ok{:else}mem err{/if}
      </span>
    </div>

    <!-- Theme toggle -->
    <button
      class="theme-btn"
      onclick={toggleTheme}
      aria-label="Switch to {theme === 'dark' ? 'light' : 'dark'} mode"
      title="{theme === 'dark' ? 'Light' : 'Dark'} mode"
    >
      {#if theme === 'dark'}
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
          <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
        </svg>
      {:else}
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
      {/if}
    </button>

    <!-- G-02: Session ID -->
    <div class="sid-wrap" aria-label="Session ID">
      <span class="sid-lbl">SID</span>
      <code class="sid-value" title={sessionId}>{sessionId.slice(0, 8)}&hellip;</code>
      <button
        class="copy-btn"
        onclick={copySessionId}
        aria-label="Copy session ID to clipboard"
        title="Copy full session ID"
      >
        {#if copyFeedback}
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        {:else}
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
        {/if}
      </button>
    </div>
  </div>
</header>

<style>
  .vitals-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 var(--mais-space-4);
    height: 38px;
    background: var(--mais-bg-elevated);
    border-bottom: 1px solid var(--db-card-border);
    flex-shrink: 0;
    gap: var(--mais-space-4);
    font-size: var(--mais-text-xs);
    user-select: none;
  }

  .vitals-left {
    display: flex;
    align-items: center;
    gap: var(--mais-space-3);
    flex: 1;
    min-width: 0;
    overflow: hidden;
  }

  .brand-mark { color: var(--mais-green); display: flex; align-items: center; flex-shrink: 0; }

  .brand-name {
    font-family: 'Clash Display', sans-serif;
    font-weight: 700;
    font-size: var(--mais-text-sm);
    color: var(--mais-green);
    letter-spacing: 0.04em;
    flex-shrink: 0;
  }

  .vitals-pills {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    overflow: hidden;
    flex-shrink: 1;
  }

  .pill {
    display: flex;
    align-items: center;
    gap: 3px;
    padding: 1px var(--mais-space-2);
    background: var(--db-border-sub);
    border-radius: 100px;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .pill-warn { background: var(--os-warning-subtle); }
  .pill-lbl { color: var(--db-text-mute); }
  .pill-val { font-weight: 600; color: var(--db-text); }

  .vitals-right {
    display: flex;
    align-items: center;
    gap: var(--mais-space-3);
    flex-shrink: 0;
  }

  .branch-widget {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--db-text-mute);
  }
  .branch-name {
    color: var(--mais-sky);
    max-width: 110px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .commit-hash {
    font-size: 10px;
    color: var(--db-text-faint);
    font-family: 'Courier New', monospace;
  }

  .health-wrap { display: flex; align-items: center; gap: 4px; }
  .health-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--db-text-faint);
    flex-shrink: 0;
  }
  .health-dot.healthy { background: var(--mais-green); box-shadow: 0 0 5px rgba(50, 205, 50, 0.55); }
  .health-dot.degraded { background: var(--os-error); }
  .health-dot.checking { background: var(--mais-sky); animation: pulse 1.4s ease-in-out infinite; }
  .health-lbl { color: var(--db-text-mute); }

  .sid-wrap { display: flex; align-items: center; gap: 4px; }
  .sid-lbl { color: var(--db-text-faint); }
  .sid-value { font-family: 'Courier New', monospace; font-size: 10px; color: var(--db-text-mute); }

  .copy-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--db-text-mute);
    padding: 2px;
    border-radius: 3px;
    display: flex;
    align-items: center;
    transition: color 0.12s;
  }
  .copy-btn:hover { color: var(--mais-green); }
  .copy-btn:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .theme-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--db-text-mute);
    padding: 3px;
    border-radius: var(--mais-radius-sm);
    display: flex;
    align-items: center;
    transition: color 0.12s, background 0.12s;
  }
  .theme-btn:hover { color: var(--mais-sky); background: var(--db-border-sub); }
  .theme-btn:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.35; }
  }
  @media (prefers-reduced-motion: reduce) {
    .health-dot.checking { animation: none; opacity: 0.6; }
    .copy-btn { transition: none; }
  }
</style>
