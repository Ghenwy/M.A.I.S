---
name: mais_fixer
description: "Automated fixer for issues found by mais_analyst_debug. Fixes bugs, smells, security issues. Loop/reentry until coverage acceptable."
agent: mais_technical_excellence
context: fork
---

# MAIS+ Fixer v1.0

Automated fixing of issues from mais_analyst_debug. Prioritizes P0/P1. Loops until acceptable coverage.

## TOON Reading (Token Optimization)

```
TOON_PATTERN: When reading JSON files, prefer .toon with .json fallback
  IF {file}.toon exists AND is fresh (mtime >= {file}.json): READ {file}.toon
  ELSE: READ {file}.json

APPLIES TO:
  - analysis_report.json -> analysis_report.toon (input from analyst)
  - fix_report.json -> fix_report.toon (output)
  - All evidence files
```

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
TEMPLATE: .claude/core/templates/mais_fixer/fix_report.json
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
```
EXECUTE: node .claude/core/scripts/shared/preflight-protocol.js --command mais_fixer --memory --agents --templates mais_fixer/fix_report.json --output json
OUTPUT: { context, errors, warnings }
IF errors.length > 0: ERROR FIXER-PREFLIGHT-FAILED

SUPPORTED STACKS for cleanCode rules:
  typescript, python, javascript, java, go, rust, php, csharp, react, vue, svelte, angular, node, nextjs, nuxt, astro

LOAD analysis_report.json:
  EXECUTE: node .claude/core/scripts/script_fixer/analysis-resolver.js --detect
  OUTPUT: { success, report_path, directory, detected_at } | { error: ANALYSIS-NOT-FOUND }

  IF error == ANALYSIS-NOT-FOUND:
    ERROR FIXER-NO-ANALYSIS "No analysis_report.json found"

  EXECUTE: node .claude/core/scripts/script_fixer/analysis-resolver.js --validate --path {report_path}
  OUTPUT: { valid, analysis_id, findings_count, severity_counts }

GENERATE FIX-ID:
  EXECUTE: node .claude/core/scripts/script_fixer/fix-id-generator.js --generate --project-path {project_path}
  OUTPUT: { success, fix_id, hash, sequence }

FILTER & SORT findings:
  EXECUTE: node .claude/core/scripts/script_fixer/findings-filter.js --process --path {report_path} --priority {--priority|P1}
  OUTPUT: { success, findings, counts, filtered_count, filters_applied }

VALIDATE target project:
  - Check git status (warn if uncommitted)
  - Verify write permissions
  - CHECK backup/ EXISTS:
    IF YES: ERROR FIXER-BACKUP-EXISTS "Backup already exists. Move/delete or use --force-backup"
  - CREATE backup: copy files CONTAINING FINDINGS to backup/ (not all project files)

INITIALIZE:
  - Create output directory: .claude/Framework/commands/mais_fixer/{fix_id}/
  - Load CleanCode rules for detected stack
  - Init reentry_data checkpoint
```

### F1: Critical Fixes (severity="critical")
```
TARGET: All severity="critical" findings | RATE: 100%

PATTERNS:
  Security: secrets→env, SQLi→parameterized, CMDi→escape, XSS→sanitize, auth→add check
  Bugs: null→check, leak→cleanup, race→sync

APPROACH: APPLY → VERIFY (lint/compile) → MARK (applied|failed|blocked)
EXIT: all processed OR 10 consecutive failures (resets on success/phase change)
```

### F2: High Priority Fixes (severity="high")
```
TARGET: All severity="high" findings | RATE: >=90%

PATTERNS:
  Security: weak-crypto→strong, validation→add, config→secure
  Bugs: error→try/catch, type→fix, async→await, leak→cleanup
  Perf: O(n²)→O(n log n), N+1→batch, cache→add

APPROACH: Same as F1
```

### F3: Medium Priority Fixes (severity="medium")
```
TARGET: severity="medium" findings (if --loops allows) | RATE: >=70%

PATTERNS:
  Smells: long-func→extract, CCN>15→refactor, nesting→flatten, params→object, dup→extract
  Perf: memoization→add, bundle→split, images→compress

APPROACH: Same as F1, skip if risky
```

### F4: Low Priority Fixes (severity="low")
```
TARGET: severity="low" findings (if --loops allows) | RATE: >=50%

PATTERNS:
  Style: naming→rename, docs→add, magic#→const, commented-code→remove

APPROACH: Same as F1, skip if subjective
```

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

# F-022 FIX: AUTO-REENTRY UNTIL COVERAGE MET
AUTO_REENTRY_DECISION:
  CALCULATE: coverage = (fixed_count / total_findings) * 100
  CALCULATE: open_blockers = P0_remaining + P1_remaining

  IF open_blockers > 0 AND loops_completed < max_loops:
    PRINT: "{YELLOW}[AUTO-REENTRY]{RESET} {open_blockers} blockers remaining, coverage at {coverage}%"
    PRINT: "  Auto-invoking --reentry (loop {loops_completed + 1}/{max_loops})"
    EXECUTE: node .claude/core/scripts/script_fixer/fix-metrics.js --auto-reentry --fix-id {fix_id}
    -> This triggers automatic re-entry via state-bridge
  ELSE IF coverage < 80 AND loops_completed < max_loops AND fixable_remaining > 0:
    PRINT: "{YELLOW}[AUTO-REENTRY]{RESET} Coverage at {coverage}% (< 80%), continuing..."
    EXECUTE: node .claude/core/scripts/script_fixer/fix-metrics.js --auto-reentry --fix-id {fix_id}
  ELSE:
    PRINT: "{GREEN}[COMPLETE]{RESET} Fix session finished"
    PRINT: "  Coverage: {coverage}% | Blockers: {open_blockers} | Loops: {loops_completed}"
    MARK complete, recommend next actions
```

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

*MAIS+ Framework v10.0.0 | Fixer v1.1*
