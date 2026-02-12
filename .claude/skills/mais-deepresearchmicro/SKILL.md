---
name: mais-deepresearchmicro
description: "Fast web research skill for planners needing current data without deep analysis. Use when needing quick facts, recent developments, or data points for planning. Typical cases: current version numbers, recent announcements, quick comparisons, pre-planning data gathering. Use by invoking skill with query. Capabilities include parallel quick searches, URL validation, date stamping, and gap identification."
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

## CAPACIDADES v2.0

### 1. Quick Fact Checker

**QUE**: Verify a single fact quickly.

**USAR**: `/micro-fact "<statement>"`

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

**QUE**: Get current version of a package/library/framework.

**USAR**: `/micro-version <package>`

**Output**: Latest stable version, release date, source.

---

### 3. Comparison Quick

**QUE**: Quick comparison of 2-3 options.

**USAR**: `/micro-compare <option-a> <option-b> [option-c]`

**Output**: Side-by-side comparison table with sources.

---

### 4. Date Checker

**QUE**: Verify dates (releases, events, announcements).

**USAR**: `/micro-date "<event>"`

**Output**: Verified date with source and confidence.

---

## MAIS+ Integration

```python
# MAIS+planificador - Pre-planning research
if needs_current_data:
    result = run_skill("mais-deepresearchmicro",
        query=f"current version and features of {framework}",
        max_sources=3
    )
    if result.gaps:
        plan.add_risk("DATA_GAP", result.gaps)

# MAIS+Analist - Quick technology check
if quick_assessment:
    result = run_skill("mais-deepresearchmicro",
        query=f"{tech} recent issues and changelog",
        max_time=120
    )
```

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
