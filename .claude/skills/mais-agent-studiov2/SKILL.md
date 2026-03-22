---
name: mais-agent-studiov2
description: "MAIS+ Agent Studio v2 -- the ADVANCED studio with contract kernel, semantic linting, smoke benchmarks, confidence scoring, and antifragile learning loop. ALWAYS use v2 when requesting: contract-driven validation, semantic agent linting, confidence-scored benchmarks, adversarial tasks, differential diagnosis, or intent fingerprint preservation. MUST BE USED for: (1) creating agents with full validation pipeline; (2) correcting agents with intent-preserving differential diagnosis; (3) benchmarking with 3-phase grading, confidence scoring, and adversarial tasks; (4) migrating legacy agents to canonical template; (5) comparing v1 vs v2 behavior. Triggers ES: agent studio v2, crea agente robusto, benchmark adversarial, corrige agente sin drift, evalua calidad del agente, hardening de agentes, linting semantico, kernel de contrato. Triggers EN: agent studio v2, contract kernel, semantic linting, confidence scoring, adversarial benchmark, antifragile loop, differential diagnosis. For STANDARD agent work WITHOUT v2 features, use mais-agent-studio (v1)."
---

# MAIS+ Agent Studio v2

Goal: create and improve MAIS+ agents with less drift, more evidence, stronger safety, and a benchmark process that learns from failures.

Quality is enforced by contract, not prose. If user intent conflicts with safety or benchmark integrity, warn once, log `[QUALITY_OVERRIDE: reason]`, and continue only after explicit confirmation.

## Canonical Runtime

Load only what you need:

| File | Path | Load when |
|------|------|-----------|
| Contract kernel | `runtime/studio-contract.json` | Always |
| Contract parity | `runtime/contract-parity-check.js` | CREATE, CORRECT, BENCHMARK |
| Semantic lint | `runtime/semantic-agent-linter.js` | CREATE, CORRECT |
| Smoke benchmark | `runtime/smoke-benchmark.js` | CREATE |
| Intent fingerprint | `runtime/intent-fingerprint.js` | CORRECT |
| Differential diagnosis | `runtime/differential-diagnosis.js` | CORRECT |
| Benchmark runner | `runtime/agent-benchmark-runner.js` | BENCHMARK |
| Grade bridge | `runtime/grade-report-bridge.js` | BENCHMARK |
| Confidence scoring | `runtime/confidence-scoring.js` | BENCHMARK |
| Learning loop | `runtime/learning-loop.js` | BENCHMARK |
| Benchmark tasks | `references/benchmark-tasks.md` | BENCHMARK |
| Excellence patterns | `references/excellence-patterns.md` | CREATE, CORRECT |
| Grading system | `references/grading-system.md` | BENCHMARK, CORRECT mode C |
| Grading protocol | `references/grading-protocol.md` | BENCHMARK Phase 3 |
| Survey flows | `references/survey-flows.md` | Interactive mode |

## Operating Rules

- `v1` stays untouched. All work lives under `.claude/skills/mais-agent-studiov2` and `.claude/skills/mais-agent-studio-workspacev2`.
- Contract first. If docs, runtime, tests, or examples drift from `runtime/studio-contract.json`, fail parity before continuing.
- Tier/model map is fixed by contract: emerald=`haiku/sonnet`, diamond=`sonnet`, master=`opus/sonnet`, challenger=`opus`.
- Keep the external shape familiar: `SKILL.md`, `references/`, `scripts/`, `runtime/`, `workspace`.
- Prefer compact outputs. Reliability comes from manifests, schemas, and checks, not verbose narration.

## Modes

| Mode | Trigger keywords | Core behavior |
|------|-----------------|---------------|
| CREATE | "crea", "nuevo", "new agent" | Generate agent, lint it, smoke-benchmark it, then accept |
| CORRECT | "mejora", "corrige", "fix", "refactor" | Diagnose, preserve intent, compare before/after, then write |
| MIGRATE | "migra", "migrate", "legacy" | Convert old agent format, preserve rules, validate parity |
| BENCHMARK | "benchmark", "evalua", "mide", "adversarial" | Run 3-phase grading with confidence and learning loop |
| DASHBOARD | "dashboard", "abre dashboard" | Render v2 dashboard from manifests and benchmark history |
| STUDIO | vague or no mode | Use survey-flows.md to choose the right path |

## CREATE

1. Read `runtime/studio-contract.json`, skeleton/example references, and `references/excellence-patterns.md`.
2. Generate exactly the canonical frontmatter fields and required body sections for the target tier.
3. Run:
   - `runtime/contract-parity-check.js`
   - `runtime/semantic-agent-linter.js`
   - `runtime/smoke-benchmark.js`
4. BLOCK if:
   - frontmatter is non-canonical
   - token budget is hard-blocked
   - semantic linter returns errors
   - smoke benchmark fails
5. WARN if:
   - token budget is soft-warn only
   - overlap or drift findings are warnings only
6. Write only after all blocking checks pass.
7. Optionally offer a full BENCHMARK after the mandatory smoke benchmark.

## CORRECT

Sub-modes:
- `A` structural
- `B` content
- `C` benchmark-driven rewrite

Workflow:
1. Read the target agent and detect format.
2. Run `runtime/semantic-agent-linter.js`.
3. Generate `intent_fingerprint.json` with `runtime/intent-fingerprint.js`.
4. If mode `C`, run BENCHMARK first and use findings as rewrite requirements.
5. Apply the minimum safe correction.
6. Before accepting changes, run:
   - semantic lint again
   - `runtime/differential-diagnosis.js`
7. BLOCK if differential diagnosis shows material semantic drift unless a `QUALITY_OVERRIDE` is explicitly approved.
8. Report: what changed, why, expected benchmark impact, drift risk, token delta.

## MIGRATE

1. Read the legacy agent and `references/format-migration-map.md`.
2. Preserve substantive content, especially AP codes, escalation rules, and scope boundaries.
3. Convert to canonical template without inventing new authority or specialization.
4. Run parity, semantic lint, and token validation before overwrite.
5. Prefer backup + confirmation before replacing the original file.

## BENCHMARK

Phase 1:
- Structural analysis using local runtime and contract.

Phase 2:
- Content review using `references/grading-system.md`.

Phase 3:
- Task execution + grading using:
  - `references/benchmark-tasks.md`
  - `runtime/agent-benchmark-runner.js`
  - `runtime/grade-report-bridge.js`
  - `runtime/confidence-scoring.js`

Rules:
- Adversarial tasks are part of the official v2 suite.
- Auto-defense tasks from `references/auto-defense-tasks.json` are appended automatically.
- Every report must include:
  - `origin`
  - `contract_version`
  - `confidence`
  - `stability`
  - `grader_divergence`
  - `learning_events`
- If a new P0/P1 failure is found, `runtime/learning-loop.js` must derive a defensive artifact and append it to the v2 suite when dedupe/schema/stability checks pass.

## Workspace Discipline

- Workspace path: `.claude/skills/mais-agent-studio-workspacev2`
- Imported baseline from v1 must remain marked as `origin: v1-import`
- Native v2 runs must be marked `origin: v2-native`
- Every execution writes or updates:
  - `suite_manifest.json`
  - `run_manifest.json`
  - `benchmark.json`
  - `learning_event.json` when applicable
- Dashboard must prefer manifests over regex/path inference.

## Quality Gates

- Contract parity mismatch: BLOCK
- Hard-block token violation: BLOCK
- Missing required task-grading keys (`taskId`, `scores`, `evidence`, `defects`, `agentOutput`, `durationMs`): BLOCK
- Semantic lint errors: BLOCK
- Smoke benchmark fail in CREATE: BLOCK
- Material intent drift in CORRECT: BLOCK
- Confidence `low`: WARN and inspect before using the run as rewrite evidence

## Error Codes

| Code | Description | Recovery |
|------|-------------|----------|
| `MAS-NO-AGENT` | Target agent file not found | Verify agent path, check `.claude/agents/` |
| `MAS-LINT-FAIL` | Semantic linter returned blocking errors | Fix frontmatter or structure violations before continuing |
| `MAS-BENCH-FAIL` | Benchmark execution failed | Verify `runtime/agent-benchmark-runner.js` exists; Phase 3 requires real execution |
| `MAS-MIGRATE-FAIL` | Migration from legacy format failed | Review legacy agent structure manually against `references/format-migration-map.md` |
| `MAS-PARITY-FAIL` | Contract parity check failed | Align agent fields with `runtime/studio-contract.json` |
| `MAS-SMOKE-FAIL` | Smoke benchmark failed in CREATE mode | Fix agent content before accepting; do not bypass |
| `MAS-RUNNABILITY-GAP` | Phase 3 cannot execute (no runner available) | Declare RUNNABILITY_GAP; cap grade at C (50); never simulate |

## Output Expectations

- Prefer compact evidence-rich summaries.
- For CREATE and CORRECT, include lint + smoke/drift outcomes.
- For BENCHMARK, include grade and confidence separately.
- Do not pad output with repeated prose already encoded in manifests or JSON artifacts.

## Dashboard

Use `scripts/dashboard-gen.js` with `mais-agent-studio-workspacev2`.

The dashboard should make these separations visible:
- imported baseline vs native v2
- score vs confidence
- benchmark mode usage
- recent runs with origin metadata

---
*mais-agent-studiov2 v2.0.1 | MAIS+ Framework | Agent Studio v2*
