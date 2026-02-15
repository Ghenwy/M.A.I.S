# Executor Self-Healing System (GC2)

## E11: Self-Healing Operations

### Input
`subphase_id`, `failure_reason`

### Subphase Type Inference
```
# Extract type from subphase_id for memory bank lookup
subphase_type = EXTRACT from subphase_id:
  SP-SKELETON-* -> skeleton
  SP-CORE-* -> core
  SP-NICE-* -> nice
  SP-QA-* -> qa
  SP-PRERELEASE-* -> prerelease
  SP-HARDENING-* -> hardening
  SP-FINALQA-* -> finalqa
  SP-ACCEPTANCE-* -> acceptance (ATDD)
  SP-RED-* -> red (ATDD)
  SP-GREEN-* -> green (ATDD)
  SP-REFACTOR-* -> refactor (ATDD)
  SP-ENHANCEMENT-* -> enhancement (ATDD)
  SP-VALIDATION-* -> validation (ATDD)
```

### Step 1: Classify Failure
```
error_type = EXTRACT error type from failure_reason
recoverable_types = [MISSING_DEP, LINT_ERROR, TYPE_ERROR, MISSING_FILE, ENV_VAR]
fatal_types = [PERMISSION_DENIED, DISK_FULL, AUTH_FAIL]

IF error_type IN fatal_types:
  RETURN { resolved: false, reason: "Fatal error, requires human" }
```

### Step 2: Lookup Memory Bank
```
memory = READ .claude/Framework/commands/mais_executor/executor_memory.json
pattern = FIND in failure_patterns WHERE error_signature MATCHES
IF pattern AND pattern.known_fixes:
  PRINT: "{CYAN}[HEAL]{RESET} Found {pattern.occurrences} similar failures"
  known_fix = pattern.known_fixes[0]
```

### Step 3: Generate Patch (if no known fix)
```
patch = CALL mais_technical_excellence with:
  "DIAGNOSE: {failure_reason}
   SUBPHASE: {subphase_id}
   CONTEXT: {tasks, dod, evidence}
   GENERATE: Minimal patch to resolve"
```

### Step 4: Apply Patch
```
IF patch.confidence > 0.7:
  APPLY patch
  auto_retries++
  RETURN { resolved: true, method: "auto_patch" }
ELSE:
  PRINT: "{YELLOW}[HEAL]{RESET} Low confidence patch, escalating"
  ADD to escalated
  RETURN { resolved: false, reason: "Requires human approval" }
```

## Limits
| Limit | Value |
|-------|-------|
| max_auto_retries | 3 per subphase |
| max_auto_patches | 10 per session |
| escalate_after | 3 failed auto-retries |
| confidence_threshold | 0.7 |
