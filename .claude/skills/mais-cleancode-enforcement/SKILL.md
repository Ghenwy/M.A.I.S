---
name: mais-cleancode-enforcement
description: "MANDATORY quality gate for ALL code implementations in MAIS+. Runs node-based runtime checks (invoke-cleancode-runtime.js) that Claude cannot execute without this skill — produces 0-100 quality scores, penalty breakdowns, PASS/WARN/BLOCK/ESCALATE verdicts, and JSON evidence reports. ALWAYS use — NEVER skip — for ANY code completion, implementation review, refactor validation, or pre-commit quality check. Covers: CCN analysis, function/module LOC limits, nesting depth, silent catch detection, TS any-ratio, ts-ignore count, unsafe casts, innerHTML detection, max params/statements/exports. Trigger ES: calidad de codigo, cleancode, auditoria de codigo, puntua este modulo, verificar calidad, quality gate, revision de codigo, validar implementacion, chequeo de calidad. EN: code quality, cleancode audit, quality check, score this module, validate implementation, quality gate, code review gate, pre-commit check. Do NOT trigger for: security audits (mais-security-tools), production readiness (mais-prod-ready), Tailwind CSS checks (mais-tailwind-complete)."
---

# MAIS+ CleanCode Enforcement v1.0

> Practical CleanCode runtime for the current MAIS+ repository.
> Use this skill to resolve profiles, run the local helper, interpret evidence, and avoid false PASS results.

## Purpose

This skill operationalizes the current `cleanCode` system for day-to-day work. It is strongest on JS/TS-family code today. It does not pretend that every YAML rule is already enforced by runtime; unsupported checks must be surfaced as coverage gaps, not hidden.

## IA-First Contract

| Aspect | Value |
|--------|-------|
| Inputs | `mode`, `target` or `files`, optional `profile`, optional `agent` |
| Outputs | 0-100 quality score with grade (A/B/C/D) + penalty breakdown, PASS / WARN / BLOCK / ESCALATE verdict, JSON report file |
| Quality Gates | profile resolved, scope explicit, evidence captured, unsupported checks declared |
| Error Codes | `CCE-NO-FILES`, `CCE-PROFILE-UNKNOWN`, `CCE-UNSUPPORTED-FAMILY`, `CCE-BLOCKED`, `CCE-ESCALATE` |

## Use This Skill When

- Any implementation, fix, bug fix, feature, refactor, or code development task — before marking done.
- A diff must be audited before closing work.
- A refactor must reduce CCN, function size, module size, nesting, `any`, or `@ts-ignore`.
- An agent needs an honest verdict from `.claude/core/cleanCode/*.yaml`.
- A reviewer must decide whether a change is safe to approve.
- Explicitly requested: "cleancode audit", "quality check", "cuanto vale este codigo", "puntua este modulo".

## Quality Score (0-100)

The helper emits a numeric score alongside the verdict. Score is derived from violation penalties:

| Severity | Penalty each | Example |
|----------|-------------|---------|
| critical | -30 | 1 critical = score 70 |
| high | -12 | 1 high = score 88 |
| medium | -4 | 3 medium = score 88 |
| low | -1 | 5 low = score 95 |
| coverage gap | -2 (max -10) | 3 gaps = score 94 |

Grade thresholds:

| Score | Grade | Verdict tendency |
|-------|-------|-----------------|
| 90-100 | A | PASS |
| 70-89 | B | WARN |
| 50-69 | C | BLOCK candidate |
| 0-49 | D | BLOCK + escalate |

The score is absolute (code quality). The verdict is contextual (depends on `mode` and severity rules). A score of 82 [B] can still produce `BLOCK` in `approval` mode if a high-severity finding is present. Both pieces of information are useful and independent.

## Quick Start

```bash
# Diff-style check on selected files
node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js \
  --mode diff \
  --files src/foo.ts,src/bar.ts \
  --agent manual

# Directory audit
node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js \
  --mode full \
  --target webos/src/server \
  --agent mais_tech_one

# Explicit profile override
node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js \
  --mode approval \
  --profile typescript \
  --files agent-lab/src/lib/example.ts
```

## Workflow

### 1. Scope First

- Default to changed files.
- Use full-directory scans only for audits, refactors, or review requests that span a module.
- If the task needs cross-file architecture changes, stop treating it as a simple CleanCode fix and escalate.

### 2. Resolve Profiles

- Run the helper first. It resolves aliases from `.claude/core/cleanCode/index.yaml`.
- Explicit `--profile` wins.
- Otherwise detect from file extensions, then augment context with framework/package hints.
- Language profile drives enforcement. Framework profiles are contextual unless the runtime explicitly supports them.

### 3. Run the Helper

Primary command:

```bash
node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js \
  --mode <preflight|diff|full|approval> \
  --target <dir> | --files <csv> \
  --agent <name> \
  --output text
```

Read the report path printed by the helper. The JSON report is the source of truth for verdict, metrics, and coverage gaps.

### 4. Decide

- `PASS`: no violations and no meaningful enforcement gaps for the current decision.
- `WARN`: only medium/low findings, or non-blocking coverage gaps.
- `BLOCK`: critical/high findings in the scope being approved or completed.
- `ESCALATE`: unsupported language family, missing mandatory evaluator coverage, or refactor exceeds safe scope.

Decision rules per mode are summarized in [references/modes.md](references/modes.md).

### 5. Act Safely

- For small fixes, keep behavior identical.
- For `typescript` work, focus first on `any`, `@ts-ignore`, unsafe casts, and oversized functions/modules.
- If the report includes high-severity coverage gaps, do not declare full compliance. Escalate or convert to a remediation plan.

### 6. Record Evidence

At minimum preserve:

- command run
- scope (`target` or `files`)
- resolved profiles
- verdict
- top violations
- report path

## References

- [references/modes.md](references/modes.md)
  Use when choosing `preflight`, `diff`, `full`, or `approval`.
- [references/profile-coverage.md](references/profile-coverage.md)
  Use to understand what this skill enforces today vs what remains declared-only in YAML.
- [references/escalation-and-waivers.md](references/escalation-and-waivers.md)
  Use when the result is too large, too risky, or not fully evaluable.

## Limits Right Now

- Best coverage today: `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, `.cjs`, `.mts`, `.cts`.
- Detections run on comment/string-stripped content (block comments, template literals, regex literals excluded from analysis) to minimize false positives.
- Enforced gates: module LOC, function LOC, CCN, nesting depth, silent catches, TS any ratio, ts-ignore count, unsafe casts, innerHTML, max params per function, max statements per function, max exports per module.
- Per-file error resilience: unreadable files produce CCE-READ-ERROR finding instead of crashing the run.
- Framework profiles like `react`, `nextjs`, `nodejs`, and `express` are useful context, but this skill does not yet implement full parity with every rule they declare.
- Non-JS/TS families should not be marked compliant by this skill alone.

## Example Result

```text
Score: 42/100 [D] | Verdict: BLOCK
Penalties: critical 1x30=-30, high 2x12=-24, medium 1x4=-4
Primary profile: typescript
Context profiles: react, nodejs
Files: 3
Findings: critical=1, high=2, medium=1, low=0
Coverage gaps: 2
JSON report: .claude/Framework/reports/cleancode/2026-03-13T18-00-00-000Z__manual__diff.json
```

Fix the critical/high findings first; the score will recover to ~90+ [A] once they are resolved. Coverage gaps are real limitations — do not claim full compliance until a supported evaluator covers them.
