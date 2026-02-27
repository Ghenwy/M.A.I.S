# Scope Matrix - Quick Reference

**MAIS+ Framework v10.2.1** | Tabla rapida para planificadores

---

## Tiempos Maximos (IA)

| Scope | Horas IA | Minutos |
|-------|----------|---------|
| PoC | <2.5h | <150 min |
| MVP | <5h | <300 min |
| MVP+ | <8.3h | <500 min |
| Production | <20h | <1200 min |
| Enterprise | <50h | <3000 min |

---

## Formula de Duracion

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

## QA Minima por Scope

| Scope | Gates Obligatorios |
|-------|-------------------|
| PoC | LINT + BUILD + SMOKE + (UNIT o FUNC) |
| MVP | Todo PoC + UNIT en criticos |
| MVP+ | Todo MVP + E2E + VISUAL |
| Production | Todo MVP+ + MANUAL + LOG + A11Y |
| Enterprise | Igual Production |

---

## Cobertura Esperada

| Scope | Minima | Foco |
|-------|--------|------|
| PoC | 40% | core tocado |
| MVP | 40% | modulos afectados |
| MVP+ | 40% | core |
| Production | 40% | alcance definido |
| Enterprise | 40% | global |

---

## Arbol de Decision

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

## Inline Function (copiar/pegar)

```javascript
function calculateScopeHours(scope, est_h = 'medio') {
  const BASE = { poc: 2.5, mvp: 5, mvp_plus: 8.3, production: 20, enterprise: 50 };
  const FACTOR = { bajo: 0.5, medio: 1.0, alto: 2.0 };
  return BASE[scope] * FACTOR[est_h];
}

// Ejemplo:
// calculateScopeHours('mvp', 'alto') → 10 horas
// calculateScopeHours('poc', 'bajo') → 1.25 horas
```

---

## CLI Calculator

```bash
# Uso basico
node .claude/core/scripts/scope/scope-calculator.js --scope mvp

# Con estimacion
node .claude/core/scripts/scope/scope-calculator.js --scope mvp --est_h alto --output json

# Formatos
--output text|json|markdown
```

---

## Gates Canonicos

| Gate | Descripcion | Ejemplo |
|------|-------------|---------|
| INIT | Inicializacion | npm install |
| BUILD | Compilacion | npm run build |
| LINT | Calidad codigo | eslint, ruff |
| TEST | Tests auto | UNIT, FUNC, INTEGRATION |
| TYPES | Verificacion tipos | tsc --noEmit, mypy |
| E2E | End-to-end | playwright, cypress |
| MANUAL | Validacion humana | code review |
| DOCS | Documentacion | generated/present |
| CI | Integracion continua | workflows |
| SEC | Seguridad | npm audit, snyk |
| QA | Calidad general | CHECKPHASE |
| VISUAL | UI visual | screenshots |
| A11Y | Accesibilidad | axe, lighthouse |
| PERF | Performance | lighthouse, benchmarks |
| OBS | Observabilidad | logs, metrics |
| LOG | Logging | structured logs |

---

*MAIS+ Framework v10.2.1 | Scope Matrix Quick Reference*
