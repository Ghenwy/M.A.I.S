---
name: mais_fixer
description: "Automated fixer for issues found by mais_analyst_debug. Fixes bugs, smells, security issues. Loop/reentry until coverage acceptable."
agent: mais_technical_excellence
context: fork
---

# MAIS+ Fixer v1.0

Automated fixing of issues from mais_analyst_debug. Prioritizes P0/P1. Loops until acceptable coverage.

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

ERRORS:
  FIXER-NO-INPUT: No analysis_report.json found
  FIXER-INVALID-INPUT: analysis_report.json fails schema validation
  FIXER-BACKUP-FAIL: Cannot create backup directory
  FIXER-APPLY-FAIL: Fix cannot be applied (syntax error, conflict, or test failure)
```

---

## Fix Protocol (F0-F7)

### F0: Pre-Fix & Load
```
READ: rules.md, CLAUDE.md, cleanCode/{stack}.yaml

SUPPORTED STACKS for cleanCode rules:
  typescript, python, javascript, java, go, rust, php, csharp, react, vue, svelte, angular, node, nextjs, nuxt, astro

LOAD analysis_report.json:
  IF path NOT provided OR --auto:
    SCAN .claude/Framework/commands/mais_analyst_debug/
    SORT by modified DESC
    PICK latest analysis_report.json
    CONFIRM "Using {path}" OR ERROR FIXER-NO-ANALYSIS
  ELSE:
    USE provided path
  - Verify JSON schema
  - Count findings by severity
  - Filter by --priority (default: P0, P1)
  - Sort: severity DESC, confidence DESC

VALIDATE target project:
  - Check git status (warn if uncommitted)
  - Verify write permissions
  - CHECK backup/ EXISTS:
    IF YES: ERROR FIXER-BACKUP-EXISTS "Backup already exists. Move/delete or use --force-backup"
  - CREATE backup: copy files CONTAINING FINDINGS to backup/ (not all project files)

INITIALIZE:
  - seq = next from .claude/Framework/commands/mais_fixer/.sequence (or timestamp % 10000)
  - fix_id = FIX-{project_hash_from_analysis}-{seq}  # Stable reference across reentries
  - Create output directory
  - Load CleanCode rules for detected stack
  - Init reentry_data checkpoint
```

### F1: Critical Fixes (severity="critical")
```
TARGET: All severity="critical" findings

PATTERNS TO FIX:

  SECURITY CRITICAL:
    - Hardcoded secrets → env variables
    - SQL injection → parameterized queries
    - Command injection → escaped/sanitized inputs
    - Missing auth → add authentication check
    - XSS → sanitize user input

  BUGS CRITICAL:
    - Null dereference → add null check
    - Resource leak → add cleanup
    - Race condition → add synchronization

APPROACH:
  1. FOR each critical finding:
  2.   APPLY fix pattern
  3.   VERIFY fix compiles/lints
  4.   MARK status: applied|failed|blocked
  5.   IF failed: log reason, add to fixes_remaining

EXIT WHEN:
  [ ] All critical findings processed
  [ ] OR max failures reached (10 consecutive)
  FAILURE COUNTER resets on: success, phase change, or finding type change

TARGET: 100% fix rate for P0
```

### F2: High Priority Fixes (severity="high")
```
TARGET: All severity="high" findings

PATTERNS TO FIX:

  SECURITY HIGH:
    - Weak crypto → use strong algorithms
    - Missing validation → add input validation
    - Insecure config → secure defaults

  BUGS HIGH:
    - Missing error handling → add try/catch
    - Type errors → fix types
    - Async errors → add await/handling
    - Memory leaks → add cleanup

  PERFORMANCE HIGH:
    - O(n²) in critical path → optimize to O(n log n)
    - N+1 queries → batch operations
    - Missing cache → add caching

APPROACH: Same as F1

TARGET: >= 90% fix rate for P1
```

### F3: Medium Priority Fixes (severity="medium")
```
TARGET: severity="medium" findings (if --loops allows)

PATTERNS TO FIX:

  CODE SMELLS:
    - Long function > 125 LOC → extract
    - High complexity > 15 CCN → refactor
    - Deep nesting > 5 → flatten
    - Long param list > 5 → object param
    - Duplication → extract function

  PERFORMANCE MEDIUM:
    - Missing memoization → add useMemo/useCallback
    - Large bundle → code splitting
    - Unoptimized images → compress

APPROACH: Same as F1, skip if risky

TARGET: >= 70% fix rate for P2
```

### F4: Low Priority Fixes (severity="low")
```
TARGET: severity="low" findings (if --loops allows)

PATTERNS TO FIX:

  STYLE:
    - Inconsistent naming → rename
    - Missing docs → add JSDoc/pydoc
    - Magic numbers → named constants
    - Commented code → remove

APPROACH: Same as F1, skip if subjective

TARGET: >= 50% fix rate for P3
```

### F5: Verification & Testing
```
VERIFY each applied fix:

  AUTOMATIC CHECKS:
    - Syntax: file compiles/parses
    - Lint: passes linter (eslint/ruff/pylint)
    - Type: type checker passes (tsc/mypy)
    - Tests: run affected tests

  MANUAL CHECKS (if automated fails):
    - Review diff
    - Test manually
    - Verify behavior unchanged (unless bug fix)

MARK verification:
  - passed: fix verified
  - failed: fix needs revision
  - warning: fix with caveats

FAILED FIXES:
  - Revert if unsafe
  - OR mark as failed with reason
  - ADD to fixes_remaining
```

### F6: Metrics & Progress
```
CALCULATE metrics:

  FIX RATE:
    IF (fixed + remaining) == 0:
      overall = 100  # No findings = 100% coverage
    ELSE:
      overall = fixed / (fixed + remaining) * 100
    by_priority = { critical: X%, high: Y%, medium: Z%, low: W% }

  CODE QUALITY:
    - complexity_before vs complexity_after
    - coverage_before vs coverage_after (if tests available)
    - files_modified, lines_changed

  TEST RESULTS:
    - tests_run, tests_passed
    - new_tests_added (for bug fixes)

DETERMINE progress:
  - fix_success = excellent|good|fair|poor
  - remaining_risk = low|medium|high|critical
  - critical_resolved, high_resolved counts

CHECK exit criteria:
  - severity="critical": 100% fixed or blocked
  - severity="high": >= 90% fixed or blocked
  - Overall acceptable coverage reached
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

LOOP DECISION:
  IF --loops not exhausted AND critical_fixes_remaining:
    SUGGEST reentry with same analysis
  ELSE:
    MARK complete, recommend next actions
```

---

## Loop & Reentry

### Loops (--loops=N, default 3)
```
PURPOSE: Iterative fixing with verification

Loop 1: Fix P0, P1 (mandatory)
Loop 2: Fix remaining P0, P1, attempt P2
Loop 3+: Fix remaining, address failed fixes

EXIT WHEN:
  - Max loops reached
  - OR acceptable coverage achieved
  - OR no more fixable findings

TRACK: metadata.loops_completed
```

### Reentry (--reentry)
```
PURPOSE: Resume from previous fix session

BEHAVIOR:
  1. LOAD previous fix_report.json
  2. LOAD reentry_data
  3. RETRY failed_fixes with different approach
  4. FIX pending_fixes
  5. VERIFY previous fixes still valid

USE CASES:
  - Previous session had failures
  - Code changed after fixes
  - User wants deeper coverage

TRACK: metadata.reentry_count++
```

---

## Fix Patterns by Type

### Bug Fixes
```
Null dereference: Add optional chaining or null checks
Missing error: Add try/catch or error handling
Type error: Fix type annotation
Async error: Add await or Promise handling
Resource leak: Add cleanup in finally/destructor
```

### Security Fixes
```
Hardcoded secret: Move to environment variable
SQL injection: Use parameterized query
XSS: Sanitize user input
Command injection: Escape/validate input
Missing auth: Add authentication check
Weak crypto: Use strong algorithm (AES-256, SHA-256)
```

### Performance Fixes
```
O(n²): Optimize algorithm, add caching
N+1 query: Batch operations, add eager loading
Missing memoization: Add useMemo/useCallback
Large bundle: Code splitting, lazy loading
Unoptimized: Compress images, minify
```

### Code Smell Fixes
```
Long function: Extract to smaller functions
High complexity: Extract methods, simplify logic
Deep nesting: Flatten with early returns
Long params: Use object parameter
Duplication: Extract to function/class
```

---

## Exit Criteria

```
COMPLETED WHEN:
  [ ] F0-F7 executed or skipped with reason
  [ ] severity="critical": 100% fixed or blocked
  [ ] severity="high": >= 90% fixed or blocked
  [ ] All applied fixes verified
  [ ] fix_report.json written
  [ ] Backup created

ACCEPTABLE COVERAGE:
  - Critical (severity="critical"): 100% fixed
  - High (severity="high"): >= 90% fixed
  - Medium (severity="medium"): >= 70% fixed (if loops allow)
  - Low (severity="low"): >= 50% fixed (if loops allow)
```

---

*MAIS+ v9.9.1 | Fixer v1.0*
