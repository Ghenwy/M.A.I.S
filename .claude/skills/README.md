# SKILLS - MAIS+ Framework v10.0.0

Domain-specific capabilities invoked via `/skill-name` or Skill tool. 32 skills across 8 categories.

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

## Skills (32) by Category

### Frontend (4)

| Skill | Purpose | Key Features |
|-------|---------|--------------|
| `mais-frontend-design-patterns` | React/Next.js patterns | Composition, hooks, state, performance, a11y |
| `mais-shadcn-compact` | shadcn/ui integration | Component patterns, theming |
| `mais-tailwind-complete` | Tailwind v4 mastery | @theme, tokens, responsive |
| `mais-frontend-slides` | HTML presentations | Viewport fitting, animations |

### Backend (2)

| Skill | Purpose | Key Features |
|-------|---------|--------------|
| `mais-backend-mastery` | API, DB, security | OWASP 2025, patterns, reliability |
| `senior-backend` | Production review | Architecture review, best practices |

### Languages (4)

| Skill | Purpose | Key Features |
|-------|---------|--------------|
| `mais-typescript` | Advanced TypeScript | Types, generics, patterns |
| `mais-python` | Python mastery | ruff, mypy, style |
| `mais-java` | Spring Boot | Enterprise patterns |
| `mais-js` | Node.js | Modern JS, async |

### Architecture & Design (3)

| Skill | Purpose | Key Features |
|-------|---------|--------------|
| `senior-architect` | Architecture assessment | C4 maps, debt tracking, ADRs, review bot |
| `mais-design-system-intelligence` | Design system | Tokens, components |
| `mais-ui-a11y-tools` | A11y tools | WCAG compliance, testing |

### Ops (3)

| Skill | Purpose | Key Features |
|-------|---------|--------------|
| `mais-ops-reliability` | SRE, observability | SLO/SLI, error budgets, runbooks |
| `mais-ops-tools` | Ops automation | Deployment, monitoring |
| `mais-playwright` | E2E testing | Browser automation, visual tests |

### Research & Planning (5)

| Skill | Purpose | Key Features |
|-------|---------|--------------|
| `mais-deepresearch` | Deep research | Multi-source, citations, consensus |
| `mais-deepresearchmicro` | Quick facts | Fast research snippets |
| `mais-game-changing-features` | 10x analysis | Innovation opportunities |
| `mais-brainstorming` | Ideation | Creative exploration |
| `mais-planning-tools` | Plan tracking | 5 tools: tracker, trends, mapper, cache, validator |

### Automation & Tooling (9)

| Skill | Purpose | Key Features |
|-------|---------|--------------|
| `mais-dispatching-parallel-agents` | Parallel execution | Load balancing, retry, synthesis |
| `changelog` | Git changelog | Auto-generation, quality gates |
| `mais-git-sync` | Safe git operations | Team-safe commits, fetch-before-push, conflict prevention |
| `mais-enhance` | MAIS-PROMPTS enhancement | Linear/ToT modes, auto-detection, force flags |
| `mais-learn` | Session learning | Memory extraction, K/P/N entries, heuristics engine |
| `mais-code-analysis` | Code analysis | Dead code, leaks, complexity |
| `mais-quality-tools` | Test generation | Coverage, quality gates |
| `mais-security-tools` | Security | Pentest, compliance, SAST |
| `mais-dashboard` | Dashboard launcher | Web/TUI mode selection, SSE |

### Mobile & Other (2)

| Skill | Purpose | Key Features |
|-------|---------|--------------|
| `mais-astro` | Astro framework | SSR, SSG, islands |
| (mobile via agents) | Mobile development | React Native, Flutter |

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
