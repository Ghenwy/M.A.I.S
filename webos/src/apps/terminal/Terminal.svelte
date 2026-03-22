<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type { VirtualFileSystem } from '../../vfs/types';
  import type { EventBus, WindowFocusEvent } from '../../ipc/types';
  import { Terminal } from '@xterm/xterm';
  import { FitAddon } from '@xterm/addon-fit';
  import { WebglAddon } from '@xterm/addon-webgl';
  import '@xterm/xterm/css/xterm.css';
  import { SettingsService } from '../../services/SettingsService';

  interface Props {
    vfs: VirtualFileSystem;
    bus: EventBus;
    windowId?: string;
  }

  let { bus, windowId }: Props = $props();

  let containerEl = $state<HTMLDivElement | undefined>(undefined);
  let terminal: Terminal | null = null;
  let fitAddon: FitAddon | null = null;
  let ws: WebSocket | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let unsubFocus: (() => void) | null = null;
  let unsubSettings: (() => void) | null = null;

  function connect() {
    if (ws && ws.readyState === WebSocket.OPEN) return;

    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${protocol}//${location.host}/api/terminal/ws`);
    ws.binaryType = 'arraybuffer';

    ws.onopen = () => {
      if (terminal && fitAddon) {
        // Sync terminal size with PTY on connect
        const dims = fitAddon.proposeDimensions();
        if (dims) {
          ws?.send(JSON.stringify({
            type: 'resize',
            cols: dims.cols,
            rows: dims.rows,
          }));
        }
      }
    };

    ws.onmessage = (ev: MessageEvent) => {
      if (!terminal) return;
      if (ev.data instanceof ArrayBuffer) {
        terminal.write(new Uint8Array(ev.data));
      } else {
        terminal.write(ev.data);
      }
    };

    ws.onclose = () => {
      // Auto-reconnect after 2s if terminal is still mounted
      if (terminal && !reconnectTimer) {
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null;
          connect();
        }, 2000);
      }
    };
  }

  function handleWindowFocus(e: WindowFocusEvent) {
    if (windowId && e.windowId === windowId) {
      terminal?.focus();
    }
  }

  onMount(() => {
    terminal = new Terminal({
      cursorBlink: true,
      cursorStyle: 'block',
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
      fontSize: SettingsService.getSync('fontSize'),
      lineHeight: 1.2,
      scrollback: 5000,
      allowProposedApi: true,
      // xterm.js ITheme requires static hex — CSS var() not parsed by xterm renderer.
      // background=#0B0B2D matches --mais-navy, blue=#1E90FF matches --mais-blue.
      theme: {
        background: '#0B0B2D',
        foreground: '#00ff00',
        cursor: '#00ff00',
        cursorAccent: '#0B0B2D',
        selectionBackground: 'rgba(30, 144, 255, 0.35)',
        black: '#0B0B2D',
        red: '#ff5555',
        green: '#00ff00',
        yellow: '#f1fa8c',
        blue: '#1E90FF',
        magenta: '#bd93f9',
        cyan: '#8be9fd',
        white: '#f8f8f2',
        brightBlack: '#44475a',
        brightRed: '#ff6e6e',
        brightGreen: '#69ff94',
        brightYellow: '#ffffa5',
        brightBlue: '#6cb6ff',
        brightMagenta: '#d6acff',
        brightCyan: '#a4ffff',
        brightWhite: '#ffffff',
      },
    });

    fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);

    if (!containerEl) return;
    terminal.open(containerEl);
    fitAddon.fit();

    // WebGL renderer (fallback to DOM on failure)
    try {
      const webglAddon = new WebglAddon();
      webglAddon.onContextLoss(() => {
        webglAddon.dispose();
      });
      terminal.loadAddon(webglAddon);
    } catch {
      // DOM renderer fallback -- no action needed
    }

    // Forward keystrokes to PTY
    terminal.onData((data: string) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'input', data }));
      }
    });

    // Forward resize to PTY
    terminal.onResize(({ cols, rows }) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'resize', cols, rows }));
      }
    });

    // Observe container resize -> fit terminal
    resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        fitAddon?.fit();
      });
    });
    resizeObserver.observe(containerEl as HTMLDivElement);

    // Focus management via EventBus
    if (windowId) {
      unsubFocus = bus.on('window:focus', handleWindowFocus as (data: WindowFocusEvent) => void);
    }

    // Respond to fontSize changes from Preferences
    unsubSettings = SettingsService.subscribe((s) => {
      if (terminal && terminal.options.fontSize !== s.fontSize) {
        terminal.options.fontSize = s.fontSize;
        fitAddon?.fit();
      }
    });

    // Connect WebSocket
    connect();

    // Initial focus
    terminal.focus();
  });

  onDestroy(() => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    unsubFocus?.();
    unsubSettings?.();
    ws?.close();
    ws = null;
    resizeObserver?.disconnect();
    resizeObserver = null;
    terminal?.dispose();
    terminal = null;
    fitAddon = null;
  });
</script>

<div class="xterm-container" bind:this={containerEl}></div>

<style>
  .xterm-container {
    width: 100%;
    height: 100%;
    overflow: hidden;
    padding: 4px;
    background: var(--os-terminal-bg);
    box-sizing: border-box;
  }

  .xterm-container :global(.xterm) {
    height: 100%;
  }

  .xterm-container :global(.xterm-viewport) {
    /* AP-STY-003 exception: !important required to override xterm.js internal
     * stylesheet which sets overflow-y with high specificity. Third-party lib --
     * no other mechanism available. Justified 2026-03-12. */
    overflow-y: auto !important;
  }
</style>
