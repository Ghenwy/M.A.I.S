<script lang="ts">
  // F-GC-01: Intelligence Engine — RUNNABILITY_GAP
  // No /api/analyze endpoint found in gateway-http.js
  // Declared DEGRADED: widget shows status + start instructions
  import type { EventBus } from '../../../ipc/types';

  interface Props { bus: EventBus; }
  const { bus }: Props = $props();

  const START_COMMAND = 'CLAUDECODE= nohup node .claude/core/scripts/notifications/bot-daemon.js > /dev/null 2>&1 &';

  let copyFeedback = $state(false);

  function copyCommand(): void {
    navigator.clipboard.writeText(START_COMMAND).then(() => {
      copyFeedback = true;
      setTimeout(() => { copyFeedback = false; }, 1800);
    }).catch(() => { /* clipboard unavailable */ });
  }

  function openTerminal(): void {
    bus.emit('app:launch', { appId: 'terminal' });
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
      <span class="badge badge-warn">F-GC-01</span>
    </h3>
    <span class="degraded-chip" role="status" aria-label="Service degraded">DEGRADED</span>
  </header>

  <div class="card-body">
    <div class="gap-banner" role="alert" aria-label="Runnability gap declared">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <div class="gap-text">
        <strong>RUNNABILITY_GAP</strong> — No <code>/api/analyze</code> endpoint found in
        <code>gateway-http.js</code>. Intelligence Engine requires bot-daemon.js running on port 3334.
      </div>
    </div>

    <div class="engine-info">
      <div class="info-row">
        <span class="info-label">Required endpoint</span>
        <code class="info-val">POST http://localhost:3334/api/analyze</code>
      </div>
      <div class="info-row">
        <span class="info-label">Rate cap</span>
        <span class="info-val">20 calls / session</span>
      </div>
      <div class="info-row">
        <span class="info-label">Cost estimate</span>
        <span class="info-val">~$0.001 / call</span>
      </div>
    </div>

    <div class="start-block">
      <p class="start-label">Start bot-daemon to enable:</p>
      <div class="cmd-row">
        <code class="cmd-text" title={START_COMMAND}>{START_COMMAND}</code>
        <button class="copy-btn" onclick={copyCommand} aria-label="Copy start command">
          {#if copyFeedback}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          {:else}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
          {/if}
        </button>
      </div>
      <button class="btn-terminal" onclick={openTerminal} aria-label="Open Terminal to run start command">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
        </svg>
        Open Terminal
      </button>
    </div>
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid rgba(255, 170, 0, 0.20);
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
  .engine-icon { color: rgba(255, 170, 0, 0.80); display: flex; align-items: center; }
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-warn { background: rgba(255, 170, 0, 0.15); color: #FFAA00; }
  .degraded-chip {
    font-size: 10px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 100px;
    background: rgba(255, 107, 107, 0.15);
    color: #FF6B6B;
    letter-spacing: 0.05em;
  }

  .card-body {
    padding: var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-4);
  }

  .gap-banner {
    display: flex;
    gap: var(--mais-space-3);
    align-items: flex-start;
    background: rgba(255, 107, 107, 0.08);
    border: 1px solid rgba(255, 107, 107, 0.20);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-3);
    color: #FF9B9B;
    font-size: var(--mais-text-xs);
  }
  .gap-banner svg { flex-shrink: 0; color: #FF6B6B; margin-top: 1px; }
  .gap-text { line-height: 1.5; }
  .gap-text strong { color: #FF6B6B; }
  .gap-text code { font-family: 'Courier New', monospace; color: var(--mais-sky); }

  .engine-info {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
  }
  .info-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: var(--mais-text-xs);
  }
  .info-label { color: rgba(255, 255, 255, 0.45); }
  .info-val { color: rgba(255, 255, 255, 0.75); font-weight: 600; }
  .info-val code { font-family: 'Courier New', monospace; color: var(--mais-sky); }

  .start-block {
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-2);
  }
  .start-label { font-size: var(--mais-text-xs); color: rgba(255, 255, 255, 0.50); margin: 0; }
  .cmd-row {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    background: rgba(0, 0, 0, 0.25);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
  }
  .cmd-text {
    flex: 1;
    font-family: 'Courier New', monospace;
    font-size: 10px;
    color: var(--mais-lime);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .copy-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    color: rgba(255, 255, 255, 0.40);
    padding: 2px;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    transition: color 0.12s;
  }
  .copy-btn:hover { color: var(--mais-green); }
  .copy-btn:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .btn-terminal {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    background: rgba(50, 205, 50, 0.10);
    border: 1px solid rgba(50, 205, 50, 0.25);
    color: var(--mais-green);
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    font-weight: 600;
    padding: var(--mais-space-2) var(--mais-space-3);
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    transition: background 0.12s;
    width: fit-content;
  }
  .btn-terminal:hover { background: rgba(50, 205, 50, 0.18); }
  .btn-terminal:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  @media (prefers-reduced-motion: reduce) { .copy-btn, .btn-terminal { transition: none; } }
</style>
