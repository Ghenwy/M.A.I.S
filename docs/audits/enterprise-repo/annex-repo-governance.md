# Annex - Repo, CI, and Governance

## Topology Snapshot

- Root `package.json` does not define npm workspaces.
- `webos` and `agent-lab` are independent Node projects with their own lockfiles.
- Root scripts remain minimal and asymmetric.

## Findings

### G-P1-001 - No unified workspace topology

- Status: open
- Validation: `validated-static`
- Evidence:
  - `package.json`
  - `webos/package.json`
  - `agent-lab/package.json`
- Impact:
  - duplicate installs in CI
  - duplicated dependency management
  - higher version skew risk across toolchain and infra packages

### G-P1-002 - CI truthfulness was incomplete

- Status: partially mitigated in this iteration
- Validation: `validated-static`
- Evidence:
  - `.github/workflows/test.yml`
  - `.github/workflows/test-strategy.yml`
  - `webos/playwright.config.ts`
- Change:
  - `webos check` is now an explicit workflow gate
  - `agent-lab check` and `agent-lab test` are now explicit workflow gates
  - WebOS Playwright retries are `0`
- Residual:
  - `webos lint` is not yet an enforceable required gate because the repo is not close to passing
  - `agent-lab e2e` still needs stabilization before it can join the hard gate set

### G-P0-001 - Security workflow must now surface per-project dependency truth

- Status: intentionally surfaced
- Validation: `validated-live`
- Evidence:
  - `.github/workflows/test.yml`
  - `webos npm audit --audit-level=high --json`
  - `agent-lab npm audit --audit-level=high --json`
- Change:
  - security workflow now audits root, `webos`, and `agent-lab`
- Consequence:
  - pipeline will remain red until `agent-lab` clears `undici` and `devalue`

### G-P1-003 - Enterprise operational evidence is still incomplete

- Status: open
- Validation: `validated-static`
- Missing mandatory enterprise lanes:
  - secrets history scan
  - SBOM generation
  - auth matrix automation
  - DAST
  - environment parity diff
  - observability/runbook coverage gate

## Required Governance Moves

- adopt npm workspaces or an equivalent monorepo execution layer
- normalize project scripts:
  - `check`
  - `lint`
  - `test`
  - `test:e2e`
  - `audit`
- add a dedicated baseline workflow for evidence generation if enterprise gates remain too expensive for every push
- enforce artifact TTL and naming conventions for generated reports
