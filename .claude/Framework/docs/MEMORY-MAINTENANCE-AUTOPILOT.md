# MEMORY MAINTENANCE - AUTOPILOT SYSTEM
**MAIS+ Framework v10.3.2** | **Estado**: 100% AUTOMÁTICO

---

## RESUMEN EJECUTIVO

El sistema de mantenimiento de memoria es **100% autónomo**. No requiere intervención humana.

```
┌─────────────────────────────────────────────────────────────────┐
│                    AUTOPILOT ENABLED ✓                           │
│                                                                 │
│  - FIFO automático (count-based + time-based)                   │
│  - Limpieza automática de basura                                │
│  - Compactación automática                                      │
│  - Health checks automáticos                                    │
│  - Logging automático                                           │
└─────────────────────────────────────────────────────────────────┘
```

---

## ARQUITECTURA DEL SISTEMA

### Capa 1: FIFO Automático (Siempre Activo)

**Ubicación**: `memory-bank-writer.js`, `auto-memory-save.js`

**Triggers**:
```
1. Count-based:  entries >= 50
2. Time-based:   entradas > 30 días Y >= 50% ratio
```

**Acción**: Compacta 75% más antiguo → frameworkMemoryLD.json

**Ejecución**: Cada vez que se escribe en memoria

---

### Capa 2: Hooks Automáticos (Siempre Activo)

**Ubicación**: `settings.local.json` → hooks

**Trigger 1**: SubagentStop
```json
{
  "hooks": {
    "SubagentStop": [
      {
        "type": "command",
        "comment": "MEMORY-MAINTENANCE: Auto-fix garbage after each subagent",
        "command": "node .claude/core/scripts/operativa/memory-maintenance-hook.js subagent-stop"
      }
    ]
  }
}
```

**Ejecución**: Cada vez que termina un subagente

**Acción**:
- Detecta entradas basura (patrones: cortas, filler, conversación)
- Elimina automáticamente
- Guarda en log

---

**Trigger 2**: SessionEnd
```json
{
  "hooks": {
    "SessionEnd": [
      {
        "type": "command",
        "comment": "MEMORY-MAINTENANCE: Auto-fix at session end",
        "command": "node .claude/core/scripts/operativa/memory-maintenance-hook.js session-end"
      }
    ]
  }
}
```

**Ejecución**: Al final de cada sesión (clear, logout)

**Acción**: Igual que SubagentStop + reporte final

---

### Capa 3: Scripts Manuales (Opcional)

**Ubicación**: `.claude/core/scripts/operativa/`

**Para debug/manual**:
1. `memory-maintenance.js` - Health check completo
2. `compact-framework-memory.js` - Compactación manual forzada

---

## FLUJO COMPLETO DE AUTOMATIZACIÓN

```
┌──────────────────┐
│  Session Start   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  User works      │
│  - Agents run    │
│  - Write memory  │
└────────┬─────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────┐
│              EVERY MEMORY WRITE                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │ 1. Add entry to memory                           │  │
│  │ 2. Check FIFO (count-based OR time-based)        │  │
│  │ 3. If trigger: compact to LD                     │  │
│  └──────────────────────────────────────────────────┘  │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│         EVERY SUBAGENT STOP                             │
│  ┌──────────────────────────────────────────────────┐  │
│  │ 1. Save agent execution to agentMemory           │  │
│  │ 2. Run maintenance hook (silent)                 │  │
│  │ 3. Detect garbage entries                        │  │
│  │ 4. Remove garbage automatically                  │  │
│  │ 5. Log actions                                   │  │
│  └──────────────────────────────────────────────────┘  │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│            SESSION END                                   │
│  ┌──────────────────────────────────────────────────┐  │
│  │ 1. Run maintenance hook                          │  │
│  │ 2. Compact memory deltas                         │  │
│  │ 3. Rebuild TF-IDF index                          │  │
│  │ 4. Generate metrics dashboard                    │  │
│  │ 5. Check alerts                                  │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## PATRONES DE BASURA DETECTADOS

### Patrón 1: Entradas demasiado cortas
```javascript
if (details.length < 20) {
    garbage.push({ id: e.id, reason: 'Too short' });
}
```

### Patrón 2: Filler patterns
```javascript
if (details.includes('___') && details.length < 50) {
    garbage.push({ id: e.id, reason: 'Filler pattern' });
}
```

### Patrón 3: Conversación fillers
```javascript
if (/^(Señor|Perfecto|Gracias|Muy bien)/.test(details)) {
    garbage.push({ id: e.id, reason: 'Conversation filler' });
}
```

---

## CONFIGURACIÓN FIFO

### frameworkMemory / agentMemory (ST)

```javascript
{
    maxEntries: 50,          // Trigger threshold
    compactRatio: 0.75,      // Compact 75% of oldest
    maxAgeDays: 30           // Time-based trigger
}
```

**Comportamiento**:
- Si `entries >= 50` → Compacta 37 más antiguas
- Si `entradas > 30 días Y >= 50% ratio` → Compacta viejas
- Deja 13 más recientes en ST

---

## LOGGING

**Ubicación**: `.claude/Framework/temp/logs/memory-maintenance.log`

**Formato**:
```
[2026-02-20T16:34:51.946Z] Memory maintenance triggered: subagent-stop
[2026-02-20T16:34:51.952Z] AUTO-FIX: Removed 6 garbage entries from agentMemory
[2026-02-20T16:34:51.953Z] AUTO-FIX COMPLETE: 1 actions taken
```

**Para ver log**:
```bash
tail .claude/Framework/temp/logs/memory-maintenance.log
```

---

## MÉTRICAS ACTUALES

### Framework Memory
```
Entradas: 13/50 (26% ocupación)
Edad: 1/30 días
Basura: 0
LT batches: 1
Estado: HEALTHY ✓
```

### Agent Memory
```
Entradas: 42/50 (84% ocupación)
Edad: 1/30 días
Basura: 0
LT batches: 0
Estado: OK (cerca de trigger)
```

---

## VERIFICACIÓN

### Ejecutar health check manual
```bash
node .claude/core/scripts/operativa/memory-maintenance.js
```

### Ver log reciente
```bash
tail .claude/Framework/temp/logs/memory-maintenance.log
```

### Ver FIFO config
```bash
grep -A 3 "maxEntries\|maxAgeDays" .claude/core/scripts/operativa/memory-bank-writer.js
```

### Ver hooks
```bash
grep -A 5 "memory-maintenance-hook" .claude/settings.local.json
```

---

## FILES MODIFICADOS/CREADOS

### Modificados
1. `.claude/settings.local.json`
   - Agregado hook `SubagentStop` → memory-maintenance-hook.js
   - Agregado hook `SessionEnd` → memory-maintenance-hook.js

2. `.claude/core/scripts/operativa/memory-maintenance.js`
   - Agregada función `removeGarbage()`
   - Modificada función `runMaintenance()` con auto-fix completo
   - Parámetro `silent` para ejecución sin output

### Creados
3. `.claude/core/scripts/operativa/memory-maintenance-hook.js`
   - Hook script para ejecución automática
   - Silent mode (no console output)
   - Logging a archivo
   - Auto-fix automático

---

## DIFERENCIAS: MANUAL vs AUTO

### Manual (DEBUG)
```bash
node .claude/core/scripts/operativa/memory-maintenance.js
```
- Output completo a consola
- Reporte detallado
- Para debug/verificación

### Auto (PRODUCTION)
```bash
node .claude/core/scripts/operativa/memory-maintenance-hook.js subagent-stop
```
- Silent (no output)
- Log a archivo
- Se ejecuta en hooks automáticamente

---

## ESTADO DEL SISTEMA

**Fecha**: 2026-02-20
**Versión**: v10.3.2
**Modo**: AUTOPILOT ✓

**Checks realizados**:
- [x] FIFO count-based implementado
- [x] FIFO time-based implementado
- [x] Hooks SubagentStop configurados
- [x] Hooks SessionEnd configurados
- [x] Auto-fix garbage implementado
- [x] Logging automático configurado
- [x] Test de ejecución: PASSED (6 garbage eliminados)

**Sistema**: 100% autónomo. No requiere intervención.

---

*Documento creado: 2026-02-20 | MAIS+ Framework v10.3.2*
