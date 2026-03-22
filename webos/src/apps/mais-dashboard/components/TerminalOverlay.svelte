<script lang="ts">
  // F-MR-06: Terminal Overlay — reuses ws://[origin]/api/terminal/ws
  // No innerHTML used: all output appended as text nodes
  import type { EventBus } from '../../../ipc/types';
  import { onMount, onDestroy } from 'svelte';

  interface Props { bus: EventBus; windowId?: string; }
  const { bus: _bus, windowId: _windowId }: Props = $props();

  type ConnState = 'disconnected' | 'connecting' | 'connected' | 'error';

  let connState = $state<ConnState>('disconnected');
  let outputLines = $state<string[]>([]);
  let inputVal = $state('');
  let ws: WebSocket | null = null;
  let outputEl = $state<HTMLElement | null>(null);

  const MAX_LINES = 500;
  const COLS = 80;
  const ROWS = 24;

  function buildWsUrl(): string {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/api/terminal/ws`;
  }

  function appendLine(text: string): void {
    outputLines = [...outputLines.slice(-(MAX_LINES - 1)), text];
  }

  function scrollToBottom(): void {
    if (outputEl) {
      outputEl.scrollTop = outputEl.scrollHeight;
    }
  }

  // Full ANSI strip: covers OSC, CSI (incl. DEC private ?2004h), 2-char ESC, CR+BS
  function stripAnsi(raw: string): string {
    return raw
      .replace(/\x1B\][^\x07\x1B]*(\x07|\x1B\\)/g, '')           // OSC sequences
      .replace(/\x1B\[[\x30-\x3F]*[\x20-\x2F]*[\x40-\x7E]/g, '') // CSI (all modes, incl. ?2004h)
      .replace(/\x1B[@-Z\\^_]/g, '')                              // 2-char ESC sequences
      .replace(/[\r\x08]/g, '');                                   // CR + backspace
  }

  function connect(): void {
    if (ws) { ws.close(); ws = null; }
    connState = 'connecting';
    try {
      ws = new WebSocket(buildWsUrl());

      ws.onopen = () => {
        connState = 'connected';
        appendLine('-- Terminal connected --');
        // Send initial resize
        ws?.send(JSON.stringify({ type: 'resize', cols: COLS, rows: ROWS }));
      };

      ws.onmessage = (ev) => {
        if (typeof ev.data === 'string') {
          try {
            const msg = JSON.parse(ev.data) as { type: string; data?: string };
            if (msg.type === 'output' && msg.data) {
              const clean = stripAnsi(msg.data);
              for (const line of clean.split('\n')) {
                if (line) appendLine(line);
              }
            }
          } catch {
            // Raw string output — strip ANSI here too
            for (const line of stripAnsi(ev.data).split('\n')) {
              if (line) appendLine(line);
            }
          }
          setTimeout(scrollToBottom, 0);
        }
      };

      ws.onerror = () => {
        connState = 'error';
        appendLine('-- Connection error --');
      };

      ws.onclose = () => {
        connState = 'disconnected';
        appendLine('-- Disconnected --');
        ws = null;
      };
    } catch {
      connState = 'error';
    }
  }

  function disconnect(): void {
    ws?.close();
    ws = null;
  }

  function sendInput(): void {
    if (!ws || ws.readyState !== WebSocket.OPEN || !inputVal.trim()) return;
    const cmd = inputVal;
    inputVal = '';
    appendLine(`$ ${cmd}`);
    ws.send(JSON.stringify({ type: 'input', data: cmd + '\n' }));
  }

  function handleKeydown(e: KeyboardEvent): void {
    if (e.key === 'Enter') {
      e.preventDefault();
      sendInput();
    }
  }

  const connColor = $derived(
    connState === 'connected' ? 'var(--mais-green)' :
    connState === 'connecting' ? 'var(--mais-sky)' :
    connState === 'error' ? 'var(--os-error)' : 'rgba(255,255,255,.30)',
  );

  onMount(() => { connect(); });
  onDestroy(() => { disconnect(); });
</script>

<section class="card terminal-card" aria-labelledby="term-title">
  <header class="card-header">
    <h3 id="term-title" class="card-title">
      <span class="conn-dot" style="background:{connColor}" aria-hidden="true"></span>
      Terminal
      <span class="badge badge-cyan">F-MR-06</span>
      <span class="term-desc">Sesion CLI activa — acceso directo al sistema</span>
    </h3>
    <div class="term-actions">
      <span class="conn-status" style="color:{connColor}" role="status" aria-label="Connection: {connState}">{connState}</span>
      {#if connState === 'disconnected' || connState === 'error'}
        <button class="icon-btn" onclick={connect} aria-label="Reconnect terminal">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
          </svg>
        </button>
      {:else if connState === 'connected'}
        <button class="icon-btn" onclick={disconnect} aria-label="Disconnect terminal">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      {/if}
      <button class="icon-btn" onclick={() => { outputLines = []; }} aria-label="Clear terminal output" title="Clear">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
        </svg>
      </button>
    </div>
  </header>

  <div class="terminal-body">
    <!-- Output -->
    <div
      class="terminal-output"
      bind:this={outputEl}
      role="log"
      aria-label="Terminal output"
      aria-live="polite"
      aria-relevant="additions"
    >
      {#each outputLines as line}
        <div class="output-line" class:prompt-line={line.startsWith('$')}>{line}</div>
      {/each}
      {#if outputLines.length === 0}
        <div class="term-placeholder">Connect to start terminal session</div>
      {/if}
    </div>

    <!-- Input -->
    <div class="terminal-input-row">
      <span class="prompt-mark" aria-hidden="true">{connState === 'connected' ? '$' : '>'}</span>
      <input
        class="terminal-input"
        type="text"
        bind:value={inputVal}
        onkeydown={handleKeydown}
        placeholder={connState === 'connected' ? 'Enter command…' : 'Not connected'}
        disabled={connState !== 'connected'}
        aria-label="Terminal input"
        spellcheck="false"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
      />
      <button
        class="send-btn"
        onclick={sendInput}
        disabled={connState !== 'connected' || !inputVal.trim()}
        aria-label="Send command"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
        </svg>
      </button>
    </div>
  </div>
</section>

<style>
  .card {
    background: var(--mais-bg-elevated-soft);
    border: 1px solid var(--db-card-border);
    border-radius: var(--mais-radius-md);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 400px;
  }
  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--mais-space-2) var(--mais-space-4);
    border-bottom: 1px solid var(--db-card-border);
    flex-shrink: 0;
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
  .badge-cyan { background: rgba(0, 191, 255, 0.12); color: var(--mais-cyan); }
  .term-desc { font-size: 10px; color: var(--db-text-faint); margin-left: var(--mais-space-2); font-weight: 400; }
  .conn-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
  .term-actions { display: flex; align-items: center; gap: var(--mais-space-2); }
  .conn-status { font-size: var(--mais-text-xs); font-weight: 600; }
  .icon-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--db-text-mute);
    padding: 3px;
    border-radius: 3px;
    display: flex;
    align-items: center;
    transition: color 0.12s;
  }
  .icon-btn:hover { color: var(--mais-cyan); }
  .icon-btn:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  .terminal-body { display: flex; flex-direction: column; flex: 1; overflow: hidden; }

  .terminal-output {
    flex: 1;
    overflow-y: auto;
    padding: var(--mais-space-3) var(--mais-space-4);
    font-family: 'Courier New', monospace;
    font-size: 12px;
    line-height: 1.5;
    color: var(--db-text-dim);
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .terminal-output::-webkit-scrollbar { width: 4px; }
  .terminal-output::-webkit-scrollbar-thumb { background: var(--db-card-border); border-radius: 2px; }

  .output-line { white-space: pre-wrap; word-break: break-all; }
  .output-line.prompt-line { color: var(--mais-green); }
  .term-placeholder { color: var(--db-text-faint); font-style: italic; }

  .terminal-input-row {
    display: flex;
    align-items: center;
    gap: var(--mais-space-2);
    padding: var(--mais-space-2) var(--mais-space-4);
    border-top: 1px solid var(--db-card-border);
    flex-shrink: 0;
  }
  .prompt-mark {
    font-family: 'Courier New', monospace;
    font-size: 13px;
    color: var(--mais-green);
    flex-shrink: 0;
    width: 12px;
  }
  .terminal-input {
    flex: 1;
    background: transparent;
    border: none;
    color: var(--db-text);
    font-family: 'Courier New', monospace;
    font-size: 12px;
    outline: none;
    caret-color: var(--mais-green);
  }
  .terminal-input::placeholder { color: var(--db-text-faint); }
  .terminal-input:disabled { opacity: 0.40; }
  .terminal-input:focus-visible {
    /* WCAG 2.4.7: visible focus indicator for keyboard users in terminal input */
    outline: none;
    box-shadow: inset 0 -2px 0 var(--mais-green);
  }

  .send-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--db-text-mute);
    padding: 3px;
    border-radius: 3px;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    transition: color 0.12s;
  }
  .send-btn:not(:disabled):hover { color: var(--mais-green); }
  .send-btn:disabled { opacity: 0.25; cursor: not-allowed; }
  .send-btn:focus-visible { outline: none; box-shadow: var(--mais-shadow-focus); }

  @media (prefers-reduced-motion: reduce) { .icon-btn, .send-btn { transition: none; } }
</style>
