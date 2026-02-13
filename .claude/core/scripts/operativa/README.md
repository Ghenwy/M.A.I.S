# Operativa Scripts - MAIS+ Framework

Runtime operational scripts for the MAIS+ Framework memory system.

## Scripts

### memory-bank-writer.js

Writes entries to the three-tier memory system using templates.

**Status:**
- `agentMemory`: **OPERATIONAL** (with FIFO compaction)
- `frameworkMemory`: Prepared (not operational)
- `maisMemory`: Prepared (not operational)

**Usage:**
```bash
node .claude/core/scripts/operativa/memory-bank-writer.js <agent> <scope> <metrics> <refs> <notes>
```

**Parameters:**
| Param | Description | Example |
|-------|-------------|---------|
| agent | Agent identifier | `mais_ui_ux_visual` |
| scope | Context path | `ui/audit` |
| metrics | Key:value pairs | `status:ok,severity:info` |
| refs | Artifact paths | `report.yaml,evidence.json` |
| notes | Summary | `Audit completed` |

**Environment Variables:**
- `AGENT_NAME` - Override agent detection
- `MEMORY_BANK_LAST_N` - Duplicate check window (default: 200)
- `FRAMEWORK_ROOT` - Override framework root

**Hook Integration:**
Called automatically via `SubagentStop` hook in `settings.local.json`.

---

## FIFO Compaction System

When `agentMemory.json` reaches **200 entries**, automatic compaction triggers.

### Separation Rule
| File | Contains | NEVER Contains |
|------|----------|----------------|
| `agentMemory.json` | `MB-XXXXXX` only | `CMPCT-MB-XXXXXX` |
| `agentMemoryLD.json` | `CMPCT-MB-XXXXXX` only | `MB-XXXXXX` |

### Process
```
agentMemory.json (ST)              agentMemoryLD.json (LT)
     |                                      |
     +-- entries >= 200                     |
     |                                      |
     +-- Move 75% oldest ----------> CMPCT-MB-XXXXXX batch
     |    (150 MB-XXXXXX)            (with original_entries)
     |                                      |
     +-- Keep 25% newest                    |
     |    (50 MB-XXXXXX)                    |
     |                                      |
     v                                      v
   Clean ST                              LT Archive
```

### File Structure

**agentMemory.json (Short-Term)**
```json
{
    "memory_bank": {
        "entries": [
            { "id": "MB-000150", ... },
            { "id": "MB-000151", ... }
        ]
    }
}
```

**agentMemoryLD.json (Long-Term)**
```json
{
    "memory_bank": {
        "total_compactions": 3,
        "entries": [
            {
                "id": "CMPCT-MB-000001",
                "timestamp": "...",
                "notes": "Compacted 150 entries (date1 to date2) | agent1: X ops...",
                "original_entries": [
                    { "id": "MB-000001", ... },
                    { "id": "MB-000002", ... }
                ]
            }
        ]
    }
}
```

### Configuration
```javascript
// In memory-bank-writer.js
maxEntries: 200,      // Trigger threshold
compactRatio: 0.75    // Compact 75% of oldest
```

---

## Memory Types

### agentMemory (MB-XXXXXX)
Execution logs with metrics, refs, and notes.
- **Operational**: Yes
- **FIFO**: Yes (200 max)
- **ST file**: Only MB-XXXXXX

### frameworkMemory (K-XXXXXX)
Knowledge base entries with triggers and decision rules.
- **Operational**: No (prepared)

### maisMemory (P-XXXXXX / N-XXXXXX)
Behavioral patterns (positive/negative) for learning.
- **Operational**: No (prepared)

---

*MAIS+ Framework v9.9.1 - Memory Bank Writer v2.1.0*
