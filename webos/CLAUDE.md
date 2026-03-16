# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Commands

```bash
npm run dev          # Vite dev server — port 5173
npm run build        # Production bundle
npm run check        # Svelte type-check + TypeScript validation
npm run test         # Vitest watch mode
npm run test:run     # Vitest single run
npm run test:coverage # Coverage report (v8, jsdom) — gates: lines 80%, functions 75%, branches 50%
npx playwright test  # E2E tests (Chromium only, requires dev server on :5173)
```

Run a single test file:
```bash
npx vitest run src/wm/__tests__/WindowManager.test.ts
```

---

## Architecture

**Stack**: Vite 6 + TypeScript 5.6 (strict) + Svelte 5 (runes). Express 5 backend exposed via Vite plugins (not a separate process).

**Three tiers**:
1. **Frontend** — Svelte components (`src/apps/`, `src/shell/`, `src/components/`)
2. **Client infrastructure** — Pure TS classes (`src/wm/`, `src/vfs/`, `src/ipc/`, `src/services/`)
3. **Backend** — Express middleware registered as Vite plugins (`src/server/`, `src/api/`)

**Boot sequence** (`src/main.ts` → `src/shell/Boot.ts`):
```
VirtualFileSystem.probe() → WindowManager.init() → Shell.init() → Services.init()
→ EventBus ← KeyboardShortcuts ← LauncherService ← 10 built-in apps
```

### Key Domains

| Domain | Path | Role |
|--------|------|------|
| **wm** | `src/wm/` | WindowManager, StateStore, Drag/Resize/Snap/ZIndex controllers |
| **vfs** | `src/vfs/` | VirtualFileSystem with 4 adapters (Memory, LocalStorage, IDB, Server) |
| **ipc** | `src/ipc/` | EventBus — typed pub/sub for OS-level events |
| **shell** | `src/shell/` | Boot (orchestrator), Dock (app manifest), TopPanel (tray), Wallpaper |
| **apps** | `src/apps/` | 10 built-in applications (see below) |
| **services** | `src/services/` | 11 singleton services (Settings, Theme, Metrics, Sanitizer, etc.) |
| **server** | `src/server/` | 6 Vite plugins + 12 capability handler modules |
| **api** | `src/api/` | Token audit/usage routes (exported from Vite plugin) |

---

## Adding a New App (4 mandatory touchpoints)

All 4 must be updated atomically:

1. `src/shell/Dock.ts` — Add entry to `BUILT_IN_APPS` array + `ICON_SVG` map
2. `src/shell/Boot.ts` — Add lazy import to `APP_LOADERS` + case in `buildAppProps()`
3. `src/shell/DesktopIcons.ts` — Add desktop shortcut entry
4. App folder `src/apps/<app-id>/` — Create the Svelte component

**App lifecycle** (Boot.ts):
```
bus.emit('app:launch', { appId })
→ WindowManager.createWindow(manifest)
→ dynamic import from APP_LOADERS
→ buildAppProps(appId, vfs, bus, args)
→ mount(Component, { target: contentEl, props })
→ 'window:close' event → unmount()
```

---

## Services

All services are singletons. Access pattern:

- **SettingsService** — `SettingsService.getSync(key)` (cached) / `SettingsService.set(key, value)` (async, persists to VFS) / `SettingsService.subscribe(cb)`
- **MetricsService** — polls `/api/system/metrics` every 3s; `MetricsService.subscribe(cb)`
- **EventBus** — `bus.on(event, cb)` returns unsubscribe fn; `bus.emit(event, payload)`
- **SanitizerService** — DOMPurify wrapper; use instead of direct `innerHTML=` (JS-DOMXSS-001)

**Theme change chain** (3 steps required — missing any step breaks Wallpaper or persistence):
```typescript
document.documentElement.classList.toggle('dark-mode', isDark)  // 1. DOM
bus.emit('theme:change', { mode })                               // 2. IPC
SettingsService.set('theme', mode)                               // 3. Persist
```

---

## Backend (Vite Plugins)

Backend is embedded in the Vite dev server — not a standalone process. Plugins are registered in `vite.config.ts`:

| Plugin | Routes |
|--------|--------|
| `viteHealthPlugin` | `GET /api/system/health`, `GET /api/system/metrics` |
| `viteFilesystemPlugin` | `GET /api/fs/read`, `POST /api/fs/write` (CSRF protected) |
| `vitePtyPlugin` | `WS /api/terminal/ws` (node-pty bridge) |
| `viteGithubPlugin` | `GET /api/github/runs|issues|prs` |
| `viteCleanCodePlugin` | `GET /api/cleancode/health|profiles` |
| `viteTokenRoutesPlugin` | `GET /api/token/snapshot|usage-trends|file-ages` |

Capability handlers live in `src/server/capabilities/<domain>/` (12 modules). Each is isolated — no cross-domain direct coupling.

---

## Svelte 5 Rules

- Use **runes syntax only** (`$state`, `$derived`, `$effect`, `$props`). No Svelte 4 reactive declarations (`$:`) or stores.
- Components receive `bus: EventBus` as a prop. `SettingsService`, `MetricsService` accessed as module singletons.
- No `innerHTML=` direct assignment. Use `SanitizerService.sanitize()` or `textContent`.

---

## Config Notes

**vite.config.ts** — Chunking strategy (PERF-001): `xterm-vendor` is lazy-loaded only in Tools tab. `wm-core`/`vfs-core` are eager. `dashboard-*` splits into 7 chunks per tab. Initial route target: <= 700 KB.

**tsconfig.json** — `src/server/**`, `src/__tests__/e2e/**`, `src/api/**` are excluded from client TypeScript compilation (they run server-side under Vite).

**vitest.config.ts** — `jsdom` environment. `Boot.ts`, `TopPanel.ts`, `main.ts`, and `src/api/token-routes.ts` are excluded from coverage (entry points and API handlers — integration tests only).

---

## Path Aliases

Defined in both `vite.config.ts` and `tsconfig.json`:

```
@wm         → src/wm/
@vfs        → src/vfs/
@ipc        → src/ipc/
@shell      → src/shell/
@apps       → src/apps/
@components → src/components/
@services   → src/services/
@tokens     → src/tokens/
```

---

## App-Specific Docs

- `src/apps/mais-dashboard/CLAUDE.md` — 8-tab MAIS dashboard, lazy-loading, design tokens
- `src/apps/maistack/CLAUDE.md` — AI IDE chat (Claude OAuth, SessionManager)
