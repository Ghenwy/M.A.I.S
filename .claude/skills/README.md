# SKILLS - MAIS+ Framework v10.3.2

Domain-specific capabilities invoked via `/skill-name` or Skill tool. 37 skills across 8 categories.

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

Total skills: 37 (see JSON index for full details by category)

### Categories
- **Frontend** (4): React, Vue, Angular, CSS, Tailwind, component patterns
- **Backend** (2): API, database, security, microservices, architecture
- **Languages** (4): TypeScript, Python, Java, JavaScript
- **Architecture** (3): Design system, architecture assessment, a11y
- **Ops** (3): SRE, observability, E2E testing
- **Research** (5): Deep research, quick facts, ideation, planning
- **Automation** (12): Git, testing, quality, security, context, dashboard, telegram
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

## Key Files

| Skill | Notable Features |
|-------|------------------|
| `mais-backend-mastery` | OWASP 2025, OAuth 2.1, Argon2id |
| `senior-architect` | 10 capabilities including debt tracker |
| `mais-deepresearch` | Multi-source with credibility scoring |
| `changelog` | Zero dependencies, Windows compatible |

---

*MAIS+ Framework v10.3.2 | Skills Module*
