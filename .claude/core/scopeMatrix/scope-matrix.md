---
name: ScopeMatrix
version: 2.0.0
description: "Tabla de niveles de alcance (PoC / MVP / MVP+ / produccion / enterprise) para planificadores MAIS+* en Claude Code (Sonnet 4.x, GLM-4.7). Controla tiempo, calidad, QA minima y alcance funcional."
---

# Regla global de cierre (aplica a TODOS los scopes)

Antes de marcar un plan como COMPLETADO/READY (PoC, MVP, MVP+, produccion o enterprise), el trabajo derivado debe incluir SIEMPRE un bloque final que valide TODOS los SUCCESS_CRITERIA definidos en el plan.

**Validacion de SUCCESS_CRITERIA:**
Para cada gate definido en las tareas del plan (GATE_BUILD, GATE_TEST, GATE_LINT, etc.), se debe:
- Ejecutar el `command` especificado en el success_criteria
- Verificar que el resultado cumpla con el criterio `expected` (ej: exit_code=0, coverage>=80)
- Confirmar que los `artifacts` se generaron correctamente
- Respetar el `timeout_sec` definido (si no hay respuesta, considerar fallo)
- Aplicar reintentos segun el valor `retry` ante fallos transitorios
- NUNCA usar flags de bypass (--no-check, --force, etc.) para cumplir el criterio

**Validacion de ejecucion real:**
Ademas de los gates, se debe comprobar que el proyecto funciona realmente:
- Arrancar o hacer deploy minimo (local/dev) del proyecto
- Recorrer los flujos principales definidos en el alcance
- Verificar que no hay errores graves en consola/logs
- Confirmar que los estilos y pipelines frontend (Tailwind/CSS/bundler, etc.) estan realmente aplicados (clases visibles, assets cargan)

**Ciclo de correccion:**
Si algun gate o validacion falla:
- Corregir los fallos detectados
- Repetir la validacion desde el principio
- Iterar hasta que TODOS los SUCCESS_CRITERIA se cumplan
Esta regla NO se relaja por nivel: PoC puede recortar alcance funcional, pero nunca saltarse este cierre real. El cumplimiento de SUCCESS_CRITERIA es obligatorio para marcar cualquier fase o tarea como COMPLETADA.

---

# Tabla 1 - Scope -> tiempo y calidad global (valores basados en evidencia real)

## Usar esta tabla para dimensionar tamano del plan (01/02/03) y ambicion general.
## NOTA: Valores basados en evidencia empirica de meses de trabajo con IA. Horas humanas asumen jornada de 8h/dia.

| Scope       | Tiempo humano max. (horas) | Tiempo humano max. (dias laborables) | Tiempo IA max. (horas) | Tiempo IA max. (minutos) | Calidad objetivo                                                                |
|------------|----------------------------|---------------------------|------------------------|--------------------------|---------------------------------------------------------------------------------|
| PoC        | < 24h                      | < 3 dias (dias laborables)                 | < 2.5h                 | < 150 minutos            | min 40%, foco 60% en core tocado. Sin errores graves en consola. |
| MVP        | < 80h                      | < 10 dias (dias laborables)                | < 5h                   | < 300 minutos            | min 40%, foco 60% en modulos afectados. |
| MVP+       | < 168h                     | < 21 dias (dias laborables)                | < 8.3h                 | < 500 minutos            | min 40%, foco 60% en core. |
| produccion | < 360h                     | < 45 dias (dias laborables)                | < 20h                  | < 1200 minutos           | min 40%, foco 60% en alcance definido. |
| enterprise | < 720h                     | < 90 dias (dias laborables)                | < 50h                  | < 3000 minutos           | min 40%, foco 60% global. Muchos tests de todo tipo. |

## Conversion de referencia (8h dia humano):
- PoC: 24h = 3 dias humanos, IA: 2.5h
- MVP: 80h = 10 dias humanos, IA: 5h
- MVP+: 168h = 21 dias humanos, IA: 8.3h
- produccion: 360h = 45 dias humanos, IA: 20h
- enterprise: 720h = 90 dias humanos, IA: 50h

## Para calculos de duration_hours en planes:
- BASE_HOURS_HUMAN[PoC] = 24, BASE_HOURS_IA[PoC] = 2.5
- BASE_HOURS_HUMAN[MVP] = 80, BASE_HOURS_IA[MVP] = 5
- BASE_HOURS_HUMAN[MVP+] = 168, BASE_HOURS_IA[MVP+] = 8.3
- BASE_HOURS_HUMAN[produccion] = 360, BASE_HOURS_IA[produccion] = 20
- BASE_HOURS_HUMAN[enterprise] = 720, BASE_HOURS_IA[enterprise] = 50
- FACTOR[est_h]: bajo=x0.5, medio=x1.0, alto=x2.0
- Formula: duration_hours = BASE_HOURS_IA[product_level] x FACTOR[est_h]

---

# Tabla 2 - Scope -> QA minima

## QA minima que el plan debe exigir. Se puede anadir mas, nunca menos.
## Nota re*: enterprise se normaliza a produccion (maximo).
## GATES CANONICOS (definidos en SUCCESS_CRITERIA de cada tarea):
## - INIT: Validacion de inicializacion y configuracion
## - BUILD: Compilacion/build sin errores (ej: npm run build)
## - LINT: Calidad de codigo (ej: eslint, ruff, flake8)
## - TEST: Tests automatizados (incluye UNIT, FUNC, INTEGRATION)
## - TYPES: Verificacion de tipos (ej: tsc --noEmit, mypy)
## - E2E: Tests end-to-end de flujos completos
## - MANUAL: Validacion manual por humano
## - DOCS: Documentacion generada/presente
## - CI: Integracion continua (pipelines, workflows)
## - SEC: Seguridad (ej: npm audit, snyk, bandit)
## - QA: Validacion general de calidad (GATE_QA para CHECKPHASE)
## - EXTRA: Otros gates segun contexto (VISUAL, A11Y, PERF, OBS, LOG, etc.)
##
## MAPEO DE TERMINOS:
## - UNIT/FUNC -> mapeado a GATE_TEST con test_type=unit|func
## - SMOKE -> mapeado a GATE_BUILD o GATE_TEST con level=smoke
## - VISUAL -> GATE_EXTRA con type=visual
## - A11Y -> GATE_EXTRA con type=a11y
## - PERF -> GATE_EXTRA con type=perf
## - OBS -> GATE_EXTRA con type=observability
## - LOG -> GATE_EXTRA con type=logging

| Scope       | QA minima OBLIGATORIA                                              | QA adicional esperable (orientativa)                  | Cobertura / profundidad tipica                        |
|------------|---------------------------------------------------------------------|-------------------------------------------------------|-------------------------------------------------------|
| PoC        | LINT + BUILD + SMOKE + (UNIT o FUNC) sobre core                     | algun test extra en el flujo principal si aporta valor | min 40%, foco 60% en core tocado. Sin errores graves en consola. |
| MVP        | TODO PoC + UNIT en modulos criticos                                 | FUNC en flujos clave                                  | min 40%, foco 60% en modulos afectados. |
| MVP+       | TODO MVP + E2E; si hay UI -> VISUAL                                 | QA adicional segun valor                              | min 40%, foco 60% en core. |
| produccion | TODO MVP+ + MANUAL + LOG; si hay UI -> VISUAL + A11Y                 | SECURITY/PERF/OBS segun riesgo                        | min 40%, foco 60% en alcance definido. |
| enterprise | Igual que produccion (maximo)                                       | SECURITY/PERF/OBS segun riesgo                        | min 40%, foco 60% global. Muchos tests de todo tipo. |

---

# Tabla 3 - Scope -> alcance funcional (proyecto nuevo)

## Aplica cuando se planifica un **proyecto nuevo** (no solo fix/refactor).

| Scope       | Alcance funcional esperado                                                                              |
|------------|---------------------------------------------------------------------------------------------------------|
| PoC        | Basico pero completo en el flujo principal. Cumple lo que pide el usuario, sin florituras ni overengineering, y funciona bien. |
| MVP        | Todos los flujos principales que un usuario real necesita para usar el producto. Nada de "juguete roto". |
| MVP+       | Todo lo de MVP mas lo detectado en beta como necesario. Version casi final para el alcance definido.    |
| produccion | Todo lo de MVP+ mas lo necesario para estar tranquilo en produccion: errores tratados, vacios controlados, estados decentes, recuperacion basica. |
| enterprise | TODO el alcance definido, no solo happy path. Todas las secciones/funciones completas, con seguridad, robustez y rendimiento solvente. En web: landing completa, registro/login, area de usuario, embudo de valor cerrado (leads/ventas/lo que toque). |

---

# Tabla 4 - Arbol de Decision

## Usar para seleccionar el scope correcto al inicio de un proyecto.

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

**Criterios de decision:**
- **PoC**: Validar concepto, demo rapido, <3 dias
- **MVP**: Producto usable, flujos completos, <10 dias
- **MVP+**: Beta cerrada, pulido, <21 dias
- **Production**: Usuarios reales, robusto, <45 dias
- **Enterprise**: Compliance, seguridad, <90 dias

---

# Tabla 5 - Inline Function (copiar/pegar)

## Funcion para calcular duracion en scripts y planes.

```javascript
/**
 * MAIS+ Scope Calculator - Inline Function
 * Calcula duration_hours basado en scope y estimacion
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

// Ejemplos:
// calculateScopeHours('mvp', 'alto') → 10 horas
// calculateScopeHours('poc', 'bajo') → 1.25 horas
// calculateScopeHours('production', 'medio') → 20 horas
```

---

# Scope Calculator CLI

## Herramienta CLI para calculos y QA gates.

**Ubicacion**: `.claude/core/scripts/scope/scope-calculator.js`

```bash
# Uso basico
node .claude/core/scripts/scope/scope-calculator.js --scope mvp

# Con estimacion
node .claude/core/scripts/scope/scope-calculator.js --scope mvp --est_h alto --output json

# Formatos disponibles
--output text|json|markdown
```

**Salida JSON ejemplo:**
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

## Herramienta CLI para ejecutar SUCCESS_CRITERIA gates.

**Ubicacion**: `.claude/core/scripts/validation/gate-runner.js`

```bash
# Ejecutar validacion de plan
node .claude/core/scripts/validation/gate-runner.js --plan ./plan.json

# Continuar aunque falle
node .claude/core/scripts/validation/gate-runner.js --plan ./plan.json --continue
```

**Exit codes:**
- 0: Todos los gates PASS
- 1: Al menos un gate FAIL
- 2: Error de entorno (comando no encontrado, etc.)

---

# SUCCESS_CRITERIA Templates

## Templates por scope ubicados en `.claude/templates/scope/`

| Template | Scope | Archivo |
|----------|-------|---------|
| PoC | PoC | `success-criteria-poc.md` |
| MVP | MVP | `success-criteria-mvp.md` |
| MVP+ | MVP+ | `success-criteria-mvp-plus.md` |
| Production | Production | `success-criteria-production.md` |
| Enterprise | Enterprise | `success-criteria-enterprise.md` |

---

# Quick Reference

**Referencia rapida**: `.claude/core/scopeMatrix/QUICK_REFERENCE.md`

---
