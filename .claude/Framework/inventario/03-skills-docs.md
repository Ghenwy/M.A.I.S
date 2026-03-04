# INVENTARIO MAIS+ FRAMEWORK - Skills y Documentacion

**Fecha**: 2026-03-04

---

## Skills (38)

### Frontend (4)

| Skill | Proposito | Referencias |
|-------|-----------|-------------|
| mais-frontend-design-patterns | React/Next.js patterns, hooks, composition | - |
| mais-shadcn-compact | shadcn/ui integration, components | components.md, patterns.md, quick-reference.md |
| mais-tailwind-complete | Tailwind v4, @theme directive | - |
| mais-frontend-slides | HTML slides, viewport fitting | REFERENCES.md |

### Backend (2)

| Skill | Proposito | Referencias |
|-------|-----------|-------------|
| mais-backend-mastery | API, DB, security, OWASP 2025 | REFERENCES.md |
| senior-backend | Production review, patterns | api_design_patterns.md, backend_security_practices.md, database_optimization_guide.md |

### Languages (5)

| Skill | Proposito | Referencias |
|-------|-----------|-------------|
| mais-typescript | Advanced TS, strict mode, patterns | REFERENCES.md |
| mais-python | Style, ruff, mypy, async | REFERENCES.md |
| mais-java | Spring Boot, JPA, WebFlux | spring-boot-setup.md, spring-security.md, jpa-optimization.md, testing-patterns.md, reactive-webflux.md |
| mais-js | Node.js, ES modules | - |
| **mais-telegram** | **Telegram bot daemon management** | **SKILL.md** |

### Architecture & Design (3)

| Skill | Proposito | Referencias |
|-------|-----------|-------------|
| senior-architect | Architecture assessment, ADR, debt tracking | architecture_patterns.md, system_design_workflows.md, tech_decision_guide.md |
| mais-design-system-intelligence | Design system, tokens | - |
| mais-ui-a11y-tools | A11y tools, WCAG compliance | - |

### Ops (3)

| Skill | Proposito | Referencias |
|-------|-----------|-------------|
| mais-ops-reliability | SRE, SLO/SLI, incident management | - |
| mais-ops-tools | Ops automation | - |
| mais-playwright | E2E testing, browser automation | REFERENCES.md |

### Research & Planning (5)

| Skill | Proposito | Referencias |
|-------|-----------|-------------|
| mais-deepresearch | Deep research, citations, consensus | PLAYBOOK.md |
| mais-deepresearchmicro | Quick facts, micro research | PLAYBOOK.md |
| mais-game-changing-features | 10x analysis, game-changers | README.md |
| mais-brainstorming | Ideation, creative sessions | README.md |
| mais-planning-tools | Plan tracking, complexity analysis | - |

### Automation & Tooling (13)

| Skill | Proposito | Referencias |
|-------|-----------|-------------|
| mais-dispatching-parallel-agents | Parallel execution, load balancing | - |
| mais-git-sync | Git synchronization, safe commits | SKILL.md |
| mais-github-actions | GitHub Actions API helper | SKILL.md |
| **mais-gitlab-actions** | **GitLab API v4 full operations** | **SKILL.md** |
| changelog | Git changelog generation | - |
| mais-code-analysis | Dead code, leak detection | - |
| mais-quality-tools | Test generation, coverage | - |
| mais-security-tools | Pentest, compliance scanning | - |
| mais-enhance | Prompt enhancement MAIS-PROMPTS | - |
| mais-learn | Extract learnings to memory | - |
| mais-context | Context management orchestrator | - |
| mais-dashboard | Dashboard launcher (Web/TUI) | - |
| remote-sync | Remote sync operations | SKILL.md |

### Other (3)

| Skill | Proposito | Referencias |
|-------|-----------|-------------|
| mais-astro | Astro framework, islands architecture | components.md, client-directives.md, content-collections.md, routing.md, ssr-adapters.md |
| **remote-monitor** | **Remote monitoring operations** | **SKILL.md** |
| senior-frontend | Senior frontend review and patterns | - |

---

## Detalle de Skills Principales

### mais-telegram (NUEVO v10.2.2)

**Contrato**:
- **Inputs**: Bot daemon commands (start/stop/status)
- **Outputs**: Bot status, session info
- **Capabilities**: Start/stop bot daemon, check status, manage Telegram <-> Claude sessions

### mais-frontend-design-patterns

**Contrato**:
- **Inputs**: Component type, props, patterns
- **Outputs**: React/TSX code with patterns
- **Patterns**: Composition, Compound Components, Render Props

**Capacidades**:
- Custom hooks (useToggle, useDebounce, useQuery)
- State management (Context + Reducer)
- Performance (Memoization, Code Splitting, Virtualization)
- A11y (Keyboard Nav, Focus Management)

### mais-backend-mastery

**Contrato**:
- **Inputs**: architecture_type, scale_target, stack_preference
- **Outputs**: ADR, API design, security guide, deployment strategy
- **Quality Gates**: p95 < 100ms, availability >= 99.9%, OWASP compliance

**Capacidades v2.0**:
- Endpoint Inventory (MAIS+ Contract Discovery)
- Architecture Patterns (CQRS, Event Sourcing, Saga, Circuit Breaker)
- Database Selection Guide
- Deployment Strategies (Blue-Green, Canary, Rolling, Feature Flags)

### senior-architect

**Capacidades v2.0**:
1. Living Architecture Oracle - Mapa C4 vivo
2. Architecture Debt Tracker - Credit score 300-850
3. ADL Auto-Generator - ADR desde lenguaje natural
4. Architecture Review Bot - Auto-review PRs
5. Anti-Pattern Library - Deteccion + fixes
6. Template Library - 10+ templates
7. Refactor Estimator - Estimacion rapida
8. Risk Heatmap - Visualizacion riesgo
9. Pattern Recommender - Recomendaciones contexto
10. Tech Stack Compatibility Matrix - Conflictos + paths

### mais-deepresearch

**Contrato**:
- **Inputs**: topic, depth (quick|standard|comprehensive), scope
- **Outputs**: research-bible.md, research-meta.json, consensus-matrix.json
- **Quality Gates**: min 5 sources, contradictions addressed, gaps documented

### mais-dispatching-parallel-agents

**Contrato**:
- **Inputs**: tasks[], scope, constraints, priority(P0-P3)
- **Outputs**: dispatch-plan.json, consolidation-report.md, metrics.json
- **Constraints**: MIN 3, MAX 7 agents, no file overlap

### mais-git-sync

**Contrato**:
- **Inputs**: commit message, files, push flag
- **Outputs**: commit hash, push status, sync report
- **Features**: JSON validation, issue sync, conventional commits

---

## Documentacion (352 archivos MD)

### CLAUDE Cascade (10 archivos)

| Archivo | Proposito |
|---------|-----------|
| .claude/CLAUDE.md | Source of Truth (SOT) |
| .claude/agents/CLAUDE.md | Indice agentes |
| .claude/commands/CLAUDE.md | Indice comandos |
| .claude/core/CLAUDE.md | Indice core |
| .claude/Framework/CLAUDE.md | Indice outputs |
| .claude/Memory/CLAUDE.md | Indice memoria |
| .claude/skills/CLAUDE.md | Indice skills |
| .claude/templates/CLAUDE.md | Indice templates |
| .claude/rules/rules.md | Reglas base |
| CLAUDE.md (root) | Root instructions |

### Reglas (5 archivos)

| Archivo | Proposito |
|---------|-----------|
| rules/rules.md | Reglas criticas NO negociables |
| rules/github-rules.md | Reglas operaciones GitHub |
| rules/slash-rules.md | Reglas slash commands (HR-001/002/003) |
| rules/auto-commit-rules.md | Reglas auto-commit |
| rules/README.md | Guia estructural |

### Telegram Documentation (3 archivos - NUEVO)

| Archivo | Proposito |
|---------|-----------|
| docs/ai/telegram-control/bot-setup-guide.md | Guia setup bot |
| docs/ai/telegram-control/implementation-spec.md | Spec tecnica |
| docs/ai/telegram-control/10x/session-1.md | Sesion analisis 10x |

### Templates

| Directorio | Contenido |
|------------|-----------|
| templates/memory/ | Plantillas 3-tier memory |
| templates/schemas/ | Plans, progress, specs |
| templates/prompts/ | Generation + operational prompts |
| templates/html/ | HTML layouts, snippets, starters |
| templates/errors/ | Codigos error |
| templates/pipeline/ | Pipeline templates |
| templates/plan-mode/ | Plan mode templates |

### Brandbook (1 archivo)

| Archivo | Contenido |
|---------|-----------|
| core/brandBook/MAIS-brandbook.md | Design tokens, colores, tipografia, dominios (product_ui, marketing) |

### Scope Matrix (1 archivo)

| Archivo | Contenido |
|---------|-----------|
| core/scopeMatrix/scope-matrix.md | Definiciones PoC, MVP, MVP+, Production, Enterprise |

---

## Metricas Documentacion

| Categoria | Archivos | Lineas est. |
|-----------|----------|-------------|
| Agent specs | 22 | ~4,500 |
| Command specs | 13 | ~2,600 |
| Skill specs | 40+ | ~13,000 |
| Core docs | 15 | ~3,000 |
| Rules | 5 | ~500 |
| Framework outputs | 25+ | ~5,000 |
| Templates | 100+ | ~20,000 |
| Telegram docs | 3 | ~1,000 |
| **Total** | **352** | **~66,133** |

---

*Generado por: mais_master_orchestrator*
*Actualizado: 2026-03-04*
