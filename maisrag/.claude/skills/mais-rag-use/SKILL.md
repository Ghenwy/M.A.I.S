---
name: mais-rag-use
description: Agentic chain navigation retrieval over hierarchical YAML RAG indexes. Staleness-aware, semantically routed, zero-fabrication.
---

# mais-rag-use

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | `query` (string) + `--rag-name` (optional) + `--no-cache` (optional) |
| **Outputs** | `findings[]` with breadcrumb_chain + file + lines + extract + validated:true |
| **Error Codes** | RAG-USE-001..005 |

| Code | Description |
|------|-------------|
| RAG-USE-001 | No RAG registered in settings.local.json mais_rag.registrations |
| RAG-USE-002 | Named RAG not found (--rag-name invalid) |
| RAG-USE-003 | Root _index.yaml missing or unreadable |
| RAG-USE-004 | All findings discarded (zero-fabrication: no valid results) |
| RAG-USE-005 | Agent dispatch failure during navigation or validation |

---

## Phases

### F0: Staleness Check
Reads root _index.yaml via registry. Calls `staleness.js` against domain entries. If any domain stale, dispatches `mais_rag_updater` before proceeding.

### F1: Semantic Intent Router
Calls `intent-router.js` to extract domain summaries and query terms. Dispatches one `mais_rag_explorer` to decide `route_type: fast|skip2|full` with rationale.

### F2: Chain Navigation
Dispatches 3 parallel `mais_rag_explorer` agents:
- A: primary route (top-ranked domain match)
- B: alternative routes (secondary domain candidates)
- C: keyword scan of level-1 summaries

Merges and deduplicates findings across all three.

### F3: Validation
Dispatches 1 `mais_rag_validator` to:
- Confirm file existence per finding
- Extract 3-5 real lines per finding
- Discard unverifiable entries with reason code
- Prioritize by importance DESC

### F4: Delivery
Consolidates validated findings. Returns structured output with route_type, staleness_triggered flag, and findings array.

---

## PRINCIPIO RECTOR

`intent-router.js` and `staleness.js` perform ONLY mechanical I/O. All routing decisions and content analysis belong to the explorer and validator agents.
