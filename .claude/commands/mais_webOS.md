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
| `--test` | Run 377 tests before starting |
| `--build` | Verify production build before starting |

## Execution

```bash
cd webos

# 1. Install dependencies if needed
if [ ! -d "node_modules" ]; then
  npm install
fi

# 2. Install Playwright browsers if needed
if [ ! -d "node_modules/playwright-core/.local-browsers" ]; then
  npx playwright install chromium
fi

# 3. Start dev server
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

## Test Suite (310 vitest + 67 E2E)

| Layer | Count | Runner |
|-------|-------|--------|
| Unit + Integration | 310 | Vitest |
| E2E | 67 | Playwright |

## Related

- Issue #16: Full test documentation
- Branch: `feature/webOS`

---
*MAIS+ Framework v10.2.2*
