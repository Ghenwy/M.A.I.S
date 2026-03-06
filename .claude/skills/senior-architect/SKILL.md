---
name: senior-architect
description: Use when/Usar cuando you need deep architecture assessment with debt, ADRs, and system-level remediation actions.
---

## IA-First Contract

| Aspect | Value |
|---------|-------|
| **Inputs** | project_root or codebase target, mode (oracle / debt / review-bot / adl / templates), optional PR diff |
| **Outputs** | living-oracle.json, debt-tracker.json, ADR files, review-report.json, risk-heatmap.html |
| **Quality Gates** | LINT, BUILD, UNIT |
| **Error Codes** | ARCH-NO-SCOPE: scope not provided / ARCH-NO-EVIDENCE: no files to analyze / ARCH-ADR-MISSING: decisions without ADRs / ARCH-DEBT-TOO-HIGH: score below 50 |

# Senior Architect v2.0

Production-ready architecture toolkit with living codebase analysis, debt tracking, decision logging, and automated review.

## ACTIVATION
- **Keywords**: architecture, arquitectura, sistema, design, patterns, escalabilidad, tech stack
- **Triggers**: diseño del sistema, arquitectura del proyecto, como estructuramos, que stack usamos, refactor arquitectonico, decision tecnica
- **Files**: `package.json`, `tsconfig.json`, `**/*.ts`, `**/*.js`, `pom.xml`, `requirements.txt`, `go.mod`
- **Commands**: `/mais_plan_creator`, `/mais_plan_creator`, `/mais_analyst_debug`

## WORKFLOW
**F1**: Structure analysis (layers, modules, dependencies) → living C4 map
**F2**: Technical debt (principal + interest) → credit score 300-850
**F3**: Decisions (ADR auto-gen) + PR review → violations detected
**F4**: Templates/estimators/recommendations → actionable roadmap

## CRITICAL RULES
- `ARCH-NO-STRUCTURE-DETECTED`: No clear structure
- `ARCH-DEBT-TOO-HIGH`: Score < 50
- `ARCH-CIRCULAR-DEPENDENCY`: Circular deps
- `ARCH-GOD-CLASS`: >2000 lines or >20 methods
- `ARCH-VIOLATION-LAYER`: UI accesses DB
- `ARCH-ADR-MISSING`: Decision without ADR
- `ARCH-PATTERN-MISMATCH`: Pattern does not match spec
- `ARCH-RISK-HIGH`: High risk (coupling + complexity)

## OUTPUT
```
.claude/Framework/DocContratos/Architecture/
- living-oracle.json (architecture map)
- debt-tracker.json (quantified debt)
- adl/ (Architecture Decision Records)
- review-report.json (violations)
- risk-heatmap.html (visualization)
```

## MAIS+ Integration

Integration: via Skill tool (invoke with skill name in Claude Code). See `.claude/agents/CLAUDE.md` for specialized agent dispatch.

---

## CAPABILITIES V2.0

### 1. Living Architecture Oracle
**WHAT**: Living C4 map that evolves with each change. AST/imports/refs → layers, boundaries, integrations.

**USE**: `/architecture-oracle <project>` → views Triage (5s), Standard (2min), Deep (on-demand). Detects drift.

**OUTPUT**: `living-oracle.json`, `architecture-triage.html`, `drift-report.json`

**QUALITY**: >70% accuracy, 98% time reduction (8-40 hrs → 5-10 min)

**ERRORS**: `ARCH-ORACLE-PARSE-FAIL`, `ARCH-ORACLE-NO-STRUCTURE`, `ARCH-ORACLE-CIRCULAR-DEPS`, `ARCH-ORACLE-GOD-CLASS`, `ARCH-ORACLE-LAYER-VIOLATION`, `ARCH-ORACLE-CONFIDENCE-LOW`

**THRESHOLDS**: confidence 60% (low), 80% (good), 95% (excellent); max 20 triage elements; timeout 30min (<100k LOC); drift 5%

---

### 2. Architecture Debt Tracker
**WHAT**: Financial debt model: principal (complexity), interest rate (cost/month), maturity (mandatory refactor). Credit score 300-850.

**USE**: `/debt-tracker <project>` → calculates debt + categorizes (Intentional 5-10%, Unintentional 15-25%, Architectural 25-40%)

**OUTPUT**: `debt-tracker.json`, `architecture-credit-score.json`, `debt-projection.json`, `refactor-roi.json`

**QUALITY**: >0.7 correlation predicted debt vs actual; alert only if debt-to-equity > 0.5

**ERRORS**: `ARCH-DEBT-TOO-HIGH` (d/e > 0.5), `ARCH-DEBT-CRISIS` (score < 50), `ARCH-DEBT-HIGH-INTEREST` (>20%), `ARCH-DEBT-NO-METRICS`, `ARCH-DEBT-PROJECTION-FAIL`

**THRESHOLDS**: d/e max 0.5 (warn), 0.7 (crit); credit score min 650 (good), 500 (fair); high-interest 15% (flag), 20% (crit); horizon 6 months

---

### 3. ADL Auto-Generator
**WHAT**: ADR from natural language. AI extracts Context, Decision, Alternatives, Consequences → structured Markdown.

**USE**: Input description → AI extracts fields, validates, saves `ADL/ADR-XXX-titulo.md`

**OUTPUT**: `ADL/ADR-XXX-titulo.md`, `adl-index.json`, `adl-search.html`

**QUALITY**: >90% completeness; 30-60 min → 2-3 min; 20 min search → 5 sec

**ERRORS**: `ARCH-ADR-INCOMPLETE`, `ARCH-ADR-DUPLICATE`, `ARCH-ADR-PARSE-FAIL`, `ARCH-ADR-NOT-FOUND`

**FORMATO ADR**: Title, Status, Context, Decision, Alternatives, Consequences, Date, Author

**THRESHOLDS**: 5/7 fields min (Context, Decision, Consequences mandatory); 3 min max extraction; <5 sec search

---

### 4. Architecture Review Bot
**WHAT**: Auto-review PRs: layer violations, circular deps, missing abstractions, coupling, anti-patterns. Comments + blocks merge if critical.

**USE**: Configure rules → bot analyzes PR diff → comment with violations + severity + suggested fix

**OUTPUT**: Comentario PR, `review-report.json`, `whitelist.json`, `learning-log.json`

**QUALITY**: >80% precision, >90% recall; shadow mode 50 PRs before enforcement

**ERRORS**: `ARCH-REVIEW-CRITICAL`, `ARCH-REVIEW-HIGH`, `ARCH-REVIEW-MEDIUM`, `ARCH-REVIEW-LOW`, `ARCH-REVIEW-CONFIG-MISSING`, `ARCH-REVIEW-NO-ACCESS`

**RULES**: Layering (UI→DB = Critical), Coupling (>15 inbound = High), Circular (A→B→A = Critical), Abstraction (5+ copy-paste = Medium)

**THRESHOLDS**: 20% max false positive; 70% min confidence auto-comment; 50 PRs shadow mode; whitelist 6 months

---

### 5. Anti-Pattern Library
**WHAT**: Anti-pattern library with detection rules + examples + fixes. Auto-detects + suggests refactor.

**USE**: `/anti-patterns list`, `/anti-patterns detect <project>`, `/anti-patterns fix <pattern>`

**OUTPUT**: `anti-patterns-library.json`, `detected-anti-patterns.json`, `fix-suggestions.md`

**QUALITY**: 20+ anti-patterns; detection with evidence; actionable fixes

**ERRORS**: `ARCH-ANTI-GOD-CLASS`, `ARCH-ANTI-FEATURE-ENVY`, `ARCH-ANTI-DATA-CLUMPS`, `ARCH-ANTI-SHOTGUN-SURGERY`, `ARCH-ANTI-CIRCULAR-DEPENDENCY`

**LIBRARY**: God Class (LOC>2000 OR methods>20 OR refs>50 → Extract), Feature Envy (>70% external → Move), Data Clumps (4+ params 3+ loc → Value object), Shotgun Surgery (>10 files → Consolidate), Circular Dep (cycle → Interface), Golden Hammer (1 tech all → Assess)

**UMBRALS**: God Class >2000 LOC OR >20 methods OR >50 refs; Feature Envy >70% external; Data Clumps 4+ params 3+ locations; Shotgun >10 files

---

### 6. Template Library
**WHAT**: Templates for common architectures (microservices, event-driven, monolith, serverless). Auto-generates starter project.

**USE**: `/templates list`, `/templates generate <name> <type>`, customize params

**OUTPUT**: Proyecto completo, `architecture-template.json`, `README.md`, diagramas C4

**QUALITY**: 10+ templates production-ready; 10x kickoff acceleration

**ERRORS**: `ARCH-TEMPLATE-NOT-FOUND`, `ARCH-TEMPLATE-GEN-FAIL`, `ARCH-TEMPLATE-INVALID-PARAMS`

**TEMPLATES**: microservices-ecommerce (5-10, Node/Postgres/EventBus), event-driven-eda (3-7, Kafka/Redis/Node), serverless-api (Lambda, AWS), clean-monolith (1, NestJS/Postgres), modular-monolith (3-5 modules), cqrs-es (Read/Write, EventStore)

**THRESHOLDS**: 50 services max; <2 min generation; params/stack/patterns customizable

---

### 7. Refactor Estimator
**WHAT**: Quick effort estimation for refactors. Natural input → output time + risk + phases.

**USE**: Input description → AI analyzes dependencies → complete estimation

**OUTPUT**: `refactor-estimate.json`, `refactor-plan.md`, `risk-assessment.json`

**QUALITY**: ±50% actual time; >80% breaking changes detection

**ERRORS**: `ARCH-REFACTOR-AMBIGUOUS`, `ARCH-REFACTOR-NO-SCOPE`, `ARCH-REFACTOR-TOO-COMPLEX`

**TYPES**: Extract Module (2-4w, Med), Monolith→Micro (3-6m, High), DB Schema (2-3w, High), Tech Stack (3-6m, High), Event Bus (1-2w, Low)

**THRESHOLDS**: 12 months max; 60% min confidence; Low/Med/High/Critical risk

---

### 8. Risk Heatmap
**WHAT**: Visual risk heatmap per module. Red=critical (circular, high coupling, violations), Green=low. Interactive hover.

**USE**: `/risk-heatmap <project>` → interactive HTML + scores + trends

**OUTPUT**: `risk-heatmap.html`, `risk-scores.json`, `risk-trends.json`

**QUALITY**: Scores from real metrics; intuitive visualization

**ERRORS**: `ARCH-RISK-CRITICAL` (>80), `ARCH-RISK-HIGH` (60-80), `ARCH-RISK-MEDIUM` (40-60), `ARCH-RISK-DEGRADING` (>5 pt/week down)

**FORMULA**: Risk = (Coupling×0.3) + (Complexity×0.3) + (Violations×0.2) + (Debt×0.2)

**THRESHOLDS**: 0-40 Green (Monitor), 41-60 Yellow (Plan), 61-80 Orange (Refactor), 81-100 Red (Immediate)

---

### 9. Pattern Recommender
**WHAT**: Suggests architectural patterns based on context (users, rps, features). Rationale + alternatives.

**USE**: Input requirements → AI analyzes context vs KB → recommendation + rationale

**OUTPUT**: `pattern-recommendation.json`, `alternatives.json`, `rationale.md`

**QUALITY**: Based on best practices + MAIS+ knowledge; actionable rationale

**ERRORS**: `ARCH-PATTERN-INSUFFICIENT-CONTEXT`, `ARCH-PATTERN-CONFLICTING`, `ARCH-PATTERN-NO-MATCH`

**KB**: <1k users simple CRUD → Monolith; >10k high write → CQRS+ES; real-time → Event-driven+WS; multi-tenant SaaS → Modular Monolith first; <100 r/s → API+Cache

**THRESHOLDS**: min 2 requirements (users, rps, features); max 3 recommendations; >70% confidence

---

### 10. Tech Stack Compatibility Matrix
**WHAT**: Tech stack compatibility matrix for decisions. Upgrade/migration/new dependency → conflicts + path + risks.

**USE**: Input change → AI analyzes deps, issues, release notes → complete report

**OUTPUT**: `compatibility-report.json`, `upgrade-path.md`, `risk-assessment.json`

**CALIDAD**: >85% accuracy; 2-4w → 1-2 days; 15% → 3% failures

**ERRORS**: `ARCH-COMPAT-INCOMPATIBLE`, `ARCH-COMPAT-PEER-CONFLICT`, `ARCH-COMPAT-TRANSITIVE-FAIL`, `ARCH-COMPAT-UNKNOWN-RISK`

**TYPES**: Upgrade (X→Y), Migration (A→B), New Dep (Add X), Deprecation (Remove X)

**THRESHOLDS**: 1000/week min downloads; 5 max breaking changes; >80% prediction confidence

---

## WORKFLOW V2.0

**FLOW**: user invokes skill → Oracle living map → Debt Tracker debt+score → Review Bot violations (if PR) → ADL decisions → Templates/Estimators/Recommenders planning → Dashboard observable

**INTEGRATION**: `mais_analyst_debug` (Oracle→deep-analysis), `mais_analyst_debug` (Debt→findings), `mais_executor` (Review→QA), `mais_plan_creator` (ADL/Templates), `mais_dashboard` (widget)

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

## Implementation

**Scripts**: `living_oracle.py`, `debt_tracker.py`, `adl_generator.py`, `review_bot.py`, `template_generator.py`, `compatibility_matrix.py`

**Reports**: `.claude/Framework/DocContratos/Architecture/`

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
