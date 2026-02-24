---
name: mais_plan_creator_atdd
description: "ATDD-flavored plan creator. Acceptance criteria first, tests before code. Red-Green-Refactor cycles for each feature with built-in quality gates."
agent: mais_technical_excellence
context: fork
---

# MAIS+ Plan Creator ATDD v1.4

Acceptance Test Driven Development approach to implementation planning. Tests before code, criteria before implementation, quality built-in from the start.

## IA-First Contract

### Inputs
```
REQUIRED: .claude/Framework/commands/mais_prd_gen/{project_id}.json (PRD specs document)

DERIVED (from PRD specs):
  - project_id: from metadata
  - scope: from metadata
  - stack: from metadata
  - useCases: CORE/NICE/STRETCH (each with flow steps)
  - architecture: pattern + modules
  - constraints: time, qa gates
  - cleanCode: rules per stack
```

### Outputs
```
PRIMARY:  .claude/Framework/commands/mais_plan_creator_atdd/{project_id}/implementation_plan_atdd.json
TEMPLATE: .claude/core/templates/plans/implementation_plan_atdd.json
TRACKING: .claude/Framework/commands/mais_plan_creator_atdd/{project_id}/.progress_atdd.json
```

### Spec Validation Contract (CRITICAL)
```
INPUT MUST be valid MAIS+ PRD spec:
  - Has "metadata.project_id" matching pattern: ^[a-z]+-[a-z0-9-]+-[0-9]{4}$
  - Has required sections: metadata, objective, useCases, architecture
  - useCases contains at least CORE array (may be empty)
  - architecture contains pattern object and modules array

VALIDATION COMMAND:
  node .claude/core/scripts/planning/complexity-analyzer.js --spec {resolved_path} --output json

IF validation FAILS:
  - ERROR PLAN-INVALID-SPEC with specific missing fields
  - DO NOT proceed with plan generation
```

---

## ATDD Cycle & Phase Structure

### Core Cycle
CRITERIA FIRST -> TESTS BEFORE CODE -> IMPLEMENTATION -> VALIDATION
1. ACCEPTANCE: Define Given-When-Then | 2. RED: Write failing test | 3. GREEN: Implement minimum code | 4. REFACTOR: Improve quality | 5. VERIFY: Confirm criteria met

### Phase Weights

| Phase | Weight | Focus |
|-------|--------|-------|
| ACCEPTANCE DEFINITION | 15% | Given-When-Then criteria |
| TEST SCAFFOLDING | 15% | Tests written (RED) |
| CORE IMPLEMENTATION | 35% | Code to pass tests (GREEN) |
| REFACTORING | 10% | CleanCode improvements |
| ENHANCEMENT | 10% | NICE features (ATDD cycle) |
| ACCEPTANCE VALIDATION | 15% | Final sign-off |

### Complexity-Based Subphases

| Level | Score | Total SP |
|-------|-------|----------|
| trivial | 0-10 | 2-4 |
| minimal | 11-20 | 7-14 |
| low | 21-40 | 15-28 |
| medium | 41-60 | 29-56 |
| high | 61-80 | 57-84 |
| maximum | 81-100 | 85-105 |

---

## Protocol

### F0: Pre-Flight
```
EXECUTE: node .claude/core/scripts/shared/preflight-protocol.js --command mais_plan_creator_atdd --memory --agents --templates plans/implementation_plan_atdd.json --output json
OUTPUT: { context, errors, warnings }
IF errors.length > 0: ERROR PLAN-ATDD-PREFLIGHT-FAILED

INPUT RESOLUTION:
  IF user provides {prd_spec_path}:
    USE specified path
  ELSE:
    AUTO-DETECT via prd-detector script:
      EXECUTE: node .claude/core/scripts/script_plan_creator/prd-detector.js --output json
      SCRIPT OUTPUT: { found, path, project_id, scope, stack, source }
      IF found === false: ERROR PLAN-NO-SOURCE
      USE: path from script output

EXECUTE: node .claude/core/scripts/planning/complexity-analyzer.js --spec {resolved_path} --output json
VALIDATE: spec_validated === true
INIT: complexity_score from analyzer output

# F-005 FIX: SPEC VALIDATION (from traditional)
EXECUTE: node .claude/core/scripts/shared/spec-validator.js --spec prd --path {resolved_path} --output json
VALIDATE: valid === true
IF valid === false: ERROR PLAN-INVALID-SPEC {errors}

# F-005 FIX: COMPATIBILITY CHECK (from traditional)
EXECUTE: node .claude/core/scripts/shared/compatibility-bridge.js --source prd --target plan --path {resolved_path} --output json
VALIDATE: score >= 0.75
IF score < 0.75: WARN "PRD may not be fully compatible with Plan Creator ATDD"
```

### F1: Complexity Analysis
```
EXECUTE: node .claude/core/scripts/planning/complexity-analyzer.js --spec {resolved_path} --output json

OUTPUT:
  - spec_validated: true/false
  - complexity.score (0-100)
  - complexity.level (trivial|minimal|low|medium|high|maximum)
  - complexity.breakdown (use_case, architecture, stack, integration, data)

NOTE: USE complexity.score/level ONLY. IGNORE plan_structure.phases (traditional, not ATDD).
ATDD uses: ACCEPTANCE, RED, GREEN, REFACTOR, ENHANCEMENT, VALIDATION
```

### F2: Acceptance Criteria Extraction
```
FOR each use case in [CORE, NICE, STRETCH]:
  TRANSFORM flow steps -> ACCEPTANCE CRITERIA

FORMAT (Gherkin):
  GIVEN: Preconditions (from useCases.*.precond + flow[0])
  WHEN: User action (from flow[0])
  THEN: Expected outcomes (from flow[1..n] + postcond)

OUTPUT: acceptance_criteria[] embedded in plan

EXAMPLE:
  Use Case: "User Login" -> AC-CORE-001
  GIVEN: User on login page with valid credentials
  WHEN: User clicks login button
  THEN: Redirected to dashboard, Session token created
```

### F3: Test Scaffolding (RED Phase)
```
INIT ATDD Tracking:
  EXECUTE: node .claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js --init --project-id {project_id} --tests {test_count} --output json

FOR each acceptance criterion:
  CREATE acceptance test that FAILS

TEST TYPES: E2E (Playwright/Cypress) | Integration (API+DB) | Unit (functions)

TEST FILE CONVENTIONS:
  tests/e2e/{use-case-id}.spec.ts       # E2E
  tests/integration/{use-case-id}.test.ts  # Integration
  tests/unit/{module}.test.ts           # Unit

TEST STRUCTURE:
  - id: AT-{TYPE}-{NNN} (matches AC-{TYPE}-{NNN})
  - acceptance_criterion: AC-{TYPE}-{NNN}
  - initial_state: RED (failing)
  - type: E2E|INTEGRATION|UNIT

ADD TESTS TO TRACKER:
  EXECUTE: node .claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js --add-test --project-id {project_id} --test-id {test_id} --type {type}

CRITICAL: ALL tests must be RED before implementation starts
```

### F4: Core Implementation (GREEN Phase)
```
FOR each failing test (priority order P0->P1->P2):
  IMPLEMENT minimum code to pass test

RULES:
  - Write ONLY enough code to pass
  - NO speculative features
  - Tests drive implementation

VERIFICATION:
  - Run test: MUST PASS (GREEN)
  - No regressions: Previous tests still pass

UPDATE TRACKING:
  EXECUTE: node .claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js --update --project-id {project_id} --test-id {test_id} --state GREEN --reason "Implementation complete"
```

### F5: Refactoring (REFACTOR Phase)
```
WHILE all tests pass:
  APPLY CleanCode:
    - Reduce complexity (CCN < 15)
    - Improve naming
    - Extract duplicated code
    - Apply patterns from profiles

RULES:
  - NEVER break a passing test
  - Run tests after EACH change
  - Small, incremental commits
```

### F6: Enhancement (NICE features)
```
FOR each NICE use case:
  REPEAT ATDD cycle:
    1. Define acceptance criteria
    2. Write failing test (RED)
    3. Implement minimum code (GREEN)
    4. Refactor

IF complexity < 20: SKIP this phase
```

### F7: Acceptance Validation
```
VALIDATE against ALL acceptance criteria:
  FOR each criterion:
    EXECUTE acceptance test
    VERIFY: test result is GREEN

CHECK ATDD STATUS:
  EXECUTE: node .claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js --status --project-id {project_id} --output json
  VERIFY: all_green === true

VALIDATE COMPLETION:
  EXECUTE: node .claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js --validate --project-id {project_id} --output json
  VERIFY: valid === true

SIGN-OFF:
  [ ] 100% CORE acceptance tests GREEN
  [ ] 100% NICE acceptance tests GREEN (if applicable)
  [ ] No regressions
  [ ] Coverage meets qa_min threshold
  [ ] CleanCode rules applied
```

### F8: Plan Generation & Output
```
USE template: .claude/core/templates/plans/implementation_plan_atdd.json

POPULATE:
  - metadata (from PRD spec, methodology: "ATDD")
  - complexity_assessment (from F1)
  - acceptance_criteria (from F2)
  - phases with ATDD-specific subphases
  - Each subphase MUST have: assigned_agent (primary), secondary_agent (fallback), agent (legacy)
  - test_inventory (all tests with initial RED state)
  - dependency_graph (test dependencies)
  - acceptance_matrix (criteria -> tests mapping)

CREATE FILES:
  - .claude/Framework/commands/mais_plan_creator_atdd/{project_id}/implementation_plan_atdd.json
  - .claude/Framework/commands/mais_plan_creator_atdd/{project_id}/.progress_atdd.json

# F-004 FIX: OUTPUT COMPATIBILITY CHECK (from traditional)
EXECUTE: node .claude/core/scripts/shared/compatibility-bridge.js --source plan --target executor --path {output_path}/implementation_plan_atdd.json --output json
VALIDATE: score >= 0.75
IF score < 0.75: WARN "ATDD Plan may not be compatible with Executor"

OUTPUT:
    ========================================
    MAIS+ Plan Creator ATDD - COMPLETED
    ========================================
    Project ID: {project_id}
    Complexity: {score} ({level})
    Acceptance Criteria: {criteria_count}
    Tests Scaffolded: {test_count} (RED)
    Cycle: RED -> GREEN -> REFACTOR -> VERIFY
    ========================================

MEMORY WRITE (MANDATORY):
  EXECUTE: node .claude/core/scripts/operativa/memory-bank-writer.js
           "{agent_name}" "plan-creator-atdd/{project_id}" "status:ok,complexity:{score},criteria:{count},tests:{test_count}" "{output_path}/implementation_plan_atdd.json" "ATDD plan created for {project_id}"

    MAIS+ Command finished successfully.
    ========================================
```

### F8.5: Post-Generation Verification
```
EXECUTE: node .claude/core/scripts/shared/spec-validator.js --spec plan --path {output_path} --output json
VALIDATE: valid === true
IF valid === false: ERROR PLAN-ATDD-VALIDATION-FAILED

EXECUTE: node .claude/core/scripts/shared/compatibility-bridge.js --source plan --target executor --path {output_path} --output json
VALIDATE: score >= 0.75
IF score < 0.75: WARN "Plan may not be fully compatible with executor"
```


---

## Error Codes

| Code | Condition | Action |
|------|-----------|--------|
| PLAN-NO-SOURCE | PRD spec not found | Run mais_prd_gen first |
| PLAN-INVALID-SPEC | Spec missing required fields | Fix PRD spec structure |
| PLAN-NO-ACCEPTANCE | Cannot extract acceptance criteria | Ensure use cases have flow steps |
| PLAN-TEST-SCAFFOLD-FAIL | Cannot create test scaffold | Check test framework config |
| PLAN-REGRESSION | Test went from GREEN to RED | Fix regression before continuing |
| PLAN-ACCEPTANCE-FAIL | Final validation failed | Review failing acceptance criteria |

---

## DoD (Hard - ATDD)

```
PRE-CONDITIONS:
[ ] complexity-analyzer.js executed
[ ] spec_validated === true
[ ] project_id matches pattern

AGENT ASSIGNMENT (for executor compatibility):
[ ] ALL subphases have assigned_agent populated
[ ] secondary_agent populated where applicable (from Agent Assignment table)
[ ] agent field also populated (legacy compatibility)

ACCEPTANCE CRITERIA:
[ ] ALL CORE use cases have acceptance criteria (Given-When-Then)
[ ] ALL acceptance criteria have unique IDs (AC-{TYPE}-{NNN})
[ ] ALL acceptance criteria are testable

TEST SCAFFOLDING:
[ ] ALL acceptance criteria have corresponding tests
[ ] ALL tests initially RED
[ ] Test files in correct locations
[ ] ATDD cycle tracker initialized

IMPLEMENTATION:
[ ] ALL CORE features implemented
[ ] ALL CORE tests GREEN
[ ] No regressions
[ ] CleanCode limits respected

ATDD TRACKING:
[ ] atdd-cycle-tracker.js --status shows all_green=true
[ ] atdd-cycle-tracker.js --validate shows valid=true

VALIDATION:
[ ] 100% acceptance criteria validated
[ ] 100% tests GREEN
[ ] Coverage meets qa_min

VERIFICATION:
  node .claude/core/scripts/planning/complexity-analyzer.js --spec {resolved_path}
  node .claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js --status --project-id {project_id}
  node .claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js --validate --project-id {project_id}
  cat .claude/Framework/commands/mais_plan_creator_atdd/{project_id}/implementation_plan_atdd.json | jq '.acceptance_criteria | length'
  npm test 2>&1 | grep -E "passing|failing"

MEMORY:
[ ] agentMemory.json updated (memory-bank-writer.js executed)
```

---

## Agent Assignment

REFERENCE: .claude/core/index/agents.json

| Task Domain | Primary Agent | Secondary |
|-------------|---------------|-----------|
| frontend | mais_frontend_ui_platform | mais_ui_ux_visual |
| backend | mais_back_api_platform | mais_ops_guardian |
| mobile | mais_mobile_platform | mais_frontend_ui_platform |
| qa | mais_quality_assurance | mais_technical_excellence |
| security | mais_security_specialist | mais_quality_assurance |
| sre/docs | mais_ops_guardian | - |
| architecture | mais_technical_excellence | - |
| multi-domain (3+) | mais_master_orchestrator | - |

**Rules**: Stack determines domain | 3+ domains -> orchestrator | Secondary if primary unavailable

---

*MAIS+ Framework - Plan Creator ATDD v1.4*
