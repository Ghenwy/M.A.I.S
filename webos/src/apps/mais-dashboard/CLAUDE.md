# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

All commands run from `webos/` (the Vite workspace root).

```bash
# Dev server (WebOS full environment — port 5173)
pnpm run dev              # or: /mais_webOS

# Run all unit tests
npx vitest run

# Run a single test file
npx vitest run src/apps/mais-dashboard/__tests__/dashboard-utils.test.ts

# Watch mode
npx vitest

# Coverage
npx vitest run --coverage

# Type-check (Svelte + TS)
npx svelte-check --tsconfig ./tsconfig.json
```

Coverage thresholds (enforced): lines 80%, functions 75%, branches 50%, statements 80%.

## Architecture

### Deployment contexts

The dashboard runs in two modes:

1. **WebOS app** — `MaisDashboard.svelte` receives `bus: EventBus` and optional `windowId` from Boot.ts. Full API access.
2. **Standalone** — `standalone/index.html` is a zero-dependency static HTML preview. No Svelte, no backend. Used for design review.

### Component model

`MaisDashboard.svelte` is the root. It owns the tab state (`activePanel`) and persists it to `localStorage('mais-dashboard-panel')`.

Layout is tab-based (8 tabs: overview / memory / agents / plans / intelligence / quality / tools / github). Each tab maps to one or more panel components.

**Lazy loading (PERF-001):** all panel components except `VitalsBar` and 4 small widgets (`TierDonut`, `AgentUsageDonut`, `ChangelogWidget`, `CostWidget`) are loaded via `import()`. Chunk promises are cached in a `Map<string, Promise>` so re-selecting a tab never re-fetches. Each lazy slot follows the `{#await}` / `{:then mod}` / `{:catch}` pattern with a skeleton placeholder.

### Services consumed by this app

| Service | Usage |
|---------|-------|
| `MetricsService` | Singleton poller (`/api/system/metrics`). Subscribe with `MetricsService.subscribe(cb)` → returns unsubscribe fn. Call `MetricsService.start()` / `.stop()`. |
| `SettingsService` | `getSync('theme')` on mount; no `.set()` from dashboard (theme changes go through `ThemeService`). |
| `ThemeService` | `applyGlobalTheme(mode)` — does the 3-step IPC chain (DOM class + bus emit + SettingsService.set). |
| `MaisPathService` | `getMaisRoot()` — returns the absolute path to the MAIS project root, used to build `/api/fs/read` URLs. |
| `EventBus` | Passed as `bus` prop. Contract: `bus.on(event, cb)` returns unsubscribe fn; `bus.emit(event, payload)`. Dashboard listens to `theme:change`. |

### API surface used

All `fetch()` calls hit the WebOS Vite dev server (same origin):

```
GET /api/fs/read?path=<encoded>&optional=1 — read a file by absolute path; a missing one answers 200 + ok:false, not 404 (use optionalFileReadUrl())
GET /api/system/metrics                  — CPU/RAM metrics (3s poll)
GET /api/github/runs|issues|prs          — GitHub CI/issues/PRs
GET /api/cleancode/health|profiles       — CleanCode gate results
GET /api/plan/list|analytics|workload    — Plan files
GET /api/agent-studio/summary            — Agent eval workspaces (v1/v2)
GET /api/token/usage-trends?period=<Nd>  — Token usage trends
GET /api/csrf-token                      — CSRF token (cached after first fetch)
```

### Pure modules (no Svelte dep — testable without jsdom)

- `report-mappers.ts` — maps `HealthFinding[]` from framework-health reports to `RemediationIssue[]`. Normalises severity to `CRITICAL|HIGH|MEDIUM|LOW`. Exported: `mapHealthFindingsToRemediationIssues`.
- `studio-panel-model.ts` — view-model builder for `AgentStudioPanel`. Transforms `AgentStudioSummaryPayload` → `StudioPanelModel`. All format helpers are local pure functions.
- `benchmark-scoreboard-pagination.ts` — pagination math for `BenchmarkScoreboard`. `SCOREBOARD_PAGE_SIZE = 5`. Exported: `getTotalScoreboardPages`, `clampScoreboardPage`, `getScoreboardPageRows`.

### Design tokens

Tokens are declared on `.mais-dashboard` root in `MaisDashboard.svelte` (dark defaults) and overridden under `[data-theme="light"]`. Panels must use only `var(--db-*)` semantic tokens and `var(--mais-*)` brand tokens — no hardcoded colours.

Tier colour convention (consistent across all components and tests):
- Challenger: `#FFD700`
- Master: `#C41E3A`
- Diamond: `#B8C8D8`
- Emerald: `#50C878`

### Test strategy

Tests live in `__tests__/`. They run under `jsdom`. Svelte components are **not mounted** in any test — all component logic under test is replicated inline as plain TypeScript functions. This is intentional: it avoids `@testing-library/svelte` complexity while still asserting the correctness of utility functions and API call patterns.

`flushPromises()` (draining 10 microtask ticks) is used instead of `setTimeout` to settle `MetricsService` async chains (pattern AP-QA-005).

### Svelte version

Svelte 5 with runes (`$state`, `$derived`, `$effect`, `$props`). Do not use Svelte 4 `export let` / `$:` patterns.

---
*MAIS+ Framework v10.3.2 | Verified: 2026-03-24*
