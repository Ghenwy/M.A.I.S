<script lang="ts">
  // F-MR-05: Telegram Panel — auto-start if credentials present (DS-10)
  import type { EventBus } from '../../../ipc/types';
  import { onMount } from 'svelte';
  import { getMaisRoot } from '../../../services/MaisPathService';
  import { fetchWithCsrf } from '../../../services/CsrfService';

  interface Props { bus: EventBus; }
  const { bus }: Props = $props();

  const START_CMD = 'CLAUDECODE= nohup node .claude/core/scripts/notifications/bot-daemon.js > /dev/null 2>&1 &';

  type TgState = 'checking' | 'no_credentials' | 'bot_running' | 'bot_stopped' | 'starting' | 'error';
  let tgState = $state<TgState>('checking');
  let copied = $state(false);

  const BOT_COMMANDS = ['/status', '/help', '/session', '/newsession', '/sync', '/stop', '/log'];

  async function checkCredentials(): Promise<string | null> {
    try {
      const res = await fetch(`/api/fs/read?path=${encodeURIComponent(`${getMaisRoot()}/settings.local.json`)}`);
      const json = await res.json() as { ok: boolean; data?: string };
      if (!json.ok || !json.data) return null;
      const settings = JSON.parse(json.data) as { secrets?: { telegram_bot_token?: { value?: string } } };
      return settings.secrets?.telegram_bot_token?.value ?? null;
    } catch { return null; }
  }

  async function checkBotRunning(): Promise<boolean> {
    try {
      const res = await fetch(`/api/fs/exists?path=${encodeURIComponent(`${getMaisRoot()}/.claude/Framework/logs/bot-audit.jsonl`)}`);
      const json = await res.json() as { ok: boolean; exists?: boolean };
      return json.ok && (json.exists ?? false);
    } catch { return false; }
  }

  async function startBot(): Promise<void> {
    tgState = 'starting';
    try {
      await fetchWithCsrf('/api/shell/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cmd: 'bash',
          args: ['-c', 'CLAUDECODE= nohup node .claude/core/scripts/notifications/bot-daemon.js > /dev/null 2>&1 &'],
          cwd: getMaisRoot(),
        }),
      });
      // Allow daemon time to create audit log
      await new Promise(r => setTimeout(r, 1500));
      const running = await checkBotRunning();
      tgState = running ? 'bot_running' : 'bot_stopped';
    } catch {
      tgState = 'error';
    }
  }

  onMount(async () => {
    const token = await checkCredentials();
    if (!token) {
      tgState = 'no_credentials';
      return;
    }
    const running = await checkBotRunning();
    if (running) {
      tgState = 'bot_running';
    } else {
      // Auto-start: credentials found, daemon not running
      await startBot();
    }
  });

  function copyCmd(): void {
    navigator.clipboard.writeText(START_CMD).then(() => {
      copied = true;
      setTimeout(() => { copied = false; }, 1500);
    }).catch(() => { /* unavailable */ });
  }

  function openTerminal(): void {
    bus.emit('app:launch', { appId: 'terminal' });
  }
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
    {#if tgState === 'checking' || tgState === 'starting'}
      <span class="state-chip chip-checking" role="status">{tgState === 'starting' ? 'STARTING' : 'CHECKING'}</span>
    {:else if tgState === 'bot_running'}
      <span class="state-chip chip-connected" role="status">CONNECTED</span>
    {:else if tgState === 'bot_stopped'}
      <span class="state-chip chip-stopped" role="status">STOPPED</span>
    {:else if tgState === 'error'}
      <span class="state-chip chip-error" role="status">ERROR</span>
    {:else}
      <span class="gap-chip" role="status">RUNNABILITY_GAP</span>
    {/if}
  </header>

  <div class="card-body">
    {#if tgState === 'checking'}
      <div class="shimmer-block" aria-busy="true">
        <span class="shimmer-line shimmer-long"></span>
        <span class="shimmer-line shimmer-med"></span>
      </div>

    {:else if tgState === 'starting'}
      <div class="status-block status-starting" role="status">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
        </svg>
        Auto-starting bot daemon&hellip; Credentials found.
      </div>

    {:else if tgState === 'bot_running'}
      <div class="status-block status-connected" role="status">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
        Daemon activo. Control bidireccional habilitado.
      </div>
      <div class="bot-commands" aria-label="Available bot commands">
        <p class="commands-label">Comandos disponibles:</p>
        <div class="commands-grid">
          {#each BOT_COMMANDS as cmd}
            <code class="cmd-chip">{cmd}</code>
          {/each}
        </div>
      </div>
      <p class="skill-hint">Control via skill: <code>/mais-telegram</code></p>

    {:else if tgState === 'bot_stopped'}
      <div class="status-block status-stopped" role="status">
        Credenciales encontradas — daemon no activo.
      </div>
      <button class="btn-start" onclick={startBot} aria-label="Start Telegram bot daemon">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <polygon points="5 3 19 12 5 21 5 3"/>
        </svg>
        Start Bot
      </button>
      <div class="cmd-block">
        <p class="cmd-label">O manualmente:</p>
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

    {:else if tgState === 'error'}
      <div class="status-block status-error" role="alert">
        Error al iniciar daemon. Verificar configuracion.
      </div>
      <div class="cmd-block">
        <p class="cmd-label">Iniciar manualmente:</p>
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

    {:else}
      <!-- no_credentials -->
      <div class="gap-notice" role="alert">
        <strong>DS-10 missing</strong> — <code>telegram_bot_token</code> not found in <code>settings.local.json</code>.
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
    {/if}
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--os-warning-subtle);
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
  .badge-warn { background: var(--os-warning-subtle); color: var(--os-warning-text); }

  /* State chips */
  .state-chip, .gap-chip {
    font-size: 9px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 100px;
    letter-spacing: 0.04em;
  }
  .gap-chip { background: var(--os-warning-subtle); color: var(--os-warning-text); }
  .chip-checking { background: rgba(135, 206, 235, 0.12); color: var(--mais-sky); }
  .chip-connected { background: rgba(50, 205, 50, 0.15); color: var(--mais-green); }
  .chip-stopped { background: var(--os-error-subtle); color: var(--os-error); }
  .chip-error { background: var(--os-error-subtle); color: var(--os-error); }

  .card-body {
    padding: var(--mais-space-3) var(--mais-space-4);
    display: flex;
    flex-direction: column;
    gap: var(--mais-space-3);
  }

  /* Shimmer loading */
  .shimmer-block { display: flex; flex-direction: column; gap: var(--mais-space-2); }
  .shimmer-line {
    height: 10px;
    border-radius: 5px;
    background: linear-gradient(90deg, var(--db-hover) 25%, rgba(255,255,255,.08) 50%, var(--db-hover) 75%);
    background-size: 200% 100%;
    animation: shimmer 1.4s infinite;
  }
  .shimmer-long { width: 80%; }
  .shimmer-med { width: 55%; }
  @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

  /* Status blocks */
  .status-block {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    font-size: var(--mais-text-xs);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
    line-height: 1.4;
  }
  .status-connected { color: var(--mais-green); background: rgba(50,205,50,.07); }
  .status-stopped { color: var(--os-error); background: var(--os-error-subtle); }
  .status-starting { color: var(--mais-sky); background: rgba(135,206,235,.07); }
  .status-error { color: var(--os-error); background: var(--os-error-subtle); }

  /* Gap notice */
  .gap-notice {
    font-size: var(--mais-text-xs);
    color: var(--db-text);
    background: var(--os-warning-subtle);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
    line-height: 1.5;
  }
  .gap-notice strong { color: var(--os-warning-text); }
  .gap-notice code { font-family: 'Courier New', monospace; color: var(--db-text-dim); }

  /* Buttons */
  .btn-start {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    background: var(--os-success-subtle);
    border: 1px solid var(--os-wash-success);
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
  .btn-start:hover { background: var(--os-success-subtle); filter: brightness(1.1); }
  .btn-start:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .btn-terminal {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    background: var(--os-success-subtle);
    border: 1px solid var(--os-wash-success);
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
  .btn-terminal:hover { background: var(--os-success-subtle); filter: brightness(1.1); }
  .btn-terminal:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  /* Command block */
  .cmd-block { display: flex; flex-direction: column; gap: var(--mais-space-1); }
  .cmd-label { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin: 0; }
  .cmd-row {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    background: rgba(0,0,0,.20);
    border-radius: var(--mais-radius-sm);
    padding: var(--mais-space-2) var(--mais-space-3);
  }
  .cmd-text { flex: 1; font-family: 'Courier New', monospace; font-size: 10px; color: var(--db-text-dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .copy-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--db-text-mute);
    padding: 2px;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    transition: color 0.12s;
  }
  .copy-btn:hover { color: var(--mais-green); }
  .copy-btn:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  /* Bot commands */
  .bot-commands { display: flex; flex-direction: column; gap: var(--mais-space-1); }
  .commands-label { font-size: var(--mais-text-xs); color: var(--db-text-mute); margin: 0; }
  .commands-grid { display: flex; flex-wrap: wrap; gap: var(--mais-space-1); }
  .cmd-chip {
    font-family: 'Courier New', monospace;
    font-size: 10px;
    color: var(--mais-cyan);
    background: var(--os-cyan-subtle);
    padding: 2px 6px;
    border-radius: 3px;
    border: 1px solid var(--os-cyan-subtle);
  }

  .skill-hint { font-size: 10px; color: var(--db-text-faint); margin: 0; }
  .skill-hint code { font-family: 'Courier New', monospace; color: var(--mais-sky); }

  @media (prefers-reduced-motion: reduce) {
    .copy-btn, .btn-terminal, .btn-start { transition: none; }
    .shimmer-line { animation: none; }
  }
</style>
