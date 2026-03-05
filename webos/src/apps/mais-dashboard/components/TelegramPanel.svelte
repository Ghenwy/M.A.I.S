<script lang="ts">
  // F-MR-05: Telegram Panel — RUNNABILITY_GAP DS-10
  // bot-audit.jsonl does NOT exist — panel shows gap state + start instructions
  import type { EventBus } from '../../../ipc/types';

  interface Props { bus: EventBus; }
  const { bus }: Props = $props();

  const START_CMD = 'CLAUDECODE= nohup node .claude/core/scripts/notifications/bot-daemon.js > /dev/null 2>&1 &';
  let copied = $state(false);

  function copyCmd(): void {
    navigator.clipboard.writeText(START_CMD).then(() => {
      copied = true;
      setTimeout(() => { copied = false; }, 1500);
    }).catch(() => { /* unavailable */ });
  }

  function openTerminal(): void {
    bus.emit('app:launch', { appId: 'terminal' });
  }

  // Available bot commands for reference
  const BOT_COMMANDS = ['/status', '/help', '/session', '/newsession', '/sync', '/stop', '/log'];
</script>

<section class="card tg-card" aria-labelledby="tg-title">
  <header class="card-header">
    <h3 id="tg-title" class="card-title">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M22 2L11 13"/><path d="M22 2L15 22 11 13 2 9l20-7z"/>
      </svg>
      Telegram Panel
      <span class="badge badge-warn">F-MR-05</span>
    </h3>
    <span class="gap-chip" role="status">RUNNABILITY_GAP</span>
  </header>

  <div class="card-body">
    <div class="gap-notice" role="alert">
      <strong>DS-10 missing</strong> — <code>bot-audit.jsonl</code> not found.
      Start bot-daemon to enable Telegram bidirectional control.
    </div>

    <div class="cmd-block">
      <p class="cmd-label">Start Telegram daemon:</p>
      <div class="cmd-row">
        <code class="cmd-text" title={START_CMD}>{START_CMD}</code>
        <button class="copy-btn" onclick={copyCmd} aria-label="Copy start command">
          {#if copied}
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
          {:else}
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
          {/if}
        </button>
      </div>
    </div>

    <button class="btn-terminal" onclick={openTerminal}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
      </svg>
      Open Terminal
    </button>

    <div class="bot-commands" aria-label="Available bot commands">
      <p class="commands-label">Bot commands (once active):</p>
      <div class="commands-grid">
        {#each BOT_COMMANDS as cmd}
          <code class="cmd-chip">{cmd}</code>
        {/each}
      </div>
    </div>

    <p class="skill-hint">Or use skill: <code>/mais-telegram</code></p>
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid rgba(255, 170, 0, 0.15);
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
  .badge { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 100px; }
  .badge-warn { background: rgba(255, 170, 0, 0.15); color: #FFAA00; }
  .gap-chip {
    font-size: 9px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 100px;
    background: rgba(255, 170, 0, 0.12);
    color: #FFAA00;
  }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
  }

  .gap-notice {
    font-size: var(--mais-text-xs);
    color: rgba(255, 200, 0, 0.80);
    background: rgba(255, 170, 0, 0.07);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
    line-height: 1.5;
  }
  .gap-notice strong { color: #FFAA00; }
  .gap-notice code { font-family: 'Courier New', monospace; color: var(--mais-sky); }

  .cmd-block { display: flex; flex-direction: column; gap: var(--mais-space-1); }
  .cmd-label { font-size: var(--mais-text-xs); color: rgba(255,255,255,.40); margin: 0; }
  .cmd-row {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    background: rgba(0,0,0,.20);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
  }
  .cmd-text { flex: 1; font-family: 'Courier New', monospace; font-size: 10px; color: var(--mais-lime); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .copy-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    color: rgba(255,255,255,.40);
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
    background: rgba(50,205,50,.10);
    border: 1px solid rgba(50,205,50,.25);
    color: var(--mais-green);
    font-family: 'DM Sans', sans-serif;
    font-size: var(--mais-text-xs);
    font-weight: 600;
    padding: var(--mais-space-2) var(--mais-space-3);
    border-radius: var(--mais-radius-sm);
    cursor: pointer;
    width: fit-content;
    transition: background 0.12s;
  }
  .btn-terminal:hover { background: rgba(50,205,50,.18); }
  .btn-terminal:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .bot-commands { display: flex; flex-direction: column; gap: var(--mais-space-1); }
  .commands-label { font-size: var(--mais-text-xs); color: rgba(255,255,255,.40); margin: 0; }
  .commands-grid { display: flex; flex-wrap: wrap; gap: var(--mais-space-1); }
  .cmd-chip {
    font-family: 'Courier New', monospace;
    font-size: 10px;
    color: var(--mais-cyan);
    background: rgba(0,191,255,.08);
    padding: 2px 6px;
    border-radius: 3px;
    border: 1px solid rgba(0,191,255,.15);
  }

  .skill-hint { font-size: 10px; color: rgba(255,255,255,.25); margin: 0; }
  .skill-hint code { font-family: 'Courier New', monospace; color: var(--mais-sky); }

  @media (prefers-reduced-motion: reduce) { .copy-btn, .btn-terminal { transition: none; } }
</style>
