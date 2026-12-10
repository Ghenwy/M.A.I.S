---
name: mais_prd_gen
description: "PRD/Specs generator for development projects. Creates high-quality implementation specs from user requirements. Integrates with scope-matrix for time/QA constraints."
agent: mais_tech_excell
context: fork
---

# MAIS+ PRD Generator v3.1

> **CRITICAL EXECUTION DIRECTIVE (READ BEFORE ANYTHING ELSE)**
>
> YOU are executing this command as `mais_tech_excell`. This is NOT a delegation task.
> DO NOT use the Agent tool to dispatch to `mais_ops_docs_one`, `mais_qa_one`, or ANY other agent.
> DO NOT produce YAML reports, ops assessments, or quality audits. Those are DIFFERENT commands.
> YOU MUST directly generate a JSON PRD file at: `.claude/Framework/commands/mais_prd_gen/{project_id}.json`
> Follow the F0-F8 protocol below. Write the JSON file yourself using the Write tool.
> If you cannot generate the PRD yourself, declare `RUNNABILITY_GAP` and HALT. Do NOT delegate.

Generates implementation specs (PRD) from user requirements with scope-matrix integration, CleanCode rules, brainstorming enhancement, and learning from historical projects.

## TOON Reading -- reference

TOON Reading has been externalized to a shared template: `.claude/templates/shared/toon-pattern.md`

## IA-First Contract

### Inputs
```
USER PROMPT: Natural language description of what to build
EXTRACTED:
  - scope: PoC | MVP | MVP+ | produccion | enterprise
  - stack: [technologies detected]
  - features: [list from prompt]
  - constraints: [list from prompt]
```

### Outputs (MANDATORY)
```
PRIMARY:  .claude/Framework/commands/mais_prd_gen/{project_id}.json
OPTIONAL: .claude/Framework/commands/mais_prd_gen/{PREFIX}-{SUBPREFIX}-{NNNN}.md
TEMPLATE: .claude/templates/schemas/specs/spec_plan.json

NAMING: {PREFIX}-{SUBPREFIX}-{NNNN}
  PREFIX: web|api|mobile|desktop|cli|lib|plugin
  SUBPREFIX: feature/domain (max 3 words, kebab-case)
  NNNN: 4-digit incremental ID
```

---

## Hard Rules (NON-NEGOTIABLE)

```
HR-PRD-001: OUTPUT FORMAT ENFORCEMENT
  FORMAT: JSON only. NEVER YAML, NEVER Markdown-only, NEVER any other format.
  PATH:   .claude/Framework/commands/mais_prd_gen/{project_id}.json
  SCHEMA: Must validate against .claude/templates/schemas/specs/spec_plan.json
  VIOLATION: ERROR PRD-OUTPUT-FORMAT-VIOLATION -> HALT, do not mark COMPLETED.

HR-PRD-002: AGENT ROUTING ENFORCEMENT
  AGENT: This command MUST be executed by the agent declared in frontmatter (mais_tech_excell).
  NEVER delegate primary PRD generation to: mais_ops_docs_one, mais_qa_one, or any other agent.
  Supporting agents may contribute inputs (brainstorming, research) but the FINAL output must be
  generated and written by the frontmatter agent following the F0-F8 protocol defined below.
  VIOLATION: ERROR PRD-AGENT-MISMATCH -> HALT, re-route to correct agent.

HR-PRD-003: POST-WRITE VALIDATION (MANDATORY)
  AFTER writing output file:
    1. VERIFY file exists at expected path
    2. VERIFY file parses as valid JSON (JSON.parse succeeds)
    3. VERIFY file contains required top-level keys: metadata, objective, constraints, useCases, qa
    4. VERIFY file is NOT empty and size > 500 bytes
  IF any check fails: ERROR PRD-OUTPUT-CORRUPT -> DELETE invalid file, retry F6-F8.

HR-PRD-004: NO ORPHAN OUTPUTS
  ALL outputs MUST land in .claude/Framework/commands/mais_prd_gen/ directory.
  NEVER write PRD output to agent report directories (.claude/Framework/agents/*/reports/).
  NEVER write PRD output to research directories (.claude/Framework/research/).
  Agent reports and research are INPUTS to PRD, not PRD outputs.
```

---

## Protocol

### F0: Pre-Flight
```
EXECUTE: node .claude/core/scripts/shared/preflight-protocol.js --command mais_prd_gen --memory --agents --templates specs/spec_plan.json --output json
OUTPUT: { context, errors, warnings }
IF errors.length > 0: ERROR PRD-PREFLIGHT-FAILED

READ (from context):
  - .claude/core/scopeMatrix/scope-matrix.md
  - .claude/templates/schemas/specs/stack-compatibility-matrix.json

VERIFY: MCP tools available (desktopCommander, playwright)
INIT: confidence_score = 0.0, quality_score = 0.0
```

### F1: Gap Analysis with Auto-Fill
```
GOAL: confidence_score >= 0.90
MODE: FULL AUTONOMOUS with documented assumptions

PARSE user_prompt -> extract scope_attempt, stack_detected, features_raw, constraints_raw

CONFIDENCE SCORING:
  +0.15 scope stated | +0.10 stack detectable | +0.10 features identified
  +0.10 users inferable | +0.10 flow inferable | +0.10 data model inferable
  +0.10 constraints understood | +0.05 performance | +0.05 security

AUTO-FILL GAPS (MR3):
  IF confidence < 0.90:
    - MAKE reasonable assumptions from historical patterns (Memory)
    - DOCUMENT all assumptions with confidence level
    - FLAG assumptions for user review
    - USER REQUIREMENTS ALWAYS RESPECTED (never override explicit input)
    - CONTINUE if confidence >= 0.70 with assumptions
    - STOP only if confidence < 0.70 (critical gaps)

CONFIDENCE PROGRESS BAR (Gem 9):
  Display: [========75%====--] confidence: 0.75
  Show what's inferred vs stated
```

### F1.5: Stack Compatibility Check (MR5)
```
SCRIPT: node .claude/core/scripts/script_prd_gen/stack-compatibility.js --stack "{stack_detected}" --output json

EXECUTE script -> validation_result
IF validation_result.valid === false:
  - WARN: validation_result.errors
  - SUGGEST alternatives from validation_result.suggestions
IF validation_result.warnings.length > 0:
  - DISPLAY warnings
IF validation_result.suggestions.length > 0:
  - CONSIDER suggestions for enhancement
PROCEED (warnings do not block)
```

### F2: Scope Matrix Validation
```
USE scope-matrix data (from F0)

EXTRACT for {scope}:
  - time_ia_max, time_human_max (Table 1)
  - qa_min (Table 2)
  - functional_scope (Table 3)

SCOPE CALCULATOR CLI (v2.0):
  - USE: node .claude/core/scripts/scope/scope-calculator.js --scope {scope} --output json
  - GET: duration_hours, qa_minimal, coverage
  - FACTOR: --est_h bajo|medio|alto based on complexity

TIMELINE ESTIMATION (Gem 4):
  - CALCULATE estimated_duration from scope + features
  - FACTOR stack complexity
  - DISPLAY timeline in output

VALIDATE: features vs functional_scope, stack vs cleanCode profiles, constraints vs qa_min
```

### F2.3: QA Gates Mapping (MANDATORY from scope-matrix Table 2)
```
SCRIPT: node .claude/core/scripts/script_prd_gen/qa-gates-mapper.js --scope {scope} [--stack {primary_stack}] --output json

EXECUTE script -> qa_result
VALIDATE qa_result.valid === true

OUTPUT FIELDS (from script):
  - qa.gates[] = qa_result.gates (array of {gate, required, command, expected, timeout_sec})
  - qa.success_criteria[] = qa_result.success_criteria
  - qa.coverage = qa_result.coverage

FALLBACK (if script unavailable):
  REFERENCE scope -> gates table in .claude/core/scopeMatrix/scope-matrix.md
```

### F2.5: Learning Engine Query (GC2)
```
INVOKE: .claude/core/scripts/planning/learning-prd-engine.js --query

QUERY Memory for:
  - Similar past projects (by stack, scope, features)
  - Proven patterns for detected stack
  - Common risks encountered
  - Successful architecture decisions
  - Template recommendations

OUTPUT: learned_insights[] with confidence scores

INTEGRATE insights into spec generation (with attribution)
```

### F3: CleanCode Integration
```
FOR each stack in stack_detected:
  MAP -> cleanCode profile (see reference below)
  READ: .claude/core/cleanCode/{profile}.yaml
  EXTRACT: complexity_limits, naming_conventions, patterns_required, forbidden_patterns
  INCORPORATE into spec
```

### F3.5: Template Matching (MR2)
```
SCAN: .claude/templates/schemas/specs/curated_templates/

MATCH user prompt to template:
  - BY stack similarity
  - BY scope alignment
  - BY feature overlap

IF match found (similarity >= 0.70):
  - USE as starting point
  - CUSTOMIZE to user requirements
  - ATTRIBUTE template source

TEMPLATE FORMAT (curated_templates):
  Each template has header:
    ---
    name: template-name
    purpose: What this template is for
    added: YYYY-MM-DD
    why: Reason for addition
    reuse: When to use this template
    stack: [compatible stacks]
    scope: [compatible scopes]
    ---
```

### F4: Brainstorming Enhancement
```
INVOKE: Skill tool with skill="mais-game-changing-features"
PARAMS: base_idea, scope, stack, constraints, learned_insights
CONSTRAINTS: NEVER override user requirements, ONLY enhance HOW not WHAT
INTEGRATE results into spec
```

### F5: Naming & ID Generation
```
SCRIPT: node .claude/core/scripts/script_prd_gen/id-generator.js --stack "{stack_detected}" --feature "{primary_feature}" --output json

EXECUTE script -> id_result
SET project_id = id_result.project_id
SET prefix = id_result.prefix
SET subprefix = id_result.subprefix

OUTPUT FORMAT: {PREFIX}-{SUBPREFIX}-{NNNN}
  PREFIX: auto-detected from stack (web|api|mobile|desktop|cli|lib|plugin)
  SUBPREFIX: max 3 words from feature, kebab-case
  NNNN: 4-digit incremental ID

TECH STACK BADGE (Gem 5):
  - GENERATE visual badge identifier
  - FORMAT: [React] [Node] [PostgreSQL] icons/text
```

### F6: Spec Generation with Quality Score (MR4)
```
USE template: .claude/templates/schemas/specs/spec_plan.json

POPULATE with:
  - metadata (including summary_card, tech_badge, confidence_score)
  - objective (what, why, scope, deliverables)
  - constraints (time, qa_min, timeline_estimation)
  - cleanCode (per stack)
  - useCases (CORE/NICE/STRETCH)
  - architecture (pattern, modules, diagrams)
  - contracts (api, data, state)
  - qa (gates, success_criteria)
  - risks (top 3 highlighted)
  - checkpoints
  - learned_from (historical references)

SPEC SUMMARY CARD (Gem 1):
  - ONE paragraph executive summary
  - Auto-generated at top of spec
  - 30-second read for stakeholders

QUALITY SCORE CALCULATION (MR4):
  - Completeness: all required fields filled
  - Clarity: no placeholders, clear language
  - Implementability: enough detail to start coding
  - Score: 0-100 with dimension breakdown

VALIDATE against JSON schema
WRITE: {project_id}.json
```

### F6.5: Multi-Modal Output (GC3)
```
GENERATE visual artifacts:
  1. ARCHITECTURE DIAGRAM (Mermaid)
     - Module relationships
     - Data flow

  2. DATA MODEL DIAGRAM (Mermaid)
     - Entity relationships
     - Key fields

  3. DECISION GRAPH (optional, if complex logic)
     - Key decision points
     - Branches

EMBED in JSON as mermaid_source field
RENDER in MD output as diagrams
```

### F7: Real-Time Validation (GC4)
```
VALIDATE spec before finalization:

COMPLEXITY CHECK:
  - ESTIMATE implementation complexity
  - WARN if exceeds scope timeframe
  - SUGGEST simplifications

PATTERN CHECK:
  - DETECT known anti-patterns
  - WARN if CleanCode violations
  - SUGGEST corrections

RISK CHECK:
  - HIGHLIGHT top 3 risks
  - ENSURE mitigation strategies

# F-014 FIX: CONSTRAINT CHECK
CONSTRAINT CHECK:
  EXECUTE: node .claude/core/scripts/shared/constraint-validator.js --spec {output_path} --output json
  SCRIPT OUTPUT: { valid, constraints_detected[], conflicts[], recommendation }

  IF valid === false:
    ERROR PRD-CONSTRAINT-CONFLICT
    PRINT: "{RED}[CONFLICT]{RESET} Mutually exclusive constraints detected:"
    FOR each conflict in conflicts:
      PRINT: "  - {constraint1_name} vs {constraint2_name}"
      PRINT: "    Reason: {reason}"
      PRINT: "    Suggestion: {suggestion}"
    HALT: Resolve conflicts before proceeding

  IF constraints_detected.length > 0:
    PRINT: "{CYAN}[INFO]{RESET} Constraints validated: {constraints_detected.join(', ')}"
    PRINT: "  No conflicts found"

CONFIDENCE CHECK:
  - VERIFY all assumptions documented
  - FLAG low-confidence areas

VALIDATION RESULT:
  - PASS: spec ready
  - WARN: issues noted, proceed with caution
  - FAIL: critical issues, requires revision
```

### F8.5: Output Compatibility Check (NEW)
```
EXECUTE: node .claude/core/scripts/shared/compatibility-bridge.js --source prd --target plan --path {output_path} --output json
VALIDATE: score >= 0.80
IF score < 0.80: WARN "PRD may not be compatible with Plan Creator"
```

### F8: Validation & Output
```
FINAL VALIDATE:
  - NO placeholders
  - JSON schema valid
  - ALL qa gates included
  - CleanCode incorporated
  - Quality score calculated
  - Assumptions documented

MEMORY WRITE (MANDATORY):
  EXECUTE: node .claude/core/scripts/operativa/memory-bank-writer.js
           "{agent_name}" "prd-gen/{project_id}" "status:ok,scope:{scope},stack:{stack}" "{output_path}" "{summary}"

LEARNING UPDATE (GC2):
  - RECORD spec to Memory
  - EXTRACT patterns for future use
  - UPDATE frameworkMemory.json

POST-WRITE VALIDATION (HR-PRD-003):
  SET output_path = ".claude/Framework/commands/mais_prd_gen/{project_id}.json"
  ASSERT: fs.existsSync(output_path) === true   || ERROR PRD-OUTPUT-CORRUPT
  ASSERT: JSON.parse(fs.readFileSync(output_path)) succeeds || ERROR PRD-OUTPUT-CORRUPT
  ASSERT: parsed.metadata EXISTS                 || ERROR PRD-OUTPUT-CORRUPT
  ASSERT: parsed.objective EXISTS                || ERROR PRD-OUTPUT-CORRUPT
  ASSERT: parsed.useCases EXISTS                 || ERROR PRD-OUTPUT-CORRUPT
  ASSERT: file.size > 500 bytes                  || ERROR PRD-OUTPUT-CORRUPT
  IF ANY ASSERT FAILS: DELETE output_path, RETRY from F6.

OUTPUT:
  FILE: .claude/Framework/commands/mais_prd_gen/{project_id}.json
  PRINT:
    ========================================
    MAIS+ PRD Generator - COMPLETED
    ========================================
    Project ID: {project_id}
    Scope: {scope} | Stack: {stack}
    Confidence: {score} | Quality: {quality_score}
    Timeline: {estimated_duration} | Time Budget: {time_ia_max}h IA

    [===SUMMARY CARD===]
    {executive_summary}

    [===TOP RISKS===]
    1. {risk_1}
    2. {risk_2}
    3. {risk_3}

    Output: {project_id}.json
    ========================================
    MAIS+ Command finished successfully.
    ========================================
```

---

## External References

- Stack -> CleanCode Mapping: `.claude/templates/shared/stack-commands.md`
- Stack Compatibility Matrix: `.claude/templates/schemas/specs/stack-compatibility-matrix.json`
- Quality Score Dimensions: `.claude/templates/shared/dod-base.md`
- DoD: `.claude/templates/shared/dod-base.md`

---

## Error Codes

> See `.claude/templates/errors/errors.md` for full error codes reference

| Code | Condition |
|------|-----------|
| PRD-NO-CONFIDENCE | score < 0.70 |
| PRD-SCOPE-MISSING | scope-matrix.md not found |
| PRD-STACK-UNKNOWN | Cannot determine stack |
| PRD-STACK-CONFLICT | Incompatible stacks |
| PRD-CONSTRAINT-CONFLICT | Mutually exclusive constraints | F-014 |
| PRD-OUTPUT-FORMAT-VIOLATION | Output is not JSON or not at contractual path | HR-PRD-001 |
| PRD-AGENT-MISMATCH | Execution routed to wrong agent | HR-PRD-002 |
| PRD-OUTPUT-CORRUPT | Post-write validation failed | HR-PRD-003 |
---

Externalized: Quality Score Dimensions (see dod-base.md)

| Dimension | Weight | Criteria |
|-----------|--------|----------|
| Completeness | 30% | All required fields filled |
| Clarity | 25% | No placeholders, clear language |
| Implementability | 25% | Enough detail to code |
| Consistency | 10% | Internal logic consistent |
| MAIS+ Alignment | 10% | Follows framework patterns |

Score interpretation:
- 85-100: Production ready
- 70-84: Good, minor gaps
- 50-69: Acceptable, needs review
- <50: Requires significant work

---

*MAIS+ Framework - PRD Generator v3.1*
