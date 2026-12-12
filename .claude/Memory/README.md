# MEMORY - MAIS+ Framework v10.3.2

Three-tier memory system for learning, context persistence, and behavioral patterns.

---

## Purpose

The Memory system provides persistent storage for:
- **Agent execution logs** (what agents did)
- **Framework knowledge** (architectural decisions, patterns)
- **Behavioral patterns** (what works, what does not)

Memory is read at the **same level** as rules.md and CLAUDE.md for all agents.

---

## Structure

```
.claude/Memory/
|-- CLAUDE.md                  # Module overview (cascade entry)
|-- README.md                  # This file
|-- agentMemory.json           # Short-term: Execution logs (MB-XXXXXX)
|-- agentMemoryLD.json         # Long-term: Compacted logs (CMPCT-MB-XXXXXX)
|-- frameworkMemory.json       # Short-term: Knowledge base (K-XXXXXX)
|-- frameworkMemoryLD.json     # Long-term: Compacted knowledge (CMPCT-K-XXXXXX)
|-- frameworkMemoryLD.template.json # Template for LT (committed)
|-- maisMemory.json            # Behavioral patterns (P-XXXXXX / N-XXXXXX)
```

---

## Three-Tier Memory

### 1. agentMemory.json (Short-Term)

**Purpose**: Execution logs with metrics, refs, and notes.

**ID Format**: `MB-XXXXXX`

**Entry Schema**:
```json
{
  "id": "MB-000001",
  "timestamp": "2026-02-16T12:00:00.000Z",
  "agent": "mais_backend",
  "scope": "orchestration/task",
  "metrics": {
    "status": "ok",
    "severity": "info"
  },
  "refs": ["report.yaml", "evidence.json"],
  "refs_missing": false,
  "notes": "Task completed successfully",
  "entry_hash": "...",
  "content_hash": "..."
}
```

**FIFO Compaction**: When reaching 30 entries, the oldest 60% are compacted to `agentMemoryLD.json`.

---

### 2. frameworkMemory.json (Knowledge Base)

**Purpose**: Architectural decisions, patterns, and solutions.

**ID Format**: `K-XXXXXX`

**Entry Schema**:
```json
{
  "id": "K-000001",
  "timestamp": "2026-02-16T12:00:00.000Z",
  "details": "Use CQRS pattern for read-heavy systems",
  "trigger": "When designing systems with >10:1 read/write ratio",
  "decision_rule": "Apply CQRS with separate read/write models",
  "evidence": {
    "user_quote": "...",
    "session_id": "...",
    "timestamp": "..."
  }
}
```

**Source**: Session analysis + manual entry

**FIFO Compaction**: When reaching 30 entries, the oldest 60% are compacted to `frameworkMemoryLD.json` with detailed summaries (triggers, decision rules, key knowledge snippets).

---

### 3. maisMemory.json (Behavioral Patterns)

**Purpose**: Learning from successful and failed approaches, organized by domain sections.

**ID Formats**:
- `P-XXXXXX` (Positive patterns - what works)
- `N-XXXXXX` (Negative patterns - what to avoid)

**Structure (v2.0 - Section-based)**:
```json
{
  "behaviors": {
    "version": "2.0",
    "sections": {
      "identity": {
        "description": "Core identity and self-awareness patterns",
        "positive": [...],
        "negative": [...]
      },
      "framework": {
        "description": "Framework usage and script patterns",
        "positive": [...],
        "negative": [...]
      },
      "technical": {
        "description": "Technical patterns (CI, tests, code quality)",
        "positive": [...],
        "negative": [...]
      },
      "language": {
        "description": "Language and communication preferences",
        "positive": [...],
        "negative": [...]
      },
      "legacy": {
        "description": "Preserved from previous iterations (TESTAMENTO_MON)",
        "positive": [...],
        "negative": [...]
      }
    }
  },
  "learning": { ... }
}
```

**Entry Schema**:
```json
{
  "id": "P-000001",
  "timestamp": "2026-02-16T12:00:00.000Z",
  "details": "Always use OAuth 2.1 with PKCE for authentication",
  "trigger": "When implementing authentication",
  "decision_rule": "Apply OAuth 2.1 + PKCE for all auth flows",
  "evidence": {
    "session_id": "...",
    "confidence": 0.9
  }
}
```

**Source**: Session analysis + manual entry

**Archive**: past 60 patterns (all sections together) the oldest are moved whole, not summarized, to `maisMemoryLD.json`. The `identity` and `language` sections are never archived.

**Legacy format**: a file with flat `behaviors.positive` / `behaviors.negative` arrays is still read; its patterns are placed in the `technical` section the next time the file is written.

---

## FIFO Compaction System

### Separation Rule

| File | Contains | NEVER Contains |
|------|----------|----------------|
| `agentMemory.json` | `MB-XXXXXX` only | `CMPCT-MB-XXXXXX` |
| `agentMemoryLD.json` | `CMPCT-MB-XXXXXX` only | `MB-XXXXXX` |
| `frameworkMemory.json` | `K-XXXXXX` only | `CMPCT-K-XXXXXX` |
| `frameworkMemoryLD.json` | `CMPCT-K-XXXXXX` only | `K-XXXXXX` |

### Process

```
agentMemory.json (ST)              agentMemoryLD.json (LT)
     |                                      |
     +-- entries >= 30                      |
     |                                      |
     +-- Move 60% oldest ----------> CMPCT-MB-XXXXXX batch
     |    (18 MB-XXXXXX)             (summary ONLY, no original_entries)
     |                                      |
     +-- Keep 40% newest                    |
     |    (12 MB-XXXXXX)                    |
     |                                      |
     v                                      v
   Clean ST                              LT Archive

frameworkMemory.json (ST)         frameworkMemoryLD.json (LT)
     |                                      |
     +-- entries >= 30                      |
     |                                      |
     +-- Move 60% oldest ----------> CMPCT-K-XXXXXX batch
     |    (18 K-XXXXXX)              (detailed summary with triggers,
     |                                      decision rules, key knowledge)
     +-- Keep 40% newest                    |
     |    (12 K-XXXXXX)                     |
     |                                      |
     v                                      v
   Clean ST                              LT Archive
```

### Configuration

```javascript
// .claude/core/scripts/operativa/memory-utils.js (CONFIG)
maxEntries: 30,         // agentMemory / frameworkMemory trigger threshold
compactRatio: 0.6,      // Compact the oldest 60%
maisMaxPatterns: 60,    // maisMemory: patterns before the oldest are archived
```

---

## Commands

### Write to Memory

```bash
# Agent Memory (default)
node .claude/core/scripts/operativa/memory-bank-writer.js "<agent>" "<scope>" "<metrics>" "<refs>" "<notes>"

# Framework Memory (knowledge)
node .claude/core/scripts/operativa/memory-bank-writer.js --framework "" "<trigger>" "<decision_rule>" "<refs>" "<details>"

# MAIS Memory (behavior patterns)
node .claude/core/scripts/operativa/memory-bank-writer.js --mais --type positive|negative "" "<trigger>" "<pattern>" "<refs>" "<details>"
```

### Parameters

| Param | Description | Example |
|-------|-------------|---------|
| agent | Agent identifier | `mais_backend` |
| scope | Context path | `orchestration/task` |
| metrics | Key:value pairs | `status:ok,severity:info` |
| refs | Artifact paths | `report.yaml,evidence.json` |
| notes | Summary | `Task completed successfully` |

### Health Check

```bash
node .claude/core/scripts/preflight/memory-check.js
node .claude/core/scripts/preflight/mws.js --status
```

---

## Hook Integration

```
SessionStart / SubagentStart
     |
     +--> core/context/cascade-hook.js
          prints hookSpecificOutput.additionalContext with:
          - the Cascade read list
          - a bounded memory digest (core/context/memory-digest.js):
            identity/language patterns, newest "avoid" and "repeat"
            patterns, newest framework knowledge

SubagentStop
     |
     +--> notifications/notification-hook.js subagent-stop
          - adds one activity row to agentMemory.json
            (scope and notes come from the subagent's closing message)
          - auto-learn: a closing message with enough structure is
            written to frameworkMemory.json through the canonical writer

TaskCompleted
     |
     +--> notifications/notification-hook.js task-completed
          auto-learn on the task description, same gate as above
```

The model is not asked to read the three JSON files. It gets the digest, and
looks up anything else with the `mais_memory_search` MCP tool or
`node .claude/core/scripts/context/tfidf-search.js "<query>"`. Learnings are saved
with `/mais-learn` or the writer CLI above.

`SessionStart` and `SubagentStart` do not support `prompt` hooks in Claude Code;
context can only be added by a command hook through
`hookSpecificOutput.additionalContext`.

---

## Self-Correction Memory Integration (RESEARCH-06)

The executor maintains its own memory for self-correction learning:

```
executor_memory.json
     |
     +-- failure_patterns[]      --> Error patterns with known fixes
     +-- session_history[]       --> Last 100 session summaries
     +-- learning_stats          --> Patterns learned/promoted
     +-- escalation_history[]    --> Manual intervention cases
     |
     +-- (every 10 sessions)
     |
     v
maisMemory.json
     |
     +-- learning.self_correction.positive_patterns[]
     +-- learning.self_correction.negative_patterns[]
```

**Sync Scripts**:
- `pattern-extractor.js` - Extracts patterns from sessions
- `memory-sync.js` - Syncs executor_memory to maisMemory

**Hook Integration**:
- **PreCompact**: `pattern-extractor.js --from-session` + `memory-sync.js --auto`
- **SessionEnd**: `scheduled-metrics.js` + `scheduled-metrics.js --alert`

---

## Session Analyzer

**Script**: `core/scripts/operativa/session-analyzer.js`

**Purpose**: Parse session JSONL files with heuristic categorization.

**Heuristic Categories**:

| Type | Category | Patterns |
|------|----------|----------|
| Knowledge | architectural_decision | "we will use", "approach is" |
| Knowledge | solution_discovered | "fixed", "solved", "root cause" |
| Knowledge | pattern_discovered | "pattern:", "best practice" |
| Positive | user_approval | "perfect", "good", "thanks" |
| Positive | successful_implementation | "success", "completed", "tests passed" |
| Positive | elegant_solution | "elegant", "clean", "optimized" |
| Negative | error_occurred | "error", "failed", "cannot" |
| Negative | user_correction | "no", "wrong", "actually" |
| Negative | retry_attempt | "retry", "trying again" |

---

## TOON Optimization

MAIS+ uses TOON format for token-efficient context loading.

```
TOON_PATTERN: Prefer .toon with .json fallback
  IF {file}.toon exists AND is fresh (mtime >= {file}.json): READ {file}.toon
  ELSE: READ {file}.json
```

**Savings**: 30-60% tokens per file.

---

## Relationships

| Module | Relationship |
|--------|--------------|
| `agents/` | Agents read memory at startup, write on completion |
| `commands/` | Commands log execution via memory-bank-writer |
| `core/scripts/` | Scripts handle memory operations |
| `core/preflight/` | Preflight checks memory health |

---

## Key Files

| File | Purpose |
|------|---------|
| `agentMemory.json` | Short-term execution logs (MB-XXXXXX) |
| `agentMemoryLD.json` | Long-term compacted logs (CMPCT-MB-XXXXXX) |
| `frameworkMemory.json` | Short-term knowledge base (K-XXXXXX) |
| `frameworkMemoryLD.json` | Long-term compacted knowledge (CMPCT-K-XXXXXX) |
| `frameworkMemoryLD.template.json` | Template for LT (committed to git) |
| `maisMemory.json` | Behavioral patterns (P-XXXXXX / N-XXXXXX) |

---

*MAIS+ Framework v10.3.2 | Memory Module*
