# Plan de Limpieza: Deprecated Audit Council
# Challenger Verdict | mais_cto (Vicente) | 2026-03-09

---

## Decisiones Tecnicas

### DT-1: Eliminar scripts deprecated con 0 callers y reemplazo confirmado
**Rationale**: Los 4 scripts de operativa/ (memory-learn-hook, memory-maintenance, contract-evolution-tracker, memory-prioritizer) tienen 0 require() callers, estan archivados o reemplazados por flujos activos (incremental-updater, notification-hook->mais-learn-auto). Mantenerlos genera confusion sobre que es activo. Riesgo: cero, ya que ningun flujo los invoca.

### DT-2: Limpiar todas las referencias fantasma en un solo paso atomico
**Rationale**: Existen 11+ referencias a scripts que ya no existen en disco (toon-sync.js, memory-maintenance-hook.js, mais-learn-auto.js path incorrecto). Estas referencias fantasma causan: tests que fallan silenciosamente, playbooks con pasos inexistentes, hook-registry con entries rotas. Limpiarlas es de mayor impacto que eliminar scripts, porque previene errores en cascada.

### DT-3: Mantener forensic/ y token-audit sub-modules como toolkit, documentar intent
**Rationale**: Eliminar codigo con tests dedicados es mas costoso que documentar su estado. forensic/ genero los reports en Framework/reports/forensic-audit/ (evidencia de valor historico). token-audit sub-modules representan funcionalidad planificada. Accion correcta: documentar, no destruir.

### DT-4: Eliminar workspace dirs de skills/ -- son artifacts de proceso, no skills
**Rationale**: Los 6 directorios *-workspace/ contienen iteration-N/, evals, logs de optimizacion. No estan en skills.json, no tienen SKILL.md, ningun agente los referencia. Son ruido en el directorio de skills que inflatan el conteo (46 dirs vs 37 activos).

### DT-5: Corregir path de mais-learn-auto.js en hook-registry.json
**Rationale**: hook-registry.json referencia operativa/mais-learn-auto.js pero el fichero esta en learning/mais-learn-auto.js. El require() real en notification-hook.js usa la ruta correcta (../learning/mais-learn-auto). El hook-registry es contractual pero incorrecto. Fix necesario para coherencia.

---

## Arquitectura de Limpieza

### Orden de ejecucion (de menor a mayor riesgo):

**Fase 1 -- Eliminar scripts muertos** (0 riesgo, 0 callers)
Eliminar 13 ficheros + 6 directorios workspace.

**Fase 2 -- Limpiar referencias fantasma** (bajo riesgo, solo docs/config)
Editar 7 ficheros para remover/corregir referencias a scripts inexistentes.

**Fase 3 -- Verificacion post-limpieza**
Ejecutar framework-health.js y test runner para confirmar zero regresiones.

---

## Asignacion de Agentes

**Unico agente asignado**: El AGENTE PRINCIPAL (orquestador que invoco al council).
Todas las acciones las ejecuta el agente principal. No se requiere subagent dispatch.

---

## VEREDICTO EJECUTIVO

### ELIMINAR_SEGURO (0 referencias funcionales, 0 riesgo):

```bash
# Fase 1A: Scripts deprecated/sin uso (13 ficheros)
rm -f .claude/core/scripts/operativa/memory-learn-hook.js
# Razon: Deprecated. Replaced by notification-hook->mais-learn-auto. 0 callers.

rm -f .claude/core/scripts/operativa/memory-maintenance.js
# Razon: Deprecated. Duplicates archived hook. Replaced by incremental-updater. 0 callers.

rm -f .claude/core/scripts/operativa/contract-evolution-tracker.js
# Razon: Archived officially (ARCHIVED_SCRIPTS.md). 0 active callers.

rm -f .claude/core/scripts/operativa/memory-prioritizer.js
# Razon: 0 callers. 0 references anywhere. Never wired.

rm -f .claude/core/scripts/quality/console-log-cleaner.js
# Razon: 0 callers. 0 SOT refs. Standalone sin integracion.

rm -f .claude/core/scripts/prompt-enhancer/test.js
# Razon: Explicitly removed from test runner. Dead test.

rm -f .claude/core/scripts/assets/sync-webos.js
# Razon: 0 callers. WebOS uses different sync.

rm -f .claude/core/scripts/plan-mode/progress-display.js
# Razon: 0 callers. Not in SOT plan-mode utils list.

rm -f .claude/core/scripts/a11y/a11y-quick-checks.js
# Razon: 0 callers. Only ref was deprecated v1 agent.

rm -f .claude/core/scripts/token-audit/age/demo.js
# Razon: Development artifact. 0 external callers.

rm -f .claude/core/scripts/token-audit/scanner/example-usage.js
# Razon: Development artifact. 0 external callers.

rm -f .claude/core/scripts/token-audit/trends/example-integration.js
# Razon: Development artifact. 0 external callers.

rm -f .claude/core/scripts/token-audit/verify-implementation.js
# Razon: Development artifact. 0 external callers.

# Fase 1B: Workspace dirs (6 directorios)
rm -rf .claude/skills/mais-brainstorming-workspace/
rm -rf .claude/skills/mais-council-workspace/
rm -rf .claude/skills/mais-deepresearch-workspace/
rm -rf .claude/skills/mais-design-system-intelligence-workspace/
rm -rf .claude/skills/mais-game-changing-features-workspace/
rm -rf .claude/skills/mais-skill-creator-workspace/
# Razon: Optimization run artifacts. Not skills. 0 skills.json refs.
```

### LIMPIAR_REFERENCIAS_FANTASMA:

```
FICHERO: .claude/core/contracts/hook-registry.json
  - REMOVER: entries que referencian "memory-maintenance-hook.js" (2 lineas)
  - REMOVER: entry que referencia "toon-sync.js" (1 linea)
  - CORREGIR: "operativa/mais-learn-auto.js" -> "learning/mais-learn-auto.js" (1 linea)

FICHERO: .claude/core/scripts/README.md
  - REMOVER: seccion "### toon-sync.js" y sus 4 lineas de uso
  - REMOVER: seccion "### contract-evolution-tracker.js" y sus lineas de uso
  - REMOVER: seccion "### a11y-quick-checks.js" y sus lineas de uso

FICHERO: .claude/core/CLAUDE.md
  - CAMBIAR: "|   `-- toon/            # toon-manager.js, toon-sync.js"
    A:        "|   `-- toon/            # toon-manager.js"

FICHERO: .claude/core/context/context_tree.json
  - CAMBIAR: "toon-manager.js, toon-sync.js" -> "toon-manager.js" en structure string

FICHERO: .claude/core/playBooks/framework-context-sync.md
  - REMOVER: STEP-009 (toon-sync.js) y sus referencias (4 ocurrencias)

FICHERO: .claude/core/test/toon/toon.test.js
  - REMOVER: TEST 7 block (test para toon-sync.js que ya no existe)

FICHERO: .claude/core/scripts/maintenance/cleanup-orphans.js
  - REMOVER: entry para toon-sync.js (fichero ya eliminado)
  - REMOVER: entry para memory-maintenance-hook.js (fichero no existe)
  - REMOVER: entry para contract-evolution-tracker.js (sera eliminado en Fase 1)

FICHERO: .claude/core/test/critical/critical-scripts.test.js
  - REMOVER: TEST 7 block completo (tests para contract-evolution-tracker.js)
```

### MANTENER (con razon):

| Path | Razon |
|------|-------|
| .claude/core/scripts/forensic/ (13 scripts) | Diagnostic CLI toolkit reutilizable. Documentar en CLAUDE.md. |
| .claude/core/scripts/validation/gate-runner.js | Funcionalidad diferente a hardening/. P3 refactor futuro. |
| .claude/core/scripts/token-audit/{age,autonomous,scanner,trends}/ (11 modules) | Tests dedicados. Funcionalidad planificada. Documentar intent. |
| .claude/skills/mais-astro/ | Contenido real. Unassigned, no deprecated. |
| .claude/skills/remote-sync/ | Contenido real. Unassigned, no deprecated. |
| .claude/core/scripts/prompt-enhancer/cli.js | CLI manual entry point. Hook chain activa. |
| .claude/core/scripts/assets/ (minus sync-webos) | Design-system pipeline. brandbook lo referencia. |

### NO_TOCAR (evidencia insuficiente para eliminar):

| Path | Razon |
|------|-------|
| .claude/core/scripts/operativa/session-analyzer.js | Backend reporto caller deprecated (memory-learn-hook), pero tiene CLI standalone + submodulos (session-heuristics, session-core, session-io). Requiere audit separado. |
| .claude/core/scripts/learning/evidence-collector.js | CLI standalone. Diferente de hardening/evidence-collector-cli.js. No duplicado real. |

---

## Riesgos

| Riesgo | Probabilidad | Impacto | Mitigacion |
|--------|-------------|---------|------------|
| Tests rompen al eliminar contract-evolution-tracker.js | ALTA | BAJO | Eliminar TEST 7 en critical-scripts.test.js simultaneamente |
| Tests rompen al eliminar progress-display.js | BAJA | BAJO | No hay tests dedicados para progress-display |
| hook-registry.json queda inconsistente | MEDIA | MEDIO | Editar atomicamente: remover entries fantasma + corregir path |
| framework-context-sync playbook queda roto | MEDIA | BAJO | Remover STEP-009 y refs a toon-sync |
| Alguien busca forensic/ script y no lo encuentra | BAJA | BAJO | Mitigado: MANTENEMOS forensic/ |
| workspace dirs contienen datos historicos valiosos | BAJA | BAJO | Son iteraciones de optimizacion, el resultado final esta en los skills activos |

---

## DoD (Definition of Done)

- [ ] Zero ficheros deprecated en .claude/core/scripts/ (13 ficheros eliminados)
- [ ] Zero directorios workspace en .claude/skills/ (6 dirs eliminados)
- [ ] Zero referencias fantasma a scripts inexistentes en hook-registry.json
- [ ] Zero referencias fantasma a toon-sync.js en docs/tests/playbooks
- [ ] Path de mais-learn-auto.js corregido en hook-registry.json
- [ ] Tests ejecutan sin fallos referentes a scripts eliminados
- [ ] framework-health.js no reporta regresiones

---

*mais_cto (Challenger/Vicente) | MAIS+ Framework v10.3.2 | Council Verdict Plan | 2026-03-09*
