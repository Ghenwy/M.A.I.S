# INVENTARIO MAIS+ FRAMEWORK - Issues, TODOs, Gaps Detectados

**Fecha**: 2026-03-04
**Version**: v10.3.2

---

## Issues Identificados

### Placeholders en Templates (LOW)

**Tipo**: Template placeholders
**Cantidad**: 41 ocurrencias
**Descripcion**: Uso de MB-XXXXXX, K-XXXXXX, P-XXXXXX en templates
**Severidad**: LOW (esperado en templates)
**Accion**: Ninguna requerida (son placeholders correctos)

**Ubicaciones**:
- `core/templates/memory/agentMemory/agentMemoryTemplate.json`
- `core/templates/memory/frameworkMemory/frameworkMemoryTemplate.json`
- `core/templates/memory/maisMemory/maisMemoryTemplate.json`
- Todos los agentes (en seccion DoD)

---

## GAPs de Agentes Refactor (CERRADOS — 2026-03-04)

| GAP | Descripcion | Estado | Commit |
|-----|-------------|--------|--------|
| GAP-001 | HB_CMD — heartbeat command | CERRADO | ee9e9d5 |
| GAP-002 | AP-QA-005 — QA agent protocol gap | CERRADO | ee9e9d5 |
| GAP-003 | ZT5 — zero-tolerance gate #5 | CERRADO | ee9e9d5 |
| GAP-004 | Agents refactor v2.1.1 | CERRADO | ee9e9d5 |
| GAP-005 | Escalation matrix 56 entries | CERRADO | ee9e9d5 |

---

## Gaps Detectados

### Skills sin Referencias Completas (MEDIUM)

| Skill | Estado | Accion |
|-------|--------|--------|
| mais-frontend-design-patterns | Sin REFERENCES.md | Crear referencias |
| mais-tailwind-complete | Sin SKILL.md completo | Completar skill |
| mais-ops-reliability | Sin referencias | Crear referencias |
| mais-dispatching-parallel-agents | Solo SKILL.md | Agregar ejemplos |

### Research Pendiente (MEDIUM)

| Task | Dificultad | Estado | Issue |
|------|------------|--------|-------|
| RESEARCH-04 (Context Knowledge) | 5/10 | WIP (C1-C3 done, C4/C5 pendiente) | #1 |
| RESEARCH-07 (RAG Graph) | 8/10 | WIP | #2 |
| RESEARCH-08 (Mini IDE) | 8/10 | WIP | #3 |
| RESEARCH-09 (Desktop Wrapper) | 9/10 | WIP | #4 |

### Research IMPLEMENTADOS

| Task | Dificultad | Estado | Implementacion |
|------|------------|--------|----------------|
| RESEARCH-01 (JSON vs TOML) | - | IMPLEMENTADO | `.claude/core/scripts/toon/` |
| RESEARCH-02 (Dashboard) | 3/10 | IMPLEMENTADO | `.claude/core/scripts/executor/dashboard/` |
| RESEARCH-03 (Prompt Enhancer) | 4/10 | IMPLEMENTADO | `.claude/core/scripts/prompt-enhancer/` |
| RESEARCH-05 (Pipeline Command) | 6/10 | IMPLEMENTADO | `/mais_council` command |
| RESEARCH-06 (Self-Correction) | 7/10 | IMPLEMENTADO | `.claude/core/scripts/metrics/` |

### Scripts sin Tests Formales (LOW)

**Cantidad**: ~96 scripts sin test suite dedicada
**Estado**: Sin tests automatizados individuales
**Riesgo**: Bajo-medio (scripts funcionales, validacion manual)
**Nota**: El framework tiene 22 test suites via `node .claude/core/test/runner.js`
**Recomendacion**: Agregar tests para scripts criticos (notifications, shared utilities)

### Telegram System Gaps (MEDIUM)

| Gap | Severidad | Estado |
|-----|-----------|--------|
| Cold-start time del SDK Bridge | MEDIUM | Optimizado con rich system prompt |
| Gateway Puro session recovery | MEDIUM | Implementado pero sin tests E2E |
| Bot daemon crash recovery | LOW | Heartbeat implementado |
| Rate limiting edge cases | LOW | Basico implementado via @grammyjs/ratelimiter |

---

## Deuda Tecnica por Categoria

| Categoria | Items | Severidad | Prioridad |
|-----------|-------|-----------|-----------|
| Placeholders templates | 41 | LOW | N/A |
| Skills sin refs completas | 4 | MEDIUM | P2 |
| Research pendiente | 4 | MEDIUM | P1-P3 |
| Scripts sin tests individuales | 96 | LOW | P3 |
| Telegram gaps | 4 | MEDIUM | P2 |
| Dependencias crecientes (2->7) | 1 | LOW | P3 |

---

## GitHub Issues (Open - 9)

| # | Titulo | Labels | Prioridad |
|---|--------|--------|-----------|
| 13 | PROMPTS | - | - |
| 12 | telegram control | - | - |
| 10 | tablas | - | - |
| 9 | Dashboard | - | - |
| 8 | Refactorizacion de agentes | - | - |
| 4 | [RESEARCH-09] Desktop App / Claude Code Wrapper | enhancement, research | P3 |
| 3 | [RESEARCH-08] Mini IDE Implementation | enhancement, research | P2 |
| 2 | [RESEARCH-07] RAG Graph Implementation | enhancement, research | P1 |
| 1 | [RESEARCH-04] Context & Knowledge System - C4/C5 | enhancement, research | P2 |

---

## Referencias Rotas

**Ninguna detectada**. Todos los archivos referenciados en CLAUDE.md y subdocumentos existen.

---

## Patrones de Codigo Detectados

### Positivos

| Patron | Ubicacion | Evidencia |
|--------|-----------|-----------|
| Shared utilities | core/scripts/shared/ | 17 modulos, ~1,376 LOC deduplicacion |
| Modular notification system | core/scripts/notifications/ | 14 scripts, arquitectura pipeline |
| Structured logging | bot-daemon.js | pino logger con niveles |
| Security layer | bot-security.js | Auth + rate limiting |
| Hardening suite | core/scripts/hardening/ | 6 scripts health/gate/drift |
| Windows compatible | Changelog scripts | PowerShell/CMD support |
| ASCII 7-bit | Output | Regla en rules.md |
| Evidence-driven | Agents | DoD con evidencia obligatoria |

### Mejorables

| Patron | Ubicacion | Recomendacion |
|--------|-----------|---------------|
| Error handling | Algunos scripts legacy | Usar shared/file-utils.js consistentemente |
| Logging | Scripts sin notifications | Agregar niveles log (debug, info, error) |
| Type safety | JS scripts | Considerar JSDoc o migracion parcial a TS |
| Test coverage | Notifications | Agregar tests E2E para bot daemon |

---

## Metricas de Calidad

| Aspecto | Score | Nota |
|---------|-------|------|
| Documentacion | 9/10 | 352 archivos MD, cobertura excelente |
| Estructura | 9/10 | Modular y jerarquica, cascade v2 |
| Scripts | 8/10 | 138 scripts funcionales, shared utilities |
| Memoria | 9/10 | Three-tier operativo (42 entries) |
| CleanCode | 10/10 | 26 perfiles completos |
| Research | 7/10 | 5/9 tasks implementados, 4 WIP |
| Telegram | 8/10 | Sistema completo, gaps menores |
| Hardening | 8/10 | Suite nueva, 6 scripts |

---

## Recomendaciones

### Inmediato (P0-P1)

1. Completar RESEARCH-07 (RAG Graph) - P1
2. Tests E2E para Gateway Puro y SDK Bridge
3. Mejorar cold-start time del bot daemon

### Corto Plazo (P2)

1. Completar RESEARCH-04 C4/C5 (Context Knowledge)
2. Completar RESEARCH-08 (Mini IDE)
3. Agregar tests para scripts de notifications/
4. Completar referencias skills incompletos

### Medio Plazo (P3)

1. Completar RESEARCH-09 (Desktop Wrapper)
2. Migrar scripts criticos a TypeScript/JSDoc
3. Agregar logging estructurado a todos los scripts
4. Reducir dependencias si posible

---

*Generado por: mais_master_orchestrator*
*Actualizado: 2026-03-04*
