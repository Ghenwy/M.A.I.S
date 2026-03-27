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

### F1: Semantic Intent Router (OPTIMIZED)
Reads root `_index.yaml`. If `keyword_index` is present:
- Extract query terms (split on whitespace/punctuation, filter stopwords, length > 3)
- Lookup each term in `keyword_index` → collect matched domain names as `candidate_domains`
- If `candidate_domains.length >= 1`: set `route_type: fast`, skip explorer dispatch
- If `candidate_domains.length === 0`: fall back to legacy path — call `intent-router.js` + dispatch 1 `mais_rag_explorer`

If `keyword_index` absent: call `intent-router.js` + dispatch 1 `mais_rag_explorer` (original behavior).

### F2: Chain Navigation (OPTIMIZED)
If `keyword_index` resolved AND `candidate_domains.length <= 3`:
- Dispatch 1 `mais_rag_explorer` for the candidate domain set (fast path)

Else (broad query, no keyword_index, or candidate_domains > 3):
- Dispatch 3 parallel `mais_rag_explorer` agents (original behavior):
  - A: primary route (top-ranked domain match)
  - B: alternative routes (secondary domain candidates)
  - C: keyword scan of level-1 summaries

Merges and deduplicates findings across all explorers.

### POST-F2 CONFIDENCE FILTER
Discard findings where `confidence < 0.80`.
If 0 findings remain after filter: return `RAG-USE-004`.
Log discarded count in output metadata.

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
