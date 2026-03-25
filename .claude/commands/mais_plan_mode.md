---
name: mais_plan_mode
description: "Interactive plan mode: analyze request -> mini PRD -> plan with agent selection -> survey -> implement. Claude Code plan mode with MAIS+ enhancements."
argument-hint: "<request>"
allowed-tools: Task, Read, Write, Edit, Bash, Glob, Grep
---

# MAIS+ Plan Mode v2.2

Claude Code Plan Mode pattern with MAIS+ enhancements. Plan file is the CONTRACT.

## CRITICAL RULES

```
PLAN_MODE_ACTIVE: Read-only ONLY during Phases 1-4
PHASE_GUARDS: .claude/templates/plan-mode/phase_guards.md
ALLOWED_TOOLS_PLANNING: Read, Glob, Grep, Task(subagent), AskUserQuestion
FORBIDDEN_TOOLS_PLANNING: Edit, Write, Bash (except plan file)
PLAN_FILE_PATH: .claude/Framework/commands/mais_plan_mode/{id}/full_plan.md
CONTRACT_PRINCIPLE: Execution reads plan from DISK, never from memory
SURVEY_IS_EXIT_PLAN_MODE: P5 HALT until user approval [7/8/9/0/A]
SUBAGENT_INJECTION: .claude/templates/plan-mode/subagent_prompt_injection.md
AUTONOMY_KILL_SWITCH: .claude/Framework/commands/mais_plan_mode/AUTONOMY_DISABLED

SIMULATED_PLAN_MODE: true
  This command uses PROMPT-INJECTION plan mode, NOT native Claude Code plan mode.
  EnterPlanMode native tool is NEVER called.
  ExitPlanMode native tool MUST NEVER be called — it will fail with is_error:true
  because the session was never in native plan mode (root cause: JSONL cea033a6, 2026-03-23).
  After user approves [7] or [8], proceed DIRECTLY to P6. No ExitPlanMode needed.
  FORBIDDEN: Calling ExitPlanMode under any circumstances in this command.
```

---

## Schemas

**State:** `{ plan_mode_id, request, phase, stack, intent_sequence: [{type,status,deliverables}], is_multi_intent, agents, plan, survey_response, findings, constraints, validation_status, confidence, optimization }`

**Confidence:** `{ score: 0-100, level: 'high'|'medium'|'low', factors: {codebaseFamiliarity, intentClarity, agentMatch, historicalSuccess, complexityRisk}, reasoning, suggestions? }`

**Autonomy Decision (GC-4):** `{ plan_id, mode: 'auto_execute'|'auto_draft'|'manual', confidence, risk_score, risk_factors, decision_reasoning, can_override }`

**Risk Assessment (GC-4):** `{ score: 0-100, factors: {codebase_familiarity, intent_complexity, deliverable_count, multi_domain, has_destructive_ops}, mitigations }`

**Intent Keywords:**
```
ANALYZE: analiza|audit|revisa|investiga|examina|diagnostica|encuentra|check|analyze
CREATE: crea|implementa|haz|construye|desarrolla|nueva|nuevo|añade|build|create|implement
FIX: arregla|soluciona|corrige|repara|fix|resuelve|solve
REFACTOR: mejora|optimiza|refactoriza|rediseña|simplifica|improve|optimize|refactor
VALIDATE: verifica|valida|comprueba|asegura|confirma|chequea|test|validate|verify
MIGRATE: migra|actualiza|upgrade|convierte|portar|migrate
REVIEW: review|repasa|evalua|inspecciona
DOCUMENT: documenta|especifica|describe|explica|document
```

**Plan ID Format:** `mais-plan-{DBZ_WORD}-{TIMESTAMP}` (DBZ_WORDS from .claude/core/data/dbz_words.json)

**Severity:** `P0:CRITICAL` / `P1:HIGH` / `P2:MEDIUM` / `P3:LOW`

**Agent Selection:**
```
DOMAIN_AGENT_MAP:
  frontend: mais_front_one | backend: mais_back_one | mobile: mais_front_one
  qa: mais_qa_one | security: mais_sec_one | sre: mais_ops_docs_one
  architecture: mais_tech_one | research: mais_researcher | multi: mais_cto
INTENT_AGENT_MAP:
  analyze|research: mais_researcher | create|modify|migrate: {domain_agent}
  fix|refactor: {domain_agent} | validate: mais_qa_one
PARALLEL_LEGION: [mais_front_worker_one, mais_back_worker_one, mais_qa_worker_one, mais_sec_worker_one, mais_tech_worker_one]
```

---

## Protocol

### P0: Enter Plan Mode

```
# RE-ENTRY DETECTION (v2.0)
EXECUTE: node .claude/core/scripts/plan-mode/reentry-detector.js --plan-id {plan_mode_id}
IF reentry == true: HANDLE per type (completed|in_execution|awaiting_approval|in_progress)

EXECUTE: node .claude/core/scripts/shared/preflight-protocol.js --command mais_plan_mode --memory --agents --output json

GENERATE plan_mode_id:
  DBZ_WORDS = readJson(.claude/core/data/dbz_words.json).words
  random_word = DBZ_WORDS[Math.floor(Math.random() * DBZ_WORDS.length)]
  plan_mode_id = `mais-plan-${random_word}-${Date.now()}`

CREATE: .claude/Framework/commands/mais_plan_mode/{plan_mode_id}/
WRITE: state.json { plan_mode_id, request: "$ARGUMENTS", started_at: NOW, phase: "understanding" }

INJECT CONTEXT (Claude Code EnterPlanMode):
  "Plan mode is active. You MUST NOT make any edits (except plan file),
   run non-readonly tools, or otherwise make changes to the system."
```

### Phase 1: Initial Understanding (Read-Only)

```
PARSE $ARGUMENTS -> keywords, context
DETECT INTENT_SEQUENCE (SCAN for keywords, ADD {type,status,deliverables})
DETECT DOMAIN (keywords -> STACK_DOMAIN_MAP -> domains)
SELECT AGENTS (agents.primary = DOMAIN_AGENT_MAP[primary_domain])

EXPLORE CODEBASE (v2.0: Haiku + Parallel + Double-Check):
  INJECT: .claude/templates/plan-mode/subagent_prompt_injection.md WITH {phase:"understanding",plan_mode_id,intent_type}
  Task(Explore, model="haiku", "EXPLORE: {request}. Map structure, deps, patterns. OUTPUT: filenames+traces")
  PARALLEL: Glob (structure), Grep (patterns), Read (files)

CRITICAL: Haiku findings MUST be validated (Sonnet double-check):
  FOR each Haiku finding:
    VERIFY: file exists (Read tool)
    VERIFY: path is correct (no hallucination)
    VERIFY: assertion is accurate (Grep for evidence)
  IF invalid: discard finding, log to state.json: {haiku_finding_disarded: "reason"}

# CONFIDENCE CALCULATION (G-6)
EXECUTE: node .claude/core/scripts/plan-mode/confidence-scorer.js --calculate --state {state_path} --context {context_path}
OUTPUT: confidence.score, confidence.level, confidence.factors, confidence.reasoning
IF confidence.score < 70: DISPLAY confidence.suggestions

ESTIMATE EFFORT: (intent_sequence.length * 1.5)h + (is_multi_intent ? " multi" : "")
UPDATE state.json: phase: "design", haiku_findings_validated: true/false, discarded_count, confidence
```

### Phase 2: Design (Subagent Architecture) + Optimization (MR-2)

```
FOR each intent IN intent_sequence:
  architect = INTENT_AGENT_MAP[intent.type] || agents.primary

  INJECT: .claude/templates/plan-mode/subagent_prompt_injection.md WITH {phase:"design",plan_mode_id,intent_type}
  DESIGN_SUBAGENT_PROMPT: "Phase {index}: {intent.type}. Context: {filenames,traces}. Design approach. NO code."

  IF create|modify|migrate: {objective,deliverables:[paths],constraints,approach}
  IF analyze|research|review: {objective,focus_areas:[files],outputs:["Report"]}
  IF fix|refactor: {objective,issues:[locations],approach,validation}
  IF validate: {objective,validation_criteria:[],acceptance_tests:[]}

  UPDATE intent_sequence[index].deliverables = design_deliverables

# OPTIMIZATION STEP (MR-2 - Intent Chaining Optimizer)
EXECUTE: node .claude/core/scripts/plan-mode/execution-graph-optimizer.js --optimize state.json
IF optimization.was_optimized == true:
  DISPLAY:
    "----------------------------------------"
    "EXECUTION OPTIMIZATION AVAILABLE"
    "----------------------------------------"
    "Dependencies detected: {dependencies.length}"
    "Parallel groups: {parallel_groups.length}"
    "Estimated savings: {estimated_savings_percent}%"
    "Reasoning: {reasoning}"
    "----------------------------------------"
    "[Y] Apply optimization"
    "[N] Keep original sequence"
  IF user_approves:
    UPDATE state.optimization: {
      applied: true,
      original_sequence: optimization.original_order,
      optimized_sequence: optimization.optimized_order,
      user_approved: true,
      approved_at: NOW
    }
    intent_sequence = REORDER intent_sequence BY optimization.optimized_order
  ELSE:
    UPDATE state.optimization: { applied: false, user_approved: false }
  DISPLAY optimization result

# GC-2 SELF-OPTIMIZING GRAPHS (Learned Patterns)
EXECUTE: node .claude/core/scripts/plan-mode/graph-optimizer.js --optimize state.json
IF graph_optimization.optimizations_applied.length > 0:
  DISPLAY:
    "----------------------------------------"
    "GC-2: SELF-OPTIMIZING EXECUTION GRAPHS"
    "----------------------------------------"
    "Hidden dependencies detected: {hidden_dependencies_considered}"
    "Patterns analyzed: {patterns_analyzed}"
    "Optimizations: {optimizations_applied.length}"
    "Estimated improvement: {estimated_improvement_percent}%"
    "----------------------------------------"
  FOR each opt IN optimizations_applied:
    DISPLAY: "  - {opt.type}: {opt.tasks.join(', ')}"
    DISPLAY: "    Reason: {opt.reason} (confidence: {opt.confidence}%)"
  UPDATE state.graph_optimization: graph_optimization

execution_mode = (intent_sequence.length>=3 OR deliverables>=3 OR domains>=2) ? "parallel" : "sequential"
UPDATE state.json: phase_designs, execution_mode, phase: "review"
```

### Phase 3: Review (Verification)

```
RE-READ critical files
VALIDATE INTENT_SEQUENCE (deliverables have exact paths)
GENERATE findings.json IF ANY intent IN [analyze,fix,refactor]:
  FOR each issue: {id,severity:P0-P3,location,description,evidence,solutions:[min2],chosen_solution,affected_points}

IF validation fails: AskUserQuestion -> IF adjust: GOTO Phase 2
UPDATE state.json: findings, phase: "final_plan"
```

### Phase 4: Final Plan (Write Contract)

```
WRITE full_plan.md (ONLY file editable in plan mode):
========================================
MAIS+ PLAN MODE - EXECUTABLE PLAN
========================================
# Plan ID: {plan_mode_id}
# Generated: {timestamp}

## Original Request
{request}

## Intent Sequence
{phases}

## Analysis
- Primary Intent: {primary_intent}
- Multi-Intent: {is_multi_intent}
- Domains: {domains}
- Effort Estimate: {effort}
- Execution Mode: {execution_mode}
- Confidence: {confidence.score}/100 ({confidence.level})
  - Codebase Familiarity: {confidence.factors.codebaseFamiliarity}%
  - Intent Clarity: {confidence.factors.intentClarity}%
  - Agent Match: {confidence.factors.agentMatch}%
  - Historical Success: {confidence.factors.historicalSuccess}%
  - Complexity Risk: {confidence.factors.complexityRisk}%

## Phase Breakdown
FOR each intent IN intent_sequence:
  ### Phase {index}: {intent.type}
  - Objective: {intent.objective}
  - Deliverables: {intent.deliverables} (exact paths)
  - Agent: {intent.agent}
  - Constraints: {intent.constraints}
  - Dependencies: {intent.deps}
  - Execution: {intent.execution_mode} (parallel|sequential)

## Execution Graph
CRITICAL: Specify parallel/sequential for EACH task
```json
{
  "execution_graph": {
    "mode": "{execution_mode}",
    "tasks": [
      {
        "id": "task-1",
        "phase": 1,
        "description": "{task_description}",
        "execution": "sequential",
        "dependencies": [],
        "agent": "{agent_name}",
        "deliverables": ["{path1}", "{path2}"]
      },
      {
        "id": "task-2",
        "phase": 1,
        "description": "{task_description}",
        "execution": "parallel",
        "dependencies": [],
        "agent": "{agent_name}",
        "deliverables": ["{path3}"]
      },
      {
        "id": "task-3",
        "phase": 2,
        "description": "{task_description}",
        "execution": "sequential",
        "dependencies": ["task-1", "task-2"],
        "agent": "{agent_name}",
        "deliverables": ["{path4}"]
      }
    ]
  }
}
```

## Agent Assignments
| Phase | Intent | Agent | Mode |
|-------|--------|-------|------|
| {table}

## Validation
- [ ] All deliverables created with exact paths
- [ ] CleanCode metrics passed (CCN < 15, functions < 125 LOC)
- [ ] Double-check done (Haiku findings validated by Sonnet)
- [ ] Execution graph validated (no circular dependencies)

## Execution
/mais_executor --plan-path {plan_path}
OR manual: Task({agent}, "READ full_plan.md. EXECUTE phase {idx}")

========================================

PRINT full_plan.md
SAVE: full_plan.md
UPDATE state.json: phase: "exit_plan_mode"
```

### P5: Exit Plan Mode (Survey - HALT)

```
# GC-4: RISK ASSESSMENT
EXECUTE: node .claude/core/scripts/plan-mode/risk-assessor.js --assess --state {state_path}
OUTPUT: risk_assessment.score, risk_assessment.factors, risk_assessment.mitigations

# GC-4: AUTONOMY DECISION
EXECUTE: node .claude/core/scripts/plan-mode/autonomy-engine.js --decide --state {state_path}
OUTPUT: autonomy_decision.mode, autonomy_decision.confidence, autonomy_decision.risk_score, autonomy_decision.decision_reasoning

# SURVEY DISPLAY
EXECUTE: node .claude/core/scripts/plan-mode/exit-plan-mode.js --plan-id {plan_mode_id} --survey

OUTPUT:
========================================
PLAN READY - USER APPROVAL REQUIRED
========================================
Plan ID: {plan_mode_id}
Phases: {intent_sequence.length} | Mode: {execution_mode}
Optimization Applied: {state.optimization.applied ? 'YES' : 'NO'}
Estimated Savings: {state.optimization.estimated_savings || 0}%
Autonomy Mode: {autonomy_decision.mode.toUpperCase()}
[7] APPROVE & IMPLEMENT NOW
[8] APPROVE WITH CUSTOM AGENTS
[9] MODIFY PLAN -> Phase 2
[0] CANCEL -> Save for later
IF autonomy_decision.mode IN ['auto_draft', 'auto_execute'] AND NOT AUTONOMY_DISABLED:
  [A] AUTO-APPROVE ({autonomy_decision.mode}) -> {autonomy_decision.decision_reasoning}
========================================

HALT. WAITING FOR USER INPUT...
IF option: EXECUTE: node .claude/core/scripts/plan-mode/exit-plan-mode.js --plan-id {plan_mode_id} --approve {option}
IF 7: GOTO P6 | IF 8: GOTO P6 (custom) | IF 9: GOTO Phase 2 | IF 0: GOTO P7 | IF A: GOTO P6 (auto)

# CRITICAL: Do NOT call native ExitPlanMode tool here or at any point.
# Simulated plan mode — no native plan mode to exit. Proceed directly to P6.
# Ask the user: "Plan listo. Procedo con /mais_executor, o prefieres revisar primero?"
```

#### GC-4: Auto-Approve Rules

```
IF AUTONOMY_DISABLED file exists:
  ALWAYS force manual mode (no [A] option displayed)

DECISION MATRIX:
  confidence >= 90 AND risk_score <= 20 -> mode: auto_execute
    [A] triggers immediate execution (equivalent to [7])
  confidence >= 80 AND risk_score <= 30 -> mode: auto_draft
    [A] queues plan for batch review
  ELSE -> mode: manual
    No [A] option available

KILL SWITCH: Create .claude/Framework/commands/mais_plan_mode/AUTONOMY_DISABLED to disable all auto modes.
```

### P6: Execute (Read Plan From Disk - v2.0 Merged)

```
# HASH VALIDATION (v2.0)
EXECUTE: node .claude/core/scripts/plan-mode/hash-validator.js --plan-path {plan_path}
IF valid == false: PRINT validation error, PROMPT continue, HALT IF N

READ full_plan.md from disk (CONTRACT - not from memory)

IF is_multi_intent:
  FOR each phase: Task(INTENT_AGENT_MAP[intent.type], "EXECUTE Phase. READ full_plan.md. OUTPUT outputs/phase-{idx}/")
ELSE IF execution_mode=="parallel":
  Task(mais_front_worker_one,"Group A"), Task(mais_back_worker_one,"Group B"), Task(mais_qa_worker_one,"Group C"), Task(mais_sec_worker_one,"Group D"), Task(mais_tech_worker_one,"Group E")
  WAIT: All complete (30min)
ELSE:
  Task({primary_agent}, "IMPLEMENT plan. READ full_plan.md. OUTPUT outputs/")

IF custom_agents (option 8):
  FOR each phase: PRINT agent list [1-8], CONFIRM selected, DISPATCH

# DOUBLE CHECK (fix/refactor/analyze only)
IF ANY intent IN [fix,refactor,analyze] AND findings.length > 0:
  RE-VERIFY findings, RUN validation (lint/build/tests), UPDATE validation_status
  IF NOT verified: PRINT issues, PROMPT continue, HALT IF N

UPDATE state.json: intent_sequence, implementation_status, validation_status
GOTO P7
```

### P7: Finalization

```
UPDATE full_plan.md: Execution Status, Completed Phases, Validation
MEMORY: node .claude/core/scripts/operativa/memory-bank-writer.js "mais_plan_mode" "plan-mode/{id}" "status:{status}" "." "Plan"
OUTPUT: state.json, full_plan.md (CONTRACT), findings.json (if applicable), outputs/
UPDATE state.json: phase: "done"|"cancelled", completed_at: NOW
```

---

## Error Codes

| Code | Action |
|------|--------|
| PLANMODE-PREFLIGHT-FAILED | Check rules.md |
| PLANMODE-NO-REQUEST | Provide request |
| PLANMODE-PLAN-INVALID | Return to Phase 2 |
| PLANMODE-AGENT-UNAVAILABLE | Select another |
| PLANMODE-TIMEOUT | Split phases |
| PLANMODE-VALIDATION-FAILED | Review issues |

---

## DoD

```
[ ] P0: preflight | plan_mode_id | state.json | reentry detection
[ ] Phase 1: intent_sequence | agents | Explore(Haiku) | codebase explored
[ ] Phase 1.5: Haiku findings validated (Sonnet double-check) | paths verified | assertions checked
[ ] Phase 2: designs | subagent injection | deliverables with paths
[ ] Phase 3: validation passed | findings.json (severity + 2 solutions)
[ ] Phase 4: full_plan.md written | printed | execution_graph with parallel/sequential
[ ] P5: risk_assessment (GC-4) | autonomy_decision (GC-4) | Survey HALTED | approval [7/8/9/0/A]
[ ] P6: hash validation | read from DISK | outputs created | double-check (if applicable)
[ ] P7: agentMemory updated | state.json finalized
```

---

## Outputs

```
STATE: state.json
PLAN: full_plan.md (CONTRACT - re-executable)
FINDINGS: findings.json (if analyze|fix|refactor)
CODE: outputs/ (if implemented)
```

---

*MAIS+ Framework - Plan Mode v2.2 | Claude Code Plan Mode Pattern + Haiku Validation + Execution Graph + GC-4 Autonomous Synthesis*
