# Annex - WebOS

## Current Posture

`webos` is now locally hardened enough to stop the most obvious fail-open problems, but it is still a transitional control plane, not the final enterprise backend.

## Findings

### W-P0-001 - Privileged routes were fail-open in local/dev

- Status: mitigated in this iteration
- Validation: `validated-static` + `validated-live`
- Evidence:
  - `webos/src/server/vite-fs-plugin.ts`
  - `webos/src/server/capabilities/_shared/trust.ts`
  - `webos/src/server/capabilities/_shared/context.ts`
- Change:
  - public routes remain limited to `/api/csrf-token`, `/api/system/health`, `/api/system/metrics`
  - all other `webos` API routes now require JWT when configured, or a trusted-loopback request when JWT is absent in local/dev
- Residual:
  - this is a local trust boundary, not a substitute for production identity, session management, or RBAC

### W-P0-002 - GitHub POST endpoints used a private CSRF implementation

- Status: mitigated in this iteration
- Validation: `validated-static`
- Evidence:
  - `webos/src/server/vite-github-plugin.ts`
  - `webos/src/server/capabilities/_shared/http.ts`
  - `webos/src/apps/mais-dashboard/api/githubApi.ts`
- Change:
  - GitHub POST handlers now validate against the same shared CSRF token store used by the main WebOS control plane
  - dashboard mutating calls now use `fetchWithCsrf`

### W-P0-003 - Generic shell exec contract drift and `bash` escape hatch

- Status: mitigated in this iteration
- Validation: `validated-live`
- Evidence:
  - `webos/src/server/capabilities/shell-exec/schema.ts`
  - `webos/src/server/capabilities/shell-exec/policy.ts`
  - `webos/src/server/capabilities/shell-exec/service.ts`
  - `webos/src/server/capabilities/shell-stream/service.ts`
  - `webos/src/server/capabilities/system-info/router.ts`
  - `webos/src/shell/Boot.ts`
  - `webos/src/apps/mais-dashboard/components/TelegramPanel.svelte`
- Change:
  - canonical request is now `{ cmd, args: string[], cwd, sessionId? }`
  - legacy NUL-delimited string args are accepted only as compatibility shim
  - `bash` was removed from the general allowlist
  - fixed-purpose Telegram daemon boot now uses `/api/system/telegram-daemon/start`

### W-P1-001 - `OSEvents` registry was incomplete

- Status: mitigated in this iteration
- Validation: `validated-live`
- Evidence:
  - `webos/src/ipc/types.ts`
  - `webos/src/apps/mais-audit/components/RemediationPanel.svelte`
- Change:
  - remediation events now exist in the central event registry
  - `webos check` no longer fails on undeclared emitted events

### W-P1-002 - `mais-audit` Svelte contract errors

- Status: mitigated in this iteration
- Validation: `validated-live`
- Evidence:
  - `webos/src/apps/mais-audit/MaisAudit.svelte`
  - command: `npm run check`
- Result:
  - `0 errors / 82 warnings`

### W-P1-003 - WebOS lint is not yet gateable

- Status: open
- Validation: `validated-live`
- Evidence:
  - `webos/eslint.config.js`
  - command: `npx eslint src -f json -o eslint-report.json`
- Current baseline:
  - files with issues: `117`
  - errors: `390`
  - warnings: `344`
- Notes:
  - the Svelte parser path was corrected, so the baseline now reflects mostly real debt instead of parser noise
  - this remains a Wave 2 blocker

### W-P1-004 - Scope model drift in `mais-audit`

- Status: open
- Validation: `validated-static`
- Evidence:
  - `webos/src/apps/mais-audit/domain/audit-model.ts`
  - `webos/src/apps/mais-audit/components/ScheduleConfig.svelte`
- Problem:
  - the final plan requires a concrete scope descriptor for "Full Project"
  - the current app still relies on narrower defaults and legacy assumptions
- Required correction:
  - introduce a first-class scope descriptor listing packages, paths, commands, and evidence sources per scope

### W-P1-005 - Vite is still acting as privileged backend adapter

- Status: open
- Validation: `validated-static`
- Evidence:
  - `webos/src/server/vite-fs-plugin.ts`
  - `webos/src/server/vite-github-plugin.ts`
- Problem:
  - auth, CSRF, filesystem, shell, GitHub, and system routes all remain embedded in Vite plugin composition roots
- Target:
  - dedicated backend service as the enterprise control plane
  - Vite becomes local/dev adapter only

## Privileged Endpoint Inventory

### Public

- `GET /api/csrf-token`
- `GET /api/system/health`
- `GET /api/system/metrics`

### Trusted-Local or JWT-Protected

- `/api/fs/*`
- `/api/shell/exec`
- `/api/shell/stream`
- `/api/system/info`
- `/api/system/mais-root`
- `/api/system/telegram-daemon/start`
- `/api/session/intelligence`
- `/api/plan/*`
- `/api/agent-studio/summary`
- `/api/users`
- `/api/zai/*`
- `/api/github/*`

## Acceptance State

- `validated-live` `npm run check` -> pass
- `validated-live` shell policy/stream tests -> pass
- `validated-live` `StorageAdapter` regression -> pass
- `validated-live` `npm audit --audit-level=high --json` -> pass
- `validated-live` `lint` -> fail

## Required Next Wave

- Wave 2:
  - reduce lint baseline to an enforceable threshold
  - finish scope descriptor redesign
  - close remaining a11y warnings in `mais-audit`
- Wave 3:
  - split privileged control plane from Vite
  - introduce production auth service and capability model
