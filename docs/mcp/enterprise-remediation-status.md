# Enterprise Remediation Status

Date: 2026-03-30

## Scope

- `maisrag`
- `.claude/core/software/MaisMcp`
- `webos/src/apps/maistack`

## Sprint Status

- Sprint 1: completed
- Sprint 2: completed
- Sprint 3: substantially completed
- Sprint 4: in progress, with sweep + first maintainability wave landed
- Sprint 5: completed with final smoke PASS and release verdict WARN

## Completed In This Pass

- `maisrag`
  - Registry contract aligned to `{ name, path, index, registered_at, active }`
  - Generation pipeline now preserves `source_path`, `see_also`, and `last_verified`
  - Health pipeline now detects `INVALID_YAML`, implements real `STALE`, and only counts healed entries after on-disk rewrite + revalidation
  - Local ESLint config added and lint now runs
- `MaisMcp`
  - Request/response validator now traverses `array.items` and nested object schemas
  - Deny-read now inspects only path-like fields instead of free-text payload values
  - `lint` and `build` scripts added for baseline MAIS compliance
- `maistack`
  - Permission mode defaults hardened to safe `default/ask`
  - Unknown or legacy permission modes normalize to `default`
  - Plan mode no longer degrades to bypass CLI flags
  - Z.AI CLI patching is transactional and surfaces save errors to the user
  - Dedicated MaiStack Playwright spec moved into `webos/e2e/` and is now runner-discoverable
  - Quality sweep script now inventories oversized files, candidate dead code, runner discovery, and versioned session artifacts
  - Shared `openMaiStack` helper is now reused across the touched Playwright suites
  - `MaiStack.svelte` event state, tab runtime, and workspace shell have been split into smaller modules/components
- Supply chain
  - `npm audit` cleared to `0 vulnerabilities` in both `maisrag` and `webos`

## Remaining Backlog

- Sprint 4
  - continue splitting `MaiStack.svelte` from `796` LOC toward the `<=650` target
  - triage `11` candidate unreferenced files from the quality sweep
  - clean or relocate `101` versioned session artifacts under `webos/src/apps/maistack/sessions`
  - split oversized test files to bring the top suites under maintainability targets
- Sprint 5
  - final evidence index consolidation
  - release-readiness report
  - final one-command smoke orchestration
  - residual-risk acceptance documented

## Final Closeout

- Final smoke command: `npm run smoke:enterprise`
- Final smoke result: PASS
- Final release verdict: WARN
- Release docs:
  - [release-readiness.md](/home/eco-user/projects/M.A.I.S/docs/mcp/release-readiness.md)
  - [contract-matrix.md](/home/eco-user/projects/M.A.I.S/docs/mcp/contract-matrix.md)
  - [dead-code-cleanup.md](/home/eco-user/projects/M.A.I.S/docs/mcp/dead-code-cleanup.md)
  - [evidence-index.md](/home/eco-user/projects/M.A.I.S/docs/mcp/evidence-index.md)

## Evidence

- Sprint 1: [summary.md](/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/enterprise-remediation/sprint-01/summary.md)
- Sprint 2: [summary.md](/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/enterprise-remediation/sprint-02/summary.md)
- Sprint 3: [summary.md](/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/enterprise-remediation/sprint-03/summary.md)
- Sprint 4: [summary.md](/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/enterprise-remediation/sprint-04/summary.md)
- Sprint 5: [summary.md](/home/eco-user/projects/M.A.I.S/.claude/Framework/temp/enterprise-remediation/sprint-05/summary.md)
