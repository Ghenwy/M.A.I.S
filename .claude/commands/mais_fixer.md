---
name: mais_fixer
description: "Automated fixer for issues found by mais_analyst_debug. Fixes bugs, smells, security issues. Loop/reentry until coverage acceptable."
agent: mais_tech_excell
context: fork
---

# MAIS+ Fixer v1.0

Automated fixing of issues from mais_analyst_debug. Prioritizes P0/P1. Loops until acceptable coverage.

## TOON Reading (Token Optimization)

See shared template: .claude/templates/shared/toon-pattern.md

## IA-First Contract

### Inputs
```
REQUIRED: analysis_report.json path (optional if --auto)
  - Output from /mais_analyst_debug
  - Contains findings to fix
  - If omitted: auto-detects latest analysis

OPTIONS:
  --auto                  : Auto-detect latest analysis_report.json
  --priority=P0|P1|P2|P3  : Minimum priority to fix (default: P1)
  --loops=N               : Max fix loops (default: 3)
  --reentry               : Resume from previous fix session
  --dry-run               : Preview fixes without applying (outputs fix_report.json with planned changes only)
  --target=FINDING_ID     : Fix specific finding only

PRIORITY MAPPING:
  P0 -> severity="critical"
  P1 -> severity="high"
  P2 -> severity="medium"
  P3 -> severity="low"

SCOPE:
  - Fixes in: .ts .js .py .java .go .rs .php .cs
  - Configs: .json .yaml .yml .xml
  - Excludes: node_modules/, vendor/, .git/, dist/
```

### Outputs
```
PRIMARY: .claude/Framework/commands/mais_fixer/{FIX_ID}/fix_report.json
LOGS:    .claude/Framework/commands/mais_fixer/{FIX_ID}/fix.log
BACKUP:  .claude/Framework/commands/mais_fixer/{FIX_ID}/backup/

NAMING: FIX-{ANALYSIS_ID}-{NNNN}
TEMPLATE: .claude/templates/commands/fixer/fix_report.json
```

### Quality Gates
```
MANDATORY:
  [ ] severity="critical" findings: 100% fixed or blocked with reason
  [ ] severity="high" findings: >= 90% fixed or blocked
  [ ] All applied fixes verified (test/lint/manual)
  [ ] JSON validates against schema
  [ ] Backup created before modifications
  [ ] reentry_data populated for resume
```

---

## Fix Protocol (F0-F7)

### F0: Pre-Fix & Load
- PRE-FLIGHT: node .claude/core/scripts/shared/preflight-protocol.js --command mais_fixer --memory --agents --templates mais_fixer/fix_report.json --output json
- LOAD analysis_report.json: node .claude/core/scripts/script_fixer/analysis-resolver.js --detect (returns {success, report_path, directory})
- VALIDATE: node .claude/core/scripts/script_fixer/analysis-resolver.js --validate --path {report_path}
- GENERATE FIX-ID: node .claude/core/scripts/script_fixer/fix-id-generator.js --generate --project-path {project_path}
- FILTER & SORT: node .claude/core/scripts/script_fixer/findings-filter.js --process --path {report_path} --priority {--priority|P1}
- INITIALIZE: create output directory for fix, load stack rules, init reentry_data

### F1-F4 Consolidated (Priority Table)
PRIORITY PATTERNS (F1-F4)
| Priority | Severity | Patterns |
|---|---|---|
| F1 | critical | Security: secrets→env; SQLi→parameterized; CMDi→escape; XSS→sanitize; auth→add check; Bugs: null→check; leak→cleanup; race→sync |
| F2 | high | Security: weak-crypto→strong; validation→add; config→secure; Bugs: error→try/catch; type→fix; async→await; leak→cleanup; Perf: O(n²)→O(n log n); N+1→batch; cache→add |
| F3 | medium | Smells: long-func→extract; CCN>15→refactor; nesting→flatten; params→object; dup→extract; Perf: memoization→add; bundle→split; images→compress |
| F4 | low | Style: naming→rename; docs→add; magic#→const; commented-code→remove |

APPROACH: Same as F1
EXIT: all processed OR 10 consecutive failures (resets on success/phase change)

DOMAIN ESCALATION (when auto-fix fails OR confidence < 0.7):
  security findings  -> Task(mais_sec_one, "APPLY OWASP-compliant fix for {finding_id}: {description}. PATCH {file}:{line}.")
  frontend findings  -> Task(mais_front_one, "APPLY component/a11y fix for {finding_id}: {description}. PATCH {file}:{line}.")
  backend findings   -> Task(mais_back_one, "APPLY query/API fix for {finding_id}: {description}. PATCH {file}:{line}.")
  DEFAULT: mais_tech_excell continues (no escalation needed)

### F5: Verification & Testing
```
AUTO: syntax | lint (eslint/ruff) | types (tsc/mypy) | tests
MANUAL (if auto fails): diff review | manual test | behavior check

MARK: passed | failed | warning
FAILED: revert if unsafe OR mark with reason + add to fixes_remaining
```

### F6: Metrics & Progress
```
CALCULATE FIX METRICS:
  EXECUTE: node .claude/core/scripts/script_fixer/fix-metrics.js --calculate
           --severity-counts '{"critical":N,"high":N,"medium":N,"low":N}'
           --fixes-applied '{"critical":N,"high":N,"medium":N,"low":N}'
  OUTPUT: { success, rates: { critical, high, medium, low, overall }, assessment }

CHECK QUALITY GATES:
  EXECUTE: node .claude/core/scripts/script_fixer/fix-metrics.js --check-gates
           --rates '{"critical":N,"high":N,"medium":N,"low":N,"overall":N}'
  OUTPUT: { success, passed, gates: [{name, required, actual, pass}] }

QUALITY GATES:
  - critical: 100% required
  - high: >= 90% required
  - overall: acceptable based on scope

SUCCESS LEVELS:
  - excellent: >= 95%
  - good: >= 80%
  - fair: >= 60%
  - poor: < 60%

EXIT IF gates NOT passed:
  WARN: "Quality gates failed: {failed_gates}"
  SUGGEST: additional fixes OR human review
```

### F7: Synthesis & Reentry
```
GENERATE fix_report.json:
  - fixes_applied: all successful fixes
  - fixes_remaining: failed/blocked findings
  - metrics: fix rates, quality improvements
  - summary: success level, remaining risk
  - next_actions: recommended human tasks

PREPARE reentry_data:
  - pending_fixes: findings for next loop
  - failed_fixes: to retry with different approach
  - target_loops: suggested loops for next run

OUTPUT:
  - Write fix_report.json
  - Write fix.log (detailed execution log)
  - Update cache for incremental fixing

MEMORY WRITE (MANDATORY):
  EXECUTE: node .claude/core/scripts/operativa/memory-bank-writer.js
           "mais_fixer" "fixer/{fix_id}" "status:ok,fixed:{fixed_count},remaining:{remaining_count},rate:{fix_rate}%" "{output_path}/fix_report.json" "Fix session completed"

---

## Loop & Reentry

```
LOOPS (--loops=N, default 3):
  Loop 1: Fix P0, P1 (mandatory) | Loop 2+: Remaining + P2 attempts
  EXIT: max loops | coverage >= 80% | no fixable findings | no blockers

AUTO-REENTRY (F-022 Fix):
  IF open_blockers > 0 (P0/P1 remaining) AND loops < max:
    AUTO-INVOKE --reentry (no manual intervention needed)
  COVERAGE_TARGET: 80% minimum (configurable via --target-coverage)
  MAX_AUTO_LOOPS: 5 (safety limit)

MANUAL REENTRY (--reentry):
  LOAD fix_report.json -> RETRY failed -> FIX pending -> VERIFY previous
  TRACK: metadata.loops_completed, metadata.reentry_count++
```

---

## Error Codes

| Code | Condition | Action |
|------|-----------|--------|
| FIXER-NO-ANALYSIS | No analysis_report.json found | Run mais_analyst_debug first |
| FIXER-INVALID-INPUT | analysis_report.json fails schema validation | Re-run analysis or check JSON |
| FIXER-BACKUP-FAIL | Cannot create backup directory | Check permissions |
| FIXER-BACKUP-EXISTS | Backup already exists | Move/delete or use --force-backup |
| FIXER-APPLY-FAIL | Fix cannot be applied (syntax/conflict/test failure) | Review finding, manual fix needed |
| FIXER-NO-ANALYSIS | Auto-detect found no analysis | Specify path explicitly |
| FIXER-VERIFICATION-FAIL | Fix applied but verification failed | Revert, try alternative approach |

---

## Output Format

```
========================================
MAIS+ Fixer - COMPLETED
========================================
Fix ID: {fix_id} | Source: {analysis_id} | Priority: {priority}
Critical: {crit_fixed}/{crit_total} | High: {high_fixed}/{high_total}
Medium: {med_fixed}/{med_total} | Low: {low_fixed}/{low_total}
Overall: {overall_rate}% | Risk: {remaining_risk} | Level: {success_level}
Backup: .claude/Framework/commands/mais_fixer/{fix_id}/backup/
Output: .claude/Framework/commands/mais_fixer/{fix_id}/fix_report.json
========================================
MAIS+ Command finished successfully.
========================================
```

---

## DoD (Hard)

```
PRE-CONDITIONS:
[ ] rules.md leido
[ ] CLAUDE.md leido
[ ] cleanCode/{stack}.yaml cargado
[ ] analysis_report.json localizado y cargado

EXECUTION:
[ ] F0-F7 ejecutados o saltados con razon documentada
[ ] fix_id generado: FIX-{project_hash}-{NNNN}
[ ] Backup creado ANTES de modificaciones

FIX COVERAGE:
[ ] severity="critical": 100% fixed o blocked con razon
[ ] severity="high": >= 90% fixed o blocked
[ ] severity="medium": >= 70% fixed (si loops permiten)
[ ] severity="low": >= 50% fixed (si loops permiten)

VERIFICATION:
[ ] Todos los fixes aplicados verificados (lint/test/manual)
[ ] No regresiones introducidas
[ ] fix_report.json valido contra schema

OUTPUT FILES:
[ ] fix_report.json existe y parsea como JSON valido
[ ] fix.log existe con registro de ejecucion
[ ] backup/ contiene archivos modificados
[ ] reentry_data poblado

VERIFICATION COMMANDS:
  jq '.metadata.fix_id' .claude/Framework/commands/mais_fixer/*/fix_report.json
  jq '.metrics.overall_rate' .claude/Framework/commands/mais_fixer/*/fix_report.json
  jq '.fixes_applied | length' .claude/Framework/commands/mais_fixer/*/fix_report.json
  ls .claude/Framework/commands/mais_fixer/*/backup/

MEMORY:
[ ] agentMemory.json actualizado (memory-bank-writer.js ejecutado)
```

---

*MAIS+ Framework v10.3.2 | Fixer v1.1*
