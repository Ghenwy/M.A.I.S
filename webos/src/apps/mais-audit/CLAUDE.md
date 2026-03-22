# MAIS Audit - Autonomous LLM-Driven Audit System

## Overview

MaisAudit is a unified audit dashboard integrating token health, CleanCode compliance, quality metrics, gap detection, and scheduled audits. It runs within WebOS as a desktop application.

## Architecture

**Hexagonal (Ports + Adapters)**:
- `domain/types.ts` - Domain model types + Zod schemas (GapAnalysisSchema, RecommendationSchema)
- `domain/ports.ts` - Port interfaces: TokenPort, CleanCodePort, LLMPort, SchedulerPort, StoragePort, QualityPort, SecurityPort (7 total)
- `domain/AuditOrchestrator.ts` - Core orchestrator (7-port constructor, loadLastReport on mount)
- `adapters/*Adapter.ts` - External dependency adapters (8 total)

**Components**:
- `MaisAudit.svelte` - Root component with 7 tabs
- `components/OverviewPanel.svelte` - Unified health dashboard
- `components/TokenPanel.svelte` - Token audit panel
- `components/CleanCodePanel.svelte` - CleanCode compliance
- `components/QualityPanel.svelte` - Quality metrics
- `components/GapsPanel.svelte` - LLM gap detection results
- `components/RemediationPanel.svelte` - Actionable fixes
- `components/ScheduleConfig.svelte` - Scheduler configuration

## Tabs

| Tab | Content | Source |
|-----|---------|--------|
| Overview | Unified health score | Aggregated |
| Tokens | Token health metrics | `/api/token/*` |
| CleanCode | Compliance score | `/api/cleancode/*` |
| Quality | Coverage, flaky tests | Findings + skill |
| Gaps | LLM-detected gaps | LLM analysis |
| Remediation | Prioritized fixes | LLM analysis |
| Schedule | Auto-audit config | Scheduler |

## API Endpoints Used

```
GET /api/token/audit-status     - Scheduler status
GET /api/token/file-ages        - File age distribution
GET /api/token/usage-trends     - Token usage trends
POST /api/token/snapshot        - Create snapshot
GET /api/cleancode/health       - CleanCode health score
GET /api/cleancode/violations   - Violations list
GET /api/cleancode/profiles     - Profiles list
POST /api/audit/run             - Start unified audit
GET /api/audit/run/:runId       - Run status/progress
GET /api/audit/report/:runId    - Full report
WS /api/audit/progress          - Real-time progress
GET /api/audit/scheduler/status - Scheduler status
PATCH /api/audit/scheduler/config - Configure scheduler
```

## Adapters

| Adapter | Port | Data Source |
|---------|------|-------------|
| TokenAdapter | TokenPort | /api/token/* REST |
| CleanCodeAdapter | CleanCodePort | /api/cleancode/* REST |
| LLMAdapter | LLMPort | /api/shell/stream SSE (claude -p) |
| SchedulerAdapter | SchedulerPort | /api/audit/scheduler/* REST |
| StorageAdapter | StoragePort | /api/fs/read|write VFS |
| QualityAdapter | QualityPort | /api/shell/exec (npx vitest --reporter=json, find) |
| SecurityAdapter | SecurityPort | /api/shell/exec (grep OWASP, grep secrets, npm audit) |

## LLM Integration

Deep Analysis uses the MaiStack pattern:
- `POST /api/shell/stream` with `claude -p --output-format stream-json --print` via SSE
- Buffered SSE parsing: `sseBuffer` state accumulates across chunk boundaries, splits on `\n\n`
- Zod schema validation (`GapAnalysisSchema.safeParse`) on JSON response
- Prompt built from findings + scope; all paths sanitized via `SAFE_PATH` regex before use
- `fetchWithCsrf` mandatory for all outbound calls (no raw `fetch`)

## Test Strategy

- Unit tests: `__tests__/unit/QualityAdapter.test.ts`, `SecurityAdapter.test.ts`, `LLMAdapter.test.ts`
- Acceptance/ATDD: `__tests__/acceptance/audit-workflow.test.ts`
- Coverage sources: QualityAdapter (real vitest JSON output), SecurityAdapter (grep + npm audit)
- 20+ tests covering orchestrator logic, all adapter edge cases, SSE buffering, Zod validation

## Development

```bash
# Run WebOS dev server
npm run dev

# Run tests
npx vitest run src/apps/mais-audit/__tests__

# Type check
npx tsc --noEmit
```

## Registration

See `shell/Dock.ts` and `shell/Boot.ts` for 4-touchpoint registration.
