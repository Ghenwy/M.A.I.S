# Annex - .claude Framework Surface

## Current Posture

`.claude` is not a simple config folder. It is a mixed operational platform containing runtime code, rules, templates, agents, historical reports, inventories, research artifacts, and temporary output. That makes source-of-truth discipline mandatory.

## Static Evidence

- `validated-static` root workflows still depend on `node .claude/core/test/runner.js --all`
  - evidence: `.github/workflows/test.yml`
- `validated-static` `.claude` contains live runtime and artifact trees side by side
  - evidence: `.claude/Framework/reports`, `.claude/Framework/inventario`, `.claude/Framework/research`, `.claude/core`, `.claude/rules`, `.claude/templates`
- `validated-static` the canonical process docs claim enterprise gates that are not all wired in CI yet
  - evidence: `.claude/core/playBooks/quality-pipeline-complete.md`
- `validated-static` historical audit docs already document permissive or drift-prone behavior
  - evidence: `.claude/reports/project-audit-top20-2026-03-11.md`

## Findings

### C-P1-001 - Runtime, pedagogy, and generated artifacts are co-located

- Impact:
  - easy to mistake generated evidence for current truth
  - high probability of stale reports influencing operational decisions
- Example:
  - `.claude/Framework/reports/**` and `.claude/reports/**` coexist with live scripts under `.claude/core/**`

### C-P1-002 - Policy and playbook ambition exceeds current enforced gates

- Impact:
  - documentation can imply maturity that CI is not yet enforcing
- Example:
  - `quality-pipeline-complete.md` enumerates enterprise phases such as secrets history, SBOM, auth matrix, DAST, environment parity, and observability audit
  - current repo does not yet execute all of those as mandatory green gates

### C-P1-003 - Historical reports must be treated as advisory until regenerated

- Impact:
  - stale reports can conceal regressions or obsolete findings
- Example:
  - `.claude/reports/project-audit-top20-2026-03-11.md` discusses permissive fallbacks and runner behavior from an earlier state

## Required Governance Corrections

- introduce a stale marker policy:
  - generated reports older than the current CI baseline must be labeled non-authoritative
- separate runtime from evidence:
  - runtime code under `.claude/core/**`
  - generated evidence under a clearly ephemeral or timestamped lane
- regenerate key framework reports from CI rather than from ad-hoc local runs
- define TTL and owner for each evidence family:
  - hardening
  - policy
  - agent-eval
  - inventories
  - research

## Enterprise Requirement

Until `.claude` evidence becomes CI-regenerated and source-ranked, no report under `.claude/Framework/**` or `.claude/reports/**` should be used as sole proof for release readiness.
