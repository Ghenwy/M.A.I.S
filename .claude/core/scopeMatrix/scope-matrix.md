---
name: ScopeMatrix
version: 2.0.0
description: "Scope level table (PoC / MVP / MVP+ / production / enterprise) for MAIS+ planners in Claude Code (Sonnet 4.x, GLM-4.7). Controls time, quality, minimum QA and functional scope."
---

# Global closure rule (applies to ALL scopes)

Before marking a plan as COMPLETED/READY (PoC, MVP, MVP+, production or enterprise), the derived work must ALWAYS include a final block that validates ALL SUCCESS_CRITERIA defined in the plan.

**SUCCESS_CRITERIA validation:**
For each gate defined in the plan tasks (GATE_BUILD, GATE_TEST, GATE_LINT, etc.), you must:
- Execute the `command` specified in the success_criteria
- Verify the result meets the `expected` criterion (e.g.: exit_code=0, coverage>=80)
- Confirm that `artifacts` were generated correctly
- Respect the defined `timeout_sec` (if no response, consider it a failure)
- Apply retries according to the `retry` value for transient failures
- NEVER use bypass flags (--no-check, --force, etc.) to meet the criterion

**Real execution validation:**
In addition to gates, you must verify the project actually works:
- Start or perform minimum deploy (local/dev) of the project
- Walk through the main flows defined in the scope
- Verify there are no critical errors in console/logs
- Confirm that frontend styles and pipelines (Tailwind/CSS/bundler, etc.) are actually applied (classes visible, assets load)

**Correction cycle:**
If any gate or validation fails:
- Fix the detected failures
- Repeat validation from the beginning
- Iterate until ALL SUCCESS_CRITERIA are met
This rule is NOT relaxed by level: PoC can reduce functional scope, but never skip this real closure. Meeting SUCCESS_CRITERIA is mandatory to mark any phase or task as COMPLETED.

---

# Table 1 - Scope -> time and global quality (values based on real evidence)

## Use this table to size the plan (01/02/03) and general ambition.
## NOTE: Values based on empirical evidence from months of work with AI. Human hours assume 8h/day workday.

| Scope       | Max human time (hours) | Max human time (working days) | Max AI time (hours) | Max AI time (minutes) | Quality target                                                                |
|------------|----------------------------|---------------------------|------------------------|--------------------------|---------------------------------------------------------------------------------|
| PoC        | < 24h                      | < 3 days (working days)                 | < 2.5h                 | < 150 minutes            | min 40%, focus 60% on touched core. No critical errors in console. |
| MVP        | < 80h                      | < 10 days (working days)                | < 5h                   | < 300 minutes            | min 40%, focus 60% on affected modules. |
| MVP+       | < 168h                     | < 21 days (working days)                | < 8.3h                 | < 500 minutes            | min 40%, focus 60% on core. |
| production | < 360h                     | < 45 days (working days)                | < 20h                  | < 1200 minutes           | min 40%, focus 60% on defined scope. |
| enterprise | < 720h                     | < 90 days (working days)                | < 50h                  | < 3000 minutes           | min 40%, focus 60% global. Many tests of all types. |

## Reference conversion (8h human day):
- PoC: 24h = 3 dias humanos, IA: 2.5h
- MVP: 80h = 10 dias humanos, IA: 5h
- MVP+: 168h = 21 dias humanos, IA: 8.3h
- produccion: 360h = 45 dias humanos, IA: 20h
- enterprise: 720h = 90 dias humanos, IA: 50h

## For duration_hours calculations in plans:
- BASE_HOURS_HUMAN[PoC] = 24, BASE_HOURS_IA[PoC] = 2.5
- BASE_HOURS_HUMAN[MVP] = 80, BASE_HOURS_IA[MVP] = 5
- BASE_HOURS_HUMAN[MVP+] = 168, BASE_HOURS_IA[MVP+] = 8.3
- BASE_HOURS_HUMAN[produccion] = 360, BASE_HOURS_IA[produccion] = 20
- BASE_HOURS_HUMAN[enterprise] = 720, BASE_HOURS_IA[enterprise] = 50
- FACTOR[est_h]: bajo=x0.5, medio=x1.0, alto=x2.0
- Formula: duration_hours = BASE_HOURS_IA[product_level] x FACTOR[est_h]

---

# Table 2 - Scope -> minimum QA

## Minimum QA the plan must require. More can be added, never less.
## Note re*: enterprise normalizes to production (maximum).
## CANONICAL GATES (defined in SUCCESS_CRITERIA of each task):
## - INIT: Initialization and configuration validation
## - BUILD: Compilation/build without errors (e.g.: npm run build)
## - LINT: Code quality (e.g.: eslint, ruff, flake8)
## - TEST: Automated tests (includes UNIT, FUNC, INTEGRATION)
## - TYPES: Type verification (e.g.: tsc --noEmit, mypy)
## - E2E: End-to-end tests of complete flows
## - MANUAL: Manual validation by human
## - DOCS: Documentation generated/present
## - CI: Continuous integration (pipelines, workflows)
## - SEC: Security (e.g.: npm audit, snyk, bandit)
## - QA: General quality validation (GATE_QA for CHECKPHASE)
## - EXTRA: Other gates based on context (VISUAL, A11Y, PERF, OBS, LOG, etc.)
##
## TERM MAPPING:
## - UNIT/FUNC -> mapped to GATE_TEST with test_type=unit|func
## - SMOKE -> mapped to GATE_BUILD or GATE_TEST with level=smoke
## - VISUAL -> GATE_EXTRA with type=visual
## - A11Y -> GATE_EXTRA with type=a11y
## - PERF -> GATE_EXTRA with type=perf
## - OBS -> GATE_EXTRA with type=observability
## - LOG -> GATE_EXTRA with type=logging

| Scope       | MANDATORY minimum QA                                               | Expected additional QA (indicative)                   | Typical coverage / depth                              |
|------------|---------------------------------------------------------------------|-------------------------------------------------------|-------------------------------------------------------|
| PoC        | LINT + BUILD + SMOKE + (UNIT or FUNC) on core                       | some extra test on main flow if it adds value          | min 40%, focus 60% on touched core. No critical errors in console. |
| MVP        | All PoC + UNIT on critical modules                                  | FUNC on key flows                                     | min 40%, focus 60% on affected modules. |
| MVP+       | All MVP + E2E; if UI present -> VISUAL                              | Additional QA based on value                          | min 40%, focus 60% on core. |
| production | All MVP+ + MANUAL + LOG; if UI present -> VISUAL + A11Y              | SECURITY/PERF/OBS based on risk                       | min 40%, focus 60% on defined scope. |
| enterprise | Same as production (maximum)                                        | SECURITY/PERF/OBS based on risk                       | min 40%, focus 60% global. Many tests of all types. |

---

# Table 3 - Scope -> functional scope (new project)

## Applies when planning a **new project** (not just fix/refactor).

| Scope       | Expected functional scope                                                                               |
|------------|---------------------------------------------------------------------------------------------------------|
| PoC        | Basic but complete in the main flow. Meets user requirements, no over-engineering, and works well.       |
| MVP        | All main flows a real user needs to use the product. No "broken toy".                                    |
| MVP+       | Everything from MVP plus what was detected as necessary in beta. Near-final version for defined scope.   |
| production | Everything from MVP+ plus what is needed to be confident in production: errors handled, empty states controlled, decent states, basic recovery. |
| enterprise | ALL defined scope, not just happy path. All sections/functions complete, with security, robustness and solid performance. In web: complete landing, registration/login, user area, closed value funnel (leads/sales/as applicable). |

---

# Table 4 - Decision Tree

## Use to select the correct scope at the start of a project.

```
Proyecto Nuevo?
├── No → Fix/Refactor - usar scope existente del proyecto
└── Si → Para produccion?
    ├── No → Probar concepto?
    │   ├── Si → PoC
    │   └── No → MVP
    └── Si → Requiere enterprise?
        ├── Si → Enterprise
        └── No → Beta publica?
            ├── Si → Production
            └── No → MVP+
```

**Decision criteria:**
- **PoC**: Validate concept, quick demo, <3 days
- **MVP**: Usable product, complete flows, <10 days
- **MVP+**: Closed beta, polished, <21 days
- **Production**: Real users, robust, <45 days
- **Enterprise**: Compliance, security, <90 days

---

# Table 5 - Inline Function (copy/paste)

## Function to calculate duration in scripts and plans.

```javascript
/**
 * MAIS+ Scope Calculator - Inline Function
 * Calculates duration_hours based on scope and estimation
 */
function calculateScopeHours(scope, est_h = 'medio') {
  const BASE = {
    poc: 2.5,
    mvp: 5,
    mvp_plus: 8.3,
    production: 20,
    enterprise: 50
  };
  const FACTOR = {
    bajo: 0.5,
    medio: 1.0,
    alto: 2.0
  };

  const normalizedScope = scope.toLowerCase().replace('+', '_plus');
  return BASE[normalizedScope] * FACTOR[est_h.toLowerCase()];
}

// Examples:
// calculateScopeHours('mvp', 'alto') → 10 hours
// calculateScopeHours('poc', 'bajo') → 1.25 hours
// calculateScopeHours('production', 'medio') → 20 hours
```

---

# Scope Calculator CLI

## CLI tool for calculations and QA gates.

**Location**: `.claude/core/scripts/scope/scope-calculator.js`

```bash
# Basic usage
node .claude/core/scripts/scope/scope-calculator.js --scope mvp

# With estimation
node .claude/core/scripts/scope/scope-calculator.js --scope mvp --est_h alto --output json

# Available formats
--output text|json|markdown
```

**Example JSON output:**
```json
{
  "scope": "MVP",
  "est_h": "alto",
  "factor": 2.0,
  "duration_hours": 10,
  "duration_minutes": 600,
  "base_hours": 5,
  "qa_minimal": ["LINT", "BUILD", "SMOKE", "UNIT", "FUNC"],
  "coverage": { "min": 40, "focus": "modulos_afectados" }
}
```

---

# Gate Runner CLI

## CLI tool to execute SUCCESS_CRITERIA gates.

**Location**: `.claude/core/scripts/validation/gate-runner.js`

```bash
# Execute plan validation
node .claude/core/scripts/validation/gate-runner.js --plan ./plan.json

# Continue even if it fails
node .claude/core/scripts/validation/gate-runner.js --plan ./plan.json --continue
```

**Exit codes:**
- 0: All gates PASS
- 1: At least one gate FAIL
- 2: Environment error (command not found, etc.)

---

# SUCCESS_CRITERIA Templates

## Templates per scope located in `.claude/templates/scope/`

| Template | Scope | Archivo |
|----------|-------|---------|
| PoC | PoC | `success-criteria-poc.md` |
| MVP | MVP | `success-criteria-mvp.md` |
| MVP+ | MVP+ | `success-criteria-mvp-plus.md` |
| Production | Production | `success-criteria-production.md` |
| Enterprise | Enterprise | `success-criteria-enterprise.md` |

---

# Quick Reference

**Quick reference**: `.claude/core/scopeMatrix/QUICK_REFERENCE.md`

---
