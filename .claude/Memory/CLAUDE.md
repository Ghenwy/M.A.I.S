# MEMORY - MAIS+ Framework v10.3.2

Three-tier memory system for learning and context persistence.

---

## Claude Cascade

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` |
| Agents | `.claude/agents/CLAUDE.md` |
| Commands | `.claude/commands/CLAUDE.md` |
| Core | `.claude/core/CLAUDE.md` |
| Framework | `.claude/Framework/CLAUDE.md` |
| Memory | THIS FILE |
| Skills | `.claude/skills/CLAUDE.md` |
| Templates | `.claude/templates/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## Memory Files

All of them are local data (gitignored); only the `*.template.json` files are versioned.

| File | Purpose |
|------|---------|
| agentMemory.json | Agent activity log (MB-XXXXXX entries) |
| agentMemoryLD.json | Archive of compacted agent entries |
| frameworkMemory.json | Knowledge base (K-XXXXXX entries) |
| frameworkMemoryLD.json | Archive of compacted knowledge |
| maisMemory.json | Behavioral patterns (P/N-XXXXXX) in `behaviors.sections` |
| maisMemoryLD.json | Archive of the oldest patterns (moved whole) |
| auto-learn-events.json | Auto-learning event log |
| metrics.json | Session extraction metrics |
| executor_memory.json | Pipeline patterns + graph optimization |

`researchGraph.json` and `researchGraphLD.json` (deep research graph) are versioned.

Limits: agentMemory and frameworkMemory compact the oldest 60% at 30 entries;
maisMemory archives its oldest patterns past 60 (never `identity` or `language`).

## How memory reaches the model

- Session and subagent start: `cascade-hook.js` injects a bounded digest of
  stored patterns and knowledge. Do NOT read the JSON files whole.
- Anything else: `mais_memory_search` (MCP) or `tfidf-search.js "<query>"`.
- Native Claude Code memory still applies: nested `CLAUDE.md`, `.claude/rules/`,
  and `.claude/agent-memory/<agent>/MEMORY.md` for agents with `memory: project`.

---

## Entry Schema

```json
// frameworkMemory: K-XXXXXX, timestamp, details, trigger, decision_rule, evidence
// maisMemory:      P/N-XXXXXX, timestamp, details, trigger, decision_rule, evidence
// agentMemory:     MB-XXXXXX, timestamp, agent, scope, metrics.status, notes
```

---

## Commands

```bash
# Write (prints one JSON line; exit 1 when the quality gate rejects the entry)
node .claude/core/scripts/operativa/memory-bank-writer.js "<agent>" "<scope>" "status:ok" "<refs>" "<notes>"
node .claude/core/scripts/operativa/memory-bank-writer.js --framework "" "<trigger>" "<decision_rule>" "" "<details>"
node .claude/core/scripts/operativa/memory-bank-writer.js --mais --type positive|negative "" "<trigger>" "<decision_rule>" "" "<details>"

# Search
node .claude/core/scripts/context/tfidf-search.js "<query>" [--type=agent|framework|mais]

# Health check
node .claude/core/scripts/preflight/memory-check.js
node .claude/core/scripts/preflight/mws.js --status
```

---
*MAIS+ Framework v10.3.2 | Memory Module*
