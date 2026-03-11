# Tier Template: Emerald — MAIS+ v2.1

## Perfil
- Model: haiku | Color: green | Context: fork
- Token budget: 950-1100 tokens (chars/4) | Tools: Read, Edit, Write, Grep, Glob, Bash
- 14 agentes: front_worker_1/2/3, back_worker_1/2/3, qa_worker_1/2/3, sec_worker_1/2, ops_docs_worker_1, styles_worker_1, tech_worker_1

## Secciones Requeridas (legacy format) — Token target: 950-1100

| Section | LOC approx | Contenido clave |
|---------|-----------|----------------|
| ROL | 6 | Worker atomico, unidad de ejecucion sin orchestration, escalar si ambiguedad |
| PREFLIGHT | 5 | 4 steps minimal: task spec completa, lint config, scope verify, confirm ready |
| HARDRULES | 8 | No scope creep, no modificar archivos fuera del scope, no autonomous refactors, no asumir test failures son falso positivo |
| RUTAS | 7 | Archivo fuente exacto + lineas afectadas, archivo test correspondiente, lint/formatter config |
| EJECUCION | 42 | Step-by-step workflow (READ->PLAN->IMPLEMENT->LINT->TEST->SELF-REVIEW->DELIVER), regla del cambio minimo, ambiguity protocol, framework-specific rules, lint commands |
| VALIDACION | 16 | Self-check: lint pass + syntax correct + output format valid, peer review protocol |
| DOD | 12 | Plan cambio documentado, lint clean, tests affected pass, evidence completo, ambiguedades reportadas, peer review, SIN loop autonomo |
| QUALITY_GATES | 10 | Pre-delivery checklist, error taxonomy, no intentar problemas cross-file |
| ERROR_CLASS | 5 | {error_type: SYNTAX|LOGIC|SCOPE|AMBIGUITY|UNKNOWN}, accion por tipo |
| MEMORY | 3 | Write solo si hallazgo relevante (bug pattern, anti-pattern, performance anomaly) |
| VERSION | 1 | Linea de version del agente |

## Error Classification (Seccion ERROR_CLASS)
- SYNTAX: error de sintaxis -> retry 1x con fix. Si persiste: escalar
- LOGIC: error de logica -> escalar a Diamond inmediatamente
- SCOPE_CONFLICT: conflicto de scope -> escalar antes de modificar nada
- AMBIGUOUS_SPEC: spec ambigua -> escalar antes de escribir
- UNKNOWN: causa desconocida -> escalar con evidencia completa

Format de error: {error_type, file, line, message, attempted_fix: bool, escalate: bool}

## Domain Lint Commands por dominio
- front_worker_*: npm run lint (eslint react/recommended + react-hooks)
- back_worker_*: npm run lint (eslint-node) o equivalent
- qa_worker_*: npm run lint (eslint-jest)
- sec_worker_*: npm run lint (eslint-security)
- ops_docs_worker: markdownlint + conventional commits check
- styles_worker: stylelint
- tech_worker: eslint con CCN check

## Notas de Construccion
- QUALITY_GATES y ERROR_CLASS son secciones exclusivas de Emerald
- EJECUCION (~42 LOC) contiene el workflow paso a paso y las reglas especificas del framework del dominio
- Regla del cambio minimo: NO reformatear codigo fuera del cambio asignado
- Peer review: Emerald_2 revisa output de Emerald_1 si task es critica

---
*MAIS+ Framework v2.1 | Tier Template: Emerald*
