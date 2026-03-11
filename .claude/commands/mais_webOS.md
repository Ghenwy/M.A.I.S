---
name: mais_webOS
description: "Launch MAIS WebOS dev environment. Installs deps, starts Vite dev server, opens browser."
---

# MAIS WebOS Launcher

Start the WebOS development environment in one command.

## Usage

```
/mais_webOS
```

## What It Does

### 1. Dependency Check
- Verifies `webos/node_modules` exists
- Runs `npm install` if missing

### 2. Playwright Browsers
- Checks Playwright browsers installed
- Runs `npx playwright install chromium` if missing

### 3. Dev Server
- Starts `npm run dev` in `webos/` (Vite 6 + Svelte 5)
- Default: http://localhost:5173

### 4. Verification (optional)
- `--test` flag runs `npm run test:run` before starting server
- `--build` flag runs `npm run build` to verify production bundle

## Flags

| Flag | Description |
|------|-------------|
| (none) | Install deps + start dev server |
| `--test` | Run 509 unit + 102 E2E tests before starting |
| `--build` | Verify production build before starting |

## Execution

```bash
cd webos

# 0. Verify Node.js >= 18
NODE_MAJOR=$(node -e "process.stdout.write(String(process.versions.node.split('.')[0]))")
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "[ERR] Node.js >= 18 required (found: $(node --version))"
  echo "      Install: https://nodejs.org or nvm install 20"
  exit 1
fi

# 1. Verify build-essential (node-pty native compilation)
if ! command -v make >/dev/null 2>&1 || ! command -v gcc >/dev/null 2>&1 || ! command -v g++ >/dev/null 2>&1; then
  echo "[ERR] build-essential missing (make/gcc/g++ required for node-pty)"
  echo "      Install: sudo apt-get install -y build-essential"
  exit 1
fi

# 2. Install dependencies if needed
if [ ! -d "node_modules" ]; then
  npm install
fi

# 3. Install Playwright browsers if needed
if [ ! -d "node_modules/playwright-core/.local-browsers" ]; then
  npx playwright install chromium
fi

# 4. Start dev server
npm run dev
```

## Prerequisites

- `build-essential` (make, gcc, g++) required on host for `node-pty` native compilation
- Node.js 20+ with npm

## Tech Stack

| Component | Version | Purpose |
|-----------|---------|---------|
| Svelte | 5.x | App UI framework |
| Vite | 6.x | Build + dev server |
| TypeScript | 5.6 | Strict mode |
| xterm.js | 6.x | Terminal emulator |
| node-pty | 1.x | PTY backend |
| ws | 8.x | WebSocket bridge |
| Vitest | 3.x | Unit + integration |
| Playwright | 1.58 | E2E |

## Test Suite (509 vitest + 102 E2E)

| Layer | Count | Runner |
|-------|-------|--------|
| Unit + Integration | 509 | Vitest |
| E2E | 102 | Playwright (6 spec files) |

## Built-in Apps (8)

| App ID | Name | Purpose |
|--------|------|---------|
| `terminal` | Terminal | xterm.js + node-pty PTY — real bash shell |
| `file-explorer` | Files | VFS file browser with sidebar quick-access |
| `text-editor` | Editor | Monaco-style text editor |
| `calculator` | Calculator | Scientific calculator |
| `image-viewer` | Images | Zoom/pan image viewer (.png .jpg .gif .webp .svg) |
| `system-monitor` | Monitor | CPU ring + memory bars + process list (polls /api/system/metrics every 2s) |
| `preferences` | Preferences | Theme (light/dark), terminal font size, dock position |
| `mais-dashboard` | MAIS Dashboard | Operational dashboard — agents, memory, executor, intelligence (5 panels) |

## Shell Features

| Component | File | Notes |
|-----------|------|-------|
| Top bar | `TopPanel.ts` | Left: launcher + title / Center: window title + clock / Right: CPU ring + wifi + vol + bell + avatar + theme toggle |
| CPU mini ring | `TopPanel.ts` | 24px SVG ring, polls `/api/system/metrics` every 3s, color-coded (<30 blue / <70 orange / >=70 red) |
| Dock | `Dock.ts` | Auto-hide bottom dock with macOS magnification |
| Desktop icons | `DesktopIcons.ts` | Grid layout, single-click select, double-click launch |
| Wallpaper | `Wallpaper.ts` | Theme-aware (light/dark preset images) |

## Settings (persisted in `webos/user-data/settings.json`)

| Key | Default | Applied |
|-----|---------|---------|
| `theme` | `dark` | TopPanel + Wallpaper + Preferences (fully wired) |
| `fontSize` | `14` | Terminal xterm.js (live via SettingsService.subscribe) |
| `dockPosition` | `bottom` | Saved — runtime not yet applied (Dock.ts TODO) |
| `wallpaper` | `''` | Saved — custom path not yet applied (Wallpaper.ts TODO) |

## Related

- Issue #16: Terminal PTY upgrade + bug fixes + Preferences app + CPU ring
- Issue #9: MAIS Dashboard — 5-panel operational dashboard (feature/dashboard branch)
- Branch: `feature/webOS` (base) / `feature/dashboard` (mais-dashboard app)

---
*MAIS+ Framework v10.3.2*
