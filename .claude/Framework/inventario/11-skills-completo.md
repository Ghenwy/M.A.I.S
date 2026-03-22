# MAIS+ Framework - Inventario Completo de Skills

**Generado**: 2026-02-27
**Version Framework**: v10.3.2
**Total Skills**: 30
**Nota**: mais-ops-tools, mais-dashboard, remote-monitor no existen en disco — removidos del inventario. 11 skills eliminados en audit: mais-astro, mais-java, mais-js, mais-python, mais-shadcn-compact, mais-frontend-slides, mais-brainstorming, senior-frontend, senior-backend, mais-enhance, mais-planning-tools.

---

## Frontend Skills (2)

### mais-frontend-design-patterns
**Tipo**: Frontend
**Invocacion**: /mais-frontend-design-patterns
**Proposito**: Frontend implementation skill for React/Next.js under MAIS+ identity. Build/refactor components, custom hooks, state management, performance-sensitive interfaces.
**Archivos**: SKILL.md
**Casos de uso**:
- Build reusable card and tabs system
- Refactor dashboard state with context + reducer
- Implement composition/compound patterns
- Keyboard/focus behavior
**Output**: Type-safe React components, hooks, patterns

### mais-tailwind-complete
**Tipo**: Frontend
**Invocacion**: /mais-tailwind-complete
**Proposito**: Tailwind CSS v4 engineering skill for migration, token generation, linting, dark-mode QA, bundle optimization under MAIS+ identity.
**Archivos**: SKILL.md
**Casos de uso**:
- Migrate tailwind config to v4 @theme
- Find dark-mode and JIT bloat issues
- AST-based linting, container-query suggestions
**Output**: migration-report.json, theme-output.css, lint-findings.json, dark-mode-report.json

---

## Backend Skills (1)

### mais-backend-mastery
**Tipo**: Backend
**Invocacion**: /mais-backend-mastery
**Proposito**: Backend mastery skill for senior engineers architecting scalable systems. APIs, security, databases, deployment.
**Archivos**: SKILL.md
**Casos de uso**:
- Microservices architecture, event-driven design
- OAuth 2.1 + JWT implementation
- PostgreSQL optimization, Redis caching
- CI/CD pipelines
**Output**: ADR, API design spec, security implementation guide, deployment strategy

---

## Language Skills (1)

### mais-typescript
**Tipo**: Language
**Invocacion**: /mais-typescript
**Proposito**: Master TypeScript's advanced type system including generics, conditional types, mapped types, template literals, utility types, type guards.
**Archivos**: SKILL.md, REFERENCES.md
**Casos de uso**:
- Implement complex type logic
- Create reusable type utilities
- Branded types for IDs
**Output**: Type-safe code, reusable type utilities

### mais-telegram (NUEVO v10.3.2)
**Tipo**: Language/Ops
**Invocacion**: /mais-telegram
**Proposito**: Telegram bot daemon management. Start/stop bot Gateway daemon for bidirectional control via Agent SDK. Shared session across Telegram + HTTP.
**Archivos**: SKILL.md
**Casos de uso**:
- Start/stop bot daemon
- Check bot status and health
- Manage Telegram <-> Claude sessions
**Output**: Bot status, session info, process health

---

## Architecture & Design Skills (3)

### senior-architect
**Tipo**: Architecture
**Invocacion**: /senior-architect
**Proposito**: Deep architecture assessment with debt tracking, ADRs, and system-level remediation. 10 capabilities.
**Archivos**: SKILL.md, references/architecture_patterns.md, references/system_design_workflows.md, references/tech_decision_guide.md
**Casos de uso**:
- Architecture debt assessment (credit score 300-850)
- ADR generation from natural language
- PR review automation
- Anti-pattern detection, pattern recommendation
**Output**: living-oracle.json, debt-tracker.json, ADRs, review-report.json, risk-heatmap.html

### mais-design-system-intelligence
**Tipo**: Architecture
**Invocacion**: /mais-design-system-intelligence
**Proposito**: Design-system strategy and UI/UX QA skill for web/mobile interfaces.
**Archivos**: SKILL.md
**Casos de uso**:
- Review dashboard before launch
- Define typography and color rules
- CSS architecture (BEM, SMACSS, CSS-in-JS)
**Output**: Design guidelines, CSS architecture patterns, compliance reports

### mais-ui-a11y-tools
**Tipo**: Architecture/Design
**Invocacion**: /mais-ui-a11y-tools
**Proposito**: UI/A11y tooling: contrast checker, RTL issue detector, focus visible checker.
**Archivos**: SKILL.md
**Casos de uso**:
- WCAG contrast validation
- RTL compatibility checking
- Focus accessibility audit
**Output**: JSON reports with findings and recommendations

---

## Ops/SRE Skills (3)

### mais-ops-reliability
**Tipo**: Ops
**Invocacion**: /mais-ops-reliability
**Proposito**: Reliability-first operations skill for SRE, observability, release safety, incident response.
**Archivos**: SKILL.md
**Casos de uso**:
- Pre-release reliability check
- Incident triage, SLO definition
- Observability gaps analysis
**Output**: reliability-decision.json, gap-analysis.json, action-plan.md

### mais-playwright
**Tipo**: Ops
**Invocacion**: /mais-playwright
**Proposito**: Browser automation with Playwright for E2E tests, form filling, screenshots, link checking.
**Archivos**: SKILL.md, REFERENCES.md
**Casos de uso**:
- E2E testing, screenshot capture
- Link checking, form automation
**Output**: playwright-report.json, screenshots/, structured logs

---

## Research & Planning Skills (3)

### mais-deepresearch
**Tipo**: Research
**Invocacion**: /mais-deepresearch
**Proposito**: Deep web research with sources, citations, consensus building. Multi-source verification, contradiction resolution.
**Archivos**: SKILL.md, PLAYBOOK.md
**Casos de uso**:
- Technology comparison, best practices
- Competitive analysis, framework evaluation
**Output**: research-bible.md, research-meta.json, consensus-matrix.json, citation-index.json

### mais-deepresearchmicro
**Tipo**: Research
**Invocacion**: /mais-deepresearchmicro
**Proposito**: Fast web research for planners. Quick facts, recent developments, data points.
**Archivos**: SKILL.md, PLAYBOOK.md
**Casos de uso**:
- Current version numbers, recent announcements
- Quick comparisons, pre-planning data
**Output**: research-micro.json, research-micro.md, gaps.json

### mais-game-changing-features
**Tipo**: Planning
**Invocacion**: /mais-game-changing-features
**Proposito**: 10x strategic product thinking. Guaranteed format: 4 game-changers + 6 mid-range + 10 gems.
**Archivos**: SKILL.md, README.md
**Casos de uso**:
- Product strategy sessions
- Feature brainstorming, competitive differentiation
**Output**: Structured feature list with strategic analysis

---

## Automation & Tooling Skills (17)

### mais-dispatching-parallel-agents
**Tipo**: Automation
**Invocacion**: /mais-dispatching-parallel-agents
**Proposito**: Parallel agent dispatch for MAIS+. 3+ independent tasks, load balancing, retry, result synthesis.
**Archivos**: SKILL.md
**Casos de uso**:
- Multi-file refactoring
- Parallel analysis tasks
**Output**: Agent results synthesis, metrics, conflict detection

### mais-git-sync
**Tipo**: Automation
**Invocacion**: /mais-git-sync
**Proposito**: Git synchronization skill for safe commits and push. Team collaboration safety.
**Archivos**: SKILL.md
**Casos de uso**:
- Commit with quality descriptions
- Safe push with conflict prevention
- Conventional Commits generation
**Output**: Commit hash, push status, sync report

### mais-github-actions (NUEVO v10.3.2)
**Tipo**: Automation
**Invocacion**: /mais-github-actions
**Proposito**: GitHub Actions API helper for workflow monitoring, issue management, PR operations.
**Archivos**: SKILL.md
**Casos de uso**:
- Monitor CI/CD workflows
- Manage issues, create PRs
- Automate GitHub operations
**Output**: Workflow status, issue updates, PR URLs

### changelog
**Tipo**: Automation
**Invocacion**: /changelog
**Proposito**: Generate or update changelog from git history with quality gates. FIFO 1000 lines.
**Archivos**: SKILL.md
**Casos de uso**:
- Generate changelog, validate commits
- Release notes generation
**Output**: .claude/CHANGELOG.md, release-notes.md

### mais-learn
**Tipo**: Automation
**Invocacion**: /mais-learn
**Proposito**: Extract learnings from session to MAIS+ memory system. Heuristics engine (ES/EN).
**Archivos**: SKILL.md
**Casos de uso**:
- Session ending with significant work
- After fixing bugs or successful implementations
**Output**: Entries in frameworkMemory.json (K-XXXXXX) and maisMemory.json (P/N-XXXXXX)

### mais-context
**Tipo**: Automation
**Invocacion**: /mais-context
**Proposito**: Context management orchestrator. Memory compression, TF-IDF search, context health.
**Archivos**: skill.md
**Casos de uso**:
- Context health status
- Memory compression, TF-IDF search
**Output**: Status reports, compression stats, search results

### mais-code-analysis
**Tipo**: Tooling
**Invocacion**: /mais-code-analysis
**Proposito**: Code analysis: dead code finder, memory leak detector, duplication finder.
**Archivos**: SKILL.md
**Casos de uso**:
- Dead code detection, memory leak identification
- Code duplication analysis
**Output**: JSON reports with findings

### mais-quality-tools
**Tipo**: Tooling
**Invocacion**: /mais-quality-tools
**Proposito**: QA tooling: test generation, flaky detection, mutation, coverage trends, quality scoring.
**Archivos**: SKILL.md
**Casos de uso**:
- AI test generation, flaky detection
- Coverage analysis, quality metrics
**Output**: JSON reports with QA metrics

### mais-security-tools
**Tipo**: Tooling
**Invocacion**: /mais-security-tools
**Proposito**: Security tooling: pentest executor, secrets drift, compliance evidence, CVE prioritizer, headers checker.
**Archivos**: SKILL.md
**Casos de uso**:
- Penetration testing, secrets drift
- CVE prioritization, compliance checking
**Output**: JSON reports with security findings

### mais-council
**Tipo**: Automation
**Invocacion**: /mais-council
**Proposito**: Multi-agent council debates with consensus building. 3-15 debate rounds, autonomous execution.
**Archivos**: SKILL.md
**Casos de uso**:
- Architecture decisions via debate
- Multi-perspective consensus building
**Output**: Consensus report with implementation

### mais-skill-creator
**Tipo**: Automation
**Invocacion**: /mais-skill-creator
**Proposito**: Create new MAIS+ skills from spec. Generates SKILL.md, references, contracts.
**Archivos**: SKILL.md
**Casos de uso**:
- Define and scaffold new domain skills
- Generate skill contracts and quality gates
**Output**: New skill directory with complete spec

### remote-sync (NUEVO v10.3.2)
**Tipo**: Automation
**Invocacion**: /remote-sync
**Proposito**: Remote sync operations for distributed framework usage.
**Archivos**: SKILL.md
**Casos de uso**:
- Remote synchronization
- Distributed framework management
**Output**: Sync status reports

---

## Skills Summary Table

| Skill | Tipo | Invocacion | Output Principal |
|-------|------|------------|------------------|
| mais-frontend-design-patterns | Frontend | /mais-frontend-design-patterns | React components, hooks |
| mais-tailwind-complete | Frontend | /mais-tailwind-complete | migration-report.json |
| mais-backend-mastery | Backend | /mais-backend-mastery | API specs, security guide |
| mais-typescript | Language | /mais-typescript | Type-safe code |
| **mais-telegram** | **Language/Ops** | **/mais-telegram** | **Bot status, sessions** |
| senior-architect | Architecture | /senior-architect | debt-tracker.json, ADRs |
| mais-design-system-intelligence | Architecture | /mais-design-system-intelligence | Design guidelines |
| mais-ui-a11y-tools | Architecture | /mais-ui-a11y-tools | A11y reports |
| mais-ops-reliability | Ops | /mais-ops-reliability | reliability-decision.json |
| mais-playwright | Ops | /mais-playwright | E2E reports |
| mais-deepresearch | Research | /mais-deepresearch | research-bible.md |
| mais-deepresearchmicro | Research | /mais-deepresearchmicro | research-micro.json |
| mais-game-changing-features | Planning | /mais-game-changing-features | 4+6+10 features |
| mais-dispatching-parallel-agents | Automation | /mais-dispatching-parallel-agents | Agent synthesis |
| mais-git-sync | Automation | /mais-git-sync | Commit, push status |
| **mais-github-actions** | **Automation** | **/mais-github-actions** | **Workflow status** |
| changelog | Automation | /changelog | CHANGELOG.md |
| mais-learn | Automation | /mais-learn | Memory entries |
| mais-context | Automation | /mais-context | Context status |
| mais-code-analysis | Tooling | /mais-code-analysis | Code analysis |
| mais-quality-tools | Tooling | /mais-quality-tools | QA reports |
| mais-security-tools | Tooling | /mais-security-tools | Security findings |
| **remote-sync** | **Automation** | **/remote-sync** | **Sync reports** |
| **mais-council** | **Automation** | **/mais-council** | **Consensus report** |
| **mais-skill-creator** | **Automation** | **/mais-skill-creator** | **Skill spec** |
| **mais-gitlab-actions** | **Automation** | **/mais-gitlab-actions** | **GitLab operations** |

---

## Skills by Category

| Categoria | Skills | Cantidad |
|-----------|--------|----------|
| Frontend | mais-frontend-design-patterns, mais-tailwind-complete | 2 |
| Backend | mais-backend-mastery | 1 |
| Languages | mais-typescript, mais-docs, mais-telegram | 3 |
| Architecture | senior-architect, mais-design-system-intelligence, mais-ui-a11y-tools | 3 |
| Ops/SRE | mais-ops-reliability, mais-playwright | 2 |
| Research/Planning | mais-deepresearch, mais-deepresearchmicro, mais-game-changing-features | 3 |
| Automation/Tooling | mais-dispatching-parallel-agents, mais-git-sync, mais-github-actions, mais-gitlab-actions, changelog, mais-learn, mais-context, mais-code-analysis, mais-quality-tools, mais-security-tools, remote-sync, mais-council, mais-skill-creator, mais-agent-studio, mais-agent-studiov2, mais-cleancode-enforcement | 16 |
| **Total** | | **30** |

---

## Statistics

| Metrica | Valor |
|---------|-------|
| Total skills | 30 |
| Con SKILL.md | 28 |
| Con description | 30 |
| Con IA-First Contract | 26 |
| Con Quality Gates | 26 |
| Con Error Codes | 26 |
| Nuevos en v10.3.2 | 5 (mais-telegram, mais-github-actions, remote-sync, mais-council, mais-skill-creator) |
| Eliminados en audit | 11 (mais-astro, mais-java, mais-js, mais-python, mais-shadcn-compact, mais-frontend-slides, mais-brainstorming, senior-frontend, senior-backend, mais-enhance, mais-planning-tools) |

---

## Common Patterns

### IA-First Contract Structure
Todos los skills siguen el patron:
- **Inputs**: Parametros requeridos y opcionales
- **Constraints**: Restricciones obligatorias
- **Outputs**: Entregables generados
- **Quality Gates**: Validaciones de calidad
- **Error Codes**: Codigos de error con acciones

### MAIS+ Brandbook Contract
Skills de UI/Frontend respetan:
- Dominio: `product_ui` | `marketing`
- Variantes (marketing): `general`, `developers`, `systems`, `administration`
- Modo: `light` | `dark`
- Tokens MAIS+: mais-navy, mais-blue, mais-cyan, mais-sky, mais-green, mais-lime, mais-ink, mais-white

### Workflow Phases
Skills siguen fases F0-F4 o F0-F5:
- **F0**: Discovery/Context
- **F1**: Analysis/Planning
- **F2**: Implementation
- **F3**: Validation/QA
- **F4**: Delivery/Documentation
- **F5**: (Opcional) Extended validation

---

*Informe generado: 2026-02-27*
*MAIS+ Framework v10.3.2*
