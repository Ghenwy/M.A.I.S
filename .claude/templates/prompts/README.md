# MAIS+ Prompts Library

**186 prompts** en 2 dominios: **generation** (147 HTML/CSS) y **operational** (39 MAIS-PROMPTS framework).

Machine-readable index: [prompts-index.json](prompts-index.json) | Acceptance criteria: [_standard.md](_standard.md) / [_standard-advanced.md](_standard-advanced.md) | Validation: `node validate-prompts.js`

---

## Quick Navigation by Tag

| Tag | Count | Description |
|-----|-------|-------------|
| html-css | 147 | HTML/CSS generation prompts (webpages + components) |
| audit | 18 | Security, schema, pipeline, code, dependency audits |
| testing | 6 | Test suites, mutation testing, performance profiling |
| documentation | 12 | Onboarding, context trees, technical docs, playbooks |
| architecture | 9 | Project audit, API design, cloud infra, feature plans, hardening, forensic, scripts |
| security | 4 | OWASP audit, CI/CD, cost optimization, dependency audit |
| database | 3 | Schema audit, migration plan, pipeline audit |
| design | 4 | Dashboards, brand book, WebOS specification |
| ai-agents | 3 | Agent audit, prompt performance, orchestration |
| chaining | 5 | Predefined prompt pipelines (see Chains section) |

## By Complexity

| Level | LOC Range | Gen Count | Op Count | Total |
|-------|-----------|-----------|----------|-------|
| Simple | <=50 | 50 (basic) | 0 | 50 |
| Standard | 51-150 | 53 (advanced) | 25 | 78 |
| Complex | 151-300 | 44 (ultra) | 10 | 54 |
| Enterprise | >300 | 0 | 3 | 3 |

---

## OPERATIONAL - MAIS-PROMPTS (39 prompts)

All operational prompts include INPUT_SCHEMA and OUTPUT_SCHEMA sections for chaining compatibility.

### Quality (5)

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 01 | [Test Suite Audit (Existing)](operational/quality/01-test-suite-audit-existing/prompt.md) | Plan Mode | Audita suite de tests existente: redundancias, duplicaciones, atomizacion. Produce mapa before/after y plan de refactoring. |
| 02 | [Test Suite Creation (Scratch)](operational/quality/02-test-suite-creation-scratch/prompt.md) | Plan Mode | Disena suite de tests desde cero con Three Ways coverage por frontera funcional. |
| 07 | [Code Review & Refactoring](operational/quality/07-code-review-refactoring/prompt.md) | Plan Mode | Code review quirurgico: violaciones clean code, anti-patterns, bottlenecks. Plan priorizado. |
| 23 | [Performance & Load Profiling](operational/quality/23-performance-load-profiling/prompt.md) | Plan Mode | Identifica cuellos de botella con baselines medidos y targets por capa. |
| 33 | [Mutation Testing Plan](operational/quality/33-mutation-testing-plan/prompt.md) | Plan Mode | Estrategia mutation testing: targets, operadores por lenguaje, thresholds, plan de rollout. |

### Architecture (9)

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 03 | [Project Audit (Complete)](operational/architecture/03-project-audit-complete/prompt.md) | Plan Mode | Auditoria completa: tech debt, bugs, cobertura, compatibilidad. Roadmap priorizado. |
| 04a | [API Design & Review](operational/architecture/04a-api-design-review/prompt.md) | Plan Mode | Disena o audita contratos API: consistencia, versionado, seguridad baseline. |
| 04b | [API Design Review (Hexagonal)](operational/architecture/04b-api-design-review-hexagonal/prompt.md) | Plan Mode | Extiende 04a verificando pureza de capas e inversion de dependencias. |
| 08 | [Feature Implementation Plan](operational/architecture/08-feature-implementation-plan/prompt.md) | Plan Mode | Planifica features respetando arquitectura existente con analisis de impacto. |
| 14 | [Cloud Infrastructure Review](operational/architecture/14-cloud-infrastructure-review/prompt.md) | Plan Mode | Audita drift de IaC, misconfiguraciones de seguridad, ineficiencias de coste. |
| 22 | [Universal Plan Execution v2](operational/architecture/22-universal-plan-execution/prompt.md) | Direct | Ejecuta cualquier plan MAIS-PROMPTS con loop de verificacion obligatorio. |
| 35 | [Project Polishing & Hardening DEEP](operational/architecture/35-project-polishing-hardening-deep/prompt.md) | Multi-Mode | Prompt maestro generico: 8 fases hardening paralelas, 9 artefactos concretos, 3 paths (Emergency/Production/Enterprise). |
| 36 | [Full Forensic Analysis](operational/architecture/36-full-forensic/prompt.md) | Plan Mode | Forense ENTERPRISE: unifica 5 audits (Project/Security/Dependency/Inventory/Cascade) en 12 fases, 15 artefactos. Auditoria completa sin auto-fix. |
| 37 | [Scripts Forensic Audit (Ultra)](operational/architecture/37-scripts-forensic-audit/prompt.md) | Plan Mode | Auditoria atomica de TODOS los scripts del framework: 12 dimensiones forenses, 166+ archivos, 68K+ LOC. Fixes copy-paste. Zero scripts skipped. |

### Security (4)

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 05 | [Security Audit](operational/security/05-security-audit/prompt.md) | Plan Mode | Auditoria OWASP Top 10 + superficie cloud. Findings P0-P3 con CVSS y remediacion. |
| 15 | [CI/CD Pipeline Audit](operational/security/15-cicd-pipeline-audit/prompt.md) | Plan Mode | Audita stages CI/CD, quality gates, secrets, rollback y cross-platform. |
| 24 | [Cost Optimization Audit](operational/security/24-cost-optimization-audit/prompt.md) | Plan Mode | Audita desperdicio de infraestructura por recurso con ahorro estimado. |
| 34 | [Dependency Audit](operational/security/34-dependency-audit/prompt.md) | Plan Mode | CVE scanning, license compliance, supply chain risk, remediation roadmap. |

### Database (3)

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 30 | [Database Schema Audit](operational/database/30-database-schema-audit/prompt.md) | Plan Mode | Analiza tablas, relaciones, indexes, constraints, normalizacion. Schema health score. |
| 31 | [Data Migration Plan](operational/database/31-data-migration-plan/prompt.md) | Plan Mode | Plan de migracion con fases, rollback strategy, zero-downtime approach. |
| 32 | [Data Pipeline Audit](operational/database/32-data-pipeline-audit/prompt.md) | Plan Mode | Audita ETL/ELT flows, data quality gates, monitoring, throughput, reliability. |

### AI Agents (3)

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 09 | [AI Framework Agent Audit](operational/ai-agents/09-ai-framework-agent-audit/prompt.md) | Plan Mode | Audita ecosistema de agentes: compatibilidad, spec drift, rendimiento. |
| 16 | [Prompt Agent Performance Audit](operational/ai-agents/16-prompt-agent-performance-audit/prompt.md) | Plan Mode | Audita ratio signal/noise, contradicciones, eficiencia de tokens. |
| 17 | [Multi-Agent Orchestration](operational/ai-agents/17-multi-agent-orchestration/prompt.md) | Plan Mode | Disena o audita roles de agentes, contratos de handoff, manejo de fallos. |

### Documentation (12)

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 10 | [Inventory Audit & Update](operational/documentation/10-inventory-audit-update/prompt.md) | Plan Mode | Verifica inventario de componentes vs filesystem real. |
| 11 | [CLAUDE.md & README Surgical Update](operational/documentation/11-claude-md-readme-surgical-update/prompt.md) | Plan Mode | Actualiza CLAUDE.md/READMEs preservando contenido valido. |
| 12 | [Project Onboarding Bootstrap](operational/documentation/12-project-onboarding-bootstrap/prompt.md) | Plan Mode | Genera context map compacto para inyeccion cold-start. |
| 13 | [Context Handoff & Session Summary](operational/documentation/13-context-handoff-session-summary/prompt.md) | Direct | Captura estado de sesion y genera documento de handoff. |
| 18 | [Playbook Creation](operational/documentation/18-playbook-creation/prompt.md) | Plan + Ask | Genera playbooks ejecutables con flujos verificados. |
| 20 | [Technical Docs Generation](operational/documentation/20-technical-docs-generation/prompt.md) | Plan + Edit | Genera ADRs, diagramas Mermaid, referencia API desde codigo real. |
| 21 | [Public Docs Generation](operational/documentation/21-public-docs-generation/prompt.md) | Plan + Ask | Genera docs para usuario final: quickstart, troubleshooting, FAQ. |
| 25 | [Onboarding Developer Guide](operational/documentation/25-onboarding-developer-guide/prompt.md) | Plan + Edit | Guia completa para productividad de nuevo developer en un dia. |
| 26 | [CLAUDE.md Cascade Audit v2](operational/documentation/26-claude-md-cascade-audit/prompt.md) | Plan Mode | Audita cascade context, coherencia entre niveles, conflictos. |
| 27 | [Project Context Tree Bootstrap v3](operational/documentation/27-project-context-tree-bootstrap/prompt.md) | Plan + Edit | Cascade + Context Tree JSON + scripts. Variante lightweight. |
| 27B | [Full Project Context Tree Bootstrap](operational/documentation/27b-full-project-context-tree-bootstrap/prompt.md) | Plan + Edit | Scope full-project con 5 componentes RAG y 6 passes validacion. |
| 27C | [Multi-Project Portfolio Context Tree](operational/documentation/27c-multi-project-portfolio-context-tree-bootstrap/prompt.md) | Plan + Edit | Portfolio N proyectos: L0/L1/L2, 7+ sistemas IA, sync+staleness. |

### Design (4)

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 06 | [Dashboard & Data Visualization](operational/design/06-dashboard-data-visualization/prompt.md) | Plan Mode | Audita dashboards: metricas, visualizacion, rendimiento, accesibilidad. |
| 19 | [Brand Book Generation](operational/design/19-brand-book-generation/prompt.md) | Plan + Ask | Extrae design system de codigo/URL real. Genera brand book tecnico. |
| 28 | [Dashboard Definitivo](operational/design/28-defDashboard/prompt.md) | Multi-Mode | Metric Map + modos AUDIT/DESIGN/GENERATE/FULL. Anti-triviality + A11y. |
| 29 | [WebOS Design & Architecture](operational/design/29-webos/prompt.md) | Plan Mode | WebOS completo: WM, VFS, 6 apps nativas, design system, roadmap Fases 0-8. |

---

## GENERATION - Webpages (63 prompts)

### Basic (22) - Standalone HTML, single output

| Vertical | Prompt | Tipo |
|----------|--------|------|
| Landing | [basic-landing.md](generation/webpages/basic/basic-landing.md) | Original |
| Blog | [blog.md](generation/webpages/basic/blog.md) | Original |
| Booking | [booking.md](generation/webpages/basic/booking.md) | Original |
| Community | [community.md](generation/webpages/basic/community.md) | Original |
| Corporate | [corpo.md](generation/webpages/basic/corpo.md) | Original |
| Directory | [directory.md](generation/webpages/basic/directory.md) | Original |
| E-commerce | [ecommerce.md](generation/webpages/basic/ecommerce.md) | Original |
| Media | [media.md](generation/webpages/basic/media.md) | Original |
| One-pager | [onepager.md](generation/webpages/basic/onepager.md) | Original |
| Portfolio | [portfolio.md](generation/webpages/basic/portfolio.md) | Original |
| SaaS | [saas.md](generation/webpages/basic/saas.md) | Original |
| Webapp | [webapp.md](generation/webpages/basic/webapp.md) | Original |
| Healthcare | [healthcare.md](generation/webpages/basic/healthcare.md) | New |
| Education | [education.md](generation/webpages/basic/education.md) | New |
| Finance | [finance.md](generation/webpages/basic/finance.md) | New |
| Real Estate | [real-estate.md](generation/webpages/basic/real-estate.md) | New |
| Fitness | [fitness.md](generation/webpages/basic/fitness.md) | New |
| Travel | [travel.md](generation/webpages/basic/travel.md) | New |
| Legal | [legal.md](generation/webpages/basic/legal.md) | New |
| Gaming | [gaming.md](generation/webpages/basic/gaming.md) | New |
| Government | [government.md](generation/webpages/basic/government.md) | New |
| Non-profit | [nonprofit.md](generation/webpages/basic/nonprofit.md) | New |

### Advanced (25) - 10 patterns per vertical, orchestrated

| Vertical | Prompt | Tipo |
|----------|--------|------|
| Landing | [basic-landing.md](generation/webpages/advanced/basic-landing.md) | Original |
| Blog | [blog.md](generation/webpages/advanced/blog.md) | Original |
| Booking | [booking.md](generation/webpages/advanced/booking.md) | Original |
| Community | [community.md](generation/webpages/advanced/community.md) | Original |
| Corporate | [corpo.md](generation/webpages/advanced/corpo.md) | Original |
| Dashboards | [dashboards.md](generation/webpages/advanced/dashboards.md) | Original |
| Directory | [directory.md](generation/webpages/advanced/directory.md) | Original |
| E-commerce | [ecommerce.md](generation/webpages/advanced/ecommerce.md) | Original |
| Entertainment | [entertainment.md](generation/webpages/advanced/entertainment.md) | Original |
| Media | [media.md](generation/webpages/advanced/media.md) | Original |
| One-pager | [onepager.md](generation/webpages/advanced/onepager.md) | Original |
| Portfolio | [portfolio.md](generation/webpages/advanced/portfolio.md) | Original |
| Restaurant | [restaurant-delivery.md](generation/webpages/advanced/restaurant-delivery.md) | Original |
| SaaS | [saas.md](generation/webpages/advanced/saas.md) | Original |
| Webapp | [webapp.md](generation/webpages/advanced/webapp.md) | Original |
| Healthcare | [healthcare.md](generation/webpages/advanced/healthcare.md) | New |
| Education | [education.md](generation/webpages/advanced/education.md) | New |
| Finance | [finance.md](generation/webpages/advanced/finance.md) | New |
| Real Estate | [real-estate.md](generation/webpages/advanced/real-estate.md) | New |
| Fitness | [fitness.md](generation/webpages/advanced/fitness.md) | New |
| Travel | [travel.md](generation/webpages/advanced/travel.md) | New |
| Legal | [legal.md](generation/webpages/advanced/legal.md) | New |
| Gaming | [gaming.md](generation/webpages/advanced/gaming.md) | New |
| Government | [government.md](generation/webpages/advanced/government.md) | New |
| Non-profit | [nonprofit.md](generation/webpages/advanced/nonprofit.md) | New |

### Ultra (16) - Premium m1..m10 variants, anti-triviality enforced

| Vertical | Prompt | Tipo |
|----------|--------|------|
| Corporate | [corpo.md](generation/webpages/ultra/corpo.md) | Original |
| Dashboards | [dashboards.md](generation/webpages/ultra/dashboards.md) | Original |
| E-commerce | [ecommerce.md](generation/webpages/ultra/ecommerce.md) | Original |
| Landing | [landing.md](generation/webpages/ultra/landing.md) | Original |
| SaaS | [saas.md](generation/webpages/ultra/saas.md) | Original |
| Webapp | [webapp.md](generation/webpages/ultra/webapp.md) | Original |
| Healthcare | [healthcare.md](generation/webpages/ultra/healthcare.md) | New |
| Education | [education.md](generation/webpages/ultra/education.md) | New |
| Finance | [finance.md](generation/webpages/ultra/finance.md) | New |
| Real Estate | [real-estate.md](generation/webpages/ultra/real-estate.md) | New |
| Fitness | [fitness.md](generation/webpages/ultra/fitness.md) | New |
| Travel | [travel.md](generation/webpages/ultra/travel.md) | New |
| Legal | [legal.md](generation/webpages/ultra/legal.md) | New |
| Gaming | [gaming.md](generation/webpages/ultra/gaming.md) | New |
| Government | [government.md](generation/webpages/ultra/government.md) | New |
| Non-profit | [nonprofit.md](generation/webpages/ultra/nonprofit.md) | New |

---

## GENERATION - Components (84 prompts)

### Basic (28) - Single output, 5 core states

| Component | Prompt | Tipo |
|-----------|--------|------|
| Accordion | [accordion.md](generation/components/basic/accordion.md) | Original |
| Badges | [badges.md](generation/components/basic/badges.md) | Original |
| Buttons | [buttons.md](generation/components/basic/buttons.md) | Original |
| Cards | [cards.md](generation/components/basic/cards.md) | Original |
| Dropdowns | [dropdowns.md](generation/components/basic/dropdowns.md) | Original |
| Forms | [forms.md](generation/components/basic/forms.md) | Original |
| Inputs | [inputs.md](generation/components/basic/inputs.md) | Original |
| Modals | [modals.md](generation/components/basic/modals.md) | Original |
| Navigation | [navigation.md](generation/components/basic/navigation.md) | Original |
| Progress | [progress.md](generation/components/basic/progress.md) | Original |
| Tables | [tables.md](generation/components/basic/tables.md) | Original |
| Tabs | [tabs.md](generation/components/basic/tabs.md) | Original |
| Toasts | [toasts.md](generation/components/basic/toasts.md) | Original |
| Sliders | [sliders.md](generation/components/basic/sliders.md) | New |
| Charts | [charts.md](generation/components/basic/charts.md) | New |
| Calendars | [calendars.md](generation/components/basic/calendars.md) | New |
| File Upload | [file-upload.md](generation/components/basic/file-upload.md) | New |
| Rating | [rating.md](generation/components/basic/rating.md) | New |
| Pagination | [pagination.md](generation/components/basic/pagination.md) | New |
| Tooltips | [tooltips.md](generation/components/basic/tooltips.md) | New |
| Steppers | [steppers.md](generation/components/basic/steppers.md) | New |
| Timelines | [timelines.md](generation/components/basic/timelines.md) | New |
| Avatars | [avatars.md](generation/components/basic/avatars.md) | New |
| Sidebars | [sidebars.md](generation/components/basic/sidebars.md) | New |
| Search | [search.md](generation/components/basic/search.md) | New |
| Notifications | [notifications.md](generation/components/basic/notifications.md) | New |
| Breadcrumbs | [breadcrumbs.md](generation/components/basic/breadcrumbs.md) | New |
| Color Picker | [color-picker.md](generation/components/basic/color-picker.md) | New |

### Advanced (28) - Full state matrix + animations + keyboard nav

| Component | Prompt | Tipo |
|-----------|--------|------|
| Accordion | [accordion.md](generation/components/advanced/accordion.md) | Original |
| Badges | [badges.md](generation/components/advanced/badges.md) | Original |
| Buttons | [buttons.md](generation/components/advanced/buttons.md) | Original |
| Cards | [cards.md](generation/components/advanced/cards.md) | Original |
| Dropdowns | [dropdowns.md](generation/components/advanced/dropdowns.md) | Original |
| Forms | [forms.md](generation/components/advanced/forms.md) | Original |
| Inputs | [inputs.md](generation/components/advanced/inputs.md) | Original |
| Modals | [modals.md](generation/components/advanced/modals.md) | Original |
| Navigation | [navigation.md](generation/components/advanced/navigation.md) | Original |
| Progress | [progress.md](generation/components/advanced/progress.md) | Original |
| Tables | [tables.md](generation/components/advanced/tables.md) | Original |
| Tabs | [tabs.md](generation/components/advanced/tabs.md) | Original |
| Toasts | [toasts.md](generation/components/advanced/toasts.md) | Original |
| Sliders | [sliders.md](generation/components/advanced/sliders.md) | New |
| Charts | [charts.md](generation/components/advanced/charts.md) | New |
| Calendars | [calendars.md](generation/components/advanced/calendars.md) | New |
| File Upload | [file-upload.md](generation/components/advanced/file-upload.md) | New |
| Rating | [rating.md](generation/components/advanced/rating.md) | New |
| Pagination | [pagination.md](generation/components/advanced/pagination.md) | New |
| Tooltips | [tooltips.md](generation/components/advanced/tooltips.md) | New |
| Steppers | [steppers.md](generation/components/advanced/steppers.md) | New |
| Timelines | [timelines.md](generation/components/advanced/timelines.md) | New |
| Avatars | [avatars.md](generation/components/advanced/avatars.md) | New |
| Sidebars | [sidebars.md](generation/components/advanced/sidebars.md) | New |
| Search | [search.md](generation/components/advanced/search.md) | New |
| Notifications | [notifications.md](generation/components/advanced/notifications.md) | New |
| Breadcrumbs | [breadcrumbs.md](generation/components/advanced/breadcrumbs.md) | New |
| Color Picker | [color-picker.md](generation/components/advanced/color-picker.md) | New |

### Ultra (28) - Anti-triviality, signature animations, m1..m10

| Component | Prompt | Tipo |
|-----------|--------|------|
| Accordion | [accordion.md](generation/components/ultra/accordion.md) | Restored |
| Badges | [badges.md](generation/components/ultra/badges.md) | Restored |
| Buttons | [buttons.md](generation/components/ultra/buttons.md) | Original |
| Cards | [cards.md](generation/components/ultra/cards.md) | Original |
| Dropdowns | [dropdowns.md](generation/components/ultra/dropdowns.md) | Restored |
| Forms | [forms.md](generation/components/ultra/forms.md) | Original |
| Inputs | [inputs.md](generation/components/ultra/inputs.md) | Original |
| Modals | [modals.md](generation/components/ultra/modals.md) | Original |
| Navigation | [navigation.md](generation/components/ultra/navigation.md) | Restored |
| Progress | [progress.md](generation/components/ultra/progress.md) | Restored |
| Tables | [tables.md](generation/components/ultra/tables.md) | Restored |
| Tabs | [tabs.md](generation/components/ultra/tabs.md) | Restored |
| Toasts | [toasts.md](generation/components/ultra/toasts.md) | Original |
| Sliders | [sliders.md](generation/components/ultra/sliders.md) | New |
| Charts | [charts.md](generation/components/ultra/charts.md) | New |
| Calendars | [calendars.md](generation/components/ultra/calendars.md) | New |
| File Upload | [file-upload.md](generation/components/ultra/file-upload.md) | New |
| Rating | [rating.md](generation/components/ultra/rating.md) | New |
| Pagination | [pagination.md](generation/components/ultra/pagination.md) | New |
| Tooltips | [tooltips.md](generation/components/ultra/tooltips.md) | New |
| Steppers | [steppers.md](generation/components/ultra/steppers.md) | New |
| Timelines | [timelines.md](generation/components/ultra/timelines.md) | New |
| Avatars | [avatars.md](generation/components/ultra/avatars.md) | New |
| Sidebars | [sidebars.md](generation/components/ultra/sidebars.md) | New |
| Search | [search.md](generation/components/ultra/search.md) | New |
| Notifications | [notifications.md](generation/components/ultra/notifications.md) | New |
| Breadcrumbs | [breadcrumbs.md](generation/components/ultra/breadcrumbs.md) | New |
| Color Picker | [color-picker.md](generation/components/ultra/color-picker.md) | New |

---

## Chains / Pipelines

Predefined prompt chains connecting multiple operational prompts in sequence. See [chaining/README.md](chaining/README.md) for full documentation and [chaining/chain-schema.json](chaining/chain-schema.json) for the schema definition.

| Pipeline | Steps | Duration | Use Case |
|----------|-------|----------|----------|
| [Full Audit](chaining/pipelines/full-audit.json) | Security -> Code Review -> Test Audit -> Dependency Audit | 3-5h | Complete project audit |
| [New Feature](chaining/pipelines/new-feature.json) | Feature Plan -> Execution -> Test Creation -> Code Review | 2-4h | End-to-end feature development |
| [Onboarding](chaining/pipelines/onboarding.json) | Project Audit -> Context Tree + Onboarding (parallel) -> Dev Guide | 1-2h | New team member onboarding |
| [Security Hardening](chaining/pipelines/security-hardening.json) | Security -> Dependencies + CI/CD (parallel) -> Cost | 3-5h | Comprehensive security hardening |
| [Database Lifecycle](chaining/pipelines/database-lifecycle.json) | Schema Audit -> Migration Plan -> Pipeline Audit | 2-3h | Database lifecycle management |

---

## Usage Modes

| Modo | Descripcion | Count |
|------|-------------|-------|
| Plan Mode | Explorar, analizar, planificar antes de actuar | 25 |
| Plan + Ask | Planificar con preguntas interactivas al usuario | 3 |
| Plan + Edit | Planificar y editar archivos directamente | 5 |
| Direct | Ejecucion directa sin fase de planificacion | 2 |
| Multi-Mode | Multiples modos disponibles (AUDIT/DESIGN/GENERATE/FULL) | 2 |
| Basic v2.0 | Generacion HTML standalone, output unico | 50 |
| Advanced | Generacion con 10 patterns por vertical, orchestrated | 53 |
| Ultra | Generacion premium m1..m10, anti-triviality | 44 |

---

## Statistics

| Metric | Value |
|--------|-------|
| Total prompts | 186 |
| Generation domain | 147 |
| Operational domain | 39 |
| Webpage verticals (basic) | 22 |
| Webpage verticals (advanced) | 25 |
| Webpage verticals (ultra) | 16 |
| Component types (basic) | 28 |
| Component types (advanced) | 28 |
| Component types (ultra) | 28 |
| Operational categories | 7 (quality, architecture, security, database, ai-agents, documentation, design) |
| Predefined chains | 5 |
| I/O schemas (operational) | 38/38 |
| Validation script | validate-prompts.js (--enrich for metadata) |
| Schema version | 2.0.0 |

---

*MAIS+ Framework v10.3.2 / 186 prompts / 2 dominios / 5 chains / 2026-03-09*
