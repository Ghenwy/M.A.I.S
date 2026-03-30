# Contract Matrix

Date: 2026-03-30

## Cross-Module Contracts

| Contract | Producer | Consumer | Expected Shape / Behavior | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| RAG registry entry | [registry.js](/home/eco-user/projects/M.A.I.S/maisrag/.claude/skills/mais-rag-gen/scripts/registry.js) | [rag-adapter.js](/home/eco-user/projects/M.A.I.S/.claude/core/software/MaisMcp/src/adapters/rag/rag-adapter.js) | `{ name, path, index, registered_at, active }` | PASS | Sprint 01 tests + final smoke |
| RAG generation metadata | [generation-service.ts](/home/eco-user/projects/M.A.I.S/maisrag/src/services/generation-service.ts) | MCP RAG consumers and YAML readers | preserves `source_path`, child refs, `last_verified` | PASS | Sprint 01 acceptance/integration + final smoke |
| Health issue typing | [HealthCheckPort.ts](/home/eco-user/projects/M.A.I.S/maisrag/src/ports/inbound/HealthCheckPort.ts) | [health-service.ts](/home/eco-user/projects/M.A.I.S/maisrag/src/services/health-service.ts) and health skill contract | supports `INVALID_YAML`, `ORPHAN`, `LINE_DRIFT`, `STALE`; structural invalid returns blocking status | PASS | Sprint 01 acceptance + final smoke |
| Real healing semantics | [health-service.ts](/home/eco-user/projects/M.A.I.S/maisrag/src/services/health-service.ts) | health CLI/skill operator | only count healed after on-disk rewrite and revalidation | PASS | Sprint 01 health tests + final smoke |
| MCP request schema traversal | [validator.js](/home/eco-user/projects/M.A.I.S/.claude/core/software/MaisMcp/src/shared/validator.js) | tool request/response handling | validates nested object schemas and `array.items` | PASS | Sprint 02 unit tests + final smoke |
| MCP deny-read scope | [middleware.js](/home/eco-user/projects/M.A.I.S/.claude/core/software/MaisMcp/src/server/middleware.js) | all MCP tools | only path-like fields are deny-read checked; free text is not blocked | PASS | Sprint 02 unit tests + final smoke |
| Permission mode normalization | [PermissionMode.ts](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/domain/permissions/PermissionMode.ts) | [useMaiStackState.ts](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/domain/state/useMaiStackState.ts) and `MaiStack` UI | unknown/legacy modes normalize to safe `default`; `plan` does not degrade to bypass | PASS | Sprint 02 tests + Sprint 05 smoke |
| Provider-save transactionality | [ProviderSettings.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/ProviderSettings.svelte) | [patchZaiCliSettings()](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/domain/state/useMaiStackState.ts) | failed patch/restore prevents silent UI success | PASS | Sprint 02 tests + base smoke |
| Official E2E discovery | [playwright.config.ts](/home/eco-user/projects/M.A.I.S/webos/playwright.config.ts) | [webos/e2e](/home/eco-user/projects/M.A.I.S/webos/e2e) | `maistack` smoke specs live under the official runner tree | PASS | Sprint 03 + Sprint 05 smoke |

## Internal `maistack` Runtime Contracts

| Contract | Producer | Consumer | Status |
| --- | --- | --- | --- |
| Chat event side-effect reduction | [MaiStackEventState.ts](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/domain/chat/MaiStackEventState.ts) | [MaiStack.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/MaiStack.svelte) | PASS |
| Tab runtime transition helpers | [MaiStackTabRuntime.ts](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/domain/tabs/MaiStackTabRuntime.ts) | [MaiStack.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/MaiStack.svelte) | PASS |
| Workspace shell extraction | [MaiStackWorkspace.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/components/MaiStackWorkspace.svelte) | [MaiStack.svelte](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/MaiStack.svelte) | PASS |

## Open Cleanup Follow-Ups

- Candidate unreferenced `maistack` files still need deletion triage.
- Versioned session artifacts under [`sessions/`](/home/eco-user/projects/M.A.I.S/webos/src/apps/maistack/sessions) still need policy resolution.
