# ADR-003: Three-Tier Memory Isolation

**Status**: ACCEPTED
**Date**: 2026-02-16
**Decision Makers**: Chema, MAIS+ Framework Team
**Supersedes**: N/A

---

## Context

MAIS+ Framework uses a three-tier memory system for learning and context persistence:

| Tier | File | Purpose | Schema |
|------|------|---------|--------|
| Agent | `agentMemory.json` | Execution logs | MB-XXXXXX |
| Framework | `frameworkMemory.json` | Knowledge base | K-XXXXXX |
| Behavioral | `maisMemory.json` | Patterns | P/N-XXXXXX |

All memory files are located in `.claude/Memory/`.

### Current Issues

1. `Memory/GraphDB/` directory exists but is empty - future feature without documentation
2. No clear isolation for multi-project scenarios
3. No memory archiving strategy

---

## Decision

### 1. Document GraphDB Future Feature

**ADD** `Memory/GraphDB/README.md` explaining:
- Purpose: Future graph database for knowledge graph
- Status: Not implemented
- Timeline: Planned for v10.0.0

### 2. Maintain Single-Project Focus

**KEEP** current single-project memory structure.

Multi-project support can be added later via:
- Namespacing (project prefix in entry IDs)
- Separate memory directories per project
- Memory selector in commands

### 3. Add Memory Compaction (Future)

**PLAN** for memory compaction when files grow large:
- Archive old entries (older than 90 days)
- Compact to summary format
- Keep recent entries in active memory

---

## Alternatives Considered

### Alternative 1: Per-Project Memory

```
Memory/
  projects/
    project-a/
      agentMemory.json
      frameworkMemory.json
    project-b/
      ...
```

**Pros**: Complete isolation
**Cons**: Duplication of common knowledge, complexity

**Rejected**: MAIS+ is designed as single-project framework.

### Alternative 2: Database Storage

Store memory in SQLite or embedded database.

**Pros**: Better querying, indexing
**Cons**: Requires dependencies, backup complexity, TOON format incompatible

**Rejected**: JSON files work well with TOON format for token efficiency.

### Alternative 3: Distributed Memory

Sync memory across multiple machines.

**Pros**: Collaboration support
**Cons**: Sync conflicts, network dependency

**Rejected**: Out of scope for current version.

---

## Consequences

### Positive

- Clear memory structure
- TOON format optimization works
- Simple backup (copy files)
- Easy to inspect/modify

### Negative

- Single-project limitation
- Manual archiving needed for large histories

### Neutral

- Memory files should be gitignored for sensitive data
- Shared knowledge (frameworkMemory) can be committed

---

## Implementation

### Immediate: Add README

Create `Memory/GraphDB/README.md`:

```markdown
# GraphDB - Future Feature

Reserved for graph database integration.

## Planned Features
- Knowledge graph storage
- Entity relationship mapping
- Context graph for cascade system

## Status
NOT IMPLEMENTED

## Timeline
Planned for v10.0.0
```

### Future: Memory Compaction Script

Create `.claude/core/scripts/operativa/memory-compact.js`:

```javascript
// Compact old memory entries
// Archive to .claude/Memory/archive/
// Keep last 90 days active
```

---

## Memory File Sizes (Current)

| File | Size | Entries | Growth Rate |
|------|------|---------|-------------|
| agentMemory.json | ~15KB | 27 entries | 5-10/day |
| frameworkMemory.json | ~3KB | 4 entries | Low |
| maisMemory.json | ~2KB | 7 patterns | Low |

**Assessment**: No immediate compaction needed.

---

## References

- [Memory CLAUDE.md](../../Memory/CLAUDE.md)
- [Structure Report](../structure-report.md)

---

*ADR-003 | MAIS+ Framework v10.0.0*
