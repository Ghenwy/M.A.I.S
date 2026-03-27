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
If `route_type: fast` AND `candidate_domains.length <= 3`:
- Call `mcp__mais__mais_rag_query` tool directly with query + candidate_domains as filter (OPT-5)
- If MCP returns `findings.length >= 1`: proceed to POST-F2 filter with those findings
- If MCP returns empty results: fall back to dispatching 1 `mais_rag_explorer` for the candidate domain set

If `keyword_index` resolved AND `candidate_domains.length > 3`:
- Dispatch 1 `mais_rag_explorer` for the candidate domain set

Else (broad query, no keyword_index, or candidate_domains === 0):
- Dispatch 3 parallel `mais_rag_explorer` agents (original behavior):
  - A: primary route (top-ranked domain match)
  - B: alternative routes (secondary domain candidates)
  - C: keyword scan of level-1 summaries

Merges and deduplicates findings across all explorers.

### POST-F2 CONFIDENCE FILTER
Discard findings where `confidence < 0.80`.
If 0 findings remain after filter: return `RAG-USE-004`.
Log discarded count in output metadata.

### F3: Validation + Semantic Ranking (HYBRID — OPT-6)
No agent dispatch. Two steps executed inline:

**Step 1 — Mechanical I/O** (`validate-findings.js` subprocess):
```
node .claude/skills/mais-rag-use/scripts/validate-findings.js
```
Input (stdin): `{ findings: [...] }` — the POST-F2 filtered findings array.
Output: `{ validated: [{file, lines, extract, importance, confidence, exists:true}], discarded: [{..., reason:'FILE_NOT_FOUND'}] }`.
- Confirms file existence via `existsSync`
- Extracts 5 real lines from `lines.start` via `readFileSync` slice
- Discards missing files with reason code
- Returns extracts for inline review

**Step 2 — Inline Semantic Review** (current execution context, no new agent):
For each validated finding, read its `extract` and judge:
- Does this extract directly address the original query?
- Is the content semantically relevant or incidentally matched?
Assign a `semantic_score` (0.0–1.0). Discard findings where `semantic_score < 0.60`.
Reorder surviving findings by `semantic_score DESC` (not by importance alone).

### F4: Delivery
Consolidates semantically ranked findings. Returns structured output with:
- `route_type` (fast | skip2 | full)
- `staleness_triggered` flag
- `mcp_path` flag (true when F2 used MCP oracle directly)
- `findings[]` array ordered by semantic relevance

---

## PRINCIPIO RECTOR

`intent-router.js`, `staleness.js`, and `validate-findings.js` perform ONLY mechanical I/O. All routing decisions and semantic analysis belong to the inline execution context or explorer agents. F3 is hybrid: mechanical extraction via subprocess, semantic judgment inline — zero agent spawn in the fast path.
