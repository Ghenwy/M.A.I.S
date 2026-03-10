<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Terminal } from '@xterm/xterm';
  import { FitAddon } from '@xterm/addon-fit';
  import '@xterm/xterm/css/xterm.css';

  let containerEl: HTMLDivElement;
  let terminal: Terminal | null = null;
  let fitAddon: FitAddon | null = null;
  let ws: WebSocket | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  function connect() {
    if (ws && ws.readyState === WebSocket.OPEN) return;

    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${protocol}//${location.host}/ws/terminal`);

    ws.onmessage = (ev: MessageEvent) => {
      if (!terminal) return;
      terminal.write(ev.data as string);
    };

    ws.onclose = () => {
      if (terminal && !reconnectTimer) {
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null;
          connect();
        }, 2000);
      }
    };

    ws.onopen = () => {
      if (terminal && fitAddon) {
        const dims = fitAddon.proposeDimensions();
        if (dims && ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'resize', cols: dims.cols, rows: dims.rows }));
        }
      }
    };
  }

  export function appendLine(text: string) {
    terminal?.write(text + '\r\n');
  }

  onMount(() => {
    terminal = new Terminal({
      cursorBlink: true,
      cursorStyle: 'block',
      fontSize: 13,
      fontFamily: 'monospace',
      scrollback: 5000,
      theme: {
        background: '#000000',
        foreground: '#00ff00',
        cursor: '#00ff00',
      },
    });

    fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);
    terminal.open(containerEl);
    fitAddon.fit();

    // Write initial banner before connecting WS
    terminal.write('[Agent Lab Terminal]\r\n');
    terminal.write('Type commands or view eval output here.\r\n\r\n');

    terminal.onData((data: string) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'input', data }));
      }
    });

    terminal.onResize(({ cols, rows }) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'resize', cols, rows }));
      }
    });

    resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        fitAddon?.fit();
      });
    });
    resizeObserver.observe(containerEl);

    connect();
  });

  onDestroy(() => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    ws?.close();
    ws = null;
    resizeObserver?.disconnect();
    resizeObserver = null;
    terminal?.dispose();
    terminal = null;
    fitAddon = null;
  });
</script>

<div class="panel terminal-pane" data-testid="terminal-pane">
  <div class="panel-header">TERMINAL</div>
  <div class="terminal-content" data-testid="terminal-content" bind:this={containerEl}></div>
</div>

<style>
  .terminal-pane { display: flex; flex-direction: column; height: 100%; }
  .terminal-content { flex: 1; overflow: hidden; background: #000000; border-radius: var(--radius-sm); }
  .terminal-content :global(.xterm) { height: 100%; }
  .terminal-content :global(.xterm-viewport) { overflow-y: auto !important; }
</style>
