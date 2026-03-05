---
name: senior-architect
description: Use when/Usar cuando you need deep architecture assessment with debt, ADRs, and system-level remediation actions.
---

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | project_root or codebase target, mode (oracle / debt / review-bot / adl / templates), optional PR diff |
| **Outputs** | living-oracle.json, debt-tracker.json, ADR files, review-report.json, risk-heatmap.html |
| **Quality Gates** | LINT, BUILD, UNIT |
| **Error Codes** | ARCH-NO-SCOPE: scope not provided / ARCH-NO-EVIDENCE: no files to analyze / ARCH-ADR-MISSING: decisions without ADRs / ARCH-DEBT-TOO-HIGH: score below 50 |

# Senior Architect v2.0

Production-ready architecture toolkit with living codebase analysis, debt tracking, decision logging, and automated review.

## ACTIVACION
- **Keywords**: architecture, arquitectura, sistema, design, patterns, escalabilidad, tech stack
- **Triggers**: diseño del sistema, arquitectura del proyecto, como estructuramos, que stack usamos, refactor arquitectonico, decision tecnica
- **Files**: `package.json`, `tsconfig.json`, `**/*.ts`, `**/*.js`, `pom.xml`, `requirements.txt`, `go.mod`
- **Commands**: `/mais_plan_creator`, `/mais_plan_creator`, `/mais_analyst_debug`

## WORKFLOW
**F1**: Analisis estructura (capas, modulos, dependencias) → mapa C4 vivo
**F2**: Deuda tecnica (principal + interes) → credit score 300-850
**F3**: Decisiones (ADR auto-gen) + review PR → violaciones detectadas
**F4**: Templates/estimadores/recomendaciones → roadmap accionable

## REGLAS CRITICAS
- `ARCH-NO-STRUCTURE-DETECTED`: No estructura clara
- `ARCH-DEBT-TOO-HIGH`: Score < 50
- `ARCH-CIRCULAR-DEPENDENCY`: Deps circular
- `ARCH-GOD-CLASS`: >2000 lineas o >20 metodos
- `ARCH-VIOLATION-LAYER`: UI accede a DB
- `ARCH-ADR-MISSING`: Decision sin ADR
- `ARCH-PATTERN-MISMATCH`: Patron no coincide spec
- `ARCH-RISK-HIGH`: Riesgo alto (acoplamiento + complejidad)

## OUTPUT
```
.claude/Framework/DocContratos/Architecture/
- living-oracle.json (mapa arquitectonico)
- debt-tracker.json (deuda cuantificada)
- adl/ (Architecture Decision Records)
- review-report.json (violaciones)
- risk-heatmap.html (visualizacion)
```

## MAIS+ Integration

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

---

## CAPACIDADES V2.0

### 1. Living Architecture Oracle
**QUE**: Mapa C4 vivo que evoluciona con cada cambio. AST/imports/refs → capas, boundaries, integraciones.

**USAR**: `/architecture-oracle <project>` → vistas Triage (5s), Standard (2min), Deep (on-demand). Detecta drift.

**OUTPUT**: `living-oracle.json`, `architecture-triage.html`, `drift-report.json`

**CALIDAD**: >70% accuracy, 98% reduccion tiempo (8-40 hrs → 5-10 min)

**ERRORS**: `ARCH-ORACLE-PARSE-FAIL`, `ARCH-ORACLE-NO-STRUCTURE`, `ARCH-ORACLE-CIRCULAR-DEPS`, `ARCH-ORACLE-GOD-CLASS`, `ARCH-ORACLE-LAYER-VIOLATION`, `ARCH-ORACLE-CONFIDENCE-LOW`

**UMBRALS**: confidence 60% (low), 80% (good), 95% (excellent); max 20 elementos triage; timeout 30min (<100k LOC); drift 5%

---

### 2. Architecture Debt Tracker
**QUE**: Deuda financiera: principal (complejidad), tasa interes (costo/mes), vencimiento (refactor mandatorio). Credit score 300-850.

**USAR**: `/debt-tracker <project>` → calcula deuda + categoriza (Intentional 5-10%, Unintentional 15-25%, Architectural 25-40%)

**OUTPUT**: `debt-tracker.json`, `architecture-credit-score.json`, `debt-projection.json`, `refactor-roi.json`

**CALIDAD**: >0.7 correlacion deuda predicha vs tiempo real; alert solo si debt-to-equity > 0.5

**ERRORS**: `ARCH-DEBT-TOO-HIGH` (d/e > 0.5), `ARCH-DEBT-CRISIS` (score < 50), `ARCH-DEBT-HIGH-INTEREST` (>20%), `ARCH-DEBT-NO-METRICS`, `ARCH-DEBT-PROJECTION-FAIL`

**UMBRALS**: d/e max 0.5 (warn), 0.7 (crit); credit score min 650 (good), 500 (fair); high-interest 15% (flag), 20% (crit); horizon 6 meses

---

### 3. ADL Auto-Generator
**QUE**: ADR desde lenguaje natural. AI extrae Context, Decision, Alternatives, Consequences → Markdown estructurado.

**USAR**: Input descripcion → AI extrae campos, valida, guarda `ADL/ADR-XXX-titulo.md`

**OUTPUT**: `ADL/ADR-XXX-titulo.md`, `adl-index.json`, `adl-search.html`

**CALIDAD**: >90% completeness; 30-60 min → 2-3 min; 20 min search → 5 sec

**ERRORS**: `ARCH-ADR-INCOMPLETE`, `ARCH-ADR-DUPLICATE`, `ARCH-ADR-PARSE-FAIL`, `ARCH-ADR-NOT-FOUND`

**FORMATO ADR**: Title, Status, Context, Decision, Alternatives, Consequences, Date, Author

**UMBRALS**: 5/7 campos min (Context, Decision, Consequences obligatorios); 3 min max extraccion; <5 sec search

---

### 4. Architecture Review Bot
**QUE**: Auto-review PRs: layer violations, circular deps, missing abstractions, coupling, anti-patterns. Comenta + bloquea merge si critical.

**USAR**: Configura reglas → bot analiza PR diff → comentario con violaciones + severity + fix sugerido

**OUTPUT**: Comentario PR, `review-report.json`, `whitelist.json`, `learning-log.json`

**CALIDAD**: >80% precision, >90% recall; shadow mode 50 PRs antes de enforcement

**ERRORS**: `ARCH-REVIEW-CRITICAL`, `ARCH-REVIEW-HIGH`, `ARCH-REVIEW-MEDIUM`, `ARCH-REVIEW-LOW`, `ARCH-REVIEW-CONFIG-MISSING`, `ARCH-REVIEW-NO-ACCESS`

**REGLAS**: Layering (UI→DB = Critical), Coupling (>15 inbound = High), Circular (A→B→A = Critical), Abstraction (5+ copy-paste = Medium)

**UMBRALS**: 20% max false positive; 70% min confidence auto-comment; 50 PRs shadow mode; whitelist 6 meses

---

### 5. Anti-Pattern Library
**QUE**: Libreria anti-patrones con reglas deteccion + ejemplos + fixes. Auto-detecta + sugiere refactor.

**USAR**: `/anti-patterns list`, `/anti-patterns detect <project>`, `/anti-patterns fix <pattern>`

**OUTPUT**: `anti-patterns-library.json`, `detected-anti-patterns.json`, `fix-suggestions.md`

**CALIDAD**: 20+ anti-patrones; deteccion con evidence; fixes accionables

**ERRORS**: `ARCH-ANTI-GOD-CLASS`, `ARCH-ANTI-FEATURE-ENVY`, `ARCH-ANTI-DATA-CLUMPS`, `ARCH-ANTI-SHOTGUN-SURGERY`, `ARCH-ANTI-CIRCULAR-DEPENDENCY`

**LIBRERIA**: God Class (LOC>2000 OR methods>20 OR refs>50 → Extract), Feature Envy (>70% external → Move), Data Clumps (4+ params 3+ loc → Value object), Shotgun Surgery (>10 files → Consolidate), Circular Dep (cycle → Interface), Golden Hammer (1 tech all → Assess)

**UMBRALS**: God Class >2000 LOC OR >20 methods OR >50 refs; Feature Envy >70% external; Data Clumps 4+ params 3+ locations; Shotgun >10 files

---

### 6. Template Library
**QUE**: Templates arquitecturas comunes (microservicios, event-driven, monolith, serverless). Auto-genera proyecto starter.

**USAR**: `/templates list`, `/templates generate <name> <type>`, customize params

**OUTPUT**: Proyecto completo, `architecture-template.json`, `README.md`, diagramas C4

**CALIDAD**: 10+ templates production-ready; 10x aceleracion kickoff

**ERRORS**: `ARCH-TEMPLATE-NOT-FOUND`, `ARCH-TEMPLATE-GEN-FAIL`, `ARCH-TEMPLATE-INVALID-PARAMS`

**TEMPLATES**: microservices-ecommerce (5-10, Node/Postgres/EventBus), event-driven-eda (3-7, Kafka/Redis/Node), serverless-api (Lambda, AWS), clean-monolith (1, NestJS/Postgres), modular-monolith (3-5 modules), cqrs-es (Read/Write, EventStore)

**UMBRALS**: 50 services max; <2 min generation; params/stack/patterns customizable

---

### 7. Refactor Estimator
**QUE**: Estimacion rapida esfuerzo refactor. Input natural → output tiempo + riesgo + fases.

**USAR**: Input descripcion → AI analiza dependencias → estimacion completa

**OUTPUT**: `refactor-estimate.json`, `refactor-plan.md`, `risk-assessment.json`

**CALIDAD**: ±50% tiempo real; >80% breaking changes detection

**ERRORS**: `ARCH-REFACTOR-AMBIGUOUS`, `ARCH-REFACTOR-NO-SCOPE`, `ARCH-REFACTOR-TOO-COMPLEX`

**TIPOS**: Extract Module (2-4w, Med), Monolith→Micro (3-6m, High), DB Schema (2-3w, High), Tech Stack (3-6m, High), Event Bus (1-2w, Low)

**UMBRALS**: 12 meses max; 60% min confidence; Low/Med/High/Critical risk

---

### 8. Risk Heatmap
**QUE**: Heatmap visual riesgo por modulo. Red=critico (circular, high coupling, violations), Green=bajo. Interactive hover.

**USAR**: `/risk-heatmap <project>` → HTML interactivo + scores + trends

**OUTPUT**: `risk-heatmap.html`, `risk-scores.json`, `risk-trends.json`

**CALIDAD**: Scores desde metrics reales; visualizacion intuitive

**ERRORS**: `ARCH-RISK-CRITICAL` (>80), `ARCH-RISK-HIGH` (60-80), `ARCH-RISK-MEDIUM` (40-60), `ARCH-RISK-DEGRADING` (>5 pt/week down)

**FORMULA**: Risk = (Coupling×0.3) + (Complexity×0.3) + (Violations×0.2) + (Debt×0.2)

**UMBRALS**: 0-40 Green (Monitor), 41-60 Yellow (Plan), 61-80 Orange (Refactor), 81-100 Red (Immediate)

---

### 9. Pattern Recommender
**QUE**: Sugiere patrones arquitectonicos basado contexto (users, rps, features). Rationale + alternativas.

**USAR**: Input requisitos → AI analiza contexto vs KB → recomendacion + rationale

**OUTPUT**: `pattern-recommendation.json`, `alternatives.json`, `rationale.md`

**CALIDAD**: Basado en best practices + MAIS+ knowledge; rationale accionable

**ERRORS**: `ARCH-PATTERN-INSUFFICIENT-CONTEXT`, `ARCH-PATTERN-CONFLICTING`, `ARCH-PATTERN-NO-MATCH`

**KB**: <1k users simple CRUD → Monolith; >10k high write → CQRS+ES; real-time → Event-driven+WS; multi-tenant SaaS → Modular Monolith first; <100 r/s → API+Cache

**UMBRALS**: min 2 requisitos (users, rps, features); max 3 recomendaciones; >70% confidence

---

### 10. Tech Stack Compatibility Matrix
**QUE**: Matriz compatibilidad decisions tech stack. Upgrade/migration/new dependency → conflictos + path + risks.

**USAR**: Input cambio → AI analiza deps, issues, release notes → reporte completo

**OUTPUT**: `compatibility-report.json`, `upgrade-path.md`, `risk-assessment.json`

**CALIDAD**: >85% accuracy; 2-4w → 1-2 days; 15% → 3% failures

**ERRORS**: `ARCH-COMPAT-INCOMPATIBLE`, `ARCH-COMPAT-PEER-CONFLICT`, `ARCH-COMPAT-TRANSITIVE-FAIL`, `ARCH-COMPAT-UNKNOWN-RISK`

**TYPES**: Upgrade (X→Y), Migration (A→B), New Dep (Add X), Deprecation (Remove X)

**UMBRALS**: 1000/week min downloads; 5 max breaking changes; >80% prediction confidence

---

## WORKFLOW V2.0

**FLUJO**: usuario invoca skill → Oracle mapa vivo → Debt Tracker deuda+score → Review Bot violaciones (si PR) → ADL decisiones → Templates/Estimators/Recommenders planificacion → Dashboard observable

**INTEGRACION**: `mais_analyst_debug` (Oracle→deep-analysis), `mais_analyst_debug` (Debt→findings), `mais_executor` (Review→QA), `mais_plan_creator` (ADL/Templates), `mais_dashboard` (widget)

**OUTPUT**: Living architecture map + debt financial model + ADR library + review automation + pattern library + risk visualization + compatibility matrix

---

## Tech Stack

**Languages**: TS, JS, Python, Go, Rust, Java, Kotlin, Swift, C#
**Frontend**: React, Next.js, Vue, Angular, Svelte, RN, Flutter
**Backend**: Node, Express, NestJS, Fastify, Django, FastAPI, Go, Spring
**Database**: Postgres, MySQL, Mongo, Redis, ES, DynamoDB
**DevOps**: Docker, K8s, Terraform, AWS, GCP, Azure
**Messaging**: Kafka, RabbitMQ, Redis, SQS/SNS
**API**: REST, GraphQL, gRPC, WebSocket

---

## Implementacion

**Scripts**: `living_oracle.py`, `debt_tracker.py`, `adl_generator.py`, `review_bot.py`, `template_generator.py`, `compatibility_matrix.py`

**Reportes**: `.claude/Framework/DocContratos/Architecture/`

---

*senior-architect v2.0 - Production-ready architecture toolkit*

## Quality Gates
- Architecture map includes modules, boundaries, and dependencies.
- Top 5 risks include mitigation and severity.
- ADRs created for each new decision surfaced.

## Error Codes
- ARCH-NO-SCOPE: Scope or target not provided.
- ARCH-NO-EVIDENCE: No files or data to analyze.
- ARCH-ADR-MISSING: Decisions found without ADRs.

**Full error reference**: `.claude/templates/errors/errors.md`

## Examples
**Example 1**
- Input: Assess architecture debt for the core platform.
- Output: Debt score, risk heatmap, and remediation plan.

**Example 2**
- Input: Review architecture for a proposed service split.
- Output: ADRs with tradeoffs and migration steps.
