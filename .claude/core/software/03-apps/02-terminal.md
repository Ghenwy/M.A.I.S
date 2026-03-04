# 02 - Terminal App
## WebOS | MAIS+ Framework v10.3.2

---

## Purpose

Real PTY terminal emulator with xterm.js frontend and node-pty backend. Full ANSI support, interactive CLI capability (claude, vim, htop, nano), WebGL-accelerated rendering. Replaces prior text-input virtual terminal.

---

## Architecture

```
[Browser: xterm.js] <-- WebSocket /api/terminal/ws --> [Vite: ws server] <-- PTY --> [bash]
```

| Component | Package | Role |
|-----------|---------|------|
| xterm.js | `@xterm/xterm` | Terminal frontend (ANSI renderer, input handling, focus management) |
| FitAddon | `@xterm/addon-fit` | Auto-resize terminal to container DOM dimensions |
| WebglAddon | `@xterm/addon-webgl` | WebGL2 renderer (falls back to DOM canvas) |
| node-pty | `node-pty` | Native PTY spawn (bash with TERM=xterm-256color) |
| ws | `ws` | WebSocket server (noServer mode on Vite httpServer) |

### WebSocket Protocol

**Client -> Server** (JSON):
```typescript
{ type: 'input', data: string }    // keystrokes
{ type: 'resize', cols: number, rows: number }  // terminal resize
```

**Server -> Client** (raw string): PTY stdout data.

### PTY Configuration

```typescript
pty.spawn('bash', [], {
  name: 'xterm-256color',
  cols: 80, rows: 24,
  cwd: os.homedir(),
  env: { ...cleanEnv, TERM: 'xterm-256color', COLORTERM: 'truecolor' }
})
```

Environment: CLAUDECODE stripped from env. TERM set to xterm-256color.

---

## App Manifest

```typescript
{
  id: 'terminal',
  name: 'Terminal',
  version: '2.0.0',
  description: 'PTY terminal with xterm.js + node-pty',
  icon: 'src/apps/terminal/icon.svg',
  category: 'utility',
  entrypoint: 'src/apps/terminal/Terminal.svelte',
  windowDefaults: {
    width: 900,
    height: 600,
    minWidth: 400,
    minHeight: 240,
    resizable: true,
    centered: true
  },
  permissions: {
    vfs: 'read-write',
    ipc: ['window:open', 'window:close', 'window:focus', 'notification:show']
  }
}
```

---

## Layout

```
[xterm.js canvas - full window area]
```

Single xterm.js instance fills the entire window content area. No separate input line or output area -- xterm.js handles both as a unified terminal emulator.

---

## Props

```typescript
interface Props {
  vfs: VirtualFileSystem;   // conserved for compatibility
  bus: EventBus;            // IPC for focus management
  windowId?: string;        // window ID for EventBus focus events
}
```

---

## Features

### Real Shell
- Full bash shell via node-pty PTY
- Interactive CLIs: claude, vim, nano, htop, top, less, man
- ANSI 256-color + truecolor support
- Tab completion, history, job control -- all native bash

### WebGL Rendering
- Primary: WebGL2 renderer via @xterm/addon-webgl
- Fallback: DOM canvas renderer on WebGL context loss or unsupported
- 5000-line scrollback buffer

### Auto-Resize
- ResizeObserver on container element
- FitAddon.fit() on each resize via requestAnimationFrame
- PTY resize message sent to backend on dimension change

### Focus Management
- EventBus `window:focus` listener: auto-focus terminal on window activation
- windowId prop enables per-window focus tracking
- xterm.js manages cursor blink and keyboard capture natively

### Auto-Reconnect
- WebSocket disconnect: reconnect attempt after 2s
- Terminal size synced on reconnect via proposeDimensions()
- Reconnect timer cleared on component destroy

### Cleanup
- onDestroy: WebSocket closed, PTY killed, ResizeObserver disconnected, terminal disposed
- EventBus unsubscribe via stored token from bus.on()

---

## Theme

```typescript
{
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
  brightWhite: '#ffffff'
}
```

Font: JetBrains Mono, 14px, lineHeight 1.2.

---

## Files

| File | Purpose |
|------|---------|
| `Terminal.svelte` | xterm.js component (PTY mode) |
| `CommandInterpreter.ts` | Virtual command interpreter (preserved for future lightweight/offline mode) |
| `TerminalHistory.ts` | History navigation (preserved for future lightweight mode) |
| `../server/vite-pty-plugin.ts` | Vite plugin: WebSocket + node-pty server |

---

## Prerequisites

- `build-essential` (make, gcc, g++) required on host for node-pty native compilation
- Fallback: `@homebridge/node-pty-prebuilt-multiarch` if native build fails

---

## Error Handling

### L1 -- PTY Spawn Failure
- Server logs: `[PTY] Failed to spawn: <error>`
- Client receives: `\r\nError: PTY spawn failed -- <error>\r\n`
- WebSocket closed

### L2 -- WebSocket Disconnect
- Auto-reconnect after 2s
- Terminal remains mounted, cursor frozen
- On reconnect: new PTY session (previous state lost)

### L3 -- WebGL Context Loss
- WebglAddon disposed automatically via onContextLoss callback
- Falls back to DOM canvas renderer
- No user-visible impact

---

## Legacy Mode (Preserved)

CommandInterpreter.ts and TerminalHistory.ts are preserved in the codebase for a future lightweight/offline terminal mode that operates against VFS without requiring a PTY backend. This mode would restore:

- Virtual command set (ls, cd, cat, etc. over VFS)
- Tab completion for virtual commands
- History navigation (last 100 commands)
- Reverse search (Ctrl+R)

---

*02-terminal.md | WebOS | MAIS+ Framework v10.3.2*
