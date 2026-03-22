---
name: mais-deepresearch
description: "Deep research for technology decisions with evidence, citations, and recommendations. TRIGGER when user: compares tools/frameworks (X vs Y, which is better), evaluates maturity (is X production-ready, stable), decides on upgrades (worth switching, worth migrating), investigates before committing, asks for community consensus, wants benchmark or pros/cons analysis. ES key patterns: comparar, comparativa, comparame, pros y contras, ventajas y desventajas, analisis de, analisis tecnico, evaluar, que tecnologia usar, que framework usar, que stack usar, cual adoptar, deberia migrar a, deberia cambiar a, estudio tecnico sobre, que opinas sobre, investiga, investigame, vale la pena, merece la pena, cual es mejor, que opina la comunidad, comparame tecnologias. EN key patterns: compare, comparison, benchmark, pros and cons, state of X, community opinion on, worth migrating, worth switching, evaluate, assess, tradeoffs, vs, should I use, should I choose, worth it, investigate, research, which is better, what does the community think, should I adopt, dig into. Examples: 'bun vs node', 'comparame tailwind vs css modules', 'merece la pena migrar a bun', 'analisis tecnico de drizzle vs prisma', 'que opina la comunidad sobre tRPC', 'is next.js app router production-ready', 'benchmark react vs svelte', 'pros and cons of turborepo', 'investigar redis vs upstash', 'deberia cambiar a pnpm'. Do NOT trigger for: definitions ('que es X', 'what is X'), tutorials, how-to guides, debugging, git commands, installations, code generation."
---

# MAIS+ Deep Research v3.3

> Research that drives decisions. Evidence-first, citations-required, gaps-explicit.

## Quick Start

```
Input: topic + (optional) seed_urls + depth[quick|standard|deep]
Output: research-bible.md with actionable recommendations
```

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | Topic/query + optional seed_urls + depth (quick/standard/deep) |
| **Outputs** | `research-bible.md` — decision-ready report with TL;DR, findings, matrix, gaps, recommendations |
| **Quality Gates** | >= 5 sources, >= 1 Tier A/B, all claims cited, gaps documented, >= 1 P0 recommendation |
| **Error Codes** | DR-001 (vague topic), DR-002 (no sources), DR-003 (contradiction), DR-004 (outdated), DR-005 (API fail) |

---

## The 4-Phase Workflow

### Phase 0: PRIOR CHECK (Knowledge Graph)

**Objective**: Reuse prior research to avoid redundant work.

**Actions**:
1. Compute semantic hash of input topic via `semantic-hasher.js`
2. Query `researchGraph.json` for similarity >= 0.75
3. **IF found**:
   - Display: "Found prior research (XX% similar): [topic]"
   - Options: (C)ontinue fresh / (B)uild on prior / (S)kip
   - If (B): Load prior findings as starting context
4. **IF not found**: Proceed to Phase 1

**Output**: `prior_check.json` (hit/miss + similarity score)

---

### Phase 1: GATHER (Parallel)

**Objective**: Collect diverse, credible sources.

**Actions**:
1. Parse topic into 3-5 key questions
2. Run parallel web searches with recency priority:
   - Official: `[topic] official documentation specification 2024 2025`
   - Expert: `[topic] best practices 2024 2025`
   - Community: `[topic] reddit stackoverflow discussion 2024`
   - Academic: `[topic] research paper benchmark`
3. Capture: URL, title, date, snippet, source_type
4. **Fallback if WebSearch fails**: Add seed URLs from known official docs (GitHub repos, official sites)

**Output**: `sources.json` (max 20 sources)

**Recency Priority**:
- **2024-2025 sources**: Preferred for fast-moving topics
- **2022-2023**: Acceptable for stable technologies
- **Pre-2022**: Use only for foundational concepts, flag as outdated

**Credibility Tiers**:
| Tier | Score | Examples |
|------|-------|----------|
| A | 9-10 | RFCs, official docs (2024-2025), peer-reviewed |
| B | 7-8 | Established blogs (Auth0, Stripe), OWASP, expert posts |
| C | 5-6 | Community (Stack Overflow, Reddit 2024+), technical tutorials |
| D | 3-4 | Forums, unverified, outdated (pre-2022) |

---

### Phase 2: ANALYZE (Synthesis)

**Objective**: Find patterns, conflicts, and gaps.

**Actions**:
1. **Consensus Detection**: >= 70% sources agree = consensus
2. **Contradiction Mapping**: Identify explicit disagreements
3. **Gap Identification**: What's missing or uncertain?
4. **Recency Check**: Flag info older than 2 years

**Output**: `analysis.json`

```json
{
  "consensus": [{"topic": "...", "sources": 12, "confidence": 0.85}],
  "contradictions": [{"topic": "...", "position_a": "...", "position_b": "..."}],
  "gaps": [{"what": "...", "why_important": "..."}],
  "recency_flags": [{"source": "...", "date": "2022", "issue": "potentially outdated"}]
}
```

---

### Phase 3: DELIVER (Actionable Output)

**Objective**: Decision-ready research document.

**Template** (`research-bible.md`):

```markdown
# Research Bible: [Topic]

**Date**: YYYY-MM-DD | **Sources**: X | **Consensus**: High/Medium/Low

## TL;DR (30 seconds)
[3 bullet points max - what should I DO?]

## Key Findings

### Q1: [Question]
**Answer**: [Direct answer]
**Confidence**: High (X sources agree)
**Sources**: [A1, A2, B1 with credibility]
**Nuance**: [Edge cases, when this doesn't apply]

## Decision Matrix
| Option | Pros | Cons | Best For |
|--------|------|------|----------|

## Gaps & Unknowns
[What we couldn't find - be explicit]

## Recommendations
| Priority | Action | Why |
|----------|--------|-----|
| P0-NOW | ... | ... |
| P1-SOON | ... | ... |

## Sources
| Source | Tier | Key Point |
|--------|------|-----------|

## Related Topics to Consider

| Topic | Similarity | Why Relevant |
|-------|------------|--------------|
| [Related 1] | 0.85 | via [matched topic] |
| [Related 2] | 0.72 | predefined relationship |
```

---

## Quality Gates

| Gate | Requirement | Auto-Check |
|------|-------------|------------|
| **Min sources** | >= 5 unique | `len(sources) >= 5` |
| **Credibility mix** | >= 1 Tier A or B | `any(s.tier in ['A','B'])` |
| **Citations** | All claims cited | Manual review |
| **Gaps** | Explicitly documented | `len(gaps) > 0` |
| **Actionable** | >= 1 P0 recommendation | `len(p0_recs) >= 1` |

---

## Error Codes

| Code | Issue | Action |
|------|-------|--------|
| `DR-001` | Topic too vague | Ask 2-3 clarifying questions |
| `DR-002` | No credible sources | (1) Broaden search terms, (2) Add seed URLs from official docs, (3) If WebSearch fails: use known authoritative sources (MDN, RFC editor, official repos), (4) Document limitation in gaps |
| `DR-003` | Contradiction unresolved | Document both positions, recommend prototyping/test to resolve |
| `DR-004` | Info outdated | Flag in recency_flags, recommend re-research when WebSearch available |
| `DR-005` | WebSearch API failure | Continue with available sources, document in gaps: "Community perspectives unavailable due to API limits" |

---

## Example Usage

**Input**:
```
"Research: Next.js 14 vs Remix v2 for production app"
```

**Output** (`research-bible.md`):
- TL;DR: 3 bullets
- 4 key questions answered
- Decision matrix
- 2 gaps identified
- 3 prioritized recommendations
- 8 sources with credibility scores

---

## Output Location

```
.claude/Framework/DocContratos/DeepResearch/<slug>/
├── research-bible.md        # Main deliverable
├── research-bible.html      # HTML render (optional)
├── sources.json             # Raw source data
├── analysis.json            # Consensus/contradictions/gaps
├── prior_check.json         # Phase 0 knowledge graph result
run-artifacts/
├── deepresearch-<slug>.json # Full run artifact
run-meta/
└── deepresearch-<slug>.json # Metadata + timings
```

---

## What Makes This "Deep"

| Shallow Research | Deep Research (this skill) |
|------------------|---------------------------|
| First Google result | Multiple source types, parallel search |
| Single perspective | Consensus + contradictions + gaps |
| "It works" | Credibility scores, confidence levels |
| Prose wall | TL;DR + Decision matrix + Prioritized recs |
| No citations | Every claim linked to source |
| No unknowns | Gaps explicitly documented |

---

## Integration

- **MCP**: Uses WebSearch, WebFetch
- **MAIS+ Agents**: Dispatch via Agent tool for parallel gathering
- **Memory**: Save findings to frameworkMemory.json
- **Playbook**: See `PLAYBOOK.md` for extended command protocol

### Modules

| Module | Path | Purpose |
|--------|------|---------|
| `topic-tagger.js` | `modules/` | Extract topics from research text |
| `related-topics-explorer.js` | `modules/` | Find related topics via graph |
| `semantic-hasher.js` | `modules/` | TF-IDF + LSH for similarity |
| `knowledge-graph-manager.js` | `modules/` | CRUD for researchGraph.json |
| `rate-limiter.js` | `modules/` | Token bucket for API limits |
| `swarm-dispatcher.js` | `modules/` | Parallel worker orchestration |

### Data Files

| File | Path | Purpose |
|------|------|---------|
| `topic-index.json` | `data/` | 50+ topic definitions + relationships |
| `swarm-config.json` | `data/` | 4 worker configs for parallel search |
| `researchGraph.json` | `.claude/Memory/` | Prior research nodes + edges |
| `researchGraphLD.json` | `.claude/Memory/` | FIFO archive for old nodes |

---

*mais-deepresearch v3.3 - Evidence-first research for decisions*
