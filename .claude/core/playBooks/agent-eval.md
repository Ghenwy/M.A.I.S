# Agent Eval Autopilot -- Playbook
**Verified**: 2026-03-10 | **Owner**: mais_tech_excell

## Trigger Conditions
- After agent structural changes (frontmatter, sections, LOC)
- Before release (via framework-health.js --check agent-eval)
- On demand for quality assessment

## Quick Run
```
node .claude/core/scripts/hardening/agent-eval-autopilot.js --output text
node .claude/core/test/runner.js --group=agent-eval --verbose
```

## 4 Iterations
ITER-1 Static Analysis: frontmatter, sections, LOC, hierarchy, skills
ITER-2 Contract Compliance: preflight, output format, memory, escalation
ITER-3 Content Quality: description, specialization, cross-refs, antipatterns
ITER-4 Benchmark+Regression: scoring, grading, baseline comparison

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
- BUG-001 pattern: computeGrade returns STRING, not object. Never destructure.
- BUG-002 pattern: scoreSpecializationDepth returns {score, keywordsFound, density}. Use .score.
- VALID_TOOLS whitelist: Read/Edit/Write/Grep/Glob/Bash/WebFetch/WebSearch (8 tools only)
- Canonical FM fields: name/description/model/color/memory/background/tools/skills (8 fields only)

---
*MAIS+ Framework v10.3.2 | Agent Eval Playbook | Verified: 2026-03-10*
