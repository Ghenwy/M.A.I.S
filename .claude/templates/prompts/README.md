# MAIS+ Prompts Library

97 prompts en 2 dominios: **generation** (HTML/CSS) y **operational** (MAIS-PROMPTS framework).

Machine-readable index: [prompts-index.json](prompts-index.json) / Acceptance criteria: [_standard.md](_standard.md)

---

## OPERATIONAL - MAIS-PROMPTS (32 prompts)

### Quality

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 01 | [Test Suite Audit (Existing)](operational/quality/01-test-suite-audit-existing/prompt.md) | Plan Mode | Audita suite de tests existente: redundancias, duplicaciones, atomizacion. Produce mapa before/after y plan de refactoring. |
| 02 | [Test Suite Creation (Scratch)](operational/quality/02-test-suite-creation-scratch/prompt.md) | Plan Mode | Disena suite de tests desde cero con Three Ways coverage por frontera funcional. Infiere stack del codigo existente. |
| 07 | [Code Review & Refactoring](operational/quality/07-code-review-refactoring/prompt.md) | Plan Mode | Code review quirurgico: violaciones clean code, anti-patterns, bottlenecks de rendimiento. Plan de accion priorizado. |
| 23 | [Performance & Load Profiling](operational/quality/23-performance-load-profiling/prompt.md) | Plan Mode | Identifica cuellos de botella con baselines medidos y targets por capa (DB, API, frontend, red). |

### Architecture

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 03 | [Project Audit (Complete)](operational/architecture/03-project-audit-complete/prompt.md) | Plan Mode | Auditoria completa: tech debt, bugs, cobertura, compatibilidad. Roadmap priorizado con acceptance criteria. |
| 04a | [API Design & Review](operational/architecture/04a-api-design-review/prompt.md) | Plan Mode | Disena o audita contratos API: consistencia, versionado, seguridad baseline, readiness de integracion. |
| 04b | [API Design Review (Hexagonal)](operational/architecture/04b-api-design-review-hexagonal/prompt.md) | Plan Mode | Extiende 04a verificando pureza de capas, inversion de dependencias y compliance Clean Architecture. |
| 08 | [Feature Implementation Plan](operational/architecture/08-feature-implementation-plan/prompt.md) | Plan Mode | Planifica features respetando arquitectura existente con analisis de impacto y estrategia de tests. |
| 14 | [Cloud Infrastructure Review](operational/architecture/14-cloud-infrastructure-review/prompt.md) | Plan Mode | Audita drift de IaC, misconfiguraciones de seguridad, ineficiencias de coste. Plan de remediacion con ratio esfuerzo/riesgo. |
| 22 | [Universal Plan Execution v2](operational/architecture/22-universal-plan-execution/prompt.md) | Direct | Ejecuta cualquier plan MAIS-PROMPTS con loop de verificacion obligatorio. Solo marca DONE con evidencia verificada. |

### Security

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 05 | [Security Audit](operational/security/05-security-audit/prompt.md) | Plan Mode | Auditoria OWASP Top 10 + superficie cloud (IAM, storage, secrets). Findings P0-P3 con CVSS y plan de remediacion. |
| 15 | [CI/CD Pipeline Audit](operational/security/15-cicd-pipeline-audit/prompt.md) | Plan Mode | Disena o audita stages de CI/CD, quality gates, gestion de secrets, rollback y compatibilidad cross-platform. |
| 24 | [Cost Optimization Audit](operational/security/24-cost-optimization-audit/prompt.md) | Plan Mode | Audita desperdicio de infraestructura por recurso con ahorro estimado y ratio savings/risk por optimizacion. |

### AI Agents

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 09 | [AI Framework Agent Audit](operational/ai-agents/09-ai-framework-agent-audit/prompt.md) | Plan Mode | Audita ecosistema de agentes: compatibilidad, puntos de friccion, spec drift, rendimiento por flujo. |
| 16 | [Prompt Agent Performance Audit](operational/ai-agents/16-prompt-agent-performance-audit/prompt.md) | Plan Mode | Audita ratio signal/noise, contradicciones, duplicaciones y eficiencia de tokens por prompt/command/skill. |
| 17 | [Multi-Agent Orchestration](operational/ai-agents/17-multi-agent-orchestration/prompt.md) | Plan Mode | Disena o audita roles de agentes, contratos de handoff, manejo de fallos y coste por flujo. |

### Documentation

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 10 | [Inventory Audit & Update](operational/documentation/10-inventory-audit-update/prompt.md) | Plan Mode | Verifica inventario de componentes vs filesystem real: entradas obsoletas, rutas rotas, componentes sin registrar. |
| 11 | [CLAUDE.md & README Surgical Update](operational/documentation/11-claude-md-readme-surgical-update/prompt.md) | Plan Mode | Actualiza CLAUDE.md/READMEs quirurgicamente preservando contenido valido. Verifica coherencia de cascade. |
| 12 | [Project Onboarding Bootstrap](operational/documentation/12-project-onboarding-bootstrap/prompt.md) | Plan Mode | Analiza proyecto y genera context map compacto para inyeccion cold-start en nueva sesion Claude Code. |
| 13 | [Context Handoff & Session Summary](operational/documentation/13-context-handoff-session-summary/prompt.md) | Direct | Captura estado de sesion (decisiones, cambios, pendientes, riesgos) y genera documento de handoff. |
| 18 | [Playbook Creation](operational/documentation/18-playbook-creation/prompt.md) | Plan + Ask | Genera playbooks ejecutables con flujos verificados por Playwright y grafo de dependencias entre acciones. |
| 20 | [Technical Docs Generation](operational/documentation/20-technical-docs-generation/prompt.md) | Plan + Edit | Genera ADRs, diagramas Mermaid, referencia API desde codigo real. Cada claim referencia linea de codigo o test. |
| 21 | [Public Docs Generation](operational/documentation/21-public-docs-generation/prompt.md) | Plan + Ask | Genera docs para usuario final: quickstart, troubleshooting, FAQ. Pasos verificados via Playwright. |
| 25 | [Onboarding Developer Guide](operational/documentation/25-onboarding-developer-guide/prompt.md) | Plan + Edit | Genera guia completa para productividad de nuevo developer en un dia con setup, arquitectura y workflow verificados. |
| 26 | [CLAUDE.md Cascade Audit v2](operational/documentation/26-claude-md-cascade-audit/prompt.md) | Plan Mode | Audita sistema de cascade context, verifica coherencia entre niveles, mapea conflictos, optimiza navegacion. |
| 27 | [Project Context Tree Bootstrap v3](operational/documentation/27-project-context-tree-bootstrap/prompt.md) | Plan + Edit | Cascade + Context Tree JSON + scripts cross-platform. IGNORE_PATTERNS, deteccion sistema existente, EVIDENCE RULE, 6 passes validacion. Variante lightweight (sin RAG). |
| 27B | [Project Context Tree Bootstrap -- Full Project](operational/documentation/27b-full-project-context-tree-bootstrap/prompt.md) | Plan + Edit | Scope full-project con IGNORE_PATTERNS, deteccion de tipo/sistema existente, 5 componentes RAG, suite de tests >= 15 y 6 passes de validacion. |
| 27C | [Multi-Project Portfolio Context Tree Bootstrap](operational/documentation/27c-multi-project-portfolio-context-tree-bootstrap/prompt.md) | Plan + Edit | Orquestacion portfolio N proyectos: L0/L1/L2 tres capas, deteccion 7+ sistemas IA, 5 RAG portfolio, sync+staleness, 12+ tests, 6 passes validacion. |

### Design

| # | Prompt | Modo | Resumen |
|---|--------|------|---------|
| 06 | [Dashboard & Data Visualization](operational/design/06-dashboard-data-visualization/prompt.md) | Plan Mode | Disena o audita dashboards: relevancia de metricas, tipos de visualizacion, rendimiento de queries, accesibilidad. |
| 19 | [Brand Book Generation](operational/design/19-brand-book-generation/prompt.md) | Plan + Ask | Extrae design system (color, tipografia, spacing) de codigo/URL real usando Playwright. Genera brand book tecnico verificado. |
| 28 | [Dashboard Definitivo — Estrategia, Auditoria y Generacion](operational/design/28-defDashboard/prompt.md) | AUDIT/DESIGN/GENERATE/FULL | Fusion definitiva: Metric Map obligatorio antes de generar HTML. Modos AUDIT, DESIGN, GENERATE y FULL encadenado. Anti-triviality + A11y + budgets + QA Delta. |
| 29 | [WebOS Design & Architecture Specification](operational/design/29-webos/prompt.md) | Plan Mode | Especifica un WebOS completo: WM, VFS, 6 apps nativas (Explorer, Terminal, Editor, Viewer, Calc, Monitor), design system MAIS product_ui, tokens light/dark, componentes con interfaces TypeScript, roadmap Fases 0-8 con acceptance tests y risk register. |

---

## GENERATION - Webpages (33 prompts)

### Basic (12) - Standalone HTML, single output

| Vertical | Prompt | Resumen |
|----------|--------|---------|
| Landing | [basic-landing.md](generation/webpages/basic/basic-landing.md) | Lead capture, hero + CTA, formulario basico |
| Blog | [blog.md](generation/webpages/basic/blog.md) | Layout de articulos, cards, sidebar |
| Booking | [booking.md](generation/webpages/basic/booking.md) | Reservas, calendario, disponibilidad |
| Community | [community.md](generation/webpages/basic/community.md) | Foro, Q&A, directorio de miembros |
| Corporate | [corpo.md](generation/webpages/basic/corpo.md) | Pagina corporativa: about, servicios, equipo |
| Directory | [directory.md](generation/webpages/basic/directory.md) | Listados, busqueda, comparativas |
| E-commerce | [ecommerce.md](generation/webpages/basic/ecommerce.md) | Producto, carrito, checkout |
| Media | [media.md](generation/webpages/basic/media.md) | Noticias, galeria, paywall, video |
| One-pager | [onepager.md](generation/webpages/basic/onepager.md) | Single page, scroll, secciones |
| Portfolio | [portfolio.md](generation/webpages/basic/portfolio.md) | Showcase de proyectos, galeria, contacto |
| SaaS | [saas.md](generation/webpages/basic/saas.md) | Pricing, features, signup, trial |
| Webapp | [webapp.md](generation/webpages/basic/webapp.md) | Dashboard, login, tablas, formularios |

### Advanced (15) - 10 patterns per vertical, orchestrated

| Vertical | Prompt | Patterns |
|----------|--------|----------|
| Landing | [basic-landing.md](generation/webpages/advanced/basic-landing.md) | Lead capture / Launch / Event / Webinar / Magnet / Pricing / Coming soon / Thank you / Sales / Squeeze |
| Blog | [blog.md](generation/webpages/advanced/blog.md) | Article / List / Archive / Author / Search / Featured / Sidebar / Full-width / Magazine / Minimal |
| Booking | [booking.md](generation/webpages/advanced/booking.md) | Calendar / Availability / Room / Guest / Payment / Confirmation / Cancellation / Management / Reviews / Loyalty |
| Community | [community.md](generation/webpages/advanced/community.md) | Forum / Q&A / Directory / Feed / Topics / Profiles / Moderation / Notifications / Reputation / Messaging |
| Corporate | [corpo.md](generation/webpages/advanced/corpo.md) | Homepage / About / Services / Team / Contact / Careers / Cases / Testimonials / FAQ / Privacy |
| Dashboards | [dashboards.md](generation/webpages/advanced/dashboards.md) | Executive / Analytics / CRM / Marketing / P&L / Operations / Support / Security / HR / Project |
| Directory | [directory.md](generation/webpages/advanced/directory.md) | Listing / Comparison / Search / Map / Reviews / Price / Matrix / Location / Category / Sponsored |
| E-commerce | [ecommerce.md](generation/webpages/advanced/ecommerce.md) | Product / Category / Cart / Checkout / Account / Wishlist / Comparison / Search / Confirmation / Reviews |
| Entertainment | [entertainment.md](generation/webpages/advanced/entertainment.md) | Events / Detail / Venue / Tickets / Artist / Schedule / Membership / Gallery / News / Support |
| Media | [media.md](generation/webpages/advanced/media.md) | Article / Multimedia / Trending / Author / Newsletter / Paywall / Comments / Related / Breaking / Hub |
| One-pager | [onepager.md](generation/webpages/advanced/onepager.md) | Personal / Event / Spotlight / Campaign / Seasonal / Mobile / Parallax / Video / Minimal / Manifesto |
| Portfolio | [portfolio.md](generation/webpages/advanced/portfolio.md) | Home / Gallery / Case study / About / Services / Resume / Contact / Testimonials / Speaking / Lead capture |
| Restaurant | [restaurant-delivery.md](generation/webpages/advanced/restaurant-delivery.md) | Home / Menu / Detail / Cart / Checkout / Tracking / Pickup / Coupons / Reviews / Account |
| SaaS | [saas.md](generation/webpages/advanced/saas.md) | Pricing / Comparison / Signup / Trial / Onboarding / Billing / Dashboard / Marketplace / API / Status |
| Webapp | [webapp.md](generation/webpages/advanced/webapp.md) | Dashboard / Login / Signup / Profile / Settings / Notifications / Table / Form wizard / Modals / Empty states |

### Ultra (6) - Premium m1..m10 variants, anti-triviality enforced

| Vertical | Prompt | Resumen |
|----------|--------|---------|
| Corporate | [corpo.md](generation/webpages/ultra/corpo.md) | 10 variantes premium con layout unico, signature component, QA patch |
| Dashboards | [dashboards.md](generation/webpages/ultra/dashboards.md) | 10 variantes de dashboard con metricas reales, charts, product_ui |
| E-commerce | [ecommerce.md](generation/webpages/ultra/ecommerce.md) | 10 variantes e-commerce con flujos completos de compra |
| Landing | [landing.md](generation/webpages/ultra/landing.md) | 10 variantes landing con hero, CTA, conversiones |
| SaaS | [saas.md](generation/webpages/ultra/saas.md) | 10 variantes SaaS con pricing, onboarding, API docs |
| Webapp | [webapp.md](generation/webpages/ultra/webapp.md) | 10 variantes webapp con dashboard, forms, tables |

---

## GENERATION - Components (32 prompts)

### Basic (13) - Single output, 5 core states

| Component | Prompt |
|-----------|--------|
| Accordion | [accordion.md](generation/components/basic/accordion.md) |
| Badges | [badges.md](generation/components/basic/badges.md) |
| Buttons | [buttons.md](generation/components/basic/buttons.md) |
| Cards | [cards.md](generation/components/basic/cards.md) |
| Dropdowns | [dropdowns.md](generation/components/basic/dropdowns.md) |
| Forms | [forms.md](generation/components/basic/forms.md) |
| Inputs | [inputs.md](generation/components/basic/inputs.md) |
| Modals | [modals.md](generation/components/basic/modals.md) |
| Navigation | [navigation.md](generation/components/basic/navigation.md) |
| Progress | [progress.md](generation/components/basic/progress.md) |
| Tables | [tables.md](generation/components/basic/tables.md) |
| Tabs | [tabs.md](generation/components/basic/tabs.md) |
| Toasts | [toasts.md](generation/components/basic/toasts.md) |

### Advanced (13) - Full state matrix + animations + keyboard nav

| Component | Prompt |
|-----------|--------|
| Accordion | [accordion.md](generation/components/advanced/accordion.md) |
| Badges | [badges.md](generation/components/advanced/badges.md) |
| Buttons | [buttons.md](generation/components/advanced/buttons.md) |
| Cards | [cards.md](generation/components/advanced/cards.md) |
| Dropdowns | [dropdowns.md](generation/components/advanced/dropdowns.md) |
| Forms | [forms.md](generation/components/advanced/forms.md) |
| Inputs | [inputs.md](generation/components/advanced/inputs.md) |
| Modals | [modals.md](generation/components/advanced/modals.md) |
| Navigation | [navigation.md](generation/components/advanced/navigation.md) |
| Progress | [progress.md](generation/components/advanced/progress.md) |
| Tables | [tables.md](generation/components/advanced/tables.md) |
| Tabs | [tabs.md](generation/components/advanced/tabs.md) |
| Toasts | [toasts.md](generation/components/advanced/toasts.md) |

### Ultra (6) - Anti-triviality, signature animations, m1..m10

| Component | Prompt |
|-----------|--------|
| Buttons | [buttons.md](generation/components/ultra/buttons.md) |
| Cards | [cards.md](generation/components/ultra/cards.md) |
| Forms | [forms.md](generation/components/ultra/forms.md) |
| Inputs | [inputs.md](generation/components/ultra/inputs.md) |
| Modals | [modals.md](generation/components/ultra/modals.md) |
| Toasts | [toasts.md](generation/components/ultra/toasts.md) |

---

## Modos de uso

| Modo | Descripcion | Prompts |
|------|-------------|---------|
| Plan Mode | Explorar, analizar, planificar antes de actuar | 23 |
| Plan + Ask | Planificar con preguntas interactivas al usuario | 3 |
| Plan + Edit | Planificar y editar archivos directamente | 4 |
| Direct | Ejecucion directa sin fase de planificacion | 2 |
| Basic v2.0 | Generacion HTML standalone, output unico | 25 |
| Advanced | Generacion con 10 patterns por vertical | 28 |
| Ultra | Generacion premium m1..m10, anti-triviality | 12 |

---

*MAIS+ Framework v10.2.2 / 97 prompts / 2 dominios / 2026-03-03*
