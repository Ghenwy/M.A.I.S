---
name: mais-deepresearch
description: "Deep web research skill with sources, citations, consensus building, and structured findings. Use when needing comprehensive research with evidence, multiple source verification, contradiction resolution, and traceable citations. Typical cases: technology comparison, best practices research, competitive analysis, framework evaluation. Use by invoking skill with topic and optional seed URLs. Capabilities include parallel agent research, consensus detection, source credibility scoring, and research-bible generation."
---

# MAIS+ Deep Research v2.0

> Deep research with evidence, citations, and consensus building.
> **IA-first, multi-source, traceable, MAIS+ quality.**

## MAIS+ Brandbook Contract (Mandatory)

1. Select `domain`: `technical` for engineering topics, `business` for market analysis.
2. Apply MAIS+ quality standards: every claim needs citation.
3. Use MAIS+ color coding for source credibility:
   - `mais-green` (#32CD32): High credibility (official docs, peer-reviewed)
   - `mais-blue` (#1E90FF): Medium credibility (reputable blogs, established sources)
   - `mais-sky` (#87CEEB): Low credibility (forums, user-generated)
4. Never fabricate sources. If unavailable, mark as `GAP`.

---

## IA-First Contract

**Inputs**:
- `topic`: Research question or topic (obligatorio)
- `research_slug`: Identifier for outputs (auto-generated if not provided)
- `seed_urls`: Optional starting URLs (max 10)
- `depth`: quick | standard | comprehensive (default: standard)
- `scope`: narrow | broad (affects breadth of search)

**Constraints**:
- Max 20 sources per research session
- Must include source URLs and access dates
- Contradictions must be explicitly addressed
- No speculation without marking as `HYPOTHESIS`
- All claims backed by citations

**Outputs**:
- `research-bible.md`: Comprehensive findings document
- `research-bible.html`: Formatted HTML version
- `research-meta.json`: Sources, credibility scores, gaps
- `consensus-matrix.json`: Areas of agreement/disagreement
- `citation-index.json`: All citations with metadata

**Quality Gates**:
- Minimum 5 unique sources
- All major perspectives covered
- Contradictions identified and resolved
- Each finding has citation
- Gaps explicitly documented

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `DR-TOPIC-UNCLEAR` | Topic needs clarification | Ask user for specifics |
| `DR-NO-SOURCES` | Cannot find relevant sources | Broaden scope or provide seeds |
| `DR-CONSENSUS-FAIL` | Sources contradict irreconcilably | Document disagreement |
| `DR-CREDIBILITY-LOW` | All sources low credibility | Flag for user review |
| `DR-ACCESS-DENIED` | Source requires authentication | Note as inaccessible |

---

## Workflow (F0-F5)

### F0: Research Planning

**Objective**: Define research scope and strategy.

**Steps**:
1. Parse topic into key questions (3-5)
2. Identify source types needed:
   - Official documentation
   - Academic papers
   - Industry reports
   - Expert blogs
   - Community discussions
3. Create search queries for each question
4. Estimate time and source budget

**Output**: `research-plan.json` with questions, queries, source targets.

---

### F1: Parallel Agent Dispatch

**Objective**: Gather sources in parallel for efficiency.

**Agent Types**:
| Agent | Focus | Sources |
|-------|-------|---------|
| **Official Hunter** | Official docs, specs, releases | GitHub, official sites |
| **Academic Seeker** | Papers, research, citations | arXiv, Google Scholar |
| **Community Listener** | Forums, discussions, opinions | Reddit, Stack Overflow, Discourse |
| **News Tracker** | Recent developments, announcements | Tech news, changelogs |

**Dispatch Pattern**:
```javascript
agents = [
  { type: 'official', queries: extractOfficialQueries(topic) },
  { type: 'academic', queries: extractAcademicQueries(topic) },
  { type: 'community', queries: extractCommunityQueries(topic) },
  { type: 'news', queries: extractNewsQueries(topic) }
];

results = await Promise.all(agents.map(dispatchAgent));
```

**Output**: Raw findings from each agent with source metadata.

---

### F2: Source Credibility Scoring

**Objective**: Evaluate and rank source credibility.

**Scoring Criteria**:
| Factor | Weight | Score Range |
|--------|--------|-------------|
| Authority | 30% | 0-10 |
| Recency | 20% | 0-10 |
| Corroboration | 25% | 0-10 |
| Specificity | 15% | 0-10 |
| Reputation | 10% | 0-10 |

**Credibility Tiers**:
- **Tier 1 (8-10)**: Official sources, peer-reviewed, established authority
- **Tier 2 (6-7.9)**: Reputable blogs, industry experts, documentation
- **Tier 3 (4-5.9)**: Community content, tutorials, user experiences
- **Tier 4 (<4)**: Forums, unverified claims, outdated content

**Output**: `credibility-scores.json` with tier assignments.

---

### F3: Consensus & Contradiction Analysis

**Objective**: Identify areas of agreement and disagreement.

**Consensus Detection**:
```
For each key question:
  - Aggregate findings from all sources
  - Identify common points (>= 70% agreement = consensus)
  - Identify contradictions (>= 2 sources disagreeing)
  - Flag unresolved conflicts
```

**Contradiction Resolution**:
| Strategy | When to Use |
|----------|-------------|
| **Credibility Tie-break** | One source clearly more authoritative |
| **Recency Wins** | Topic evolves rapidly |
| **Document Both** | Neither clearly superior |
| **Mark as Unresolved** | Insufficient data to decide |

**Output**: `consensus-matrix.json` with agreements and contradictions.

---

### F4: Research Bible Generation

**Objective**: Synthesize findings into comprehensive document.

**Document Structure**:
```markdown
# Research Bible: <Topic>

**Generated**: YYYY-MM-DD
**Sources**: X unique sources
**Consensus Level**: High/Medium/Low

## Executive Summary
[3-5 key findings with highest consensus]

## Key Questions & Findings

### Q1: <Question>
**Consensus**: High/Medium/Low
**Finding**: [Synthesized answer]
**Sources**: [Citations with credibility scores]
**Contradictions**: [If any, with resolution]
**Gaps**: [What remains unknown]

### Q2: <Question>
[Same structure]

## Source Analysis
| Source | Credibility | Key Contributions |
|--------|-------------|-------------------|

## Contradictions Found
| Topic | Position A | Position B | Resolution |
|-------|------------|------------|------------|

## Research Gaps
| Gap | Why Important | How to Fill |
|-----|---------------|-------------|

## Recommendations
[Actionable insights based on research]

## Full Citation Index
[All sources with full metadata]
```

**Output**: `research-bible.md` and `research-bible.html`.

---

### F5: Validation & Delivery

**Objective**: Validate research quality and deliver.

**Validation Checklist**:
- [ ] All claims have citations
- [ ] Minimum 5 unique sources
- [ ] Contradictions addressed
- [ ] Gaps explicitly documented
- [ ] Executive summary accurate
- [ ] Citations include access dates

**Delivery Package**:
- `research-bible.md`
- `research-bible.html`
- `research-meta.json`
- `consensus-matrix.json`
- `citation-index.json`

---

## CAPACIDADES v2.0

### 1. Multi-Agent Research Dispatcher

**QUE**: Dispatch parallel research agents for comprehensive coverage.

**USAR**: `/research-dispatch <topic> [--agents=4] [--timeout=300]`

**Agent Outputs**:
- Official: Specifications, release notes, official blogs
- Academic: Papers, citations, research findings
- Community: Discussions, experiences, best practices
- News: Recent developments, announcements, trends

---

### 2. Source Credibility Engine

**QUE**: Score and rank sources by credibility.

**USAR**: `/research-credibility <sources.json>`

**Output**: Tiered credibility rankings with justification.

---

### 3. Consensus Detector

**QUE**: Identify agreement and disagreement patterns across sources.

**USAR**: `/research-consensus <findings.json>`

**Output**: Consensus matrix with confidence levels.

---

### 4. Citation Manager

**QUE**: Manage and format citations consistently.

**USAR**: `/research-citations <format=apa|mla|chicago>`

**Supported Formats**: APA 7, MLA 9, Chicago, IEEE, custom

---

### 5. Gap Analyzer

**QUE**: Identify what remains unknown after research.

**USAR**: `/research-gaps <findings.json>`

**Output**: Prioritized list of research gaps with importance.

---

## MAIS+ Integration

```python
# MAIS+planificador - Research Phase
if needs_research:
    result = run_skill("mais-deepresearch", 
        topic=feature_request,
        depth="standard"
    )
    if result.consensus_level == "low":
        plan_flags.append("RESEARCH-UNCERTAIN")
    
# MAIS+Analist - Technology Assessment
if technology_evaluation:
    result = run_skill("mais-deepresearch",
        topic=f"compare {tech_a} vs {tech_b}",
        depth="comprehensive"
    )
```

---

## Output Location

```
.claude/Framework/DocContratos/DeepResearch/
├── <research_slug>/
│   ├── research-bible.md
│   ├── research-bible.html
│   ├── research-meta.json
│   ├── consensus-matrix.json
│   └── citation-index.json
├── run-artifacts/
│   └── deepresearch-<slug>.json
└── logs/
    └── deepresearch-<slug>.log
```

---

## Quick Reference

### Research Depth Levels
| Level | Sources | Time | Consensus Target |
|-------|---------|------|------------------|
| Quick | 5-8 | 5 min | >= 60% |
| Standard | 10-15 | 15 min | >= 70% |
| Comprehensive | 15-20 | 30 min | >= 80% |

### MAIS+ Quality Markers
- **Evidence-First**: Every claim has citation
- **Transparent Gaps**: Unknowns explicitly marked
- **Multi-Perspective**: All viewpoints considered
- **Traceable**: Full source provenance

---

*mais-deepresearch v2.0 - MAIS+ Framework*
*Deep Research with Evidence, Consensus, and Citations*
