---
name: mais-rag-health
description: Three-layer self-healing health check for hierarchical YAML RAG indexes. Detects ORPHAN/STALE/LINE_DRIFT, heals via agents, and reports with exit codes.
---

# mais-rag-health

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | `--rag-name` (optional) |
| **Outputs** | ASCII health table + healed entry count + `_changelog.yaml` entries |
| **Error Codes** | RAG-HEALTH-001..003 |

| Code | Description |
|------|-------------|
| RAG-HEALTH-001 | No RAG registered |
| RAG-HEALTH-002 | Named RAG not found |
| RAG-HEALTH-003 | Root _index.yaml missing or unreadable |

**Exit Codes**:
- `0`: All issues resolved (OK or HEALED)
- `1`: Unresolvable orphans remain
- `2`: Critical error (root YAML missing, registry empty)

---

## Layers

### Layer 1: Script Detection
Uses `health-scanner.js` to find issues mechanically:
- `ORPHAN`: entry.location does not exist on disk
- `STALE`: file mtime > entry.last_verified
- `LINE_DRIFT`: entry.lines.end > actual file line count

Zero agent dispatch in Layer 1. Pure mechanical checks only.

### Layer 2: Agent Healing
For each issue type, dispatches the correct agent:
- `ORPHAN`: dispatch `mais_rag_verifier` to find substitute or mark unresolvable
- `STALE`: dispatch `mais_rag_updater` to rewrite entry with fresh summary + sections + lines
- `LINE_DRIFT`: dispatch `mais_rag_updater` to recalculate line ranges only

Each healed entry writes updated YAML and appends to `_changelog.yaml`.

### Layer 3: Report
Generates ASCII table per domain:
```
Domain   | Checks | Healed | Orphans | Status
---------|--------|--------|---------|-------
shell    |    3   |    1   |    0    | OK
services |    2   |    0   |    0    | OK
```

---

## PRINCIPIO RECTOR

`health-scanner.js` and `mtime-checker.js` perform ONLY mechanical I/O. All content regeneration decisions belong to `mais_rag_updater` and `mais_rag_verifier` agents.
