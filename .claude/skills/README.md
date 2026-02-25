# SKILLS - MAIS+ Framework v10.0.0

Domain-specific capabilities invoked via `/skill-name` or Skill tool. 34 skills across 8 categories.

---

## Purpose

Skills provide focused, domain-specific knowledge and patterns for MAIS+ agents. Each skill encapsulates best practices, code patterns, and quality standards for its domain.

---

## Structure

Skills are individual markdown files invoked by agents during execution. Unlike agents (which execute tasks), skills provide knowledge and patterns.

```
Skills are invoked via:
1. /skill-name command
2. Skill tool from agents
3. Auto-routing (Legion agents)
```

---

## Skills Index

**Source of Truth**: [`.claude/core/index/skills.json`](../core/index/skills.json)

Total skills: 34 (see JSON index for full details by category)

### Categories
- **Frontend** (4): React, Vue, Angular, CSS, Tailwind, component patterns
- **Backend** (2): API, database, security, microservices, architecture
- **Languages** (4): TypeScript, Python, Java, JavaScript
- **Architecture** (3): Design system, architecture assessment, a11y
- **Ops** (4): SRE, observability, E2E testing, dashboard
- **Research** (5): Deep research, quick facts, ideation, planning
- **Automation** (11): Git, testing, quality, security, context, dashboard
- **Other** (2): Astro framework, frontend review

### Quick Reference
For detailed skill information with keywords, descriptions, and categories, consult:
```bash
.claude/core/index/skills.json
```

---

## Skill Contract

Each skill defines:

| Aspect | Description |
|--------|-------------|
| **Inputs** | Required parameters |
| **Outputs** | Generated artifacts |
| **Constraints** | Limitations and rules |
| **Quality Gates** | Success criteria |
| **Error Codes** | Failure conditions |

---

## Featured Skills

### mais-backend-mastery v2.1

**Capabilities**:
- OWASP Top 10 2025 compliance
- OAuth 2.1 + JWT implementation
- Argon2id password security
- N+1 prevention
- Circuit breaker, Saga patterns
- Connection pooling, caching

**Error Codes**: `BACK-ARCH-NO-DECISION`, `BACK-SEC-OWASP-FAIL`, `BACK-PERF-SLOW-QUERY`, `BACK-N+1-DETECTED`

---

### senior-architect v2.0

**Capabilities**:
- Living Architecture Oracle (C4 maps)
- Architecture Debt Tracker (credit score 300-850)
- ADL Auto-Generator
- Architecture Review Bot
- Anti-Pattern Library
- Template Library
- Refactor Estimator
- Risk Heatmap
- Pattern Recommender
- Tech Stack Compatibility Matrix

**Error Codes**: `ARCH-NO-STRUCTURE-DETECTED`, `ARCH-DEBT-TOO-HIGH`, `ARCH-CIRCULAR-DEPENDENCY`, `ARCH-GOD-CLASS`

---

### mais-deepresearch v2.0

**Capabilities**:
- Multi-Agent Research Dispatcher
- Source Credibility Scoring (Tier 1-4)
- Consensus & Contradiction Analysis
- Citation Manager (APA, MLA, Chicago, IEEE)
- Gap Analyzer

**Output**: `research-bible.md`, `research-bible.html`, `research-meta.json`, `consensus-matrix.json`, `citation-index.json`

---

### mais-dispatching-parallel-agents v3.0

**Capabilities**:
- Confidence Scoring (0-100)
- Execution Strategy Recommender
- Smart Load Balancer
- Task Queue Manager
- Retry Manager (3x, exponential backoff)
- Evidence Validator
- Result Consolidation

**Patterns**: `testByFile`, `testByDomain`, `codeByModule`, `apiByEndpoint`, `microservices`, `frontendRoutes`, `legion`

---

### mais-ops-reliability v2.1

**Capabilities**:
- SLO/SLI Definition Engine
- Error Budget Tracker
- Rollback Validator
- Incident Coordinator
- Friction Detector
- Auto-Runbook Generator
- Alert Fatigue Analyzer
- Dependency Risk Scorer

**Modes**: `assess`, `release`, `incident`, `friction`

---

### mais-planning-tools v1.0

**5 Tools**:
1. **Plan-Actual Tracker (GC1)**: Compare planned vs actual time
2. **Complexity Trend Analyzer (MR2)**: Detect scope creep
3. **Complexity-to-Scope Mapper (MR5)**: Map score to scope
4. **Complexity Score Caching (Gem 1)**: Cache for efficiency
5. **Spec Schema Validator (Gem 9)**: Validate spec structure

---

## MAIS+ Brandbook Integration

Skills that produce UI output follow MAIS+ design tokens:

**Color Palette**:
- `mais-navy`: #0B0B45 (dark background)
- `mais-blue`: #1E90FF (primary actions)
- `mais-cyan`: #00BFFF (info, highlights)
- `mais-green`: #32CD32 (success)
- `mais-lime`: #7FFF00 (warnings)

**Typography**: Avoid Inter/Roboto/Arial. Use Clash Display, Satoshi, Cormorant Garamond, DM Sans.

---

## Relationships

| Module | Relationship |
|--------|--------------|
| `agents/` | Agents invoke skills for domain tasks |
| `commands/` | Commands trigger skill execution via agents |
| `core/brandBook/` | Skills reference design tokens |
| `Framework/` | Skills write outputs here |

---

## Invocation

### Via Command
```
/skill:mais-backend-mastery
```

### Via Agent (automatic routing)
```javascript
// Legion agents auto-route based on task keywords
SCORE(skill, task) = (
  domain_match * 0.4 +
  file_type_match * 0.3 +
  keyword_density * 0.2 +
  priority_boost * 0.1
)

SELECT: skills WHERE SCORE >= 0.5, sorted DESC, limit 5
```

---

## Key Files

| Skill | Notable Features |
|-------|------------------|
| `mais-backend-mastery` | OWASP 2025, OAuth 2.1, Argon2id |
| `senior-architect` | 10 capabilities including debt tracker |
| `mais-deepresearch` | Multi-source with credibility scoring |
| `mais-dispatching-parallel-agents` | Parallel orchestration with retry |
| `changelog` | Zero dependencies, Windows compatible |

---

*MAIS+ Framework v10.0.0 | Skills Module*
