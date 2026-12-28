# CLAUDE.md

Vite 8 + TypeScript 6 (strict) + Svelte 5 (runes) desktop-in-browser OS.

---

## Commands

```bash
pnpm run dev          # WebOS server (node server/main.ts) with Vite inside -- 127.0.0.1:5173
pnpm run build && pnpm start  # Build, then the same server serves dist/ without Vite
pnpm run check        # Svelte type-check + TypeScript validation
pnpm run test:run     # Vitest single run
pnpm run test:coverage # Coverage: lines 80%, functions 75%, branches 50%
npx playwright test  # E2E on `pnpm dev` (Chromium). Build served by `pnpm start`: pnpm run test:e2e:dist
```

---

## Architecture

**Stack**: Vite 8 + TypeScript 6 (strict) + Svelte 5 (runes). Own Node server (`server/main.ts`) with Vite inside it in middleware mode: Host check, `/api` guard and routes run before Vite.

**Boot**: `src/main.ts` -> `Boot.ts` -> VFS.probe() -> WM.init() -> Shell.init() -> Services.init() -> 11 apps

| Domain | Path | Role |
|--------|------|------|
| wm | `src/wm/` | WindowManager, StateStore, Drag/Resize/Snap/ZIndex |
| vfs | `src/vfs/` | VirtualFileSystem -- 4 adapters (Memory, LS, IDB, Server) |
| ipc | `src/ipc/` | EventBus -- typed pub/sub for OS-level events |
| shell | `src/shell/` | Boot (orchestrator), Dock (app manifest), TopPanel, Wallpaper |
| apps | `src/apps/` | 11 built-in applications |
| services | `src/services/` | 11 singleton services (Settings, Theme, Metrics, Sanitizer...) |
| server | `src/server/` | Guard, route modules, 2 WebSockets + 12 capability handler modules |

---

## Adding a New App (4 mandatory touchpoints)

All 4 must be updated atomically:

1. `src/shell/Dock.ts` -- Add to `BUILT_IN_APPS` array + `ICON_SVG` map
2. `src/shell/Boot.ts` -- Add lazy import to `APP_LOADERS` + case in `buildAppProps()`
3. `src/shell/DesktopIcons.ts` -- Add desktop shortcut entry
4. `src/apps/<app-id>/` -- Create the Svelte component

---

## Services

All singletons. `SettingsService.getSync(key)` / `.set(key, val)` / `.subscribe(cb)`. `MetricsService.subscribe(cb)` polls `/api/system/metrics` every 3s. `EventBus.on(ev, cb)` returns unsubscribe fn. `SanitizerService` wraps DOMPurify -- use instead of `innerHTML=`.

**Theme chain** (3 steps -- missing any breaks Wallpaper or persistence):
```typescript
document.documentElement.classList.toggle('dark-mode', isDark)  // 1. DOM
bus.emit('theme:change', { mode })                               // 2. IPC
SettingsService.set('theme', mode)                               // 3. Persist
```

## Backend (WebOS server)

Request path: `host-check.ts` -> `api-guard.ts` -> route modules (`server-routes.ts`, a connect app) -> UI: Vite, or `dist-app.ts` (`dist/`) under `pnpm start`. The only WebOS Vite plugin left is `webos-html-plugin.ts` (WEBOS_ROOT in index.html; refuses plain `vite dev`).

| Module (`src/server/`) | Routes |
|--------|--------|
| `health-routes.ts` | `GET /api/health`, `/api/ready` (public) |
| `fs-routes.ts` | `/api/fs/*`, `/api/shell/*`, `/api/system/*`, `/api/plan/*` (CSRF on writes) |
| `github-routes.ts` | `GET /api/github/*`, `POST /api/github/issues` |
| `cleancode-routes.ts` | `GET /api/cleancode/health|violations|profiles|trend` |
| `../api/token-routes.ts` | `/api/token/snapshot|usage-trends|file-ages|...` |
| `audit-routes.ts` | `/api/audit/*` + `WS /api/audit/progress` |
| `pty-socket.ts` | `WS /api/terminal/ws` (node-pty bridge) |

Capabilities in `src/server/capabilities/<domain>/` (no cross-domain coupling).

**Local API access (W.1.0a):** without `JWT_SECRET`, privileged `/api/*` routes need an exact `Origin`, or (no `Origin`) the header `X-API-Key: $WEBOS_API_KEY` (>= 32 chars, e.g. `openssl rand -hex 32`). curl and scripts must send it. Non-canonical `/api` paths (`/API/...`, `..`, `//`, `%2e`, `%2f`) get 400. Details and client list: `docs/seguridad-api-local.md`.

---

## Svelte 5 Rules

- Runes syntax only (`$state`, `$derived`, `$effect`, `$props`). No `$:` declarations.
- Components receive `bus: EventBus` as prop. Services accessed as module singletons.
- No `innerHTML=`. Use `SanitizerService.sanitize()` or `textContent`.

---

## Config & Path Aliases

Path aliases (`@wm`, `@vfs`, `@ipc`, `@shell`, `@apps`, `@components`, `@services`, `@tokens`) in `vite.config.ts` + `tsconfig.json`. Chunking: `xterm-vendor` lazy (Tools tab), `wm-core`/`vfs-core` eager. Server paths excluded from client TS (`src/server/**`, `src/__tests__/e2e/**`, `src/api/**`). Target: <= 700 KB initial.

---

## App-Specific Docs

- `src/apps/mais-dashboard/CLAUDE.md` -- 8-tab MAIS dashboard, lazy-loading, design tokens
- `src/apps/maistack/CLAUDE.md` -- AI IDE chat (Claude OAuth, SessionManager)

---
*MAIS+ Framework | Verified: 2026-03-24*
