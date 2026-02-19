# Operativa Scripts - MAIS+ Framework

Runtime operational scripts for the MAIS+ Framework memory system.

## Scripts

### memory-bank-writer.js

Writes entries to the three-tier memory system using templates.

**Status:**
- `agentMemory`: **OPERATIONAL** (with FIFO compaction)
- `frameworkMemory`: **OPERATIONAL** (knowledge base)
- `maisMemory`: **OPERATIONAL** (behavior patterns)

**Usage:**
```bash
# Agent Memory (default)
node .claude/core/scripts/operativa/memory-bank-writer.js <agent> <scope> <metrics> <refs> <notes>

# Framework Memory (knowledge)
node .claude/core/scripts/operativa/memory-bank-writer.js --framework "" "<trigger>" "<decision_rule>" "<refs>" "<details>"

# MAIS Memory (behavior patterns)
node .claude/core/scripts/operativa/memory-bank-writer.js --mais --type positive|negative "" "<trigger>" "<pattern>" "<refs>" "<details>"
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
- `SubagentStop`: Auto-save agentMemory when agent stops
- `TaskCompleted`: Session analysis and categorization

---

### session-analyzer.js

Parses session JSONL files with BRUTAL heuristics to extract memory patterns.

**Usage:**
```bash
node .claude/core/scripts/operativa/session-analyzer.js <session_jsonl_path> [output_path]
```

**Output:**
JSON file with categorized findings:
- `knowledge`: Architectural decisions, patterns, solutions
- `positive`: Successful approaches, user approvals
- `negative`: Errors, corrections, failed approaches

**Heuristic Categories:**

| Type | Category | Patterns Detected |
|------|----------|-------------------|
| Knowledge | architectural_decision | "we will use", "approach is", architecture decisions |
| Knowledge | solution_discovered | "fixed", "solved", "root cause" |
| Knowledge | pattern_discovered | "pattern:", "best practice", "always/never" |
| Positive | user_approval | "perfect", "good", "thanks", "proceed" |
| Positive | successful_implementation | "success", "completed", "tests passed" |
| Positive | elegant_solution | "elegant", "clean", "optimized" |
| Negative | error_occurred | "error", "failed", "cannot", "invalid" |
| Negative | user_correction | "no", "wrong", "actually", "not quite" |
| Negative | retry_attempt | "retry", "trying again", "still failing" |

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
maxEntries: 200,              // Trigger threshold
compactRatio: 0.75,           // Compact 75% of oldest
minAnalysisConfidence: 0.7    // Min confidence for batch writes
```

---

## Memory Types

### agentMemory (MB-XXXXXX)
Execution logs with metrics, refs, and notes.
- **Operational**: Yes
- **FIFO**: Yes (200 max)
- **ST file**: Only MB-XXXXXX
- **Hook**: SubagentStop

### frameworkMemory (K-XXXXXX)
Knowledge base entries with triggers and decision rules.
- **Operational**: Yes
- **FIFO**: No (unlimited)
- **Source**: Session analysis + manual
- **Hook**: TaskCompleted

### maisMemory (P-XXXXXX / N-XXXXXX)
Behavioral patterns (positive/negative) for learning.
- **Operational**: Yes
- **FIFO**: No (unlimited)
- **Source**: Session analysis
- **Hook**: TaskCompleted

---

## Hook Integration Flow

```
SubagentStop
     |
     +--> memory-bank-writer.js (agentMemory)
     |    writes execution log
     |
     v
agentMemory.json

TaskCompleted
     |
     +--> session-analyzer.js
     |    parses JSONL with heuristics
     |    outputs categorized findings
     |
     +--> Model reviews findings
     |    decides categorization
     |
     +--> memory-bank-writer.js
          writes frameworkMemory / maisMemory
```

---

*MAIS+ Framework v10.0.0 - Memory Bank Writer v2.2.0 - Session Analyzer v1.0.0*
