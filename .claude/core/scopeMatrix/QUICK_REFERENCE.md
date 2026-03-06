# Scope Matrix - Quick Reference

**MAIS+ Framework v10.3.2** | Quick table for planners

---

## Maximum Times (AI)

| Scope | AI Hours | Minutes |
|-------|----------|---------|
| PoC | <2.5h | <150 min |
| MVP | <5h | <300 min |
| MVP+ | <8.3h | <500 min |
| Production | <20h | <1200 min |
| Enterprise | <50h | <3000 min |

---

## Duration Formula

```
duration_hours = BASE_HOURS_IA[scope] x FACTOR[est_h]
```

**BASE_HOURS_IA:**
| Scope | Base |
|-------|------|
| poc | 2.5 |
| mvp | 5 |
| mvp_plus | 8.3 |
| production | 20 |
| enterprise | 50 |

**FACTOR (est_h):**
| Nivel | Factor |
|-------|--------|
| bajo | 0.5 |
| medio | 1.0 |
| alto | 2.0 |

---

## Minimum QA per Scope

| Scope | Mandatory Gates |
|-------|-------------------|
| PoC | LINT + BUILD + SMOKE + (UNIT o FUNC) |
| MVP | All PoC + UNIT on critical modules |
| MVP+ | Todo MVP + E2E + VISUAL |
| Production | Todo MVP+ + MANUAL + LOG + A11Y |
| Enterprise | Same as Production |

---

## Expected Coverage

| Scope | Minimum | Focus |
|-------|--------|------|
| PoC | 40% | core tocado |
| MVP | 40% | modulos afectados |
| MVP+ | 40% | core |
| Production | 40% | alcance definido |
| Enterprise | 40% | global |

---

## Decision Tree

```
Proyecto Nuevo?
├── No → Fix/Refactor - usar scope existente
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

---

## Inline Function (copy/paste)

```javascript
function calculateScopeHours(scope, est_h = 'medio') {
  const BASE = { poc: 2.5, mvp: 5, mvp_plus: 8.3, production: 20, enterprise: 50 };
  const FACTOR = { bajo: 0.5, medio: 1.0, alto: 2.0 };
  return BASE[scope] * FACTOR[est_h];
}

// Example:
// calculateScopeHours('mvp', 'alto') → 10 hours
// calculateScopeHours('poc', 'bajo') → 1.25 hours
```

---

## CLI Calculator

```bash
# Basic usage
node .claude/core/scripts/scope/scope-calculator.js --scope mvp

# With estimation
node .claude/core/scripts/scope/scope-calculator.js --scope mvp --est_h alto --output json

# Formats
--output text|json|markdown
```

---

## Canonical Gates

| Gate | Description | Example |
|------|-------------|---------|
| INIT | Initialization | npm install |
| BUILD | Compilation | npm run build |
| LINT | Code quality | eslint, ruff |
| TEST | Auto tests | UNIT, FUNC, INTEGRATION |
| TYPES | Type verification | tsc --noEmit, mypy |
| E2E | End-to-end | playwright, cypress |
| MANUAL | Human validation | code review |
| DOCS | Documentation | generated/present |
| CI | Continuous integration | workflows |
| SEC | Security | npm audit, snyk |
| QA | General quality | CHECKPHASE |
| VISUAL | UI visual | screenshots |
| A11Y | Accessibility | axe, lighthouse |
| PERF | Performance | lighthouse, benchmarks |
| OBS | Observability | logs, metrics |
| LOG | Logging | structured logs |

---

*MAIS+ Framework v10.3.2 | Scope Matrix Quick Reference*
