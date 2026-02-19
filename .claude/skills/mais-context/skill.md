---
name: mais-context
description: "Context management skill for MAIS+ Framework. Orchestrates RESEARCH-04 C1/C2/C3 implementations for unified context management, memory compression, TF-IDF search, and context health monitoring. Use when managing memory files, compressing context, searching memory entries, or checking context health."
---

# mais-context - MAIS+ Context Management Skill

Orchestrates RESEARCH-04 C1/C2/C3 implementations for unified context management.

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Command (status/compress/search/compact/health), optional query string |
| **Outputs** | JSON status report, compressed memory files, search results |
| **Quality Gates** | Memory files valid, compression ratio tracked, index fresh |
| **Error Reference** | `.claude/core/templates/errors/errors.md` |

## Triggers
- context management
- memory compression
- search memory
- context health

## Commands

### `/mais-context status`
Shows overall context health status.

```bash
# Executes:
node .claude/core/scripts/preflight/mws.js --status
```

Output includes:
- Memory file validation (OK/DEGRADED)
- Compression stats (% compressed)
- TF-IDF index status (docs, terms, stale)

### `/mais-context compress`
Runs context compression on memory files.

```bash
# Executes:
node .claude/core/scripts/context/compressor.js --all
```

Options:
- `--dry-run` - Preview without writing
- `--stats` - Show statistics only

### `/mais-context search <query>`
Searches memory entries using TF-IDF.

```bash
# Executes:
node .claude/core/scripts/context/tfidf-search.js "<query>"
```

Options:
- `--type=agent|framework|mais` - Filter by memory type

### `/mais-context compact`
Compacts pending memory deltas.

```bash
# Executes:
node .claude/core/scripts/memory/incremental-updater.js compact --force
```

### `/mais-context health`
Analyzes context health and provides recommendations.

Checks:
1. Memory file sizes
2. Compression ratio
3. Index freshness
4. Pending deltas

Returns: Health score + recommended actions

## Integration Points

| Script | Purpose |
|--------|---------|
| `mws.js` | Status aggregation |
| `compressor.js` | C1 - Sliding window compression |
| `incremental-updater.js` | C2 - JSONL delta management |
| `tfidf-search.js` | C3 - Zero-dep search |

## Automation

SessionEnd hook automatically runs:
1. `compact` - Merge pending deltas
2. `--index` - Rebuild TF-IDF index

Manual invocation recommended for:
- `compress` - When context feels bloated
- `search` - When looking for specific knowledge

## Examples

```
/mais-context status
/mais-context search "authentication"
/mais-context search "framework" --type=agent
/mais-context compress --dry-run
/mais-context health
```

---
*mais-context skill v1.0 | RESEARCH-04 C1/C2/C3*
