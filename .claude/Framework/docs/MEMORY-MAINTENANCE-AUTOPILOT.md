# MEMORY MAINTENANCE - AUTOPILOT SYSTEM
**MAIS+ Framework v10.3.2** | **Status**: 100% AUTOMATIC

---

## EXECUTIVE SUMMARY

The memory maintenance system is **100% autonomous**. No human intervention required.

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

## SYSTEM ARCHITECTURE

### Layer 1: Automatic FIFO (Always Active)

**Ubicación**: `memory-bank-writer.js`, `auto-memory-save.js`

**Triggers**:
```
1. Count-based:  entries >= 50
2. Time-based:   entradas > 30 días Y >= 50% ratio
```

**Action**: Compacts 75% oldest → frameworkMemoryLD.json

**Execution**: Every time memory is written

---

### Layer 2: Automatic Hooks (Always Active)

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

**Execution**: Every time a subagent finishes

**Action**:
- Detects garbage entries (patterns: short, filler, conversation)
- Removes automatically
- Saves to log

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

**Execution**: At the end of each session (clear, logout)

**Action**: Same as SubagentStop + final report

---

### Layer 3: Manual Scripts (Optional)

**Ubicación**: `.claude/core/scripts/operativa/`

**For debug/manual**:
1. `memory-maintenance.js` - Complete health check
2. `compact-framework-memory.js` - Forced manual compaction

---

## COMPLETE AUTOMATION FLOW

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

## DETECTED GARBAGE PATTERNS

### Pattern 1: Entries too short
```javascript
if (details.length < 20) {
    garbage.push({ id: e.id, reason: 'Too short' });
}
```

### Pattern 2: Filler patterns
```javascript
if (details.includes('___') && details.length < 50) {
    garbage.push({ id: e.id, reason: 'Filler pattern' });
}
```

### Pattern 3: Conversation fillers
```javascript
if (/^(Señor|Perfecto|Gracias|Muy bien)/.test(details)) {
    garbage.push({ id: e.id, reason: 'Conversation filler' });
}
```

---

## FIFO CONFIGURATION

### frameworkMemory / agentMemory (ST)

```javascript
{
    maxEntries: 50,          // Trigger threshold
    compactRatio: 0.75,      // Compact 75% of oldest
    maxAgeDays: 30           // Time-based trigger
}
```

**Behavior**:
- If `entries >= 50` → Compacts 37 oldest
- If `entries > 30 days AND >= 50% ratio` → Compacts old ones
- Leaves 13 most recent in ST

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

## CURRENT METRICS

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

## VERIFICATION

### Run manual health check
```bash
node .claude/core/scripts/operativa/memory-maintenance.js
```

### View recent log
```bash
tail .claude/Framework/temp/logs/memory-maintenance.log
```

### View FIFO config
```bash
grep -A 3 "maxEntries\|maxAgeDays" .claude/core/scripts/operativa/memory-bank-writer.js
```

### View hooks
```bash
grep -A 5 "memory-maintenance-hook" .claude/settings.local.json
```

---

## FILES MODIFIED/CREATED

### Modified
1. `.claude/settings.local.json`
   - Added hook `SubagentStop` → memory-maintenance-hook.js
   - Added hook `SessionEnd` → memory-maintenance-hook.js

2. `.claude/core/scripts/operativa/memory-maintenance.js`
   - Added function `removeGarbage()`
   - Modified function `runMaintenance()` with complete auto-fix
   - Parameter `silent` for execution without output

### Created
3. `.claude/core/scripts/operativa/memory-maintenance-hook.js`
   - Hook script para ejecución automática
   - Silent mode (no console output)
   - Logging a archivo
   - Auto-fix automático

---

## DIFFERENCES: MANUAL vs AUTO

### Manual (DEBUG)
```bash
node .claude/core/scripts/operativa/memory-maintenance.js
```
- Complete output to console
- Detailed report
- For debug/verification

### Auto (PRODUCTION)
```bash
node .claude/core/scripts/operativa/memory-maintenance-hook.js subagent-stop
```
- Silent (no output)
- Log to file
- Executes in hooks automatically

---

## SYSTEM STATUS

**Fecha**: 2026-02-20
**Versión**: v10.3.2
**Modo**: AUTOPILOT ✓

**Checks performed**:
- [x] FIFO count-based implementado
- [x] FIFO time-based implementado
- [x] Hooks SubagentStop configurados
- [x] Hooks SessionEnd configurados
- [x] Auto-fix garbage implementado
- [x] Logging automático configurado
- [x] Test de ejecución: PASSED (6 garbage eliminados)

**System**: 100% autonomous. No intervention required.

---

*Document created: 2026-02-20 | MAIS+ Framework v10.3.2*
