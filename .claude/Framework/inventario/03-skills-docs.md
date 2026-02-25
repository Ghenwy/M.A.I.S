# INVENTARIO MAIS+ FRAMEWORK - Skills y Documentacion

**Fecha**: 2026-02-19

---

## Skills (34)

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

### Languages (4)

| Skill | Proposito | Referencias |
|-------|-----------|-------------|
| mais-typescript | Advanced TS, strict mode, patterns | REFERENCES.md |
| mais-python | Style, ruff, mypy, async | REFERENCES.md |
| mais-java | Spring Boot, JPA, WebFlux | spring-boot-setup.md, spring-security.md, jpa-optimization.md, testing-patterns.md, reactive-webflux.md |
| mais-js | Node.js, ES modules | - |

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

### Automation & Tooling (7)

| Skill | Proposito | Referencias |
|-------|-----------|-------------|
| mais-dispatching-parallel-agents | Parallel execution, load balancing | - |
| changelog | Git changelog generation | - |
| mais-code-analysis | Dead code, leak detection | - |
| mais-quality-tools | Test generation, coverage | - |
| mais-security-tools | Pentest, compliance scanning | - |
| mais-astro | Astro framework, islands | components.md, client-directives.md, content-collections.md, routing.md, ssr-adapters.md |

---

## Detalle de Skills Principales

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

**Pattern Library**:
| Pattern | Confidence | Use Case |
|---------|------------|----------|
| testByFile | HIGH | Test failures by file |
| testByDomain | MED | Auth/data/ui tests |
| codeByModule | HIGH | Code errors by module |
| microservices | V-HIGH | Multi-service errors |
| legion | V-HIGH | Generic parallel |

### mais-ops-reliability

**Capacidades v2.1**:
1. SLO/SLI Definition Engine
2. Error Budget Tracker
3. Rollback Validator
4. Incident Coordinator
5. Friction Detector
6. Auto-Runbook Generator
7. Alert Fatigue Analyzer
8. Dependency Risk Scorer

---

## Documentacion (130 archivos MD)

### CLAUDE Cascade (8 archivos)

| Archivo | Proposito |
|---------|-----------|
| .claude/CLAUDE.md | Source of Truth (SOT) |
| .claude/agents/CLAUDE.md | Indice agentes |
| .claude/commands/CLAUDE.md | Indice comandos |
| .claude/core/CLAUDE.md | Indice core |
| .claude/Framework/CLAUDE.md | Indice outputs |
| .claude/Memory/CLAUDE.md | Indice memoria |
| .claude/skills/CLAUDE.md | Indice skills |
| .claude/rules/rules.md | Reglas base |

### Reglas (1 archivo)

| Archivo | Proposito |
|---------|-----------|
| rules/rules.md | Reglas criticas NO negociables |

### Templates

| Directorio | Contenido |
|------------|-----------|
| templates/agentMemory/ | Plantilla logs agentes |
| templates/frameworkMemory/ | Plantilla base conocimiento |
| templates/maisMemory/ | Plantilla patrones comportamiento |
| templates/plans/ | Plantillas planes implementacion |
| templates/progress/ | Plantillas tracking progreso |
| templates/specs/ | Plantillas especificaciones |
| templates/errors/ | Codigos error (ANALYST-*, FIXER-*, etc.) |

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

| Categoria | Archivos | Lineas |
|-----------|----------|--------|
| Agent specs | 21 | ~4,200 |
| Command specs | 9 | ~1,800 |
| Skill specs | 65 | ~13,000 |
| Core docs | 10 | ~2,000 |
| Rules | 2 | ~250 |
| Framework outputs | 12 | ~3,000 |
| Research | 9 | ~8,000 |
| **Total** | **130** | **33,358** |

---

*Generado por: mais_master_orchestrator*
