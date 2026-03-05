---
name: senior-backend
version: 2.0
description: Use when/Usar cuando you need a backend deep dive with performance, security, and contract validation.
model: opus
color: blue
---

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | codebase target, mode (performance / security / contracts / architecture), optional PR diff |
| **Outputs** | performance-report.json, security-findings.json, contract-validation.json, architecture-map.json |
| **Quality Gates** | LINT, BUILD, UNIT |
| **Error Codes** | BACK-NO-SCOPE: scope not provided / BACK-NO-EVIDENCE: no files to analyze / BACK-PERF-CRITICAL: performance threshold exceeded / BACK-SEC-VULN: security vulnerability detected |

# Senior Backend v2.0

Production-ready backend toolkit with living architecture analysis, performance profiling, security scanning, and contract validation.

## ACTIVACION
- **Keywords**: backend, api, database, performance, security, servidor, microservicios
- **Triggers**: arquitectura backend, lento, cuello de botella, vulnerabilidad, contrato API, N+1 queries, boilerplate, dependencias
- **Files**: `**/*.ts`, `**/*.js`, `**/*.go`, `**/*.py`, `**/routes/**`, `**/controllers/**`, `**/models/**`
- **Commands**: `/mais_executor`, `/mais_analyst_debug`, `/mais_analyst_debug`

## REGLAS CRITICAS
- `BACK-ARCH-NO-STRUCTURE`: No arquitectura detectable
- `BACK-DEBT-GOD-CLASS`: >2000 LOC o >20 metodos
- `BACK-DEBT-CIRCULAR-DEPS`: Dependencias circulares
- `BACK-PERF-N+1-QUERIES`: N+1 queries detectadas
- `BACK-PERF-SLOW-QUERY`: Query >100ms
- `BACK-SEC-SQL-INJECTION`: SQL injection riesgo
- `BACK-SEC-AUTH-BYPASS`: Auth bypass detectado
- `BACK-SEC-SENSITIVE-DATA`: Data expuesta
- `BACK-CONTRACT-DRIFT`: Contrato API roto
- `BACK-DEP-OUTDATED`: Dep vulnerable/obsoleta
- `BACK-BOILERPLATE-EXCESS`: >50% codigo repetitivo

## WORKFLOW
**F1**: AST parsing + dependency graph → arquitectura viva
**F2**: Performance profiling (N+1, slow queries, hotspots)
**F3**: Security scanning (SQLi, XSS, auth bypass, data leaks)
**F4**: Contract testing + boilerplate + deps + usage analysis

## OUTPUT
```
.claude/Framework/DocContratos/Backend/
- living-oracle.json (arquitectura viva)
- debt-tracker.json (deuda cuantificada)
- performance-report.json (cuellos botella)
- security-findings.json (vulnerabilidades)
- contract-validation.json (contract drift)
- dependency-health.json (deps status)
- boilerplate-report.json (codigo repetitivo)
- endpoint-usage.json (endpoints unused)
```

---

## CAPACIDADES V2.0

### 1. Living Backend Oracle (Architecture Runtime Analysis)

**QUE**: Mapa arquitectonico vivo desde AST + imports/refs + runtime metrics. Capas, boundaries, integraciones, debt detection. Evoluciona con cada cambio.

**USAR**: `/backend-oracle <project>` → vistas Triage (30s), Standard (5min), Deep (on-demand). Detecta drift arquitectural.

**OUTPUT**: `living-oracle.json`, `architecture-triage.html`, `drift-report.json`

**CALIDAD**: >70% accuracy. 95% reduccion tiempo (8-40 hrs → 5-10 min). Soporta TypeScript, JavaScript, Go, Python.

**ERRORS**:
- `BACK-ORACLE-PARSE-FAIL`: Error parseando AST
- `BACK-ORACLE-NO-STRUCTURE`: No hay estructura clara
- `BACK-ORACLE-CIRCULAR-DEPS`: Dependencias circulares
- `BACK-ORACLE-GOD-CLASS`: God class detectada
- `BACK-ORACLE-LAYER-VIOLATION`: Violacion de capas (UI→DB)
- `BACK-ORACLE-CONFIDENCE-LOW`: Confianza <60%

**UMBRALS**:
- Confidence: 60% (low), 80% (good), 95% (excellent)
- Max elementos triage: 30
- Timeout: 30min (<100k LOC)
- Drift threshold: 5% cambios significativos

---

### 2. Backend Performance Profiler (Runtime Bottleneck Detection)

**QUE**: Profiler automatico que detecta cuellos botella. N+1 queries, slow queries, memory leaks, CPU hotspots, middleware lento. Instrumentacion automatica → reporte accionable.

**USAR**: `/backend-profile <project>` → analiza runtime, genera heatmap, sugiere optimizaciones con before/after metrics.

**OUTPUT**: `performance-report.json`, `n1-detection.json`, `hotspots.html`, `optimization-plan.md`

**CALIDAD**: N+1 detection >80%. Overhead <5% (sampling). Diagnosis 95% mas rapido (4-16 hrs → 10-30 min).

**ERRORS**:
- `BACK-PERF-N+1-QUERIES`: N+1 queries detectadas
- `BACK-PERF-SLOW-QUERY`: Query >100ms (configurable)
- `BACK-PERF-MEMORY-LEAK`: Memory leak detectado
- `BACK-PERF-CPU-HOTSPOT`: CPU hotspot >50%
- `BACK-PERF-MIDDLEWARE-SLOW`: Middleware >50ms
- `BACK-PERF-OVERHEAD-HIGH`: Profiling overhead >10%

**UMBRALS**:
- Sampling rate: 1% (prod), 10% (staging), 100% (dev)
- Slow query: 100ms (ajustable)
- N+1 threshold: 5+ queries similares por request
- Memory leak: >10MB growth sin GC en 5min

---

### 3. Security Scanner for Backend Code

**QUE**: Scanner vulnerabilidades especifico backend. SQL injection, XSS, CSRF, auth bypass, sensitive data leaks. AST parsing → pattern matching → Claude analysis.

**USAR**: `/backend-security <project>` → escanea codigo, genera reporte con severity scores, sugiere fixes.

**OUTPUT**: `security-findings.json`, `vulnerability-report.html`, `fix-suggestions.md`

**CALIDAD**: 70%+ vuln detection. False positive rate <25%. Soporta Node/Express, Go/gin, Python/FastAPI.

**ERRORS**:
- `BACK-SEC-SQL-INJECTION`: SQL injection posible
- `BACK-SEC-XSS-RISK`: XSS vulnerability
- `BACK-SEC-CSRF-MISSING`: CSRF token faltante
- `BACK-SEC-AUTH-BYPASS`: Auth bypass detectado
- `BACK-SEC-SENSITIVE-DATA`: Datos sensibles expuestos
- `BACK-SEC-HARD-CODED-SECRET`: Secret harcodeado
- `BACK-SEC-INSECURE-DIRECT-OBJ-REF`: IDOR vulnerability

**UMBRALS**:
- Severity: P0 (critical), P1 (high), P2 (medium), P3 (low)
- False positive target: <25%
- Context-aware: solo flagea auth routes, no public endpoints

---

### 4. API Contract Testing Generator

**QUE**: Generador de tests contractuales desde OpenAPI spec. Validacion automatica response vs schema. Integracion con Jest/Pytest.

**USAR**: `/backend-contract-test <spec.yaml>` → genera tests, valida compliance, detecta breaking changes.

**OUTPUT**: `contract-tests.{ts,py}`, `contract-validation.json`, `diff-report.html`

**CALIDAD**: Contract drift detection >90%. Integracion nativa con test suites. No breaking changes en test gen.

**ERRORS**:
- `BACK-CONTRACT-DRIFT`: Breaking change detectado
- `BACK-CONTRACT-RESPONSE-MISMATCH`: Response no cumple schema
- `BACK-CONTRACT-REQUIRED-MISSING`: Campo requerido faltante
- `BACK-CONTRACT-TYPE-MISMATCH`: Tipo incorrecto
- `BACK-CONTRACT-STATUS-CODE-WRONG`: Status code no esperado

**UMBRALS**:
- Min coverage: 80% endpoints
- Strict mode: fail en cualquier violation
- Smart optional: detecta optional fields correctamente

---

### 5. Boilerplate Detector

**QUE**: Detecta codigo repetitivo (controllers, DTOs, validators) y sugiere extract to abstraction. Reduce tech debt visualmente.

**USAR**: `/backend-boilerplate <project>` → analiza duplicacion, genera reporte con sugerencias refactoring.

**OUTPUT**: `boilerplate-report.json`, `duplicates.md`, `refactor-suggestions.md`

**CALIDAD**: Detecta >70% boilerplate. Sugiere abstracciones accionables. AST-based para precision.

**ERRORS**:
- `BACK-BOILERPLATE-EXCESS`: >50% codigo repetitivo
- `BACK-BOILERPLATE-CONTROLLER`: Controllers duplicados
- `BACK-BOILERPLATE-DTO`: DTOs similares
- `BACK-BOILERPLATE-VALIDATION`: Validacion repetitiva

**UMBRALS**:
- Similarity threshold: 85%
- Min occurrences: 3 para marcar como boilerplate
- Max lines analysis: 50k LOC por run

---

### 6. Dependency Health Checker

**QUE**: Check dependencias backend (npm, pip, go mod) → outdated, vulnerable, deprecated. Security + maintenance visibility.

**USAR**: `/backend-deps <project>` → escanea deps, genera reporte con suggestions upgrade.

**OUTPUT**: `dependency-health.json`, `upgrade-plan.md`, `security-advisory.json`

**CALIDAD**: Check contra npm/PyGo audit APIs. Sugerencias safe upgrade paths. False positive rate <10%.

**ERRORS**:
- `BACK-DEP-VULNERABLE`: Vulnerabilidad conocida
- `BACK-DEP-OUTDATED`: >2 versiones behind
- `BACK-DEP-DEPRECATED`: Package deprecado
- `BACK-DEP-LICENSE-INCOMPATIBLE`: Licencia incompatible
- `BACK-DEP-NO-MAINTENANCE`: Sin mantenimiento >1 año

**UMBRALS**:
- Vulnerability: consulta CVE database
- Outdated: >2 versiones (warning), >5 (critical)
- Deprecated: flag inmediato
- Maintenance: >1 año sin release = warning

---

### 7. Endpoint Usage Analyzer

**QUE**: Parsea logs acceso → endpoints unused/underused (candidates for deprecation). Reduce maintenance surface.

**USAR**: `/backend-usage <logs-dir>` → analiza accesos, genera heatmap, sugiere deprecation.

**OUTPUT**: `endpoint-usage.json`, `heatmap.html`, `deprecation-plan.md`

**CALIDAD**: Log parsing para common formats (Apache, Nginx, JSON). 30+ dias data recomendado.

**ERRORS**:
- `BACK-USAGE-UNUSED`: Endpoint sin accesos >30 dias
- `BACK-USAGE-UNDERUSED`: <10 accesos/dia (could be deprecable)
- `BACK-USAGE-UNDOCUMENTED`: Endpoint sin documentacion
- `BACK-USAGE-LEGACY`: Endpoint version vieja activa

**UMBRALS**:
- Unused: 0 accesos >30 dias
- Underused: <10 accesos/dia
- Analysis window: 30-90 dias
- Min requests: 100 para estadisticas validas

---

## WORKFLOW V2.0

**FLUJO COMPLETO**:
1. Ejecutar skill sobre proyecto backend
2. **Obligatorias**: Oracle + Profiler + Security
3. **Opcionales**: Contract Test, Boilerplate, Deps, Usage
4. Generar reporte unificado con todos los findings
5. CI gate: bloquea READY si P0/P1 findings

**INTEGRACION**:
- `mais_analyst_debug` → Oracle deep analysis
- `mais_analyst_debug` → Performance + Security findings
- `maisBackend` agent → Contract validation + refactors
- `mais_executor` → CI gate en F3 (qa_global)

**OUTPUT COMPLETO**: Arquitectura viva + performance heatmap + security findings + contract validation + debt tracker + dependency health + usage analysis.

---

## Tech Stack

**Languages**: TypeScript, JavaScript, Python, Go, Rust, Java
**Runtimes**: Node.js, Bun, Deno, Python, Go runtime
**Frameworks**: Express, NestJS, FastAPI, Gin, Fiber, Spring Boot
**Database**: PostgreSQL, MySQL, MongoDB, Redis, Prisma, Sequelize, TypeORM
**API**: REST, GraphQL, gRPC, WebSocket
**DevOps**: Docker, K8s, Terraform, GitHub Actions, GitLab CI

---

## MAIS+ Integration

Integracion: via Skill tool (invoke con skill name en Claude Code). Ver `.claude/agents/CLAUDE.md` para dispatch de agentes especializados.

---

*senior-backend v2.0 - Production-ready backend toolkit*

## Quality Gates
- Performance hotspots quantified with evidence.
- Security findings mapped to CWE/OWASP categories.
- Contract drift identified with affected endpoints.

## Error Codes
- BE-NO-ENDPOINTS: No API surface detected.
- BE-NO-LOGS: Missing logs or metrics for analysis.
- BE-NO-CONTRACTS: No API schema or contract found.

**Full error reference**: `.claude/templates/errors/errors.md`

## Examples
**Example 1**
- Input: Audit backend for performance regressions.
- Output: Bottleneck list with prioritized fixes.

**Example 2**
- Input: Validate API contracts against implementation.
- Output: Drift report with safe rollout plan.
