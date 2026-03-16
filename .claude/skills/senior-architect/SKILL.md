---
name: senior-architect
description: "Architecture assessment for MAIS+. ALWAYS invoke when: codebase needs architecture evaluation, technical debt needs quantification, ADRs need generation, a PR needs architecture review, or pattern recommendations are required. ES key patterns: arquitectura, deuda tecnica, deuda arquitectonica, assessment de arquitectura, evaluar arquitectura, analisis arquitectonico, mapa de arquitectura, revision arquitectonica, acoplamiento, dependencias circulares, God Class, anti-patrones, capas arquitectonicas, violacion de capas, refactor arquitectonico, que patron usar, ADR, decision de arquitectura, registro de decision, estimacion de refactor, compatibilidad de tecnologias, riesgo arquitectonico, mapa de riesgos, stack tecnologico, migracion de monolito, microservicios, arquitectura del sistema, como estructuramos, que stack usamos, decision tecnica, deuda tecnica financiera, codigo espagueti, modulo dios, separar modulos, dividir servicio. EN key patterns: architecture assessment, technical debt, architecture review, architecture debt, ADR, code structure, layer violations, circular dependencies, coupling analysis, God Class detection, anti-patterns, architecture patterns, refactor estimation, risk heatmap, tech stack compatibility, monolith migration, microservices, architecture decision, system design, codebase structure, module boundaries, architecture drift, C4 map, debt score, architecture credit score, pattern recommendation, service split, review bot, tightly coupled, spaghetti code, extract module. Examples: 'analiza la deuda tecnica del core', 'genera ADR para el cambio de autenticacion', 'detecta anti-patrones en src/', 'architecture review para el PR de splitting del servicio de pagos', 'que patron arquitectonico uso para 50k usuarios concurrentes', 'revisa la compatibilidad de migrar a Bun', 'estima el esfuerzo de extraer el modulo de auth', 'assess architecture debt', 'run architecture oracle on src/', 'detect circular deps'. Do NOT trigger for: single bug fixes, unit test writing, CSS changes, deployment config, simple one-file refactors, code formatting."
---

# Senior Architect v2.1

Production-ready architecture toolkit: codebase analysis, debt tracking, ADR generation, PR review, and pattern recommendations.

## IA-First Contract

| Aspect | Value |
|--------|-------|
| **Inputs** | project_root or target path, mode (oracle / debt / review / adl / patterns / compat / estimate / templates), optional PR diff |
| **Outputs** | living-oracle.json, debt-tracker.json, ADR files, review-report.json, risk-heatmap.html, pattern-recommendation.json, compatibility-report.json, refactor-estimate.json |
| **Quality Gates** | Architecture map covers modules+boundaries+deps / Top 5 risks include mitigation+severity / ADR created per decision surfaced / confidence >= 60% |
| **Error Codes** | ARCH-NO-SCOPE, ARCH-NO-EVIDENCE, ARCH-ADR-MISSING, ARCH-DEBT-TOO-HIGH, ARCH-CIRCULAR-DEPENDENCY, ARCH-GOD-CLASS, ARCH-VIOLATION-LAYER, ARCH-RISK-HIGH |

---

## WORKFLOW

When this skill is invoked, execute these 6 steps:

**Step 1 — Identify mode**
Determine operation mode from context: oracle (full analysis) / debt (quantification) / review (PR/code review) / adl (ADR generation) / patterns (pattern recommendation) / compat (compatibility check) / estimate (refactor estimation) / templates (starter scaffold). If unclear, default to oracle.

**Step 2 — Gather evidence**
Read target files via Glob/Grep: `package.json`, `tsconfig.json`, `**/*.ts`, `**/*.js`, `pom.xml`, `requirements.txt`, `go.mod`. If no files found → `ARCH-NO-EVIDENCE`.

**Step 3 — Execute selected capability**
Run the relevant capability from CAPABILITIES below. Apply thresholds and quality gates per capability.

**Step 4 — Detect violations**
Always check: circular dependencies, God Class (>2000 LOC or >20 methods), layer violations (UI→DB direct access), decisions surfaced without ADR.

**Step 5 — Generate outputs**
Write artifacts to `.claude/Framework/DocContratos/Architecture/`. See OUTPUT ARTIFACTS below.

**Step 6 — Deliver findings**
Present in severity order (CRITICAL → HIGH → MEDIUM → LOW) with evidence, remediation actions, and estimated effort.

---

## CAPABILITIES

### 1. Architecture Oracle
Living C4 map via AST/imports/refs analysis. Detects layers, boundaries, integrations, drift.

**Modes**: Triage (5s summary) / Standard (2min full map) / Deep (on-demand with coupling graph)
**Outputs**: `living-oracle.json`, `architecture-triage.html`, `drift-report.json`
**Thresholds**: confidence 60% (low) / 80% (good) / 95% (excellent) | drift alert >5% | timeout 30min for <100k LOC
**Errors**: `ARCH-ORACLE-PARSE-FAIL`, `ARCH-ORACLE-NO-STRUCTURE`, `ARCH-ORACLE-CIRCULAR-DEPS`, `ARCH-ORACLE-GOD-CLASS`, `ARCH-ORACLE-LAYER-VIOLATION`, `ARCH-ORACLE-CONFIDENCE-LOW`

---

### 2. Debt Tracker
Financial debt model: principal (complexity), interest rate (cost/month), credit score 300-850.

**Debt categories**: Intentional (5-10%) / Unintentional (15-25%) / Architectural (25-40%)
**Outputs**: `debt-tracker.json`, `architecture-credit-score.json`, `debt-projection.json`, `refactor-roi.json`
**Thresholds**: debt-to-equity max 0.5 (warn) / 0.7 (critical) | credit score min 650 (good) / 500 (fair) | interest rate >15% (flag) / >20% (critical)
**Errors**: `ARCH-DEBT-TOO-HIGH` (credit score < 500), `ARCH-DEBT-CRISIS` (d/e > 0.7), `ARCH-DEBT-HIGH-INTEREST` (rate >20%), `ARCH-DEBT-NO-METRICS`, `ARCH-DEBT-PROJECTION-FAIL`

---

### 3. ADR Generator
Extracts Context, Decision, Alternatives, Consequences from natural language → structured Markdown.

**ADR format**: Title / Status / Context / Decision / Alternatives / Consequences / Date / Author
**Outputs**: `adl/ADR-XXX-title.md`, `adl-index.json`
**Thresholds**: 5/7 fields minimum (Context, Decision, Consequences mandatory) | 3 min max extraction
**Errors**: `ARCH-ADR-INCOMPLETE`, `ARCH-ADR-DUPLICATE`, `ARCH-ADR-PARSE-FAIL`, `ARCH-ADR-NOT-FOUND`

---

### 4. Architecture Review Bot
Reviews PR diffs: layer violations, circular deps, missing abstractions, coupling spikes, anti-patterns.

**Rules**: Layering (UI→DB = Critical) / Coupling (>15 inbound = High) / Circular (A→B→A = Critical) / Abstraction (5+ copy-paste = Medium)
**Outputs**: `review-report.json`, `whitelist.json`, `learning-log.json`
**Thresholds**: 70% min confidence for auto-comment | 20% max false positive | 50 PRs shadow mode before enforcement
**Errors**: `ARCH-REVIEW-CRITICAL`, `ARCH-REVIEW-HIGH`, `ARCH-REVIEW-MEDIUM`, `ARCH-REVIEW-LOW`, `ARCH-REVIEW-CONFIG-MISSING`, `ARCH-REVIEW-NO-ACCESS`

---

### 5. Anti-Pattern Detector
Detects 20+ anti-patterns with evidence and fix suggestions.

**Library**: God Class (LOC>2000 OR methods>20 OR refs>50 → Extract) / Feature Envy (>70% external → Move) / Data Clumps (4+ params 3+ locations → Value object) / Shotgun Surgery (>10 files → Consolidate) / Circular Dep (cycle → Interface) / Golden Hammer (1 tech all → Assess)
**Outputs**: `anti-patterns-library.json`, `detected-anti-patterns.json`, `fix-suggestions.md`
**Errors**: `ARCH-ANTI-GOD-CLASS`, `ARCH-ANTI-FEATURE-ENVY`, `ARCH-ANTI-DATA-CLUMPS`, `ARCH-ANTI-SHOTGUN-SURGERY`, `ARCH-ANTI-CIRCULAR-DEPENDENCY`

---

### 6. Template Library
Generates starter projects for common architectures with C4 diagrams.

**Templates**: microservices-ecommerce (5-10 services, Node/Postgres/EventBus) / event-driven-eda (Kafka/Redis/Node) / serverless-api (Lambda/AWS) / clean-monolith (NestJS/Postgres) / modular-monolith (3-5 modules) / cqrs-es (Read/Write/EventStore)
**Outputs**: Complete project scaffold, `architecture-template.json`, `README.md`, C4 diagrams
**Thresholds**: 50 services max | <2 min generation
**Errors**: `ARCH-TEMPLATE-NOT-FOUND`, `ARCH-TEMPLATE-GEN-FAIL`, `ARCH-TEMPLATE-INVALID-PARAMS`

---

### 7. Refactor Estimator
Estimates effort, risk, and phases for refactors from natural language input.

**Types**: Extract Module (2-4w, Med) / Monolith→Micro (3-6m, High) / DB Schema (2-3w, High) / Tech Stack (3-6m, High) / Event Bus (1-2w, Low)
**Outputs**: `refactor-estimate.json`, `refactor-plan.md`, `risk-assessment.json`
**Thresholds**: 12 months max horizon | 60% min confidence | +/-50% time accuracy
**Errors**: `ARCH-REFACTOR-AMBIGUOUS`, `ARCH-REFACTOR-NO-SCOPE`, `ARCH-REFACTOR-TOO-COMPLEX`

---

### 8. Risk Heatmap
Visual per-module risk scoring. Formula: Risk = (Coupling x 0.3) + (Complexity x 0.3) + (Violations x 0.2) + (Debt x 0.2)

**Levels**: 0-40 Green (Monitor) / 41-60 Yellow (Plan) / 61-80 Orange (Refactor) / 81-100 Red (Immediate)
**Outputs**: `risk-heatmap.html`, `risk-scores.json`, `risk-trends.json`
**Errors**: `ARCH-RISK-CRITICAL` (>80), `ARCH-RISK-HIGH` (60-80), `ARCH-RISK-MEDIUM` (40-60), `ARCH-RISK-DEGRADING` (>5pt/week decline)

---

### 9. Pattern Recommender
Recommends architectural patterns from context: users, rps, features, constraints.

**Knowledge base**: <1k users simple CRUD → Monolith / >10k high write → CQRS+ES / real-time → Event-driven+WS / multi-tenant SaaS → Modular Monolith first / <100 r/s → API+Cache
**Outputs**: `pattern-recommendation.json`, `alternatives.json`, `rationale.md`
**Thresholds**: min 2 requirements (users, rps, or features) | max 3 recommendations | >70% confidence
**Errors**: `ARCH-PATTERN-INSUFFICIENT-CONTEXT`, `ARCH-PATTERN-CONFLICTING`, `ARCH-PATTERN-NO-MATCH`

---

### 10. Tech Stack Compatibility
Analyzes upgrades, migrations, new deps, deprecations for conflicts and migration path.

**Types**: Upgrade (X→Y) / Migration (A→B) / New Dep (Add X) / Deprecation (Remove X)
**Outputs**: `compatibility-report.json`, `upgrade-path.md`, `risk-assessment.json`
**Thresholds**: >1000 weekly downloads | max 5 breaking changes | >80% prediction confidence
**Errors**: `ARCH-COMPAT-INCOMPATIBLE`, `ARCH-COMPAT-PEER-CONFLICT`, `ARCH-COMPAT-TRANSITIVE-FAIL`, `ARCH-COMPAT-UNKNOWN-RISK`

---

## OUTPUT ARTIFACTS

```
.claude/Framework/DocContratos/Architecture/
+-- living-oracle.json              # Architecture map (C4)
+-- architecture-triage.html        # Triage view
+-- drift-report.json               # Architecture drift delta
+-- debt-tracker.json               # Quantified debt
+-- architecture-credit-score.json  # Score 300-850
+-- debt-projection.json            # 6-month debt forecast
+-- refactor-roi.json               # ROI per refactor item
+-- adl/                            # Architecture Decision Records
|   +-- ADR-XXX-title.md
|   +-- adl-index.json
+-- review-report.json              # PR violations
+-- whitelist.json                  # Approved exceptions
+-- learning-log.json               # Review bot learning
+-- anti-patterns-library.json      # Anti-pattern catalogue
+-- detected-anti-patterns.json     # Detected instances
+-- fix-suggestions.md              # Remediation guide
+-- refactor-estimate.json          # Effort estimate
+-- refactor-plan.md                # Phase-by-phase plan
+-- risk-heatmap.html               # Interactive visualization
+-- risk-scores.json                # Per-module scores
+-- risk-trends.json                # Score over time
+-- pattern-recommendation.json     # Recommended patterns
+-- alternatives.json               # Alternatives considered
+-- rationale.md                    # Decision rationale
+-- compatibility-report.json       # Dep compatibility
+-- upgrade-path.md                 # Step-by-step upgrade
```

---

## ERROR CODES

| Code | Cause | Action |
|------|-------|--------|
| `ARCH-NO-SCOPE` | Target path not provided | Ask user for project_root or target files |
| `ARCH-NO-EVIDENCE` | No analyzable files found | Verify path; check supported file types |
| `ARCH-ADR-MISSING` | Decision surfaced without ADR | Generate ADR via ADR Generator capability |
| `ARCH-DEBT-TOO-HIGH` | Credit score < 500 | Prioritize debt by ROI; generate refactor-roi.json |
| `ARCH-CIRCULAR-DEPENDENCY` | Cyclic import detected | Apply Interface segregation or event decoupling |
| `ARCH-GOD-CLASS` | >2000 LOC or >20 methods | Extract into focused modules; generate refactor plan |
| `ARCH-VIOLATION-LAYER` | UI directly accesses DB | Introduce service/repository layer |
| `ARCH-RISK-HIGH` | Risk score 60-80 | Schedule refactor; add to debt tracker |
| `ARCH-RISK-CRITICAL` | Risk score >80 | Immediate action; block feature work until resolved |
| `ARCH-ORACLE-CONFIDENCE-LOW` | Confidence < 60% | Request more context; run Deep mode |

**Full reference**: `.claude/templates/errors/errors.md`

---

## Tech Stack Coverage

**Languages**: TS, JS, Python, Go, Rust, Java, Kotlin, Swift, C#
**Frontend**: React, Next.js, Vue, Angular, Svelte, React Native, Flutter
**Backend**: Node, Express, NestJS, Fastify, Django, FastAPI, Go, Spring
**Database**: Postgres, MySQL, MongoDB, Redis, Elasticsearch, DynamoDB
**DevOps**: Docker, Kubernetes, Terraform, AWS, GCP, Azure
**Messaging**: Kafka, RabbitMQ, Redis, SQS/SNS
**API**: REST, GraphQL, gRPC, WebSocket

---

*Senior Architect v2.1 - MAIS+ Framework*
