# Framework Context Sync Playbook
**MAIS+ Framework v10.3.2**

> Procedimiento de sincronizacion atomica y verificable del sistema de contexto completo.

---

## Header

```
Title:        Framework Context Sync Playbook
Version:      1.0.0 | MAIS+ v10.3.2
Actor:        Human operator / AI agent (dual -- Path C)
Scope:        CLAUDE.md Network + Cascade v2.1 + TreeRAG + Indexes + Inventory
Out-of-scope: Contenido de entries en Memory JSONs (agentMemory/frameworkMemory/maisMemory)
Prerequisites: cwd=project root | node>=18 | git status clean o estado conocido
Estimated:    15-45 min segun trigger
Success:      framework-health --check all = PASS + cascade tests = 0 FAIL
Failure:      cualquier STEP retorna FAIL sin recovery path ejecutado
```

---

## Trigger Matrix

| Trigger | T1 Cascade | T2 Indexes | T3 CLAUDE.md | T4 TreeRAG | T5 Inventory |
|---------|:---:|:---:|:---:|:---:|:---:|
| Nuevo agent anadido/eliminado | si | si | si | si | si |
| Nueva skill anadida/eliminada | si | si | si | si | si |
| Nuevo command anadido/eliminado | si | no | si | si | si |
| Contenido CLAUDE.md cambiado | parcial | no | si | si (line counts) | no |
| Directorio reestructurado | si | si | si | si | si |
| Scenario Cascade cambiado | si | no | no | no | no |
| Keyword boost cambiado | si | no | no | no | no |
| Full resync (mantenimiento) | si | si | si | si | si |

> **Ambiguedad**: si el trigger no esta en la tabla, ejecutar Full Resync (todos los tiers).

---

## Dependency Graph

```
TRIGGER
  |
  v
STEP-001: Detect scope (trigger -> tier selection)
  |
  |--[T2]--> STEP-002: Run indexers
  |          node .claude/core/scripts/build/agent-indexer.js
  |          node .claude/core/scripts/build/skills-indexer.js
  |
  |--[T1]--> STEP-003: cascade-config.js (modules + scenarios) -+
  |          STEP-004: cascade-keywords.json (keyword boosts)   -+ parallel
  |          STEP-005: cascade-bridge.js (NODE_TO_MODULE)       -+ after T2
  |
  |--[T3]--> STEP-006: Sub-CLAUDEs (cualquier orden entre ellos)
  |          STEP-007: .claude/CLAUDE.md  <-- SIEMPRE ULTIMO (depende de Step 6)
  |
  |--[T4]--> STEP-008: context_tree.json (nodes + line counts)
  |          STEP-009: toon-sync.js       <-- depende de Step 8
  |
  |--[T5]--> STEP-010: inventario/00-resumen-ejecutivo.md
  |          STEP-011: Framework/CLAUDE.md metrics
  |
  `--[ALWAYS]--> STEP-012: rm cascade-cache.json (invalidar)
                 STEP-013: cascade-validate.js
                 STEP-014: framework-health.js --check all
                 STEP-015: test runner --suite=cascade
                 STEP-016: /mais-git-sync commit
```

---

## Steps Detallados

### STEP-001 -- Detect Scope

**Accion**: leer Trigger Matrix -> marcar tiers requeridos.

**Verificacion**: listar tiers seleccionados explicitamente antes de continuar.

**On failure**: si trigger ambiguo -> ejecutar Full Resync (T1+T2+T3+T4+T5).

---

### STEP-002 -- Run Indexers (Tier 2)

```bash
# cwd: project root
node .claude/core/scripts/build/agent-indexer.js
node .claude/core/scripts/build/skills-indexer.js
```

**Verificacion**:
- `cat .claude/core/index/agents.json | node -e "const d=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); console.log('agents:', d.metadata.total)"` -> count > 0, coincide con CLAUDE.md
- `cat .claude/core/index/skills.json | node -e "const d=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); console.log('skills:', d.metadata.total)"` -> count > 0, coincide con CLAUDE.md

**OK**: `metadata.total` > 0 y coincide con contadores en `.claude/CLAUDE.md`.

**On failure**: revisar frontmatter de los specs de agents/skills fuente. El indexer lanza crash si el YAML es malformado.

---

### STEP-003 -- cascade-config.js (Tier 1)

**Fichero**: `.claude/core/context/cascade-config.js` (actualmente 181 LOC, 12 modulos, 7 scenarios)

**Operaciones posibles**:

_Nuevo modulo_: anadir entrada en `CASCADE_CONFIG.modules`:
```javascript
moduleKey: {
  node_id: 'NODE_ID',        // debe existir en context_tree.json
  path: '.claude/path/to/CLAUDE.md',
  priority: 1,               // 1=highest
  description: 'Descripcion breve',
  hint: 'Hint para el agente',
  read_when: ['keyword1', 'keyword2']
}
```

_Modulo eliminado_: borrar de `modules{}` + borrar de todos los `scenarios[].read[]`.

_Nuevo scenario_: anadir en `CASCADE_CONFIG.scenarios`:
```javascript
{
  trigger: 'nombre_scenario',
  read: ['moduleKey1', 'moduleKey2'],
  hint: 'Descripcion del scenario'
}
```
Anadir TTL en `cache.ttl_by_scenario.nombre_scenario`.

**Verificacion**:
```bash
node --check .claude/core/context/cascade-config.js
node -e "const c=require('./.claude/core/context/cascade-config.js'); \
  console.log('modules:', Object.keys(c.CASCADE_CONFIG.modules).length, \
  '| scenarios:', c.CASCADE_CONFIG.scenarios.length)"
```
**OK**: exit 0, modules count correcto, scenarios count correcto.

**On failure**: JS syntax error -> `node --check` localiza linea exacta. Corregir sintaxis antes de continuar.

---

### STEP-004 -- cascade-keywords.json (Tier 1)

**Fichero**: `.claude/core/context/cascade-keywords.json` (actualmente 84 LOC)

**Operaciones posibles**:

_Nuevo modulo_: anadir keywords en la seccion `keywords` con boosts relevantes al dominio:
```json
"moduleKey": {
  "keyword1": 0.9,
  "keyword2": 0.8
}
```

_Actualizar metadata_ (obligatorio tras cualquier cambio):
```json
"metadata": {
  "total_keywords": N,
  "supported_modules": ["module1", "module2", ...]
}
```

**Verificacion**:
```bash
node -e "const k=require('./.claude/core/context/cascade-keywords.json'); \
  console.log('total_keywords:', k.metadata.total_keywords, \
  '| modules:', k.metadata.supported_modules.length)"
```
**OK**: `total_keywords` >= valor previo, `supported_modules` incluye todos los modulos activos.

**On failure**: JSON malformado -> `node -e "JSON.parse(require('fs').readFileSync('./.claude/core/context/cascade-keywords.json','utf8'))"` localiza posicion del error.

---

### STEP-005 -- cascade-bridge.js (Tier 1)

**Fichero**: `.claude/core/context/cascade-bridge.js` (actualmente 168 LOC)

**Operaciones posibles**:

_Nuevo nodo_: anadir entrada en `NODE_TO_MODULE`:
```javascript
'NODE_ID': 'moduleKey'
// moduleKey DEBE existir en CASCADE_CONFIG.modules (STEP-003)
```

_Nodo eliminado_: borrar entrada de `NODE_TO_MODULE`.

**Verificacion**:
```bash
node -e "const b=require('./.claude/core/context/cascade-bridge.js'); \
  console.log('node-to-module entries:', Object.keys(b.getAllModulePaths()).length)"
```
**OK**: count = numero de entradas en `NODE_TO_MODULE`, sin valores `undefined`.

**On failure**: `getAllModulePaths()` retorna `undefined` para alguna clave -> el `moduleKey` referenciado no existe en cascade-config.js. Corregir STEP-003 primero.

---

### STEP-006 -- Sub-CLAUDEs (Tier 3)

**Ficheros** (cualquier orden entre ellos, todos deben completarse antes de STEP-007):

| Fichero | Limite |
|---------|--------|
| `.claude/agents/CLAUDE.md` | <=150 LOC |
| `.claude/commands/CLAUDE.md` | <=150 LOC |
| `.claude/skills/CLAUDE.md` | <=150 LOC |
| `.claude/core/CLAUDE.md` | <=150 LOC |
| `.claude/Framework/CLAUDE.md` | <=150 LOC |
| `.claude/Memory/CLAUDE.md` | <=150 LOC |
| `.claude/templates/CLAUDE.md` | <=150 LOC |

**Requisito THIS FILE**: cada fichero debe contener la tabla Claude Cascade con su propia fila marcada `THIS FILE`. Si falta, anadir la tabla estandar.

**Verificacion**:
```bash
wc -l .claude/agents/CLAUDE.md .claude/commands/CLAUDE.md \
       .claude/skills/CLAUDE.md .claude/core/CLAUDE.md \
       .claude/Framework/CLAUDE.md .claude/Memory/CLAUDE.md \
       .claude/templates/CLAUDE.md
```
**OK**: todos los valores <= 150.

**On failure si >150**: condensar secciones, delegar detalle a ficheros referenciados. No superar el limite.

---

### STEP-007 -- .claude/CLAUDE.md SOT (Tier 3, SIEMPRE ULTIMO)

**Fichero**: `.claude/CLAUDE.md` | Limite DURO: <=200 LOC (`sot_line_limit` en context_tree.json)

**Operaciones requeridas**:
- Actualizar contadores: `Agents (N)`, `Skills (N)`, `Commands (N)` para que coincidan con STEP-002
- Actualizar tabla Claude Cascade si se anado un nuevo sub-CLAUDE.md
- Nunca actualizar este fichero antes de que todos los Sub-CLAUDEs (STEP-006) esten completos

**Verificacion**:
```bash
wc -l .claude/CLAUDE.md
```
**OK**: resultado <= 200.

**On failure si >200**: condensar secciones menos criticas, mover detalle a sub-CLAUDEs referenciados. El SOT es un hub; el detalle va en nodos hijos.

---

### STEP-008 -- context_tree.json (Tier 4)

**Fichero**: `.claude/core/context/context_tree.json`

**Operaciones posibles**:

_Nuevo nodo_:
```json
{
  "node_id": "NODE_ID",
  "title": "Titulo descriptivo",
  "file": ".claude/path/to/file.md",
  "start_line": 1,
  "end_line": N,
  "summary": "Una frase: que contiene, cuando navegar aqui.",
  "children": []
}
```
Anadir como elemento de `children[]` del nodo padre correcto.

_Nodo eliminado_: borrar el objeto JSON + borrar de `children[]` del padre.

_Fichero movido_: actualizar campo `file`.

_Line counts cambiados_: actualizar `start_line` y `end_line`:
```bash
wc -l .claude/path/to/file.md
# end_line = resultado de wc -l
```

**Invariantes**:
- `node_id` unicos en todo el arbol
- `max_nav_depth` = 2 (raiz -> hijo -> nieto como maximo)
- `standards.sot_line_limit` = 200 (no modificar)

**Verificacion**:
```bash
node -e "const t=JSON.parse(require('fs').readFileSync(\
  '.claude/core/context/context_tree.json','utf8')); \
  console.log('JSON valid | root children:', t.root.children.length)"
```
**OK**: sin SyntaxError, `root.children.length` correcto, no hay node_ids duplicados.

**On failure JSON**: `node -e "JSON.parse(require('fs').readFileSync('.claude/core/context/context_tree.json','utf8'))"` localiza posicion del error. Si el fichero esta irrecuperable: `git checkout .claude/core/context/context_tree.json` y re-editar.

---

### STEP-009 -- TOON Sync (Tier 4)

```bash
# cwd: project root
node .claude/core/scripts/toon/toon-sync.js
```

**Verificacion**:
```bash
ls -la .claude/core/context/context_tree.toon
# mtime debe ser MAS RECIENTE que context_tree.json
```
**OK**: `context_tree.toon` existe y su mtime > mtime de `context_tree.json`.

**On failure**: revisar `.claude/core/scripts/toon/toon-manager.js`. Ejecutar con `--verbose` si disponible. Verificar que `context_tree.json` es JSON valido (STEP-008) antes de reintentar.

---

### STEP-010 -- Inventory: Resumen Ejecutivo (Tier 5)

**Fichero**: `.claude/Framework/inventario/00-resumen-ejecutivo.md`

**Operaciones requeridas**: actualizar metricas totales (counts de agents, skills, commands, ficheros totales) para que coincidan con output de STEP-002.

**Verificacion**: counts en este fichero == `metadata.total` de `agents.json` y `skills.json`.

**OK**: no hay discrepancias numericas entre inventario y indexes.

---

### STEP-011 -- Framework/CLAUDE.md Metrics (Tier 5)

**Fichero**: `.claude/Framework/CLAUDE.md`

**Operaciones requeridas**: actualizar contadores de agents/skills/commands en la seccion de inventario.

**Verificacion**: counts coinciden con STEP-010 y STEP-002.

**OK**: todos los contadores son consistentes entre si.

---

### STEP-012 -- Invalidar Cache (ALWAYS)

```bash
rm -f .claude/Framework/cache/cascade-cache.json
```

**Verificacion**:
```bash
ls .claude/Framework/cache/cascade-cache.json 2>&1
# Esperado: "No such file or directory"
```
**OK**: fichero no existe. Si sigue existiendo, verificar permisos y reintentar.

---

### STEP-013 -- Cascade Validate (ALWAYS)

```bash
node .claude/core/context/cascade-validate.js
```

**OK**: output PASS, sin validation errors.

**On failure**:
- `node_id desconocido` -> fix STEP-005 (cascade-bridge.js): el NODE_TO_MODULE apunta a un node_id no existente en context_tree.json
- `path erroneo` -> fix STEP-003 (cascade-config.js): el campo `path` del modulo apunta a un fichero inexistente
- `module not loaded for scenario` -> fix STEP-003: anadir el moduleKey al `read[]` del scenario correspondiente

---

### STEP-014 -- Framework Health (ALWAYS)

```bash
node .claude/core/scripts/hardening/framework-health.js --check all --output json
```

**OK**: campo `"overall_status": "PASS"` en el JSON de salida.

**On failure**: leer `findings[]`, priorizar severity CRITICAL -> identificar tier de origen -> volver al step del tier afectado. No continuar a STEP-015 con findings CRITICAL abiertos.

---

### STEP-015 -- Cascade Test Suite (ALWAYS)

```bash
node .claude/core/test/runner.js --suite=cascade --verbose
```

**OK**: `0 FAIL` en el resumen final.

**On failure**: leer los tests fallidos -> identificar a que tier pertenece la funcionalidad -> fix en el tier correspondiente -> re-loop desde STEP-013.

---

### STEP-016 -- Commit (ALWAYS)

Usar `/mais-git-sync` (obligatorio segun `.claude/rules/github-rules.md`).

**Formato de commit**:
```
chore(context): sync framework context system [trigger summary]

Tiers ejecutados: T1 T2 T3 T4 T5
- Agents: N (previo: N-1)
- Skills: N
- Commands: N
- context_tree.json: M nodos
- cascade-config.js: K modulos, J scenarios
```

**OK**: commit creado localmente. No push a menos que el operador lo indique explicitamente.

---

## Three Ways

### Happy Path (nominal -- full resync)

```
STEP-001 [scope=all tiers]
  -> STEP-002 [counts match CLAUDE.md]
  -> STEP-003 / STEP-004 / STEP-005 [parallel, no errors]
  -> STEP-006 [all <=150 LOC]
  -> STEP-007 [<=200 LOC]
  -> STEP-008 [JSON valid, unique node_ids]
  -> STEP-009 [toon updated, mtime fresh]
  -> STEP-010 / STEP-011 [metrics consistent]
  -> STEP-012 [cache deleted]
  -> STEP-013 [PASS]
  -> STEP-014 [PASS]
  -> STEP-015 [0 FAIL]
  -> STEP-016 [commit]
  => DONE
```

---

### Crappy Path (fallos parciales -- mas frecuentes)

**C1 -- Modulo en cascade-config.js olvidado en scenario.read[]**
```
STEP-013 falla: "module not loaded for scenario X"
-> Volver STEP-003
-> Anadir moduleKey al read[] del scenario X
-> Re-ejecutar desde STEP-012
```

**C2 -- context_tree.json con line counts desactualizados**
```
STEP-013 o cascade scoring usa summary incorrecto
-> Volver STEP-008
-> wc -l del fichero afectado -> actualizar end_line
-> STEP-009 (re-toon) -> Re-ejecutar desde STEP-012
```

**C3 -- SOT supera 200 lineas**
```
STEP-007 falla verificacion wc -l
-> Condensar seccion menos critica
-> Mover detalle a sub-CLAUDE referenciado
-> Re-verificar wc -l -> continuar
```

**C4 -- Sub-CLAUDE.md sin THIS FILE marker**
```
STEP-014 warning: "missing THIS FILE pattern"
-> Anadir tabla Claude Cascade al fichero (STEP-006)
-> Re-ejecutar desde STEP-012
```

**C5 -- Indexer produce count != CLAUDE.md references**
```
STEP-002 verificacion falla: mismatch
-> Revisar frontmatter del spec fuente (agents/ o skills/)
-> Corregir frontmatter -> Re-ejecutar STEP-002
```

---

### Rainy Path (fallos sistemicos)

**R1 -- Indexer JS crash (frontmatter malformado)**
```
STEP-002 exit != 0
-> NO continuar
-> Identificar spec fuente con frontmatter roto:
   node .claude/core/scripts/build/agent-indexer.js 2>&1 | grep "Error"
-> Corregir frontmatter del spec indicado
-> Re-ejecutar STEP-002
```

**R2 -- context_tree.json JSON corrupto**
```
STEP-008 o STEP-013 lanza SyntaxError
-> node -e "JSON.parse(require('fs').readFileSync('.claude/core/context/context_tree.json','utf8'))"
-> La posicion del error indica la linea rota
-> Si recuperable: editar la linea
-> Si irrecuperable: git checkout .claude/core/context/context_tree.json
-> Re-editar con el cambio correcto -> STEP-008 de nuevo
```

**R3 -- cascade-validate.js no encontrado**
```
STEP-013: "Cannot find module" o "ENOENT"
-> RUNNABILITY_GAP: el context system no esta instalado
-> Ejecutar /mais_start para reinicializar
-> Si persiste: verificar que .claude/core/context/ existe y contiene cascade-validate.js
```

**R4 -- framework-health retorna BLOCK con findings CRITICAL**
```
STEP-014 falla con overall_status != "PASS"
-> NO commitear
-> Leer findings[] con severity="CRITICAL"
-> Identificar tier de origen (campo "component" o "file" en el finding)
-> Volver al step del tier afectado
-> Resolver finding -> re-loop desde STEP-012
-> Repetir hasta 0 CRITICAL findings
```

---

## Verification Matrix

| Step | Comando de verificacion | OK | FAIL |
|------|------------------------|-----|------|
| STEP-002 | `node agent-indexer.js` + cat indexes | count > 0, coincide CLAUDE.md | count=0 o mismatch |
| STEP-003 | `node --check cascade-config.js` | exit 0 | syntax error |
| STEP-004 | `JSON.parse(cascade-keywords.json)` | total_keywords >= previo | parse error |
| STEP-005 | `getAllModulePaths().length` | N paths, sin undefined | paths faltantes |
| STEP-006 | `wc -l *.CLAUDE.md` | todos <= 150 | alguno > 150 |
| STEP-007 | `wc -l .claude/CLAUDE.md` | <= 200 | > 200 |
| STEP-008 | `JSON.parse(context_tree.json)` | JSON valido, node_ids unicos | parse error / dup |
| STEP-009 | `ls -la context_tree.toon` | mtime > context_tree.json | mtime stale |
| STEP-010 | counts en 00-resumen-ejecutivo.md | coincide con indexes | discrepancia |
| STEP-011 | counts en Framework/CLAUDE.md | coincide con STEP-010 | discrepancia |
| STEP-012 | `ls cascade-cache.json` | file not found | file exists |
| STEP-013 | `cascade-validate.js` output | PASS | cualquier ERROR |
| STEP-014 | `overall_status` en JSON output | "PASS" | "WARN" / "FAIL" / "BLOCK" |
| STEP-015 | `runner --suite=cascade` resumen | 0 FAIL | cualquier FAIL |

---

## Scripts de Referencia

| Script | Path | Proposito |
|--------|------|-----------|
| agent-indexer | `.claude/core/scripts/build/agent-indexer.js` | Regenera agents.json |
| skills-indexer | `.claude/core/scripts/build/skills-indexer.js` | Regenera skills.json |
| toon-sync | `.claude/core/scripts/toon/toon-sync.js` | Comprime JSON->TOON |
| cascade-validate | `.claude/core/context/cascade-validate.js` | Valida sistema Cascade |
| framework-health | `.claude/core/scripts/hardening/framework-health.js` | Health check completo |
| test runner | `.claude/core/test/runner.js --suite=cascade` | Suite tests Cascade |

---

## Quick Reference -- Human Checklist

Ejecutable sin leer el resto del documento.

```
PASO 1: Identificar trigger -> consultar Trigger Matrix -> marcar tiers
PASO 2: [T2] node agent-indexer.js && node skills-indexer.js
         -> verificar metadata.total en ambos indexes
PASO 3: [T1] Editar cascade-config.js + cascade-keywords.json + cascade-bridge.js
         -> node --check cascade-config.js (exit 0)
         -> JSON.parse(cascade-keywords.json) (sin error)
         -> node -e "require('./cascade-bridge.js').getAllModulePaths()"
PASO 4: [T3] Editar sub-CLAUDEs (cualquier orden, TODOS antes del SOT)
         -> wc -l todos los sub-CLAUDEs: todos <= 150
PASO 5: [T3] Editar .claude/CLAUDE.md (ULTIMO)
         -> wc -l .claude/CLAUDE.md: <= 200
PASO 6: [T4] Editar context_tree.json (nodos nuevos/modificados/eliminados)
         -> JSON.parse para verificar validez
         -> node toon-sync.js
         -> ls -la context_tree.toon: mtime fresco
PASO 7: [T5] Actualizar 00-resumen-ejecutivo.md + Framework/CLAUDE.md
         -> counts consistentes entre si y con indexes
PASO 8: rm -f .claude/Framework/cache/cascade-cache.json
PASO 9: node .claude/core/context/cascade-validate.js -> PASS
PASO 10: node .claude/core/scripts/hardening/framework-health.js --check all -> PASS
PASO 11: node .claude/core/test/runner.js --suite=cascade -> 0 FAIL
PASO 12: /mais-git-sync commit "chore(context): sync framework context system [trigger]"
```

> **Regla de oro**: STEP-007 (.claude/CLAUDE.md SOT) siempre al final de T3.
> Los pasos 8-12 son SIEMPRE obligatorios, independientemente de los tiers ejecutados.

---

*Framework Context Sync Playbook v1.0.0 | MAIS+ v10.3.2 | Verified: 2026-03-09*
