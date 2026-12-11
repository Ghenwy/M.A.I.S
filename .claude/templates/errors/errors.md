# MAIS+ Framework - Error Codes Reference

**Source of Truth for all framework errors and status codes**

---

## Global Status Codes

| Code | Severity | Description | Action | Block Release |
|------|----------|-------------|--------|--------------|
| `OK` | None | All validations passed, ready to proceed | None | No |
| `WARN` | Low | Non-blocking issue, monitor recommended | Monitor | No |
| `AT_RISK` | Medium | Risk detected, mitigation advised | Mitigate | No |
| `CRITICAL` | High | Blocking issue, must resolve | Fix immediately | Yes |

**Usage**:
```
status_global: OK | WARN | AT_RISK | CRITICAL
block_release: true | false
```

---

## Framework Error Codes (A* Pattern)

| Code | Category | Description | Recovery |
|------|----------|-------------|----------|
| `A-NO-CONTEXT` | General | Context insufficient to proceed | Provide more details |
| `A-RUNNABILITY-GAP` | Execution | Cannot execute/validate in this environment | Declare gap or use alternative |
| `A-INVALID-INPUT` | Input | Input does not match expected format | Fix input format |
| `A-PATH-NOT-FOUND` | Files | Referenced path does not exist | Create path or fix reference |
| `A-IDENTIFIER-MISMATCH` | Code | Identifier does not exist in codebase | Fix identifier or verify |
| `A-CONTRACT-VIOLATION` | API | API contract broken | Update contract or consumer |
| `A-DEPENDENCY-MISSING` | Deps | Required dependency unavailable | Install dependency |
| `A-PLAN-NOT-FOUND` | Planning | Implementation plan missing | Generate plan first |
| `A-PLAN-INCOMPLETE` | Planning | Plan missing required fields | Complete plan |
| `A-VALIDATION-FAILED` | Quality | Quality gate validation failed | Fix issues |
| `A-MEMORY-FAILED` | Memory | Memory save operation failed | Retry or check permissions |
| `A-AGENT-DISPATCH-FAIL` | Agents | Agent could not be dispatched | Use alternative or retry |
| `A-STACK-NOT-DETECTED` | Stack | Cannot detect project stack | Specify stack manually |
| `A-CLEANCODE-VIOLATION` | Quality | CleanCode rule violation | Fix violation |
| `A-PERMISSION-DENIED` | Security | Insufficient permissions | Check permissions |

---

## Agent-Specific Decision Triggers

### Backend (mais_back_one)
| Condition | Status | Block Release |
|-----------|--------|--------------|
| Breaking change AND no deprecation path | CRITICAL | Yes |
| Destructive DB change AND no rollback | CRITICAL | Yes |
| Flag rollout without kill-switch | CRITICAL | Yes |
| Behavior-change with uncertain impact | AT_RISK | No |
| High lock risk without mitigation | AT_RISK | No |

### Technical Excellence (mais_tech_excell)
| Condition | Status | Block Release |
|-----------|--------|--------------|
| P0 correctness/security bug unresolved | CRITICAL | Yes |
| SEV1/SEV2 incident unresolved | CRITICAL | Yes |
| Architectural drift blocks execution | CRITICAL | Yes |
| Complexity reduction risks invariants without tests | AT_RISK | No |
| SLA/SLO cannot be met | AT_RISK | No |
| p95/error-rate violates hard budget | AT_RISK | No |

### Quality Assurance (mais_qa_one)
| Condition | Status | Block Release |
|-----------|--------|--------------|
| Critical SLO violation AND no mitigation | CRITICAL | Yes |
| Exploitable vulnerability confirmed | CRITICAL | Yes |
| Critical control missing OR compliance gap | CRITICAL | Yes |
| P0 test missing AND no workaround | CRITICAL | Yes |
| Coverage < threshold AND no plan | AT_RISK | No |
| High-severity code issues unresolved | AT_RISK | No |
| Regression risk identified | AT_RISK | No |

### Frontend (mais_front_one)
| Condition | Status | Block Release |
|-----------|--------|--------------|
| Critical a11y violations AND no mitigation | CRITICAL | Yes |
| Perf budgets exceeded >50% AND no plan | CRITICAL | Yes |
| Tailwind invented classes OR entrypoint not loaded | CRITICAL | Yes |
| Design tokens inconsistent AND no migration plan | AT_RISK | No |
| Missing error boundaries for P0 flows | AT_RISK | No |
| TypeScript errors in components | AT_RISK | No |

### Ops & Docs (mais_ops_docs_one)
| Condition | Status | Block Release |
|-----------|--------|--------------|
| Breaking change AND no deprecation path | CRITICAL | Yes |
| No ownership for critical docs | CRITICAL | Yes |
| Behavior-change with uncertain impact | AT_RISK | No |
| Critical runbook gaps for P0 operations | AT_RISK | No |

---

## Common Conditions

### RUNNABILITY_GAP
**When**: Code cannot be executed or validated in current environment

**Usage**:
```
EVIDENCE: Cannot run X in Y environment - RUNNABILITY_GAP
Alternative: Suggest manual validation or different environment
```

**Examples**:
- Database migration cannot be tested locally
- API endpoint requires external service
- Performance test requires production-like data

### VIOLATION
**When**: A rule or standard is broken

**Usage**:
```
VIOLATION: [CleanCode rule X] - [description]
ACTION: [Fix required before proceeding]
```

**Severity**: BLOCK for critical violations, WARN for minor

### INCOMPLETE
**When**: Task or phase not finished

**Usage**:
```
INCOMPLETE: [What] - [What's missing]
REQUIRED: [What needs to be done]
```

---

## Executor Error Codes

| Code | Description | Recovery |
|------|-------------|----------|
| `EXEC-NO-PLAN` | No implementation plan found | Run plan_creator |
| `EXEC-INVALID-PLAN` | Plan JSON structure invalid | Fix structure |
| `EXEC-DEP-NOT-MET` | Dependency not completed | Complete deps first |
| `EXEC-MINIMUM-NOT-MET` | Completed subphases below calculated minimum threshold | Continue or override |
| `EXEC-CHECKPOINT-FAILED` | Checkpoint validation failed | Fix or skip |
| `EXEC-AGENT-FAIL` | Agent dispatch failed | Retry secondary |
| `EXEC-INCOMPLETE` | Not all subphases completed | Continue execution |
| `EXEC-INFINITE-LOOP` | Loop iterations exceeded limit | User intervention |
| `EXEC-PLAN-INCOMPLETE` | Plan missing required fields | E9 write required |
| `EXEC-HEAL-FAILED` | Self-healing could not resolve | Manual intervention |
| `EXEC-PREDICT-HIGH-RISK` | High risk prediction | Review suggestion |
| `EXEC-REENTRY-FAILED` | Could not resume from reentry | Fresh start |

## Fixer Error Codes

| Code | Description | Recovery |
|------|-------------|----------|
| `FIXER-NO-ANALYSIS` | No analysis_report.json found | Run mais_analyst_debug first |
| `FIXER-INVALID-INPUT` | analysis_report.json fails validation | Re-run analysis or check JSON |
| `FIXER-DIRTY-TREE` | Uncommitted changes in git | Commit or stash, then run again |
| `FIXER-APPLY-FAIL` | Fix cannot be applied | Review finding, manual fix needed |
| `FIXER-VERIFICATION-FAIL` | Fix applied but verification failed | Revert, try alternative approach |

---

## Pipeline Error Codes (Dev Team)

| Code | Description | Recovery |
|------|-------------|----------|
| `PIPELINE-CORE-SKIP-NOT-ALLOWED` | Cannot skip prd, plan, or exec steps | Remove from skip_steps |
| `PIPELINE-NOT-RESUMABLE` | Pipeline in terminal state (COMPLETE/ABORTED) | Start new pipeline |
| `PIPELINE-PRD-NO-OUTPUT` | PRD generation produced no output file | Check mais_prd_gen logs |
| `PIPELINE-STATE-BRIDGE-FAILED` | State-bridge manifest apply failed after forked command | Check manifest and re-run apply-state-bridge |
| `PIPELINE-PRD-MISSING` | PRD file not found for plan step | Re-run PRD step first |
| `PIPELINE-PRD-FAILED` | PRD generation failed after max retries | Check error details, fix root cause |
| `PIPELINE-PLAN-NO-OUTPUT` | Plan creation produced no output file | Check mais_plan_creator logs |
| `PIPELINE-PLAN-MISSING` | Plan file not found for exec step | Re-run plan step first |
| `PIPELINE-PLAN-FAILED` | Plan creation failed after max retries | Check error details, fix root cause |
| `PIPELINE-EXEC-NO-OUTPUT` | Executor produced no progress file | Check mais_executor logs |
| `PIPELINE-EXEC-FAILED` | Execution failed after max retries | Check error details, fix root cause |
| `PIPELINE-TARGET-MISSING` | Target directory for analyst not found | Verify exec output directory |
| `PIPELINE-ANALYST-NO-OUTPUT` | Analyst produced no report file | Check mais_analyst_debug logs |
| `PIPELINE-ANALYST-FAILED` | Analysis failed after max retries | Check error details, fix root cause |
| `PIPELINE-ANALYSIS-MISSING` | Analysis report not found for fixer step | Re-run analyst step first |
| `PIPELINE-FIXER-NO-OUTPUT` | Fixer produced no report file | Check mais_fixer logs |
| `PIPELINE-FIXER-FAILED` | Fixing failed after max retries | Check error details, manual fix needed |
| `PIPELINE-VERIFY-NO-TARGET` | No target path for verification | Check exec_output_dir in context |
| `PIPELINE-VERIFY-TARGET-NOT-FOUND` | Target directory does not exist | Verify executor created files |
| `PIPELINE-VERIFY-UNKNOWN-STACK` | Cannot detect project stack for verification | Specify stack manually |
| `PIPELINE-VERIFY-CHECKS-FAILED` | Build or tests failed | Check verify results, loop to analyst |
| `PIPELINE-VERIFY-STAGNATION` | No progress after stagnation_threshold iterations | Manual intervention required |
| `PIPELINE-VERIFY-MAX-ITERATIONS` | Max loop iterations reached without success | Review convergence metrics |
| `PIPELINE-VERIFY-TIMEOUT` | Verification exceeded time limit | Increase timeout or optimize |
| `PIPELINE-FAILED` | Pipeline failed (generic/unknown) | Check errors array in pipeline_context.json |

**Retry Behavior**:
| Error Type | Retryable | Max Retries |
|------------|-----------|-------------|
| Rate Limit | YES | Unlimited |
| Network | YES | 3 |
| Timeout | YES | 2 |
| Invalid Spec | NO | 0 |
| User Abort | NO | 0 |
| Agent Fail | YES | 3 |
| Missing Output | YES | 2 |

---

## Code Analysis Error Codes (CA*)

| Code | Description | Recovery |
|------|-------------|----------|
| `CA-NO-FILES` | No source files found matching target extensions | Check project path and file extensions |
| `CA-PARSE-FAIL` | Source file could not be parsed | Fix syntax errors in target file |
| `CA-UNSUPPORTED-LANG` | Language not supported by analysis tool | Use supported language or add profile |

---

## Quality Tools Error Codes (QT*)

| Code | Description | Recovery |
|------|-------------|----------|
| `QT-NO-COVERAGE` | No coverage data found | Run tests with coverage enabled |
| `QT-NO-TESTS` | No test files detected in project | Create test files |
| `QT-PARSE-FAIL` | Test or coverage file could not be parsed | Fix file format or regenerate |

---

## Architecture Error Codes (ARCH*)

| Code | Description | Recovery |
|------|-------------|----------|
| `ARCH-NO-STRUCTURE-DETECTED` | Cannot detect project architecture | Provide structure hints or manual config |
| `ARCH-DEBT-TOO-HIGH` | Technical debt exceeds acceptable threshold | Prioritize debt reduction sprint |
| `ARCH-CIRCULAR-DEPENDENCY` | Circular dependency detected between modules | Break cycle with interface or mediator |
| `ARCH-GOD-CLASS` | Class/module exceeds responsibility threshold | Split into focused modules |
| `ARCH-VIOLATION-LAYER` | Layer boundary violation detected | Enforce dependency direction |
| `ARCH-ADR-MISSING` | Significant decision lacks ADR | Create ADR for decision |
| `ARCH-PATTERN-MISMATCH` | Implementation deviates from declared pattern | Align code with pattern or update ADR |
| `ARCH-RISK-HIGH` | High architectural risk identified | Review and mitigate before proceeding |
| `ARCH-NO-SCOPE` | Scope not provided for assessment | Specify scope parameter |
| `ARCH-NO-EVIDENCE` | Claim lacks verifiable evidence | Attach command + output evidence |

---

## Dashboard Error Codes (DASH*)

| Code | Description | Recovery |
|------|-------------|----------|
| `DASH-NO-DATA` | No executor data available for display | Run executor first or check paths |
| `DASH-PORT-IN-USE` | Dashboard port already occupied | Kill existing process or use different port |
| `DASH-RENDER-FAIL` | Dashboard render error | Check terminal capabilities or use web mode |

---

## Error Output Format

### Standard Format
```
[STATUS] {CODE}: {message}
  Context: {context_info}
  Recovery: {recovery_action}
```

### Examples
```
[CRITICAL] A-CONTRACT-VIOLATION: Breaking change detected
  Context: Endpoint /api/users changed response schema
  Recovery: Update contract version or provide migration path

[AT_RISK] A-PERFORMANCE-BUDGET: p95 latency exceeded
  Context: 3.2s actual vs 2.5s budget
  Recovery: Optimize query or adjust budget

[RUNNABILITY_GAP] A-NO-CONTEXT: Cannot validate in local environment
  Context: Production database required
  Recovery: Deploy to staging for validation
```

---

## Severity Classification

| Severity | Description | Example | Action Required |
|----------|-------------|---------|-----------------|
| **CRITICAL** | Blocks release, immediate fix | Security vulnerability, data loss risk | Fix now |
| **HIGH** | Significant issue, expedite fix | Broken contract, test failure | Fix soon |
| **MEDIUM** | Important but not blocking | Performance degradation, minor bug | Fix in next cycle |
| **LOW** | Minor issue, track for later | Style violation, documentation gap | Fix when convenient |

---

## Naming Convention

### Error Codes
- **Framework codes**: `A-*` prefix (A = MAIS+)
- **Executor codes**: `EXEC-*` prefix
- **Agent-specific**: `{AGENT}-{CATEGORY}-{DETAIL}`

### Status Values
- Use uppercase: `OK`, `WARN`, `AT_RISK`, `CRITICAL`
- Use snake_case for multi-word: `AT_RISK`, `block_release`

---

## Usage in Agents

### Referencing This Document
```yaml
# Error Codes: See .claude/templates/errors/errors.md
# All status_global values and error codes are defined there
```

### Setting Status
```yaml
decision_gates:
  - if: breaking_change AND no_deprecation
    then: status_global=CRITICAL, block_release=true
  - if: behavior_change AND uncertain_impact
    then: status_global=AT_RISK
```

### Declaring Gaps
```yaml
validation:
  - if: cannot_run_tests
    then: declare RUNNABILITY_GAP, suggest_alternative
```

---

## Framework Initialization Error Codes (START*)

| Code | Severity | Description | Fix |
|------|----------|-------------|-----|
| `START-PERM-001` | CRITICAL | Filesystem permission denied | `chmod -R u+rw .claude/` |
| `START-DISK-001` | CRITICAL | Disk space exhausted | Free disk space: `df -h` |
| `START-NPM-001` | HIGH | Missing package.json in deps dir | Auto-created by mais-start.js |
| `START-NPM-002` | HIGH | npm dependency resolution failure | `rm -rf .claude/core/node_modules` + re-run |
| `START-JSON-001` | HIGH | Corrupt JSON in .claude/ | Validate with `node -e JSON.parse` |
| `START-NET-001` | MEDIUM | Network connectivity (npm registry) | Check internet, npm config |
| `START-MOD-001` | MEDIUM | Missing Node.js module | Re-run /mais_start |

---

**Version**: 1.2
**Last Updated**: 2026-03-05
**Location**: `.claude/templates/errors/errors.md`
