# MAIS Audit - Autonomous LLM-Driven Audit System

## Overview

MaisAudit is a unified audit dashboard integrating token health, CleanCode compliance, quality metrics, gap detection, and scheduled audits. It runs within WebOS as a desktop application.

## Architecture

**Hexagonal (Ports + Adapters)**:
- `domain/types.ts` - Domain model types
- `domain/ports.ts` - Port interfaces (TokenPort, CleanCodePort, LLMPort, etc.)
- `domain/AuditOrchestrator.ts` - Core orchestrator
- `adapters/*Adapter.ts` - External dependency adapters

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

## LLM Integration

Deep Analysis uses the MaiStack pattern:
- `POST /api/shell/stream` with `claude -p` via SSE
- Prompt built from findings + scope
- Parses JSON response for gaps/drifts/recommendations

## Test Strategy

- Unit tests: `__tests__/acceptance/audit-workflow.test.ts`
- ATDD pattern: tests written before implementation
- 13 tests passing (orchestrator logic + error handling)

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
