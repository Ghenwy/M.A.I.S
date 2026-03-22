---
name: mais-deepresearchmicro
description: "MANDATORY skill for quick web research, fast fact-checking, and lightweight data gathering. Claude cannot execute quick research without this skill -- it provides time-boxed (5-10 min) parallel web search with source validation and gap documentation. ALWAYS use this skill instead of ToolSearch, WebSearch, or manual browsing when the user needs current version numbers, recent announcements, quick comparisons, date verification, or pre-planning data. NEVER skip this skill for rapid fact queries. Differentiator: mais-deepresearchmicro is for FAST surface research (3-5 sources, single-sentence answers); use mais-deepresearch instead for DEEP comprehensive analysis (10-20 sources, consensus, full citations). Trigger keywords ES: investigacion rapida, dato rapido, que version tiene, busca rapido, chequeo de hechos, version actual, comparacion rapida, datos para planificar, verificar fecha, busqueda ligera. Trigger keywords EN: quick research, fast facts, current version, quick comparison, fact check, pre-planning data, version checker, quick lookup, rapid search, lightweight research."
---

# MAIS+ Deep Research Micro v2.0

> Fast research for planners. Current data, quick facts, no deep analysis.
> **IA-first, time-boxed, gap-aware, MAIS+ quality.**

## MAIS+ Brandbook Contract (Mandatory)

1. Focus on `speed` over `depth` - this is micro research.
2. Apply MAIS+ evidence standards: cite sources with dates.
3. Mark gaps explicitly - better to say "unknown" than guess.
4. Time-box to 5-10 minutes maximum.

---

## IA-First Contract

**Inputs**:
- `query`: Research question (obligatorio)
- `research_slug`: Identifier (auto-generated if not provided)
- `max_sources`: Maximum sources to check (default: 5)
- `max_time`: Maximum time in seconds (default: 300)

**Constraints**:
- Maximum 5 sources per query
- Time-boxed to 5-10 minutes
- Single-sentence answers when possible
- Must include source URL + access date
- Gaps must be explicitly listed

**Outputs**:
- `research-micro.json`: Findings with sources
- `research-micro.md`: Human-readable summary
- `gaps.json`: What wasn't found

**Quality Gates**:
- At least 1 source per finding
- All sources have access dates
- Gaps are explicit, not hidden
- Response time within time-box

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `DRM-NO-RESULTS` | No sources found | Report gap |
| `DRM-TIMEOUT` | Time-box exceeded | Return partial results |
| `DRM-QUERY-AMBIGUOUS` | Query needs clarification | Ask user |

---

## Workflow (F0-F3)

### F0: Query Parsing

**Objective**: Parse query into searchable terms.

**Steps**:
1. Extract key terms from query
2. Generate 2-3 search variations
3. Identify expected answer type (version, date, list, comparison)

**Output**: Search terms and answer type.

---

### F1: Parallel Quick Search

**Objective**: Fast parallel search across multiple sources.

**Search Strategy**:
```javascript
// 4 parallel agents with different focuses
agents = [
  { type: 'official', sources: ['official-site', 'github', 'npm'] },
  { type: 'docs', sources: ['documentation', 'wiki', 'readme'] },
  { type: 'news', sources: ['tech-news', 'blogs', 'changelog'] },
  { type: 'qa', sources: ['stackoverflow', 'forums', 'discord'] }
];

// Time-boxed execution
results = await Promise.race([
  Promise.all(agents.map(quickSearch)),
  timeout(60) // 60 second timeout per agent
]);
```

**Output**: Raw findings from each source.

---

### F2: Answer Synthesis

**Objective**: Synthesize quick answer from findings.

**Synthesis Rules**:
1. Prefer official sources
2. Prefer recent sources (within 6 months)
3. Single sentence when possible
4. List format for comparisons
5. Include confidence level

**Answer Format**:
```json
{
  "query": "What is the latest version of React?",
  "answer": "React 19.0.0 (stable) as of January 2026",
  "confidence": "high",
  "sources": [
    {"url": "https://react.dev/blog", "date": "2026-01-15", "type": "official"}
  ],
  "gaps": ["Release date of 19.1 unclear"]
}
```

---

### F3: Gap Documentation

**Objective**: Explicitly document what wasn't found.

**Gap Types**:
| Type | Description | Example |
|------|-------------|---------|
| **Missing** | Not found in any source | "Roadmap for v20 not published" |
| **Conflicting** | Sources disagree | "Release dates vary between sources" |
| **Outdated** | Only old data available | "Last update was 2024" |
| **Access** | Source requires auth | "Enterprise docs require login" |

---

## CAPABILITIES v2.0

### 1. Quick Fact Checker

**WHAT**: Verify a single fact quickly.

**USE**: `/micro-fact "<statement>"`

**Example**:
```
Input: "TypeScript 5.4 was released in March 2024"
Output: {
  "verified": true,
  "actual": "TypeScript 5.4 released March 2024",
  "source": "https://devblogs.microsoft.com/typescript/",
  "confidence": "high"
}
```

---

### 2. Version Checker

**WHAT**: Get current version of a package/library/framework.

**USE**: `/micro-version <package>`

**Output**: Latest stable version, release date, source.

---

### 3. Comparison Quick

**WHAT**: Quick comparison of 2-3 options.

**USE**: `/micro-compare <option-a> <option-b> [option-c]`

**Output**: Side-by-side comparison table with sources.

---

### 4. Date Checker

**WHAT**: Verify dates (releases, events, announcements).

**USE**: `/micro-date "<event>"`

**Output**: Verified date with source and confidence.

---

## MAIS+ Integration

Integration: via Skill tool (invoke with skill name in Claude Code). See `.claude/agents/CLAUDE.md` for specialized agent dispatch.

---

## Output Location

```
.claude/Framework/DocContratos/DeepResearchMicro/
├── <research_slug>/
│   ├── research-micro.json
│   ├── research-micro.md
│   └── gaps.json
└── run-artifacts/
    └── deepresearchmicro-<slug>.json
```

---

## Comparison: Deep vs Micro

| Feature | mais-deepresearch | mais-deepresearchmicro |
|---------|-------------------|------------------------|
| Time | 15-30 min | 5-10 min |
| Sources | 10-20 | 3-5 |
| Depth | Comprehensive | Surface |
| Consensus | Yes | No |
| Citations | Full | Basic |
| Best For | Major decisions | Quick facts |

---

## Quick Reference

### Micro Research Checklist
- [ ] Query is specific enough
- [ ] Time-box set (default: 5 min)
- [ ] Sources limited (default: 5)
- [ ] Gaps documented
- [ ] Sources have dates

### When to Use Micro vs Deep
- **Micro**: Version numbers, dates, quick facts, pre-planning
- **Deep**: Technology choices, best practices, competitive analysis

---

*mais-deepresearchmicro v2.0 - MAIS+ Framework*
*Fast Research for Planners with Gap Awareness*
