---
name: mais-cleancode-enforcement
description: "CleanCode enforcement and behavior-preserving refactor gate for MAIS+ projects. Use when: clean code audits, cleancode rules, code quality gates, CCN/complexity reduction, long functions, large modules, nesting depth, TypeScript any or ts-ignore cleanup, diff approval, or applying .claude/core/cleanCode/*.yaml to code. Capabilities include: profile resolution, JS/TS runtime checks, coverage-gap reporting, PASS/WARN/BLOCK/ESCALATE verdicts, and report generation."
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
| Outputs | PASS / WARN / BLOCK / ESCALATE verdict, JSON report file, concise summary |
| Quality Gates | profile resolved, scope explicit, evidence captured, unsupported checks declared |
| Error Codes | `CCE-NO-FILES`, `CCE-PROFILE-UNKNOWN`, `CCE-UNSUPPORTED-FAMILY`, `CCE-BLOCKED`, `CCE-ESCALATE` |

## Use This Skill When

- The user asks for clean code / cleancode enforcement.
- A diff must be audited before closing work.
- A refactor must reduce CCN, function size, module size, nesting, `any`, or `@ts-ignore`.
- An agent needs an honest verdict from `.claude/core/cleanCode/*.yaml`.
- A reviewer must decide whether a change is safe to approve.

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
Verdict: BLOCK
Primary profile: typescript
Context profiles: react, nodejs
Files: 3
Violations: 4 high, 1 medium
Coverage gaps: TS floating promises, strict tsconfig parity
Report: .claude/Framework/reports/cleancode/2026-03-13T18-00-00-000Z__manual__diff.json
```

If the report looks like this, fix the explicit violations first and treat the listed coverage gaps as real limitations, not noise.
