---
name: senior-backend
version: 2.0
description: Use when/Usar cuando you need a backend deep dive with performance, security, and contract validation.
model: opus
color: blue
---

## IA-First Contract

| Aspect | Value |
|---------|-------|
| **Inputs** | codebase target, mode (performance / security / contracts / architecture), optional PR diff |
| **Outputs** | performance-report.json, security-findings.json, contract-validation.json, architecture-map.json |
| **Quality Gates** | LINT, BUILD, UNIT |
| **Error Codes** | BACK-NO-SCOPE: scope not provided / BACK-NO-EVIDENCE: no files to analyze / BACK-PERF-CRITICAL: performance threshold exceeded / BACK-SEC-VULN: security vulnerability detected |

# Senior Backend v2.0

Production-ready backend toolkit with living architecture analysis, performance profiling, security scanning, and contract validation.

## ACTIVATION
- **Keywords**: backend, api, database, performance, security, servidor, microservicios
- **Triggers**: arquitectura backend, lento, cuello de botella, vulnerabilidad, contrato API, N+1 queries, boilerplate, dependencias
- **Files**: `**/*.ts`, `**/*.js`, `**/*.go`, `**/*.py`, `**/routes/**`, `**/controllers/**`, `**/models/**`
- **Commands**: `/mais_executor`, `/mais_analyst_debug`, `/mais_analyst_debug`

## CRITICAL RULES
- `BACK-ARCH-NO-STRUCTURE`: No detectable architecture
- `BACK-DEBT-GOD-CLASS`: >2000 LOC or >20 methods
- `BACK-DEBT-CIRCULAR-DEPS`: Circular dependencies
- `BACK-PERF-N+1-QUERIES`: N+1 queries detected
- `BACK-PERF-SLOW-QUERY`: Query >100ms
- `BACK-SEC-SQL-INJECTION`: SQL injection risk
- `BACK-SEC-AUTH-BYPASS`: Auth bypass detected
- `BACK-SEC-SENSITIVE-DATA`: Data exposed
- `BACK-CONTRACT-DRIFT`: API contract broken
- `BACK-DEP-OUTDATED`: Vulnerable/obsolete dep
- `BACK-BOILERPLATE-EXCESS`: >50% repetitive code

## WORKFLOW
**F1**: AST parsing + dependency graph → living architecture
**F2**: Performance profiling (N+1, slow queries, hotspots)
**F3**: Security scanning (SQLi, XSS, auth bypass, data leaks)
**F4**: Contract testing + boilerplate + deps + usage analysis

## OUTPUT
```
.claude/Framework/DocContratos/Backend/
- living-oracle.json (living architecture)
- debt-tracker.json (quantified debt)
- performance-report.json (bottlenecks)
- security-findings.json (vulnerabilities)
- contract-validation.json (contract drift)
- dependency-health.json (deps status)
- boilerplate-report.json (repetitive code)
- endpoint-usage.json (endpoints unused)
```

---

## CAPABILITIES V2.0

### 1. Living Backend Oracle (Architecture Runtime Analysis)

**WHAT**: Living architecture map from AST + imports/refs + runtime metrics. Layers, boundaries, integrations, debt detection. Evolves with each change.

**USE**: `/backend-oracle <project>` → views Triage (30s), Standard (5min), Deep (on-demand). Detects architectural drift.

**OUTPUT**: `living-oracle.json`, `architecture-triage.html`, `drift-report.json`

**QUALITY**: >70% accuracy. 95% time reduction (8-40 hrs → 5-10 min). Supports TypeScript, JavaScript, Go, Python.

**ERRORS**:
- `BACK-ORACLE-PARSE-FAIL`: AST parsing error
- `BACK-ORACLE-NO-STRUCTURE`: No clear structure
- `BACK-ORACLE-CIRCULAR-DEPS`: Circular dependencies
- `BACK-ORACLE-GOD-CLASS`: God class detected
- `BACK-ORACLE-LAYER-VIOLATION`: Layer violation (UI→DB)
- `BACK-ORACLE-CONFIDENCE-LOW`: Confidence <60%

**THRESHOLDS**:
- Confidence: 60% (low), 80% (good), 95% (excellent)
- Max triage elements: 30
- Timeout: 30min (<100k LOC)
- Drift threshold: 5% cambios significativos

---

### 2. Backend Performance Profiler (Runtime Bottleneck Detection)

**WHAT**: Automatic profiler that detects bottlenecks. N+1 queries, slow queries, memory leaks, CPU hotspots, slow middleware. Automatic instrumentation → actionable report.

**USE**: `/backend-profile <project>` → analyzes runtime, generates heatmap, suggests optimizations with before/after metrics.

**OUTPUT**: `performance-report.json`, `n1-detection.json`, `hotspots.html`, `optimization-plan.md`

**QUALITY**: N+1 detection >80%. Overhead <5% (sampling). Diagnosis 95% faster (4-16 hrs → 10-30 min).

**ERRORS**:
- `BACK-PERF-N+1-QUERIES`: N+1 queries detected
- `BACK-PERF-SLOW-QUERY`: Query >100ms (configurable)
- `BACK-PERF-MEMORY-LEAK`: Memory leak detected
- `BACK-PERF-CPU-HOTSPOT`: CPU hotspot >50%
- `BACK-PERF-MIDDLEWARE-SLOW`: Middleware >50ms
- `BACK-PERF-OVERHEAD-HIGH`: Profiling overhead >10%

**THRESHOLDS**:
- Sampling rate: 1% (prod), 10% (staging), 100% (dev)
- Slow query: 100ms (adjustable)
- N+1 threshold: 5+ similar queries per request
- Memory leak: >10MB growth without GC in 5min

---

### 3. Security Scanner for Backend Code

**WHAT**: Backend-specific vulnerability scanner. SQL injection, XSS, CSRF, auth bypass, sensitive data leaks. AST parsing → pattern matching → Claude analysis.

**USE**: `/backend-security <project>` → scans code, generates report with severity scores, suggests fixes.

**OUTPUT**: `security-findings.json`, `vulnerability-report.html`, `fix-suggestions.md`

**QUALITY**: 70%+ vuln detection. False positive rate <25%. Supports Node/Express, Go/gin, Python/FastAPI.

**ERRORS**:
- `BACK-SEC-SQL-INJECTION`: SQL injection possible
- `BACK-SEC-XSS-RISK`: XSS vulnerability
- `BACK-SEC-CSRF-MISSING`: CSRF token missing
- `BACK-SEC-AUTH-BYPASS`: Auth bypass detected
- `BACK-SEC-SENSITIVE-DATA`: Sensitive data exposed
- `BACK-SEC-HARD-CODED-SECRET`: Hardcoded secret
- `BACK-SEC-INSECURE-DIRECT-OBJ-REF`: IDOR vulnerability

**THRESHOLDS**:
- Severity: P0 (critical), P1 (high), P2 (medium), P3 (low)
- False positive target: <25%
- Context-aware: only flags auth routes, not public endpoints

---

### 4. API Contract Testing Generator

**WHAT**: Contract test generator from OpenAPI spec. Automatic response vs schema validation. Integration with Jest/Pytest.

**USE**: `/backend-contract-test <spec.yaml>` → generates tests, validates compliance, detects breaking changes.

**OUTPUT**: `contract-tests.{ts,py}`, `contract-validation.json`, `diff-report.html`

**QUALITY**: Contract drift detection >90%. Native integration with test suites. No breaking changes in test gen.

**ERRORS**:
- `BACK-CONTRACT-DRIFT`: Breaking change detected
- `BACK-CONTRACT-RESPONSE-MISMATCH`: Response does not match schema
- `BACK-CONTRACT-REQUIRED-MISSING`: Required field missing
- `BACK-CONTRACT-TYPE-MISMATCH`: Incorrect type
- `BACK-CONTRACT-STATUS-CODE-WRONG`: Unexpected status code

**THRESHOLDS**:
- Min coverage: 80% endpoints
- Strict mode: fail on any violation
- Smart optional: detects optional fields correctly

---

### 5. Boilerplate Detector

**WHAT**: Detects repetitive code (controllers, DTOs, validators) and suggests extract to abstraction. Visually reduces tech debt.

**USE**: `/backend-boilerplate <project>` → analyzes duplication, generates report with refactoring suggestions.

**OUTPUT**: `boilerplate-report.json`, `duplicates.md`, `refactor-suggestions.md`

**QUALITY**: Detects >70% boilerplate. Suggests actionable abstractions. AST-based for precision.

**ERRORS**:
- `BACK-BOILERPLATE-EXCESS`: >50% repetitive code
- `BACK-BOILERPLATE-CONTROLLER`: Duplicated controllers
- `BACK-BOILERPLATE-DTO`: Similar DTOs
- `BACK-BOILERPLATE-VALIDATION`: Repetitive validation

**THRESHOLDS**:
- Similarity threshold: 85%
- Min occurrences: 3 to flag as boilerplate
- Max lines analysis: 50k LOC per run

---

### 6. Dependency Health Checker

**WHAT**: Checks backend dependencies (npm, pip, go mod) → outdated, vulnerable, deprecated. Security + maintenance visibility.

**USE**: `/backend-deps <project>` → scans deps, generates report with upgrade suggestions.

**OUTPUT**: `dependency-health.json`, `upgrade-plan.md`, `security-advisory.json`

**QUALITY**: Checks against npm/PyGo audit APIs. Safe upgrade path suggestions. False positive rate <10%.

**ERRORS**:
- `BACK-DEP-VULNERABLE`: Known vulnerability
- `BACK-DEP-OUTDATED`: >2 versions behind
- `BACK-DEP-DEPRECATED`: Deprecated package
- `BACK-DEP-LICENSE-INCOMPATIBLE`: Incompatible license
- `BACK-DEP-NO-MAINTENANCE`: No maintenance >1 year

**THRESHOLDS**:
- Vulnerability: queries CVE database
- Outdated: >2 versions (warning), >5 (critical)
- Deprecated: immediate flag
- Maintenance: >1 year without release = warning

---

### 7. Endpoint Usage Analyzer

**WHAT**: Parses access logs → endpoints unused/underused (candidates for deprecation). Reduces maintenance surface.

**USE**: `/backend-usage <logs-dir>` → analyzes access, generates heatmap, suggests deprecation.

**OUTPUT**: `endpoint-usage.json`, `heatmap.html`, `deprecation-plan.md`

**QUALITY**: Log parsing for common formats (Apache, Nginx, JSON). 30+ days data recommended.

**ERRORS**:
- `BACK-USAGE-UNUSED`: Endpoint with no access >30 days
- `BACK-USAGE-UNDERUSED`: <10 accesses/day (could be deprecable)
- `BACK-USAGE-UNDOCUMENTED`: Endpoint without documentation
- `BACK-USAGE-LEGACY`: Old version endpoint still active

**THRESHOLDS**:
- Unused: 0 accesses >30 days
- Underused: <10 accesses/day
- Analysis window: 30-90 days
- Min requests: 100 for valid statistics

---

## WORKFLOW V2.0

**FULL FLOW**:
1. Run skill on backend project
2. **Mandatory**: Oracle + Profiler + Security
3. **Optional**: Contract Test, Boilerplate, Deps, Usage
4. Generate unified report with all findings
5. CI gate: blocks READY if P0/P1 findings

**INTEGRATION**:
- `mais_analyst_debug` → Oracle deep analysis
- `mais_analyst_debug` → Performance + Security findings
- `maisBackend` agent → Contract validation + refactors
- `mais_executor` → CI gate in F3 (qa_global)

**FULL OUTPUT**: Living architecture + performance heatmap + security findings + contract validation + debt tracker + dependency health + usage analysis.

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

Integration: via Skill tool (invoke with skill name in Claude Code). See `.claude/agents/CLAUDE.md` for specialized agent dispatch.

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
