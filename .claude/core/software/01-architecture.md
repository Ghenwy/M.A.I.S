# 01 - Technical Architecture Document
## WebOS | MAIS+ Framework v10.2.2

---

## 1. Stack Decisions

### 1.1 Window Manager / Shell — Vanilla TypeScript (strict)

**Decision**: WM y OS shell implementados en TypeScript puro sin framework.

**Rationale**:
- Drag/resize a 60fps requiere acceso directo al DOM sin VDOM diff overhead.
- Control total del event loop: pointer capture, RAF scheduling, stacking context management.
- Bundle size critico: zero runtime dependencies para WM core.
- Strict mode: no any implicity, null checks completos, interfaces tipadas.

### 1.2 App Interiors — Svelte 5 (runes API)

**Decision**: cada aplicacion WebOS compilada con Svelte 5 usando runes ($state, $derived, $effect).

**Rationale**:
- Reactividad compile-time: zero runtime overhead vs React/Vue.
- TypeScript-first nativo en Svelte 5.
- Componentes compilan a DOM manipulation directo.
- Shadow DOM compatible: cada app en su propio custom element.

### 1.3 Build — Vite 6

**Decision**: Vite 6 como bundler y dev server.

**Rationale**:
- ES modules nativos en desarrollo: HMR instantaneo.
- Tree-shaking agresivo en produccion.
- Plugin ecosystem maduro (Svelte plugin oficial).
- Code splitting por app: lazy load de aplicaciones.

### 1.4 Virtual File System — TypeScript + IDBPromised + EventBus

**Decision**: VFS implementado como clase TypeScript con IDBPromised para persistencia.

**Rationale**:
- IDBPromised: wrapper promisificado de IndexedDB (zero deps, 2KB).
- EventBus tipado para vfs:change, vfs:error propagation.
- 3-level fallback: IDB -> localStorage -> memory (probe en boot).

### 1.5 IPC — Custom EventBus (zero deps)

**Decision**: comunicacion inter-app via EventBus tipado propio.

**Rationale**:
- Zero dependencies externas.
- Type-safe: eventos tipados via OSEvents interface.
- Unsubscribe tokens para cleanup obligatorio.
- Compatible con Shadow DOM (no custom events bubbling issues).

### 1.6 Styling — CSS Custom Properties + PostCSS

**Decision**: tokens via CSS Custom Properties desde :root. PostCSS para processing.

**Rationale**:
- CSS vars heredan al Shadow DOM desde :root.
- Dual mode (light/dark) via :root.dark selector sin JS.
- PostCSS: autoprefixer + custom media queries.
- Zero runtime CSS-in-JS.

### 1.7 Fonts

**Decision**: Inter (UI general) + JetBrains Mono (terminal y code editors).

| Font | Uso | Peso | Source |
|------|-----|------|--------|
| Inter | UI, labels, menus, modales | 400, 500, 600 | Google Fonts / self-hosted |
| JetBrains Mono | Terminal output, code editor, monospace contexts | 400, 700 | JetBrains / self-hosted |

### 1.8 Terminal PTY — xterm.js + node-pty + WebSocket

**Decision**: Real PTY terminal via xterm.js (frontend) + node-pty (backend) + ws (bridge).

**Rationale**:
- Interactive CLIs (claude, vim, htop) require a real PTY with stdin/stdout/resize.
- xterm.js handles focus natively -- eliminates text-input focus bugs.
- WebGL renderer for GPU-accelerated terminal rendering.
- WebSocket bridge on `/api/terminal/ws` via Vite plugin (configureServer hook).

| Package | Version | Role |
|---------|---------|------|
| @xterm/xterm | ^6.0.0 | ANSI terminal renderer |
| @xterm/addon-fit | ^0.10.0 | Auto-resize to container |
| @xterm/addon-webgl | ^0.19.0 | WebGL2 renderer |
| node-pty | ^1.1.0 | Native PTY (requires build-essential) |
| ws | ^8.18.0 | WebSocket server |

### 1.9 Testing

| Herramienta | Proposito | Scope |
|-------------|-----------|-------|
| Vitest | Unit + integration tests | Pure logic, VFS, apps |
| Playwright | E2E flows, app integration | Browser automation |

---

## 2. Module + Directory Structure

```
src/
|-- wm/                        # Window Manager (Vanilla TS)
|   |-- WindowManager.ts       # Core WM: create/destroy/focus/stack
|   |-- DragController.ts      # 60fps drag with pointer capture
|   |-- ResizeController.ts    # Resize handles, min/max constraints
|   |-- ZIndexManager.ts       # Layered z-index: BASE/WINDOW/OVERLAY/MODAL/TOAST
|   |-- StateStore.ts          # Reactive WM state (no framework)
|   `-- types.ts               # WindowRecord, WMState, WindowState
|
|-- vfs/                       # Virtual File System (TS + IDBPromised)
|   |-- VirtualFileSystem.ts   # VFS implementation
|   |-- IDBAdapter.ts          # IndexedDB adapter via IDBPromised
|   |-- LocalStorageAdapter.ts # localStorage fallback
|   |-- MemoryAdapter.ts       # In-memory fallback
|   |-- VFSProbe.ts            # Boot-time availability probe
|   `-- types.ts               # FSResult, FSError, FSEntry
|
|-- ipc/                       # Inter-Process Communication
|   |-- EventBus.ts            # Typed EventBus implementation
|   `-- types.ts               # OSEvents interface
|
|-- shell/                     # OS Shell (Vanilla TS)
|   |-- TopPanel.ts            # Menu bar: clock, system tray, app menu
|   |-- Dock.ts                # App launcher dock
|   |-- Wallpaper.ts           # Wallpaper manager
|   `-- Boot.ts                # Boot sequence orchestrator
|
|-- apps/                      # Applications (Svelte 5)
|   |-- file-explorer/
|   |   |-- FileExplorer.svelte
|   |   `-- manifest.ts
|   |-- terminal/
|   |   |-- Terminal.svelte        # xterm.js + WebSocket PTY client
|   |   |-- CommandInterpreter.ts  # Virtual commands (preserved, lightweight mode)
|   |   `-- TerminalHistory.ts     # History navigation (preserved)
|   |-- text-editor/
|   |   |-- TextEditor.svelte
|   |   `-- manifest.ts
|   |-- image-viewer/
|   |   |-- ImageViewer.svelte
|   |   `-- manifest.ts
|   |-- calculator/
|   |   |-- Calculator.svelte
|   |   `-- manifest.ts
|   `-- system-monitor/
|       |-- SystemMonitor.svelte
|       `-- manifest.ts
|
|-- components/                # Shared UI components (Svelte 5)
|   |-- Window.svelte
|   |-- TitleBar.svelte
|   |-- TrafficLights.svelte
|   |-- Dock.svelte
|   |-- DockIcon.svelte
|   |-- TopPanel.svelte
|   |-- ContextMenu.svelte
|   |-- Toast.svelte
|   |-- Modal.svelte
|   |-- SearchOverlay.svelte
|   |-- Scrollbar.svelte
|   |-- Spinner.svelte
|   `-- ProgressBar.svelte
|
|-- tokens/                    # Design tokens
|   `-- tokens.css             # Master token file (02-tokens.css)
|
|-- services/                  # OS services
|   |-- NotificationService.ts
|   |-- SettingsService.ts
|   |-- KeyboardShortcuts.ts
|   `-- LauncherService.ts
|
|-- server/                     # Vite server plugins (Node.js)
|   |-- vite-fs-plugin.ts       # Filesystem + shell API endpoints
|   `-- vite-pty-plugin.ts      # PTY WebSocket bridge (node-pty + ws)
|
|-- main.ts                    # Entry point: boot sequence init
`-- index.html                 # Shell HTML: fonts + tokens + root mount
```

---

## 3. VFS API — Typed Specification

```typescript
// types.ts

export type FSNodeType = 'file' | 'directory' | 'symlink';

export interface FSEntry {
  name: string;
  path: string;
  type: FSNodeType;
  size: number;         // bytes, 0 for directories
  mtime: number;        // ms since epoch
  mime?: string;        // MIME type for files
}

export interface FSResult<T> {
  ok: boolean;
  data?: T;
  error?: FSError;
}

export interface FSError {
  code: FSErrorCode;
  message: string;
  path?: string;
}

export type FSErrorCode =
  | 'NOT_FOUND'
  | 'ALREADY_EXISTS'
  | 'PERMISSION_DENIED'
  | 'NOT_A_DIRECTORY'
  | 'NOT_A_FILE'
  | 'STORAGE_UNAVAILABLE'
  | 'QUOTA_EXCEEDED'
  | 'UNKNOWN';

export interface VirtualFileSystem {
  // Read operations
  list(path: string): Promise<FSResult<FSEntry[]>>;
  read(path: string): Promise<FSResult<Uint8Array>>;
  readText(path: string): Promise<FSResult<string>>;
  stat(path: string): Promise<FSResult<FSEntry>>;
  exists(path: string): Promise<boolean>;

  // Write operations
  write(path: string, data: Uint8Array | string): Promise<FSResult<void>>;
  mkdir(path: string, recursive?: boolean): Promise<FSResult<void>>;
  delete(path: string, recursive?: boolean): Promise<FSResult<void>>;
  move(src: string, dst: string): Promise<FSResult<void>>;
  copy(src: string, dst: string): Promise<FSResult<void>>;
  rename(path: string, newName: string): Promise<FSResult<void>>;

  // Events
  on(event: 'vfs:change', handler: (entry: FSEntry) => void): () => void;
  on(event: 'vfs:error', handler: (error: FSError) => void): () => void;

  // Lifecycle
  probe(): Promise<boolean>;
  getBackendLevel(): 0 | 1 | 2; // 0=IDB, 1=localStorage, 2=memory
}
```

---

## 4. IPC Event Bus — Typed Events

```typescript
// ipc/types.ts

export interface WindowOpenEvent {
  appId: string;
  windowId: string;
  title: string;
  bounds: DOMRect;
}

export interface WindowCloseEvent {
  windowId: string;
  appId: string;
}

export interface WindowFocusEvent {
  windowId: string;
  previousWindowId: string | null;
}

export interface ThemeChangeEvent {
  mode: 'light' | 'dark';
}

export interface VFSChangeEvent {
  path: string;
  type: 'created' | 'modified' | 'deleted' | 'moved';
  entry?: FSEntry;
}

export interface NotificationEvent {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  duration?: number;
  actions?: Array<{ label: string; action: string }>;
}

export interface LaunchAppEvent {
  appId: string;
  args?: Record<string, unknown>;
  filePath?: string;
}

export interface OSEvents {
  'window:open': WindowOpenEvent;
  'window:close': WindowCloseEvent;
  'window:focus': WindowFocusEvent;
  'window:minimize': { windowId: string };
  'window:maximize': { windowId: string };
  'window:restore': { windowId: string };
  'theme:change': ThemeChangeEvent;
  'vfs:change': VFSChangeEvent;
  'notification:show': NotificationEvent;
  'notification:dismiss': { id: string };
  'app:launch': LaunchAppEvent;
  'app:quit': { appId: string; windowId: string };
  'os:boot': { timestamp: number };
  'os:shutdown': { reason: string };
  'search:open': void;
  'search:close': void;
}

export interface EventBus {
  emit<K extends keyof OSEvents>(event: K, data: OSEvents[K]): void;
  on<K extends keyof OSEvents>(
    event: K,
    handler: (data: OSEvents[K]) => void
  ): () => void; // returns unsubscribe token
  once<K extends keyof OSEvents>(
    event: K,
    handler: (data: OSEvents[K]) => void
  ): void;
}
```

---

## 5. WM State Shape

```typescript
// wm/types.ts

export type WindowState = 'normal' | 'minimized' | 'maximized' | 'fullscreen' | 'closing';

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowRecord {
  id: string;               // unique window ID (uuid v4)
  appId: string;            // app manifest ID
  title: string;            // current window title
  state: WindowState;
  bounds: WindowBounds;     // current position and size
  prevBounds?: WindowBounds;// before maximize/fullscreen
  zIndex: number;           // managed by ZIndexManager
  isResizable: boolean;
  isDraggable: boolean;
  minWidth: number;         // default: 320
  minHeight: number;        // default: 240
  maxWidth?: number;
  maxHeight?: number;
  element: HTMLElement;     // reference to window DOM node
  createdAt: number;        // ms since epoch
  focusedAt: number;        // last focus timestamp
}

export interface WMState {
  windows: Map<string, WindowRecord>;
  focusedWindowId: string | null;
  windowOrder: string[];    // z-order stack (last = top)
  nextZIndex: number;
}

export interface ZIndexLayers {
  BASE: 100;
  WINDOW: 1000;
  OVERLAY: 5000;
  MODAL: 8000;
  TOAST: 9000;
  CURSOR: 9999;
}
```

---

## 6. App Manifest Format

```typescript
// apps/types.ts

export type AppCategory = 'utility' | 'productivity' | 'system' | 'media';

export interface AppWindowDefaults {
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  resizable?: boolean;      // default: true
  centered?: boolean;       // default: true
}

export interface AppPermissions {
  vfs?: 'read' | 'read-write';    // VFS access level
  clipboard?: boolean;             // clipboard read/write
  notifications?: boolean;         // can emit notifications
  ipc?: string[];                  // list of OSEvents keys allowed
}

export interface AppManifest {
  id: string;               // unique app ID (kebab-case)
  name: string;             // display name
  version: string;          // semver
  description: string;
  icon: string;             // path to SVG icon
  category: AppCategory;
  entrypoint: string;       // path to app component
  windowDefaults: AppWindowDefaults;
  permissions: AppPermissions;
  keywords?: string[];      // for search overlay
  fileAssociations?: string[]; // MIME types this app handles
}
```

---

*01-architecture.md | WebOS | MAIS+ Framework v10.2.2*
