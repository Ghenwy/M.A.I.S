# Agent Eval Autopilot -- Playbook
**Verified**: 2026-12-11 | **Owner**: mais_tech_excell

## Trigger Conditions
- After any change to an agent file
- Before release (via framework-health.js --check agent-eval)
- On demand for quality assessment

## Quick Run
```
node .claude/core/scripts/hardening/agent-eval-autopilot.js --output text
node .claude/core/test/runner.js --group=agent-eval --verbose
```

## 4 Iterations
ITER-1 Frontmatter: required and supported fields, name = file name, tools, model, color, skills exist, body token ceiling
ITER-2 Consistency: a read-only description must not keep write tools; no retired mechanisms in the body
ITER-3 References: description length and tone; every `.claude/` path, agent, skill and command cited exists
ITER-4 Benchmark+Regression: scoring (sc, cq, td, total), grading, baseline comparison

The evaluator reads the document only. It checks that the file is valid and that what it
cites exists; it does not measure how the agent behaves (that is agent-lab).

## Reports Output
```
.claude/Framework/reports/agent-eval/
  eval-static.json    -- iter1 raw results
  eval-contracts.json -- iter2 raw results
  eval-quality.json   -- iter3 raw results
  eval-benchmark.json -- iter4 scores + regression
  eval-report.md      -- human-readable summary
  eval-baseline.json  -- baseline for regression detection
```

## Baseline Management
```
# First run or major agent upgrades:
node agent-eval-autopilot.js --update-baseline

# Single iteration only:
node agent-eval-autopilot.js --iteration 4 --update-baseline
```

## Grade Scale
S+=95+ ENTERPRISE | S=90+ ENTERPRISE | A=85+ PROFESSIONAL | B=80+ PROFESSIONAL | C=75+ | D=70+ AMATEUR | CR=<70 CRITICAL

## Integration
- framework-health.js --check agent-eval (P1 finding if criticalIssues > 0)
- release-gate.js reads health report -- BLOCK if P1 findings present
- runner.js --group=agent-eval runs 4 suites together

## Enforcement Rules
- Limits and catalogs live in `agent-eval-lib-config.js` (single source): supported frontmatter
  fields (the ones in the official sub-agents documentation), tool names, description 50-400
  characters, body ceiling 1500 tokens (blocked over 2500), retired mechanisms.
- There is no minimum size and no required section list: a short prompt is valid.
- `eval-benchmark.json` keeps `agents: [{agent, tier, sc, cq, td, total}]`; agent-lab and
  framework-health read it.
- Tests use fixtures, not the agents of this repository. `FRAMEWORK_ROOT=<dir>` points the
  autopilot at another tree.

---
*MAIS+ Framework | Agent Eval Playbook | Verified: 2026-12-11*
