# MAIS Dashboard — Data Status & Polling Map

> Branch: `feature/dashboard` | Last updated: 2026-03-10

---

## Data Sources: Real vs Fixture

### REAL DATA — Updated automatically

| Component | Source | Poll interval | Notes |
|-----------|--------|---------------|-------|
| VitalsBar | `GET /api/system/metrics` | 3s (MetricsService) | CPU, RAM, disk — always live |
| ChangelogWidget | `CHANGELOG.md` | 90s | Shows a fixture: the parser expects commit lines and the hand-written changelog has none |
| FileAgeWidget | `GET /api/token/file-ages` | 90s | Real file timestamps |
| GithubPanel | GitHub API | On-demand (user action) | CI, PRs, issues, DORA |
| TelegramPanel | `settings.local.json` + `bot-audit.jsonl` | On-demand | Bot daemon status |
| AgentObservatory | `agentMemory.json` | 30s + SSE | Merges real + fixture |
| CleanCodePanel | `/api/cleancode/*` | 90s | Real CCN/LOC metrics |
| MemoryExplorer | All 3 memory files | 90s | Shows real content, sparse |

### FIXTURE DATA — Active until framework is populated

| Component | Fixture condition | Switches to real when... |
|-----------|-------------------|--------------------------|
| AgentHeatmap | real entries < 5 | `agentMemory` has ≥5 non-test executions |
| AgentUsageDonut | real entries < 5 | Same |
| AgentObservatory | real entries < 5 | Same (merges gradually) |
| CascadeTree | real K-entries < 3 | `/mais-learn` run after a session |
| PlanList | API returns `[]` | `mais_plan_creator` generates a plan |
| PlanMetrics | API returns empty | Same |
| AgentWorkload | API returns `[]` | Same |

---

## Polling Coverage Map

All 31 dashboard components audited. Status:

| Component | Has fetch | Has poll | Notes |
|-----------|-----------|----------|-------|
| AgentHeatmap | yes | 90s | fixture fallback |
| AgentObservatory | yes | 30s + SSE | SSE at localhost:3333 |
| AgentUsageDonut | yes | 90s | fixture fallback |
| AgentWorkload | no | — | prop from PlanAnalytics |
| AuditStatusWidget | yes | 90s | |
| CascadeTree | yes | 90s | fixture fallback |
| ChangelogWidget | yes | 90s | |
| CleanCodePanel | yes | 90s | |
| CostWidget | yes | 90s | |
| FileAgeWidget | yes | 90s | |
| GithubPanel | yes | none | on-demand, rate-limit safe |
| IntelligenceEngine | yes | 90s | |
| MemoryExplorer | yes | 90s | |
| PlanAnalytics | yes | 90s | parent of PlanList + AgentWorkload |
| PlanList | no | — | prop from PlanAnalytics |
| PlanMetrics | no | — | prop from PlanAnalytics |
| RemediationCoPilot | yes | 90s | |
| SessionIntelligence | yes | 90s | |
| TelegramPanel | yes | none | quasi-static config |
| TimelineGantt | yes | 90s | |
| TokenTrendsWidget | yes | 90s | |
| UsageEconomics | yes | 90s | |
| VitalsBar | yes | 3s | MetricsService singleton |
| AlertThresholds | no | — | static config |
| AnalyticsExport | no | — | action-only |
| CiStatusBadge | no | — | static badge |
| DoraDashboard | no | — | receives props |
| IssueVelocity | no | — | receives props |
| ReportGenerator | no | — | action-only |
| TerminalOverlay | no | — | PTY, no poll needed |
| TierDonut | no | — | receives props |

---

## Race Condition Fix (2026-03-10)

**Problem**: `getMaisRoot()` in browser fell back to `.` when components mounted
before `main.ts` async fetch of `/api/system/mais-root` completed. This caused
`/api/fs/read?path=./.claude/Memory/...` to resolve incorrectly server-side,
returning empty data intermittently on page load.

**Fix**: `viteFilesystemPlugin.transformIndexHtml()` injects `window.WEBOS_ROOT`
synchronously into the HTML `<head>` before any JS runs:

```html
<script>window.WEBOS_ROOT="/home/eco-user/projects/M.A.I.S";</script>
```

Commit: `a0c471f` — eliminates the disappearing/reappearing data symptom.

---

## How Fixtures Transition to Real Data

Fixtures are **not permanent** — they are threshold-gated:

1. Each poll cycle re-fetches from the real API/file
2. If real data exceeds threshold, fixture is replaced silently
3. No page refresh needed — Svelte reactivity handles the update

**To populate real data**:
- AgentHeatmap / Donut / Observatory: run agents (mais_front_one, mais_back_one, etc.)
- CascadeTree: run `/mais-learn` after any significant session
- PlanList / AgentWorkload: run `/mais_plan_creator` to generate a plan

---

*MAIS+ Framework v10.3.2 | WebOS Dashboard | feature/dashboard*
