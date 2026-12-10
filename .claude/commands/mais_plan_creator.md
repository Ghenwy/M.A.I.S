---
name: mais_plan_creator
description: "Creates detailed implementation plans from PRD specs. Takes mais_prd_gen output as SOT and generates actionable, phase-structured development plans for AI agents."
agent: mais_tech_excell
context: fork
---

# MAIS+ Plan Creator v1.3

Takes PRD specs (from mais_prd_gen) as Source of Truth and creates highly detailed implementation plans structured in phases and subphases for AI agents.

## TOON Reading (Token Optimization)

```
TOON_PATTERN: When reading JSON files, prefer .toon with .json fallback
  IF {file}.toon exists AND is fresh (mtime >= {file}.json): READ {file}.toon
  ELSE: READ {file}.json

APPLIES TO:
  - spec_plan.json -> spec_plan.toon (PRD input, 50-150KB)
  - implementation_plan.json -> implementation_plan.toon (Plan output, 100-300KB)
  - .progress.json -> .progress.toon
  - All evidence and analysis files
```

## IA-First Contract

### Inputs
```
REQUIRED: .claude/Framework/commands/mais_prd_gen/{project_id}.json (PRD specs document)

DERIVED (from PRD specs):
  - project_id: from metadata
  - scope: from metadata
  - stack: from metadata
  - useCases: CORE/NICE/STRETCH
  - architecture: pattern + modules
  - constraints: time, qa gates
  - cleanCode: rules per stack
```

### Outputs
```
PRIMARY:  .claude/Framework/commands/mais_plan_creator/{project_id}/implementation_plan.json
TEMPLATE: .claude/templates/schemas/plans/implementation_plan.json
TRACKING: .claude/Framework/commands/mais_plan_creator/{project_id}/.progress.json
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

## Phase Structure

| Phase | Purpose | Weight | Focus |
|-------|---------|--------|-------|
| Skeleton | Project foundation, structure, config | 20% | Setup, scaffolding, dependencies |
| Core | Essential features, main use cases | 20% | CORE use cases implementation |
| Nice To Have | Secondary features, enhancements | 15% | NICE use cases, improvements |
| QA | Testing, validation, quality gates | 10% | Test coverage, gate validation |
| Pre-release | Deployment prep, documentation | 5% | Docs, env config, staging |
| Hardening | Edge cases, error handling, perf | 15% | Polish, optimization, robustness |
| Final QA | End-to-end validation, sign-off | 15% | Full validation, release ready |

### Complexity-Based Subphase Distribution

| Level | Score | Total SP | Phases |
|-------|-------|----------|--------|
| trivial | 0-10 | 2-4 | Skeleton + Core+QA merged |
| minimal | 11-20 | 7-14 | 4 phases (skip Nice, Hardening, PreRelease) |
| low | 21-40 | 15-28 | 7 phases, 2-4 SP each |
| medium | 41-60 | 29-56 | 7 phases, 4-8 SP each |
| high | 61-80 | 57-84 | 7 phases, 8-12 SP each |
| maximum | 81-100 | 85-105 | 7 phases, 12-15 SP each |

---

## Protocol

### F0: Pre-Flight
```
EXECUTE: node .claude/core/scripts/shared/preflight-protocol.js --command mais_plan_creator --memory --agents --templates plans/implementation_plan.json --output json
OUTPUT: { context, errors, warnings }
IF errors.length > 0: ERROR PLAN-PREFLIGHT-FAILED

INPUT RESOLUTION:
  IF user provides {prd_spec_path}:
    USE specified path
  ELSE:
    AUTO-DETECT via prd-detector script:
      EXECUTE: node .claude/core/scripts/script_plan_creator/prd-detector.js --output json
      SCRIPT OUTPUT: { found, path, project_id, scope, stack, source }

      # F-015 FIX: MANDATORY ERROR IF NO PRD FOUND
      IF found === false:
        ERROR PLAN-NO-INPUT
        MESSAGE: "No PRD spec found. Run /mais_prd_gen first or provide --prd-path"
        HALT: Do not proceed, do not execute any analysis

      # F-015 FIX: AUTO-CONFIRM DETECTED PRD
      PRINT: "{CYAN}[DETECTED]{RESET} Found PRD: {path}"
      PRINT: "  Project: {project_id} | Scope: {scope} | Stack: {stack}"
      PRINT: "  Source: {source}"
      PROMPT: "Use this PRD? [Y/n]"
      IF user responds 'n' or 'N':
        ERROR PLAN-USER-CANCEL
        MESSAGE: "User cancelled. Provide explicit --prd-path to use different PRD"
        HALT
      ELSE:
        USE: path from script output (default Y)

EXECUTE: node .claude/core/scripts/shared/spec-validator.js --spec prd --path {resolved_path} --output json
VALIDATE: valid === true
IF valid === false: ERROR PLAN-INVALID-SPEC {errors}

EXECUTE: node .claude/core/scripts/shared/compatibility-bridge.js --source prd --target plan --path {resolved_path} --output json
VALIDATE: score >= 0.75
IF score < 0.75: WARN "PRD may not be fully compatible with Plan Creator"

# F-017 FIX: PHASE CHECKPOINT INITIALIZATION
CHECKPOINT INIT:
  EXECUTE: node .claude/core/scripts/shared/phase-checkpoint.js --init --project-id {project_id} --context "plan_creator" --output json
  SCRIPT OUTPUT: { success, checkpoint_path, status }

REENTRY DETECTION:
  IF --reentry flag OR checkpoint exists with status "in_progress":
    EXECUTE: node .claude/core/scripts/shared/phase-checkpoint.js --status --project-id {project_id} --output json
    OUTPUT: { current_phase, completed_phases[], pending_phases[] }
    PRINT: "{YELLOW}[REENTRY]{RESET} Resuming from phase: {current_phase}"
    SKIP TO: {current_phase} phase (phases before already completed)
```

### F1: Complexity Analysis
```
EXECUTE SCRIPT:
  node .claude/core/scripts/planning/complexity-analyzer.js --spec {resolved_path} --output json

SCRIPT OUTPUT provides:
  - spec_validated: true/false
  - complexity.score (0-100)
  - complexity.level (trivial|minimal|low|medium|high|maximum)
  - complexity.breakdown (use_case, architecture, stack, integration, data)
  - plan_structure.phases (with subphase counts)
  - plan_structure.adjustments (phase removals/modifications)

USE script output as SOT - NO manual calculation

# F-017: Checkpoint after F1
CHECKPOINT SAVE:
  EXECUTE: node .claude/core/scripts/shared/phase-checkpoint.js --checkpoint --project-id {project_id} --phase F1 --status completed --output json
  ON TOKEN LIMIT NEAR: Generate reentry command and HALT gracefully
```

### F2: CleanCode Rules Loading
```
DETECT PROFILES via yaml-loader shared utility:
  EXECUTE: node -e "
const l = require('./.claude/core/scripts/shared/yaml-loader');
const stacks = '{stack_comma_separated}'.split(',').map(s => s.trim()).filter(Boolean);
const seen = new Set();
const order = [];
const missing = [];
function add(p) { if (!seen.has(p)) { seen.add(p); order.push(p); } }
add('general');
for (const s of stacks) {
  const resolved = l.resolveProfileName(s);
  if (resolved) { l.getLoadOrder(resolved).forEach(add); }
  else { missing.push(s); }
}
console.log(JSON.stringify({ load_order: order, missing_stacks: missing }));
"
  OUTPUT: { load_order[], missing_stacks[] }

FOR each profile in load_order:
  READ: .claude/core/cleanCode/{profile}.yaml
  STORE: rules for subphase task generation

RULES TO APPLY:
  - complexity_limits (CCN, LOC)
  - naming_conventions
  - patterns_required
  - forbidden_patterns

# F-017: Checkpoint after F2
CHECKPOINT SAVE:
  EXECUTE: node .claude/core/scripts/shared/phase-checkpoint.js --checkpoint --project-id {project_id} --phase F2 --status completed --output json
```

### F3: Phase & Subphase Definition
```
FOR each phase from complexity-analyzer output:

  GENERATE subphases with required fields:
    - id: SP-{PHASE}-{NN}
    - name: Clear, actionable name
    - objective: What this achieves (max 300 chars)
    - tasks: Specific atomic actions (min 1)
    - agent: Recommended agent (legacy compatibility)
    - assigned_agent: Primary agent from agents.json (REQUIRED for executor)
    - secondary_agent: Fallback agent if primary unavailable (from Agent Assignment table)
    - parallel: boolean + parallel_with list
    - dependencies: subphase ids that must complete first
    - dod: Definition of Done checklist (min 3 items)
    - evidence: Proofs of completion (min 2 items)
    - estimated_time_minutes: Calculated via scope-calculator CLI
      USAGE: node .claude/core/scripts/scope/scope-calculator.js --scope {scope} --est_h {factor} --output json
      FACTORS: bajo (0.5x), medio (1.0x), alto (2.0x)

PHASE-SPECIFIC CONTENT:

SKELETON: structure, dependencies, config, env, git/hooks, CI/CD skeleton
CORE: one SP per CORE use case, models/entities, API/components, business logic
NICE: one SP per NICE use case (or grouped), enhancements (if complexity >= 20)
QA: unit test setup, integration tests, E2E, coverage, lint/format
PRERELEASE: docs, env config, staging, release notes (if complexity >= 30)
HARDENING: error handling, edge cases, perf, security, a11y (if complexity >= 25)
FINALQA: full E2E validation, success criteria check, sign-off prep

# F-017: Checkpoint after F3 (usually longest phase)
CHECKPOINT SAVE:
  EXECUTE: node .claude/core/scripts/shared/phase-checkpoint.js --checkpoint --project-id {project_id} --phase F3 --status completed --output json
  ON TOKEN LIMIT NEAR: Generate reentry command and HALT gracefully
```

### F4: Dependency Graph
```
BUILD:
  - Phase dependencies (Skeleton -> Core -> Nice -> QA -> Hardening -> FinalQA)
  - Subphase dependencies within phases
  - Parallel execution opportunities

VALIDATE via dag-validator script:
  EXECUTE: node .claude/core/scripts/script_plan_creator/dag-validator.js --file {dependencies_path} --output json
  SCRIPT OUTPUT: { valid, cycles[], topological_order[], parallel_groups[], critical_path[], max_depth }
  IF valid === false: ERROR PLAN-CYCLIC-DEPENDENCIES (report cycles)

IDENTIFY:
  - Critical path (longest dependency chain)
  - Parallel groups (can execute simultaneously)

OUTPUT: execution_order, parallel_groups, critical_path

# F-017: Checkpoint after F4
CHECKPOINT SAVE:
  EXECUTE: node .claude/core/scripts/shared/phase-checkpoint.js --checkpoint --project-id {project_id} --phase F4 --status completed --output json
```

### F5: Agent Assignment
```
DETECT AGENT via agent-mapper script:
  EXECUTE: node .claude/core/scripts/script_plan_creator/agent-mapper.js --stack "{stack_comma_separated}" --output json
  SCRIPT OUTPUT: { primary_agent, secondary_agent, domains[], multi_domain }

  Alternative for explicit domain:
  EXECUTE: node .claude/core/scripts/script_plan_creator/agent-mapper.js --domain {domain} --output json

REFERENCE: .claude/core/index/agents.json

DOMAIN MAPPING:
| Task Domain | Primary Agent | Secondary |
|-------------|---------------|-----------|
| frontend | mais_front_one | mais_styles_one |
| backend | mais_back_one | mais_ops_docs_one |
| mobile | mais_front_one | mais_front_one |
| qa | mais_qa_one | mais_tech_one |
| security | mais_sec_one | mais_qa_one |
| sre/docs | mais_ops_docs_one | - |
| architecture | mais_tech_one | - |
| research | mais_researcher | - |
| multi-domain (3+) | mais_cto | - |

RULES:
  - Stack determines domain (React->frontend, Node->backend, RN->mobile)
  - If subphase touches 3+ domains -> orchestrator
  - Secondary used if primary unavailable or domain overlap
  - ALL agents must exist in agents.json

# F-017: Checkpoint after F5
CHECKPOINT SAVE:
  EXECUTE: node .claude/core/scripts/shared/phase-checkpoint.js --checkpoint --project-id {project_id} --phase F5 --status completed --output json
```

### F6: Plan Generation
```
USE template: .claude/templates/schemas/plans/implementation_plan.json

VALIDATE before write:
  - ALL subphases have required fields (id, name, objective, tasks, agent, dod, evidence)
  - Dependencies form DAG (no cycles)
  - Agent assignments reference valid agents
  - Time estimates > 0

CREATE FILES:
  - .claude/Framework/commands/mais_plan_creator/{project_id}/implementation_plan.json
  - .claude/Framework/commands/mais_plan_creator/{project_id}/.progress.json

# F-017: Checkpoint after F6 (plan created, final phases remaining)
CHECKPOINT SAVE:
  EXECUTE: node .claude/core/scripts/shared/phase-checkpoint.js --checkpoint --project-id {project_id} --phase F6 --status completed --output json
```

### F7: Progress Tracking
```
INIT via dag-validator script:
  EXECUTE: node .claude/core/scripts/script_plan_creator/dag-validator.js --init-progress --project-id {project_id} --subphases {total_count} --output json --write

  With phases:
  EXECUTE: node .claude/core/scripts/script_plan_creator/dag-validator.js --init-progress --project-id {project_id} --phases @{phases_file} --subphases {total_count} --output json --write

SCRIPT OUTPUT: .claude/Framework/commands/mais_plan_creator/{project_id}/.progress.json

PROGRESS STRUCTURE:
{
  "project_id": "{project_id}",
  "started": "{timestamp}",
  "status": "NOT_STARTED",
  "completed_subphases": [],
  "failed_subphases": [],
  "total_subphases": {count},
  "completion_percentage": 0,
  "phase_progress": { PHASE: { "total": N, "completed": 0 } }
}
```

### F8.5: Output Compatibility Check (NEW)
```
EXECUTE: node .claude/core/scripts/shared/compatibility-bridge.js --source plan --target executor --path {output_path}/implementation_plan.json --output json
VALIDATE: score >= 0.75
IF score < 0.75: WARN "Plan may not be compatible with Executor"
```

### F8: Validation & Output
```
FINAL VALIDATE:
  - PRD spec_validated === true
  - implementation_plan.json exists and parses
  - .progress.json exists and parses
  - ALL phases from complexity analysis present
  - NO circular dependencies (topological sort succeeds)
  - ALL agent assignments valid

OUTPUT:
    ========================================
    MAIS+ Plan Creator - COMPLETED
    ========================================
    Project ID: {project_id}
    Complexity: {score} ({level})
    Phases: {phase_count}
    Subphases: {subphase_total}

    Output: .claude/Framework/commands/mais_plan_creator/{project_id}/
    ========================================

# F-016 FIX: TOON OUTPUT FOR TOKEN SAVINGS (30-60% reduction)
TOON GENERATION:
  EXECUTE: node .claude/core/scripts/shared/toon-helper.js --stats {output_path}/implementation_plan.json
  SCRIPT OUTPUT: { jsonExists: true, jsonSize: N, toonExists: false }

  NOTE: toon-helper.js automatically creates .toon when writing via toonWrite()
  For manual TOON generation or refresh:
    - The implementation_plan.json is already written
    - Future reads will prefer .toon if fresh (mtime >= .json)
    - TOON provides 30-60% token savings for large plans

  TOON USAGE IN OTHER COMMANDS:
    - mais_executor: Uses TOON pattern in E0 preflight
    - mais_analyst_debug: Uses TOON pattern for analysis reports
    - All commands with TOON_PATTERN section benefit from .toon files

MEMORY WRITE (MANDATORY):
  EXECUTE: node .claude/core/scripts/operativa/memory-bank-writer.js
           "{agent_name}" "plan-creator/{project_id}" "status:ok,complexity:{score},phases:{count},subphases:{total}" "{output_path}/implementation_plan.json" "Plan created for {project_id}"

    MAIS+ Command finished successfully.
    ========================================
```

---

## Error Codes

| Code | Condition | Action |
|------|-----------|--------|
| PLAN-NO-SOURCE | PRD spec not found | Verify path, run mais_prd_gen first |
| PLAN-INVALID-SPEC | Spec missing required fields / invalid project_id | Fix PRD spec structure |
| PLAN-COMPLEXITY-FAIL | complexity-analyzer.js failed | Check spec format, manual override |
| PLAN-CLEANCODE-MISSING | Stack has no CleanCode profile | Use general.yaml |
| PLAN-DEPENDENCY-CYCLE | Circular dependencies detected | Fix phase/subphase dependencies |
| PLAN-AGENT-INVALID | Agent assignment references non-existent agent | Use valid MAIS+ agent |

---

## DoD (Hard)

```
MANDATORY (ALL must PASS):

PRE-CONDITIONS:
[ ] complexity-analyzer.js executed successfully
[ ] spec_validated === true from analyzer output
[ ] project_id matches pattern ^[a-z]+-[a-z0-9-]+-[0-9]{4}$

OUTPUT FILES:
[ ] implementation_plan.json EXISTS and parses as valid JSON
[ ] .progress.json EXISTS and parses as valid JSON
[ ] implementation_plan.json validates against template schema

CONTENT INTEGRITY:
[ ] ALL phases from complexity analysis present in output
[ ] ALL subphases have: id, name, objective (max 300 chars), tasks (min 1), agent, assigned_agent
[ ] ALL subphases have: secondary_agent (where applicable from Agent Assignment table)
[ ] ALL subphases have: dod (min 3 items), evidence (min 2 items)
[ ] dependencies array contains only valid SP-{PHASE}-{NN} ids
[ ] parallel_with array contains only valid SP-{PHASE}-{NN} ids

DEPENDENCY VALIDATION:
[ ] Topological sort of execution_order SUCCEEDS (no cycles)
[ ] ALL dependencies reference subphases that exist
[ ] Critical path length <= total_subphases

AGENT VALIDATION:
[ ] ALL agent assignments reference valid MAIS+ agents
[ ] mais_front_one for UI tasks
[ ] mais_back_one for API/DB tasks
[ ] mais_qa_one for QA tasks

CLEANCODE:
[ ] CleanCode profile loaded for EACH stack technology
[ ] complexity_limits referenced in relevant subphases

VERIFICATION COMMANDS:
  node .claude/core/scripts/planning/complexity-analyzer.js --spec {resolved_path}
  cat .claude/Framework/commands/mais_plan_creator/{project_id}/implementation_plan.json | jq '.phases | length'
  cat .claude/Framework/commands/mais_plan_creator/{project_id}/implementation_plan.json | jq '.phases[].subphases[] | keys'

MEMORY:
[ ] agentMemory.json updated (memory-bank-writer.js executed)
```

---
*MAIS+ Framework - Plan Creator v1.3*
