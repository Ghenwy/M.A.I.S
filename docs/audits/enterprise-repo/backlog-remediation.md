# Remediation Backlog

## Delivery Method

Apply the same method to every item:

- Architecture: Hexagonal by domain
- Outside-in: ATDD first for user-visible or contract-visible behavior
- Inside-out: Red-Green-Refactor for implementation
- Brownfield rule:
  - start with characterization tests
  - define acceptance criteria
  - extract/use case port
  - implement adapter changes
  - refactor only after green
- Greenfield rule:
  - start from acceptance spec
  - define domain contract and port
  - implement minimal adapter
  - close with contract + observability hooks

## Prioritized Items

| ID | Priority | Domain | Item | Owner | Wave |
|---|---|---|---|---|---|
| BL-001 | P0 | agent-lab | Upgrade dependency chain to clear `undici` and `devalue` | Security + Platform | 1 |
| BL-002 | P0 | agent-lab | Stabilize Playwright after `/api/v2` migration and terminal policy change | QA + Frontend | 1 |
| BL-003 | P0 | webos | Complete auth model for remote/multiuser production boundary beyond trusted-local fallback | Backend + Security | 1 |
| BL-004 | P1 | webos | Burn down lint baseline from `390/344` to gateable zero-fail policy | Tech Excellence | 2 |
| BL-005 | P1 | webos | Implement explicit `mais-audit` scope descriptor for "Full Project" | MAIS Audit domain | 2 |
| BL-006 | P1 | webos | Move privileged control plane from Vite plugins to dedicated backend service | Platform | 3 |
| BL-007 | P1 | .claude | Split runtime code from generated evidence and stale docs | Ops Docs | 2 |
| BL-008 | P1 | repo | Adopt workspaces or equivalent monorepo orchestration | Platform | 3 |
| BL-009 | P1 | repo | Add secrets history scan and SBOM to enforced CI | Security + Ops | 2 |
| BL-010 | P1 | repo | Add auth-matrix, DAST, and environment parity automation | Security + QA + Ops | 3 |
| BL-011 | P2 | webos | Reduce remaining Svelte warnings and close a11y debt in `mais-audit` | Frontend | 4 |
| BL-012 | P2 | repo | Formalize release sign-off checklist and rollback drill cadence | Ops | 4 |

## ATDD Acceptance Headlines

### BL-001

- Given `agent-lab` dependencies are installed
- When `npm audit --audit-level=high --json` runs
- Then high and moderate vulnerabilities are both zero

### BL-002

- Given the app boots with `/api/v2`
- When the Playwright suite runs with retries `0`
- Then all critical flows pass without ordering or visibility flake

### BL-003

- Given a non-trusted remote request targets a privileged WebOS endpoint
- When the request has no valid production auth
- Then it receives `401` or `403`

### BL-004

- Given `webos` lint is executed
- When the enterprise gate runs
- Then parser noise is zero and policy violations are reduced to zero

### BL-005

- Given a "Full Project" audit run
- When scope resolution occurs
- Then the run explicitly includes `webos`, `agent-lab`, `.claude`, commands, paths, and evidence sources

## Suggested Work Sequence

1. Close supply-chain and E2E blockers in `agent-lab`
2. Freeze and implement the production WebOS auth/control-plane ADRs
3. Convert `webos` lint from baseline to enforced gate
4. Separate `.claude` runtime and report authority
5. Add SBOM, secrets history, and release-governance automation
