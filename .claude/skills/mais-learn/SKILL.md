---
name: mais-learn
description: "MANDATORY skill for extracting session learnings and persisting them to MAIS+ three-tier memory. Claude cannot execute session learning extraction without this skill -- it provides the heuristics engine (50+ ES/EN patterns per category) that analyzes session JSONL, scores findings by confidence (>=0.7 threshold), and writes categorized entries to frameworkMemory.json (K-XXXXXX for knowledge) and maisMemory.json (P/N-XXXXXX for behavioral patterns). ALWAYS use this skill instead of Bash, Read, or manual JSON editing when saving session learnings. NEVER skip this skill when the session is ending with significant work, after bug fixes, after successful implementations, or when the user requests memory persistence. Trigger keywords ES: aprende de la sesion, guarda lo aprendido, memoriza esto, extrae aprendizajes, guardar patrones, persistir conocimiento, registro de errores, que aprendimos hoy, guarda lo que aprendiste, finalizar sesion con aprendizajes, graba a fuego, no olvides. Trigger keywords EN: save to memory, remember this, extract learnings, persist session, session learning, save what you learned, end session with learnings, write to memory."
---

# mais-learn v1.1 - Session Learning Extractor

Extracts learnings from Claude Code sessions and writes them to the MAIS+ three-tier memory system for continuous self-improvement.

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Session JSONL file path (auto-detected or explicit), optional mode flag |
| **Outputs** | Memory entries: K-XXXXXX (frameworkMemory), P/N-XXXXXX (maisMemory) |
| **Quality Gates** | Confidence >= 0.7 required, heuristics validation, no duplicates |
| **Error Reference** | `.claude/templates/errors/errors.md` |

## When to Use

| Trigger | Example |
|---------|---------|
| Session ending with significant work | "Voy a acabar, guarda lo aprendido" |
| User asks to save to memory | "Guarda esto en memoria" / "Remember this" |
| After fixing a bug | "Arreglado, guarda la solucion" |
| After successful implementation | "Perfecto, que lo aprendas" |
| Explicit memory request | "Graba a fuego que..." / "No olvides que..." |
| After completing a task | TaskCompleted hook execution |

## Workflow

```
+============================================================================+
|                    MAIS-LEARN WORKFLOW                                     |
+============================================================================+
| 1. ANALYZE SESSION                                                         |
|    node .claude/core/scripts/operativa/session-analyzer.js [path]          |
|    - Extracts: knowledge, positive, negative, memory patterns              |
|    - Confidence scoring (0.0-1.0)                                          |
|    - ES/EN heuristics (50+ patterns each category)                         |
+----------------------------------------------------------------------------+
| 2. READ ANALYSIS OUTPUT                                                    |
|    .claude/Framework/temp/agents/session-analysis-*.json                   |
|    - Filter by confidence >= 0.7                                           |
|    - Categorize by type (knowledge/positive/negative)                      |
+----------------------------------------------------------------------------+
| 3. WRITE TO MEMORY                                                         |
|    node .claude/core/scripts/operativa/memory-bank-writer.js [mode] [...]  |
|    - frameworkMemory: K-XXXXXX (architectural decisions, solutions)        |
|    - maisMemory positive: P-XXXXXX (successful approaches)                 |
|    - maisMemory negative: N-XXXXXX (errors to avoid)                       |
+============================================================================+
```

## Heuristics Engine Categories

### Knowledge (K-XXXXXX) - frameworkMemory
- **architectural_decision**: "decidimos", "vamos a usar", "the best approach"
- **solution_discovered**: "arregle", "solucionado", "fixed", "root cause"
- **pattern_discovered**: "patron", "convencion", "best practice", "siempre"
- **configuration_insight**: "config", "settings", "variable de entorno"
- **api_contract**: "endpoint", "ruta", "GET/POST", "interface"
- **dependency_info**: "instale", "npm install", "version"

### Positive (P-XXXXXX) - maisMemory positive
- **user_approval**: "perfecto", "genial", "great", "excellent", "thanks"
- **successful_implementation**: "funciona", "tests pasan", "working"
- **elegant_solution**: "limpio", "simple", "efficient", "refactored"
- **learning_moment**: "entiendo", "aprendi", "interesting", "tip"
- **positive_feedback**: "buena idea", "rapido", "useful"

### Negative (N-XXXXXX) - maisMemory negative
- **error_occurred**: "error", "no funciona", "exception", "crash"
- **user_correction**: "no es eso", "mira", "actually", "wrong"
- **retry_attempt**: "reintenta", "otra vez", "still failing"
- **inefficient_approach**: "workaround", "tech debt", "not ideal"
- **assumption_failed**: "supuse", "pensaba que", "assumed"
- **frustration_indicator**: "otra vez", "por que no funciona"

## Usage

### Automatic (detects current session)
```bash
/mais-learn
```

### With specific session file
```bash
/mais-learn path/to/session.jsonl
```

### Manual execution
```bash
# Step 1: Analyze session
node .claude/core/scripts/operativa/session-analyzer.js

# Step 2: Read output
cat .claude/Framework/temp/agents/session-analysis-*.json

# Step 3: Write to memory
node .claude/core/scripts/operativa/memory-bank-writer.js --framework "" "trigger" "decision" "" "details"
node .claude/core/scripts/operativa/memory-bank-writer.js --mais --type positive "" "trigger" "decision" "" "details"
node .claude/core/scripts/operativa/memory-bank-writer.js --mais --type negative "" "trigger" "decision" "" "details"
```

## Output Files

| File | Content | Prefix |
|------|---------|--------|
| `session-analysis-*.json` | Raw analysis with all findings | - |
| `frameworkMemory.json` | Knowledge entries (FIFO 100) | K-XXXXXX |
| `frameworkMemoryLD.json` | Compacted knowledge batches | CMPCT-K-XXXXXX |
| `maisMemory.json` sections | Behavioral patterns by domain (v2.0) | P/N-XXXXXX |
| `agentMemory.json` | Execution logs (FIFO 100) | MB-XXXXXX |
| `agentMemoryLD.json` | Compacted execution batches | CMPCT-MB-XXXXXX |

## maisMemory v2.0 Sections

Entries are auto-categorized into sections based on content analysis:

| Section | Description | Example Patterns |
|---------|-------------|------------------|
| `identity` | Core identity and self-awareness | Role behavior, persona adherence |
| `framework` | Framework usage and script patterns | Command execution, skill usage |
| `technical` | Technical patterns (CI, tests, code) | Build systems, testing, clean code |
| `language` | Language and communication | Output style, multilingual handling |
| `legacy` | Preserved from previous iterations | Historical patterns (TESTAMENTO_MON) |

## Confidence Thresholds

| Threshold | Action |
|-----------|--------|
| >= 0.9 | Always write to memory |
| 0.7 - 0.89 | Write with review |
| < 0.7 | Skip (noise/low confidence) |

## Scripts Reference

| Script | Purpose |
|--------|---------|
| `session-analyzer.js` | Extract patterns from JSONL |
| `memory-bank-writer.js` | Write to memory files |
| `pattern-extractor.js` | Extract before compaction (hook) |
| `memory-sync.js` | Sync with executor_memory |

## Integration with Hooks

The skill integrates with existing hooks:

- **TaskCompleted**: Prompt suggests running mais-learn
- **PreCompact**: pattern-extractor.js auto-runs
- **SessionEnd**: Can auto-run scheduled-metrics.js

## Example Session

```
User: "Perfecto, todo funciona. Guarda lo aprendido."

[mais-learn invoked]

Session Analyzer v1.0.0
Analyzing: session-abc123.jsonl
Processed 1500 lines
Findings: 45 total
  Knowledge: 15
  Positive: 18
  Negative: 12

=== Writing to memory ===
frameworkMemory: K-000042, K-000043
maisMemory positive: P-000015, P-000016
maisMemory negative: N-000008

Session learning complete. 6 entries written.
```

## Error Codes

| Code | Meaning |
|------|---------|
| `LEARN-NO-SESSION` | No session file found |
| `LEARN-NO-FINDINGS` | Analysis returned 0 findings |
| `LEARN-WRITE-FAIL` | Failed to write to memory file |
| `LEARN-DUPLICATE` | All findings were duplicates |

---

*mais-learn v1.1 | MAIS+ Framework v10.3.2 | Self-improvement through session analysis*
