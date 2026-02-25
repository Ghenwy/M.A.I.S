# MAIS+ Framework v10.1.0 — Bug Report & Fix Guide
# planfixremoto.md

**Fecha**: 2026-02-25
**Version framework**: v10.1.0
**Sesion de prueba**: 2026-02-25 (prueba completa 11 comandos)
**Redactado por**: M.A.R.V.I.S
**Total issues**: 7 (1 corregido + 6 abiertos)

---

## Resumen Ejecutivo

| ID | Severidad | Estado | Descripcion breve | Horizon |
|----|-----------|--------|-------------------|---------|
| TOON-NODE | INFO | CERRADO | Node.js v14 incompatible con sistema TOON | — |
| B-001 | MEDIUM | ABIERTO | `phases` undefined en complexity-analyzer.js | SOON |
| B-002 | HIGH | ABIERTO | ESM/CJS conflict sistemico — ROOT CAUSE | NOW |
| B-003 | HIGH | ABIERTO | SessionStart hooks fallan (depende B-002) | NOW |
| B-004 | HIGH | ABIERTO | UserPromptSubmit hook falla (depende B-002) | NOW |
| B-005 | LOW | ABIERTO | agentMemory.json estructura duplicada en root | LATER |
| B-006 | HIGH | ABIERTO | PreCompact hooks fallan (depende B-002) | NOW |

**Prioridad de resolucion**:
B-002 primero (1 archivo, 1 linea JSON) — desbloquea B-003, B-004 y B-006 automaticamente.
Luego B-001 (1 linea de codigo). Por ultimo B-005 (bajo impacto).

**Impacto acumulado con B-002 sin resolver**:
- Hooks de sesion desactivados (B-003): sin inyeccion de contexto Cascade, sin TOON sync
- Enhancement de prompts desactivado (B-004): MAIS-PROMPTS v1.1 inoperativo
- Sistema de aprendizaje desactivado (B-006): sin extraccion de patrones ni memory sync
- TUI inaccesible directamente
- Preflight bloqueado en plan_mode
- 111+ scripts del framework inutilizables bajo cualquier proyecto con type:module

---

## TOON-NODE | Bug Corregido — Node.js v14 / TOON Incompatibility

**Estado**: CERRADO / VERIFIED
**Detectado**: Sesion anterior a 2026-02-25
**Corregido**: 2026-02-25 (evidencia en TOON-SETUP-REPORT.md)

### Sintoma Original

Los scripts del sistema TOON (`toon-sync.js`, `toon-helper.js`, `toon-manager.js`) fallaban
al ejecutarse o producian resultados incorrectos en Node.js v14.21.3. La conversion batch
de archivos JSON a formato TOON no completaba correctamente.

### Causa Raiz

Node.js v14.21.3 no soportaba de forma estable las caracteristicas requeridas por el
sistema TOON + las operaciones de batch conversion del framework MAIS+. Las dependencias
transitivas del sistema requeian Node.js v16+ como minimo para ES module features y
operaciones de I/O de alta concurrencia.

### Fix Aplicado

Upgrade de Node.js v14.21.3 a Node.js v20.20.0 LTS.

```bash
# Verificacion del fix (ejecutado durante sesion 2026-02-25):
node --version
# Output: v20.20.0

node .claude/core/scripts/toon/toon-sync.js
# Exit: 0
```

### Resultado Post-Fix (TOON-SETUP-REPORT.md)

```
Setup Date:          2026-02-25
Node.js Version:     v20.20.0 LTS (upgraded from v14.21.3)
Files Processed:     128
Files Converted:     3
Tokens Saved:        9,183 (25% reduction)
TOON Files Active:   192
JSON Files:          182
Total Savings:       ~32% (~195,000 tokens)
Errors:              0
Status:              OPERATIONAL 100%
```

**Top conversiones por ahorro**:
- `cascade-cache.toon`: 100% savings
- `frameworkMemoryLD.toon`: 90% savings
- `snippets-definitions.toon`: 55% savings

**Nota**: El sistema hibrido decidido en mais_council (2026-02-25) mantiene:
- `agentMemory.json`: formato JSON (TOON seria 45.5% MAS GRANDE con pocas entradas)
- `frameworkMemory.toon` + `maisMemory.toon`: formato TOON (15-27% ahorro verificado)

---

## B-001 | MEDIUM | complexity-analyzer.js — Variable `phases` no inicializada

**Archivo**: `.claude/core/scripts/planning/complexity-analyzer.js`
**Funcion**: `determinePlanStructure()`
**Detectado por**: `/mais_plan_creator` y `/mais_plan_creator_atdd` (confirmado x2)
**Horizon**: SOON

### Sintoma

```
Cannot set properties of undefined (setting 'SKELETON')
```

El script falla en runtime para cualquier nivel de complejidad `medium`, `high` o `maximum`.
Nivel `low` puede ejecutar correctamente (el case 'low' no asigna propiedades en el mismo
patron que los otros niveles).

### Causa Raiz

En la funcion `determinePlanStructure()`, la variable `phases` se usa como objeto antes
de ser declarada/inicializada. El bloque `switch/case` asigna propiedades como
`phases.SKELETON = ...` pero `phases` es `undefined` en ese punto.

```javascript
// CODIGO ACTUAL (bug):
switch (level) {
  case 'low':
    // ...
  case 'medium':
    phases.SKELETON = { ... };  // <-- TypeError: cannot set properties of undefined
    phases.FOUNDATION = { ... };
    break;
  // ...
}
```

### Fix

Anadir `let phases = {};` inmediatamente antes del bloque `switch`:

```javascript
// CODIGO CORREGIDO:
let phases = {};   // <- ANADIR ESTA LINEA
switch (level) {
  case 'low':
    // ...
  case 'medium':
    phases.SKELETON = { ... };  // OK: phases es un objeto vacio
    phases.FOUNDATION = { ... };
    break;
  case 'high':
    // ...
  case 'maximum':
    // ...
}
return phases;
```

### Impacto Actual

Los agentes `/mais_plan_creator` y `/mais_plan_creator_atdd` calculan el complexity score
manualmente cuando el script falla (scores calculados: 46 y 44 en la sesion de prueba).
No bloquea la generacion del plan pero introduce riesgo de inconsistencia si el agente
asume valores incorrectos para la estructura de fases.

### Verificacion Post-Fix

```bash
# Debe ejecutar sin error y retornar estructura de fases correcta
node .claude/core/scripts/planning/complexity-analyzer.js

# O ejecutar un plan con complejidad medium/high:
# /mais_plan_creator con request de complejidad moderada
# Criterio: no mas "Cannot set properties of undefined"
```

---

## B-002 | HIGH | ESM/CJS Conflict Sistemico — ROOT CAUSE

**Archivo afectado**: `package.json` (raiz del proyecto)
**Detectado por**: `/tui`, `/mais_plan_mode`, `/mais_dev_team`, `/mais_analyst_debug`
**Horizon**: NOW
**Impacto en cadena**: desbloquea B-003, B-004, B-006 al resolverse

### Sintoma

```
ReferenceError: require is not defined in ES module scope
This file is being treated as an ES module because
'/home/eco-user/projects/Mais test/package.json' contains "type": "module".
```

### Causa Raiz

Durante la ejecucion de `/mais_executor` (prueba del dia 2026-02-25), el agente modifico
el `package.json` raiz del proyecto para agregar `"type": "module"`. Esta modificacion
era necesaria para el modulo ESM que implemento (`api-health-native` con `src/server.js`,
`src/uptime.js`, etc.).

El problema es que Node.js resuelve el tipo de modulo de un archivo buscando el
`package.json` mas cercano en el arbol de directorios. Al existir `"type": "module"`
en el root, TODOS los archivos `.js` del proyecto — incluyendo los 111+ scripts CJS
del framework bajo `.claude/core/scripts/` — son tratados como ESM.

Los scripts CJS usan `require()`, que no existe en contexto ESM, por lo que fallan
inmediatamente al arrancar.

### Estado actual del package.json raiz

```json
{
  "name": "api-health-native",
  "version": "1.0.0",
  "description": "Native Node.js HTTP health check API - zero runtime dependencies",
  "type": "module",
  "scripts": {
    "start": "node src/server.js",
    "test": "node --test src/server.test.js",
    "lint": "node --check src/server.js src/config.js"
  },
  "engines": { "node": ">=18.20" },
  "dependencies": {
    "@toon-format/toon": "^2.1.0",
    "glob": "^13.0.6"
  }
}
```

### Scripts afectados (confirmados)

**Confirmados como rotos** (111 archivos en `.claude/core/scripts/`):

Scripts criticos para el framework:
- `.claude/core/scripts/executor/tui-dashboard.js`
- `.claude/core/scripts/executor/launch-tui.js`
- `.claude/core/scripts/shared/preflight-protocol.js`
- `.claude/core/scripts/shared/file-utils.js`
- `.claude/core/scripts/shared/sequence-manager.js`
- `.claude/core/scripts/shared/batch-runner.js`
- `.claude/core/scripts/shared/toon-helper.js`
- `.claude/core/scripts/plan-mode/hash-validator.js`
- `.claude/core/scripts/operativa/memory-bank-writer.js`
- `.claude/core/scripts/operativa/mais-learn-auto.js`
- `.claude/core/context/cascade-hook.js`
- `.claude/core/scripts/toon/toon-sync.js`
- `.claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js`
- `.claude/core/scripts/learning/memory-sync.js`
- `.claude/core/scripts/learning/pattern-extractor.js`
- `.claude/core/scripts/hardening/framework-health.js`
- `.claude/core/scripts/hardening/release-gate.js`
- `.claude/core/scripts/github/github-actions.js`
- ...y 93 scripts adicionales

### Fix — Opcion A (RECOMENDADA, minimo impacto)

Crear un `package.json` propio para los scripts del framework:

```bash
# Archivo a crear:
# .claude/core/scripts/package.json
```

```json
{ "type": "commonjs" }
```

**Mecanismo**: Node.js aplica el `package.json` mas cercano al archivo siendo ejecutado.
Al existir `.claude/core/scripts/package.json` con `"type": "commonjs"`, todos los scripts
bajo ese directorio seran tratados como CJS, ignorando el `"type": "module"` del root.

**Ventajas**:
- 1 archivo, 1 linea JSON
- No modifica ningun script existente
- No rompe el proyecto ESM `api-health-native` (src/ sigue siendo ESM)
- Reversible en segundos

**Desventajas**:
- Requiere que el framework siempre viva bajo `.claude/core/scripts/` (ya es el caso)

### Fix — Opcion B (alternativa, invasiva)

Renombrar todos los scripts CJS de `.js` a `.cjs`:

```bash
# Ejemplo para un script:
mv .claude/core/scripts/shared/file-utils.js \
   .claude/core/scripts/shared/file-utils.cjs

# Luego actualizar TODOS los require() que lo referencian:
# const { readJson } = require('../shared/file-utils');
# -> const { readJson } = require('../shared/file-utils.cjs');
```

**Ventajas**: elimina ambiguedad permanentemente, sin depender de package.json
**Desventajas**: 111 archivos + actualizar todas las referencias = riesgo de regresion

### Workaround Actual (Limitado)

```bash
# Funciona SOLO para scripts sin argumentos:
node --input-type=commonjs < .claude/core/scripts/shared/preflight-protocol.js

# NO usable en produccion: no acepta argumentos, no funciona con --flag
```

### Verificacion Post-Fix (Opcion A)

```bash
# Crear el archivo:
echo '{ "type": "commonjs" }' > .claude/core/scripts/package.json

# Verificar que los scripts criticos funcionan:
node .claude/core/scripts/shared/preflight-protocol.js --command mais_plan_mode --output json
node .claude/core/scripts/toon/toon-sync.js
node .claude/core/context/cascade-hook.js session_start
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/tui-dashboard.js --inline

# Criterio: todos deben ejecutar sin "require is not defined"
```

---

## B-003 | HIGH | SessionStart Hook Error — cascade-hook.js + toon-sync.js

**Hook**: `SessionStart` (matcher: `startup|resume|clear`)
**Horizon**: NOW
**Dependencia**: B-002

### Configuracion del Hook (settings.local.json)

```json
"SessionStart": [
  {
    "matcher": "startup|resume|clear",
    "hooks": [
      {
        "type": "command",
        "command": "node .claude/core/context/cascade-hook.js session_start"
      },
      {
        "type": "command",
        "command": "node .claude/core/scripts/toon/toon-sync.js"
      }
    ]
  }
]
```

### Sintoma

```
SessionStart:resume hook error (x2 — uno por cada comando del hook)
```

Ambos scripts fallan con `require is not defined` al arrancar la sesion de Claude.

### Causa Raiz

B-002. `cascade-hook.js` y `toon-sync.js` son scripts CJS que usan `require()`.
Con `"type": "module"` en el `package.json` raiz, Node.js los trata como ESM.

### Impacto

La sesion arranca sin:
- Inyeccion de contexto Cascade (memoria e historial del framework no disponibles al inicio)
- Sincronizacion TOON (archivos .toon no se actualizan al iniciar)

El comportamiento es silencioso — no bloquea la sesion pero omite optimizaciones criticas
que el framework necesita para operar correctamente.

### Fix

Resolver B-002 (Opcion A o B). Ambos scripts funcionaran sin modificacion adicional.

```bash
# Post-fix: probar manualmente
node .claude/core/context/cascade-hook.js session_start
# Criterio: exit 0, sin "require is not defined"

node .claude/core/scripts/toon/toon-sync.js
# Criterio: exit 0, output de sincronizacion correcto
```

---

## B-004 | HIGH | UserPromptSubmit Hook Error — prompt-enhancer-hook.js

**Hook**: `UserPromptSubmit` (matcher: `""` — todos los prompts)
**Horizon**: NOW
**Dependencia**: B-002

### Configuracion del Hook (settings.local.json)

```json
"UserPromptSubmit": [
  {
    "matcher": "",
    "hooks": [
      {
        "type": "command",
        "command": "node .claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js"
      }
    ]
  }
]
```

### Sintoma

```
UserPromptSubmit hook error
```

El script falla en cada prompt enviado por el usuario.

### Causa Raiz

B-002. `prompt-enhancer-hook.js` es un script CJS que usa `require()`.
Con `"type": "module"` en el `package.json` raiz, falla en cada invocacion.

### Impacto

El sistema MAIS-PROMPTS v1.1 (two-filter intent detection, context injection, enhancement)
esta desactivado de facto. Todos los prompts llegan al modelo sin enhancement, lo que:
- Reduce la precision del routing de intenciones
- Elimina el two-filter de deteccion de contexto
- Desactiva la inyeccion automatica de contexto de sesion en cada prompt

### Fix

Resolver B-002. El hook volvera a funcionar sin modificacion adicional.

```bash
# Post-fix: probar manualmente
echo "test prompt" | node .claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js
# Criterio: exit 0, output de enhancement correcto
```

---

## B-005 | LOW | agentMemory.json — Estructura Duplicada Fuera de memory_bank

**Archivo**: `.claude/Memory/agentMemory.json`
**Script responsable**: `.claude/core/scripts/operativa/memory-bank-writer.js`
**Horizon**: LATER

### Sintoma

Las entradas mas recientes aparecen duplicadas:
- Una dentro de `memory_bank.entries[]` (correcto)
- Otra vez como propiedades sueltas en el objeto raiz (`id`, `timestamp`, `agent`, etc.)

Estructura actual incorrecta:

```json
{
  "id": "MB-000009",
  "timestamp": "2026-02-25T...",
  "agent": "mais_fixer",
  "scope": "...",
  "memory_bank": {
    "version": "1.0",
    "entries": [
      { "id": "MB-000001", ... },
      { "id": "MB-000009", ... }
    ]
  }
}
```

Estructura correcta esperada:

```json
{
  "memory_bank": {
    "version": "1.0",
    "entries": [
      { "id": "MB-000001", ... },
      { "id": "MB-000009", ... }
    ]
  }
}
```

### Causa Raiz

`memory-bank-writer.js` escribe la entrada correctamente dentro de `memory_bank.entries[]`
pero tambien ejecuta un `Object.assign(root, lastEntry)` (o equivalente) que copia los
campos de la ultima entrada al objeto raiz del JSON.

### Fix — memory-bank-writer.js

Localizar y eliminar la asignacion de propiedades de entrada al objeto raiz.

```javascript
// BUSCAR y ELIMINAR lineas similares a:
Object.assign(root, entry);
// o
root.id = entry.id;
root.timestamp = entry.timestamp;
root.agent = entry.agent;

// MANTENER solamente:
root.memory_bank.entries.push(entry);
```

### Fix — agentMemory.json (limpieza manual)

Eliminar las propiedades sueltas del objeto raiz que no sean `memory_bank`:

```json
{
  "memory_bank": {
    "version": "1.0",
    "entries": [ ... ]
  }
}
```

### Impacto

Bajo. Los lectores que iteren `memory_bank.entries[]` no se ven afectados.
Parsers que accedan al root pueden leer datos obsoletos o incorrectos (la entrada
duplicada en root siempre sera la ultima escrita, no refleja el estado completo).

### Verificacion Post-Fix

```bash
# Escribir una entrada de prueba
node .claude/core/scripts/operativa/memory-bank-writer.js \
  "test_agent" "test/scope" "test:metric" "." "Verificacion B-005"

# Verificar estructura
node -e "
  const d = JSON.parse(require('fs').readFileSync('.claude/Memory/agentMemory.json','utf8'));
  const keys = Object.keys(d);
  console.log('Root keys:', keys);
  console.log('OK:', keys.length === 1 && keys[0] === 'memory_bank');
"
# Criterio: Root keys: [ 'memory_bank' ] / OK: true
```

---

## B-006 | HIGH | PreCompact Hook Error — mais-learn-auto.js + pattern-extractor.js + memory-sync.js

**Hook**: `PreCompact` (matcher: `""` — todos los compacts)
**Horizon**: NOW
**Dependencia**: B-002
**Detectado**: Durante `/compact` en sesion 2026-02-25

### Configuracion del Hook (settings.local.json)

```json
"PreCompact": [
  {
    "matcher": "",
    "hooks": [
      {
        "type": "command",
        "comment": "mais-learn: Auto-extract learnings and save to memory (confidence >= 0.8)",
        "command": "node .claude/core/scripts/operativa/mais-learn-auto.js"
      },
      {
        "type": "command",
        "comment": "RESEARCH-06: Extract patterns before context compaction",
        "command": "node .claude/core/scripts/learning/pattern-extractor.js --from-session"
      },
      {
        "type": "command",
        "comment": "RESEARCH-06: Update executor_memory with session patterns",
        "command": "node .claude/core/scripts/learning/memory-sync.js --auto"
      }
    ]
  }
]
```

### Errores Observados

```
PreCompact [node .claude/core/scripts/learning/memory-sync.js --auto] failed:
ReferenceError: require is not defined in ES module scope
This file is being treated as an ES module because
'/home/eco-user/projects/Mais test/package.json' contains "type": "module".
    at file:///...memory-sync.js:16:12

PreCompact [node .claude/core/scripts/learning/pattern-extractor.js --from-session] failed:
ReferenceError: require is not defined in ES module scope
    at file:///...pattern-extractor.js:16:12

PreCompact [node .claude/core/scripts/operativa/mais-learn-auto.js] failed:
ReferenceError: require is not defined in ES module scope
    at file:///...mais-learn-auto.js:14:12
```

### Descripcion de los Scripts Afectados

**mais-learn-auto.js** (`.claude/core/scripts/operativa/`):
- Proposito: Extraer learnings de alta confianza (>= 0.8) de la sesion actual
- Escribe automaticamente al sistema de memoria los hallazgos mas relevantes
- Se ejecuta en modo silencioso (`--auto`)

**pattern-extractor.js** (`.claude/core/scripts/learning/`):
- Proposito: Extraer patrones de error de la sesion antes de la compactacion
- Genera pattern IDs via MD5 hash (`FP-{TYPE}-{HASH}`)
- Alimenta el sistema de aprendizaje continuo del framework

**memory-sync.js** (`.claude/core/scripts/learning/`):
- Proposito: Sincronizar los patrones de la sesion con `maisMemory.json`
- Mapea entradas de `executor_memory.json` a patrones comportamentales
- Mantiene coherencia entre memoria de ejecucion y memoria de patrones

### Causa Raiz

B-002. Los 3 scripts usan `require()` en la linea 14-16:

```javascript
// memory-sync.js:16
const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');

// pattern-extractor.js:16
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readJson } = require('../shared/file-utils');

// mais-learn-auto.js:14
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { readJson } = require('../shared/file-utils');
```

### Impacto

El sistema de aprendizaje automatico del framework esta completamente desactivado:
- No se extraen learnings de alta confianza antes de cada compactacion
- No se registran patrones de error para aprendizaje continuo
- La memoria de ejecutor (`executor_memory.json`) no se sincroniza con `maisMemory.json`
- Cada sesion se inicia desde cero sin beneficio del aprendizaje de sesiones anteriores

Este es el bug de mayor impacto a largo plazo, aunque no bloquea operaciones inmediatas.

### Fix

Resolver B-002. Los 3 scripts funcionaran sin modificacion adicional.

```bash
# Post-fix: probar manualmente
node .claude/core/scripts/operativa/mais-learn-auto.js
# Criterio: exit 0, output de extraccion correcto

node .claude/core/scripts/learning/pattern-extractor.js --from-session
# Criterio: exit 0, output de patrones correcto

node .claude/core/scripts/learning/memory-sync.js --auto
# Criterio: exit 0, sync completado
```

---

## Plan de Ejecucion por Dependencias

### Grafo de dependencias

```
B-002 (ROOT)
├── -> resuelve B-003 automaticamente
├── -> resuelve B-004 automaticamente
└── -> resuelve B-006 automaticamente

B-001 (independiente)
B-005 (independiente)
```

### FASE 1 — Fix Sistemico (B-002) — Prioridad: CRITICA

**Accion**: Crear `.claude/core/scripts/package.json`

```bash
echo '{ "type": "commonjs" }' > \
  "/home/eco-user/projects/Mais test/.claude/core/scripts/package.json"
```

**Mecanismo**: Node.js aplica el package.json mas cercano al archivo. Este archivo
overrule el `"type": "module"` del root para todos los scripts del framework.

**Scripts que se recuperan automaticamente tras FASE 1**:

| Bug | Script(s) | Hook |
|-----|-----------|------|
| B-003 | cascade-hook.js, toon-sync.js | SessionStart |
| B-004 | prompt-enhancer-hook.js | UserPromptSubmit |
| B-006 | mais-learn-auto.js, pattern-extractor.js, memory-sync.js | PreCompact |
| — | tui-dashboard.js, launch-tui.js | — (TUI) |
| — | preflight-protocol.js | — (plan_mode) |
| — | hash-validator.js | — (plan_mode) |
| — | memory-bank-writer.js | — (memory) |

**Verificacion de FASE 1** (ejecutar todos, criterio: exit 0):

```bash
# Hook SessionStart
node .claude/core/context/cascade-hook.js session_start
node .claude/core/scripts/toon/toon-sync.js

# Hook UserPromptSubmit
echo "" | node .claude/core/scripts/prompt-enhancer/prompt-enhancer-hook.js

# Hook PreCompact
node .claude/core/scripts/operativa/mais-learn-auto.js
node .claude/core/scripts/learning/pattern-extractor.js --from-session
node .claude/core/scripts/learning/memory-sync.js --auto

# TUI
MAIS_TUI_INLINE=1 node .claude/core/scripts/executor/tui-dashboard.js --inline

# Preflight
node .claude/core/scripts/shared/preflight-protocol.js \
  --command mais_plan_mode --output json

# Memory
node .claude/core/scripts/operativa/memory-bank-writer.js \
  "test" "test/scope" "test:1" "." "smoke test post B-002 fix"
```

---

### FASE 2 — Fix B-001 — Prioridad: MEDIA

**Accion**: Editar `.claude/core/scripts/planning/complexity-analyzer.js`

Localizar la funcion `determinePlanStructure()` y anadir `let phases = {};`
antes del bloque `switch (level)`.

```javascript
// ANTES (bug):
function determinePlanStructure(level) {
  // ...
  switch (level) {
    case 'medium':
      phases.SKELETON = { ... }; // TypeError aqui

// DESPUES (fix):
function determinePlanStructure(level) {
  // ...
  let phases = {};  // <- ANADIR
  switch (level) {
    case 'medium':
      phases.SKELETON = { ... }; // OK
```

**Verificacion de FASE 2**:

```bash
node .claude/core/scripts/planning/complexity-analyzer.js
# Criterio: sin "Cannot set properties of undefined"

# O ejecutar /mais_plan_creator con request de complejidad media:
# Criterio: complexity score calculado por script, no manualmente por agente
```

---

### FASE 3 — Fix B-005 — Prioridad: BAJA

**Accion 3A**: Editar `.claude/core/scripts/operativa/memory-bank-writer.js`

Localizar y eliminar el `Object.assign(root, entry)` o asignaciones equivalentes
de campos de entrada al objeto raiz del JSON.

```javascript
// ELIMINAR cualquier patron similar a:
Object.assign(root, newEntry);
// o
root.id = newEntry.id;
root.timestamp = newEntry.timestamp;
// etc.

// MANTENER solamente la escritura dentro de memory_bank:
root.memory_bank.entries.push(newEntry);
await writeJson(filePath, root);
```

**Accion 3B**: Limpiar `.claude/Memory/agentMemory.json`

Editar el archivo para eliminar las propiedades sueltas del objeto raiz, dejando
solo la clave `memory_bank`:

```json
{
  "memory_bank": {
    "version": "1.0",
    "entries": [ ... ]
  }
}
```

**Verificacion de FASE 3**:

```bash
node .claude/core/scripts/operativa/memory-bank-writer.js \
  "test_b005" "test/b005" "verify:clean" "." "B-005 fix verification"

node -e "
  const d = JSON.parse(
    require('fs').readFileSync(
      '.claude/Memory/agentMemory.json', 'utf8'
    )
  );
  const keys = Object.keys(d);
  console.log('Root keys:', keys);
  console.log('PASS:', keys.length === 1 && keys[0] === 'memory_bank');
"
# Criterio: PASS: true
```

---

## Verificacion Post-Fix Completa

Secuencia de smoke tests que confirma el estado correcto del framework tras aplicar
todas las fases:

```bash
#!/bin/bash
# smoke-test-postfix.sh
# Ejecutar desde el root del proyecto

echo "=== FASE 1: ESM/CJS Fix ==="
node .claude/core/scripts/context/cascade-hook.js session_start \
  && echo "B-003-a: OK" || echo "B-003-a: FAIL"

node .claude/core/scripts/toon/toon-sync.js \
  && echo "B-003-b: OK" || echo "B-003-b: FAIL"

node .claude/core/scripts/operativa/mais-learn-auto.js \
  && echo "B-006-a: OK" || echo "B-006-a: FAIL"

node .claude/core/scripts/learning/pattern-extractor.js --from-session \
  && echo "B-006-b: OK" || echo "B-006-b: FAIL"

node .claude/core/scripts/learning/memory-sync.js --auto \
  && echo "B-006-c: OK" || echo "B-006-c: FAIL"

node .claude/core/scripts/shared/preflight-protocol.js \
  --command mais_plan_mode --output json \
  && echo "PREFLIGHT: OK" || echo "PREFLIGHT: FAIL"

echo ""
echo "=== FASE 2: complexity-analyzer ==="
node .claude/core/scripts/planning/complexity-analyzer.js \
  && echo "B-001: OK" || echo "B-001: FAIL"

echo ""
echo "=== FASE 3: memory structure ==="
node -e "
  const d = JSON.parse(
    require('fs').readFileSync('.claude/Memory/agentMemory.json','utf8')
  );
  const ok = Object.keys(d).length === 1 && 'memory_bank' in d;
  console.log('B-005:', ok ? 'OK' : 'FAIL');
"
```

**Criterio de exito**: todos los tests imprimen OK.

---

## Referencia de Archivos

| Archivo | Tipo | Accion |
|---------|------|--------|
| `package.json` (root) | Proyecto | READ-ONLY — contiene "type":"module" necesario para api-health-native |
| `.claude/core/scripts/package.json` | Framework | CREATE — fix B-002 |
| `.claude/core/scripts/planning/complexity-analyzer.js` | Framework | EDIT — fix B-001 |
| `.claude/core/scripts/operativa/memory-bank-writer.js` | Framework | EDIT — fix B-005 |
| `.claude/Memory/agentMemory.json` | Memory | EDIT — limpieza B-005 |
| `TOON-SETUP-REPORT.md` | Referencia | READ-ONLY — evidencia del fix TOON-NODE |
| `ISSUES.md` | Referencia | READ-ONLY — issues B-001 a B-005 |

---

## Historial de Cambios de Esta Sesion

| Accion | Archivo | Agente | Estado |
|--------|---------|--------|--------|
| Node.js v14 -> v20 upgrade | Sistema | Manual | CERRADO |
| Brandbook AI Rule anadida | `.claude/core/brandBook/MAIS-brandbook.md` | M.A.R.V.I.S | CERRADO |
| api-health-native implementado | `src/server.js`, `src/config.js` | mais_executor | CERRADO |
| formatUptime implementado + tests | `src/uptime.js`, `src/uptime.test.js` | mais_dev_team | CERRADO |
| formatBytes implementado + tests | `src/uptime.js`, `src/uptime.test.js` | mais_master_orchestrator | CERRADO |
| Council JSON vs TOON | `.claude/Framework/commands/mais_council/` | mais_council | CERRADO |
| ISSUES.md creado | `ISSUES.md` | M.A.R.V.I.S | CERRADO |
| package.json type:module introducido | `package.json` | mais_executor | BUG B-002 |

---

*MAIS+ Framework v10.1.0 — planfixremoto.md generado por M.A.R.V.I.S — 2026-02-25*
