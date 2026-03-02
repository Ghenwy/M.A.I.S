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

## Tech Stack

| Component | Version |
|-----------|---------|
| Svelte | 5.x |
| Vite | 6.x |
| TypeScript | 5.6 |
| Vitest | 3.x |
| Playwright | 1.58 |

## Test Suite (377 tests)

| Layer | Count | Runner |
|-------|-------|--------|
| Unit | 216 | Vitest |
| Integration | 94 | Vitest |
| E2E | 67 | Playwright |

## Related

- Issue #16: Full test documentation
- Branch: `feature/webOS`

---
*MAIS+ Framework v10.2.2*
