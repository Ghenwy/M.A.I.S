---
name: mais_prd_gen
description: "PRD/Specs generator for development projects. Creates high-quality implementation specs from user requirements. Integrates with scope-matrix for time/QA constraints."
agent: mais_ops_guardian
context: fork
---

# MAIS+ PRD Generator v3.0

Generates implementation specs (PRD) from user requirements with scope-matrix integration, CleanCode rules, brainstorming enhancement, and learning from historical projects.

## TOON Reading (Token Optimization)

```
TOON_PATTERN: When reading JSON files, prefer .toon with .json fallback
  IF {file}.toon exists AND is fresh (mtime >= {file}.json): READ {file}.toon
  ELSE: READ {file}.json

APPLIES TO:
  - spec_plan.json -> spec_plan.toon (PRD output, 50-150KB)
  - All historical PRDs for learning
  - Evidence and research files
```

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

### Outputs
```
PRIMARY:  .claude/Framework/commands/mais_prd_gen/{PREFIX}-{SUBPREFIX}-{NNNN}.json
OPTIONAL: .claude/Framework/commands/mais_prd_gen/{PREFIX}-{SUBPREFIX}-{NNNN}.md
TEMPLATE: .claude/core/templates/specs/spec_plan.json

NAMING: {PREFIX}-{SUBPREFIX}-{NNNN}
  PREFIX: web|api|mobile|desktop|cli|lib|plugin
  SUBPREFIX: feature/domain (max 3 words, kebab-case)
  NNNN: 4-digit incremental ID
```

---

## Protocol

### F0: Pre-Flight
```
READ:
  - .claude/core/scopeMatrix/scope-matrix.md
  - .claude/rules/rules.md
  - .claude/CLAUDE.md
  - .claude/core/templates/specs/spec_plan.json
  - .claude/Memory/frameworkMemory.json (historical patterns)
  - .claude/core/templates/specs/stack-compatibility-matrix.json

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
USE: .claude/core/templates/specs/stack-compatibility-matrix.json

VALIDATE stack_detected:
  - CHECK pairwise compatibility
  - WARN if conflicts detected
  - SUGGEST alternatives if incompatible
  - PROCEED with warnings (not blocks)

EXAMPLE CONFLICTS:
  - React + Django (frontend/backend OK)
  - React Native + Flutter (CONFLICT - mobile frameworks)
  - Node.js + Python backend (CONFLICT - pick one)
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
MAP {scope} -> qa_min gates:

| Scope | REQUIRED Gates |
|-------|----------------|
| PoC | GATE_LINT, GATE_BUILD, GATE_TEST (smoke or unit on core) |
| MVP | ALL PoC + GATE_UNIT (criticos) |
| MVP+ | ALL MVP + GATE_E2E + GATE_VISUAL (if UI) |
| produccion | ALL MVP+ + GATE_MANUAL + GATE_LOG + GATE_A11Y (if UI) |
| enterprise | SAME as produccion (maximum) |

GATE COMMANDS BY STACK:
| Gate | Node/JS | Python | General |
|------|---------|--------|---------|
| GATE_LINT | `npm run lint` | `ruff check .` | linter command |
| GATE_BUILD | `npm run build` | `pip install -e .` | build command |
| GATE_TEST | `npm test` | `pytest` | test runner |
| GATE_TYPES | `tsc --noEmit` | `mypy .` | type checker |
| GATE_E2E | `npx playwright test` | `pytest tests/e2e` | e2e runner |
| GATE_VISUAL | `npx playwright test --grep visual` | visual regression | visual tests |
| GATE_A11Y | `axe-core` or `pa11y` | `axe-selenium-python` | a11y scanner |
| GATE_SEC | `npm audit` | `bandit -r .` | security scanner |

GENERATE for output:
  qa.gates[] = MAP each gate from scope -> { gate, required: true, command, expected: "exit_code=0" }
  qa.success_criteria[] = MAP each gate -> { gate, command, expected, timeout_sec: 60, retry: 1 }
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
SCAN: .claude/core/templates/specs/curated_templates/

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
INVOKE: Skill tool with skill="mais-brainstorming"
PARAMS: base_idea, scope, stack, constraints, learned_insights
CONSTRAINTS: NEVER override user requirements, ONLY enhance HOW not WHAT
INTEGRATE results into spec
```

### F5: Naming & ID Generation
```
PREFIX MAP:
  web <- HTML/CSS/JS, React, Vue, Astro
  api <- Node.js, Express, FastAPI, GraphQL
  mobile <- React Native, Flutter
  desktop <- Electron, Tauri
  cli <- Command line tools
  lib <- Libraries, packages
  plugin <- Extensions

SUBPREFIX: primary feature/domain, max 3 words, kebab-case

ID: READ .last_id -> increment -> WRITE -> FORMAT NNNN
RESULT: {PREFIX}-{SUBPREFIX}-{NNNN}

TECH STACK BADGE (Gem 5):
  - GENERATE visual badge identifier
  - FORMAT: [React] [Node] [PostgreSQL] icons/text
```

### F6: Spec Generation with Quality Score (MR4)
```
USE template: .claude/core/templates/specs/spec_plan.json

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

CONFIDENCE CHECK:
  - VERIFY all assumptions documented
  - FLAG low-confidence areas

VALIDATION RESULT:
  - PASS: spec ready
  - WARN: issues noted, proceed with caution
  - FAIL: critical issues, requires revision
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

## Reference: Stack -> CleanCode Mapping

| Stack | Profile(s) |
|-------|------------|
| html5, css, js | html5.yaml |
| typescript, react | typescript.yaml, react.yaml |
| vue | vue.yaml |
| nodejs, express | nodejs.yaml, express.yaml |
| python, fastapi | python.yaml, fastapi.yaml |
| python, django | python.yaml, django.yaml |
| java, springboot | java.yaml, springboot.yaml |
| go | go.yaml |
| rust | rust.yaml |

---

## Reference: Stack Compatibility Matrix

| Stack A | Stack B | Compatible | Notes |
|---------|---------|------------|-------|
| React | Node.js | YES | Classic fullstack |
| React | Python | YES | Frontend + Backend API |
| React Native | Flutter | NO | Mobile conflict |
| Node.js | Python | NO | Backend conflict |
| Vue | React | NO | Frontend conflict |
| PostgreSQL | MySQL | NO | DB conflict |
| MongoDB | PostgreSQL | NO | DB conflict |

Full matrix: `.claude/core/templates/specs/stack-compatibility-matrix.json`

---

## Error Codes

| Code | Condition | Action |
|------|-----------|--------|
| PRD-NO-CONFIDENCE | score < 0.70 | STOP, list critical gaps |
| PRD-SCOPE-MISSING | scope-matrix.md not found | Check installation |
| PRD-STACK-UNKNOWN | Cannot determine stack | STOP |
| PRD-STACK-CONFLICT | Incompatible stacks | WARN, suggest alternatives |
| PRD-CLEANCODE-MISSING | Profile not found | general.yaml fallback |
| PRD-NAMING-CONFLICT | ID exists | Increment ID |
| PRD-BRAINSTORM-FAIL | Skill unavailable | Continue without |
| PRD-VALIDATION-FAIL | Quality check failed | WARN, list issues |
| PRD-TEMPLATE-NONE | No matching template | Generate from scratch |

---

## Quality Score Dimensions (MR4)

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

## DoD

```
[ ] Pre-Flight executed
[ ] confidence_score >= 0.70 (with documented assumptions)
[ ] scope-matrix values extracted
[ ] QA gates mapped from scope-matrix (F2.3)
[ ] CleanCode profiles READ
[ ] Stack compatibility checked
[ ] Learning Engine queried (GC2)
[ ] Template matched if available (MR2)
[ ] Skill mais-brainstorming invoked
[ ] JSON created, schema valid
[ ] Quality score calculated (MR4)
[ ] Visual diagrams generated (GC3)
[ ] Validation passed (GC4)
[ ] NO placeholders
[ ] Summary card present (Gem 1)
[ ] Timeline estimated (Gem 4)
[ ] Tech badge generated (Gem 5)
[ ] Top risks highlighted
[ ] Terminal output printed
[ ] "MAIS+ Command finished" displayed
[ ] Learning recorded to Memory (GC2)
[ ] agentMemory.json updated (memory-bank-writer.js executed)

VALIDATE:
  - EXIST: {project_id}.json
  - EXIST: .last_id updated
  - VALID: JSON schema
  - VALID: Quality score >= 50
  - VALID: qa.gates[] populated from scope-matrix
  - VALID: qa.success_criteria[] populated
  - VALID: CleanCode section present
  - VALID: Assumptions documented if any
```

---
*MAIS+ Framework - PRD Generator v3.0*
