# Annex - Agent Lab

## Current Posture

`agent-lab` is now substantially better aligned with the enterprise plan, but it is not yet releasable because dependency audit and E2E stabilization remain open.

## Findings

### A-P0-001 - `/ws/terminal` was open by default

- Status: mitigated in this iteration
- Validation: `validated-static`
- Evidence:
  - `agent-lab/server/capabilities/_shared/context.js`
  - `agent-lab/server/capabilities/_shared/policy.js`
  - `agent-lab/server/capabilities/terminal-gateway/gateway.js`
- Change:
  - terminal upgrades now pass through trusted-local verification
  - non-loopback requests are rejected at handshake time

### A-P0-002 - Mutating endpoints lacked a real policy verdict

- Status: mitigated in this iteration
- Validation: `validated-static`
- Evidence:
  - `agent-lab/server/capabilities/_shared/context.js`
  - `agent-lab/server/capabilities/_shared/policy.js`
  - `agent-lab/server/capabilities/eval-api/router.js`
  - `agent-lab/server/capabilities/rsi-api/router.js`
  - `agent-lab/server/capabilities/pipeline-api/router.js`
  - `agent-lab/server/capabilities/benchmark-api/router.js`
- Change:
  - `policy_verdict` is no longer hardcoded to `allow`
  - privileged POSTs now enforce trusted-local policy

### A-P0-003 - Pipeline benchmark execution used shell interpolation

- Status: mitigated in this iteration
- Validation: `validated-static`
- Evidence:
  - `agent-lab/server/capabilities/pipeline-api/service.js`
- Change:
  - benchmark execution moved away from interpolated shell command strings
  - spawn/arg-based execution is now used instead

### A-P0-004 - Client/contract drift between `/api` and `/api/v2`

- Status: mitigated in this iteration
- Validation: `validated-live`
- Evidence:
  - `agent-lab/src/App.svelte`
  - `agent-lab/src/services/EvalBridge.ts`
  - `agent-lab/src/services/RsiClient.ts`
  - `agent-lab/src/services/TrendsClient.ts`
  - `agent-lab/src/services/PipelineHistoryClient.ts`
  - `agent-lab/e2e/helpers/api-mocks.ts`
- Change:
  - client and tests now use `/api/v2`
  - old `/api` surface remains deprecated rather than authoritative

### A-P1-001 - SSE typing was too weak

- Status: mitigated in this iteration
- Validation: `validated-live`
- Evidence:
  - `agent-lab/src/types/eval.ts`
  - `agent-lab/test/components/types.test.ts`
- Change:
  - `iter:*`, `pipeline:*`, `task:*`, and `connected` events are explicit

### A-P1-002 - `check` gate was too weak

- Status: mitigated in this iteration
- Validation: `validated-live`
- Evidence:
  - `agent-lab/package.json`
  - command: `npm run check`
- Change:
  - `check` now runs `tsc --noEmit` and `svelte-check`
- Result:
  - `0 errors / 0 warnings`

### A-P0-005 - Supply-chain vulnerability remains open

- Status: open
- Validation: `validated-live`
- Evidence:
  - command: `npm audit --audit-level=high --json`
- Current blockers:
  - `undici` high
  - `devalue` moderate
- Fix availability:
  - audit reports `fixAvailable: true`
- Required action:
  - upgrade the affected transitive chain and re-run full unit + E2E

### A-P0-006 - E2E suite is not yet reconciled with the hardened app

- Status: open
- Validation: `validated-live` via delegated execution
- Evidence:
  - smoke results from this audit iteration
  - affected files under `agent-lab/e2e/**`
- Current drift:
  - row count expectations
  - first-row ordering assumptions
  - duplicated terminal banner in DOM assertions
  - visibility/click assumptions that no longer match the post-hardening UI state

## Endpoint Inventory

### Trusted-Local Mutations

- `POST /api/v2/eval/run`
- `POST /api/v2/rsi/run`
- `POST /api/v2/benchmark/real`
- `POST /api/v2/pipeline/run`
- `POST /api/v2/oauth/authorize`
- `POST /api/v2/oauth/token`
- `POST /api/v2/oauth/revoke`

### Read/Stream Surfaces

- `GET /api/v2/events`
- `GET /api/v2/pipeline/history`
- `GET /api/v2/rsi/diagnosis`
- `GET /api/v2/benchmark/real`
- `GET /api/v2/trends`
- `WS /ws/terminal`

## Acceptance State

- `validated-live` `npm run check` -> pass
- `validated-live` `npm test` -> pass (`18 files / 256 tests`)
- `validated-live` `npm audit --audit-level=high --json` -> fail
- `validated-live` E2E smoke -> residual failures

## Required Next Wave

- Wave 1:
  - clear `undici` and `devalue` from audit
  - finish Playwright stabilization
- Wave 2:
  - decide whether trusted-local remains sufficient for the product boundary or whether full user/service auth is required
- Wave 3:
  - retire deprecated `/api` compatibility surface once consumers are confirmed migrated
