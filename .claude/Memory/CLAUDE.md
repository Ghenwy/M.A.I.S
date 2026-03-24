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

## Memory Files (10)

| File | Purpose |
|------|---------|
| agentMemory.json | Agent logs (MB-XXXXXX entries) |
| agentMemoryLD.json | Agent memory long-duration archive |
| frameworkMemory.json | Knowledge base (K-XXXXXX entries) |
| frameworkMemoryLD.json | Framework memory long-duration archive |
| maisMemory.json | Behavioral patterns (P/N-XXXXXX entries) |
| auto-learn-events.json | Auto-learning event records (triggered/written/path) |
| executor_memory.json | Pipeline patterns + graph optimization |
| metrics.json | Session extraction metrics (acceptance rates, patterns) |
| researchGraph.json | Knowledge graph for deep research (nodes/topics/sources) |
| researchGraphLD.json | Research graph long-duration archive |

## Agent Memory (Per-Agent)

Location: `.claude/agent-memory/` (35 agents)

All 35 agents have domain-specific `MEMORY.md` for knowledge persistence. Run `ls .claude/agent-memory/` for the full directory listing.

---

## Entry Schema

```json
// frameworkMemory: K-XXXXXX, timestamp, details, trigger, decision_rule
// maisMemory: P/N-XXXXXX, pattern, result, confidence
// agentMemory: MB-XXXXXX, agent, scope, metrics.status, notes
```

---

## Commands

```bash
# Write to memory
node .claude/core/scripts/operativa/memory-bank-writer.js "<agent>" "<scope>" "status:ok" "<refs>" "<notes>"

# Health check
node .claude/core/scripts/preflight/memory-check.js
node .claude/core/scripts/preflight/mws.js --status
```

---
*MAIS+ Framework v10.3.2 | Memory Module*
