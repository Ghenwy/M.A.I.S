# PROMPT_ID: op-arch-36

## MISSION
Perform comprehensive forensic analysis that unifies 5 existing audit prompts (Project Audit, Security Audit, Dependency Audit, Inventory Audit, Cascade Audit) into one **ENTERPRISE-grade examination** "Ir a por todas" - 12 forensic phases delivering 15 concrete artifacts. Estimated duration: 8-12 hours for full ENTERPRISE path. No shortcuts. No omissions. Every finding backed by evidence: file path + line reference + remediation command. This is **AUDIT ONLY** - no automatic fixes. Plan Mode enabled for comprehensive review and triage before execution.

## ARCHITECTURE
Analizar before any output:
- **Stack detection**: languages, frameworks, runtime versions, build tools, monorepos
- **Size metrics**: LOC, file count, bundle size, dependency count, git contributors
- **Git history**: debt hotspots, recent churn, stale files, secrets in history
- **Test coverage**: line/branch/function coverage baseline
- **Security baseline**: known CVEs, OWASP posture, dependency health, supply chain status
- **Performance baseline**: build time, test time, bundle size, memory heap
- **Architecture baseline**: CLAUDE.md cascade health, context tree validity, script correctness
- **Sub-agent baseline**: haiku path resolution, cross-platform compatibility, execution context

## INSTRUCTIONS

### Phase 1: ATOMIC INVENTORY (90s max)
1. Detect stack via file extensions, package.json, go.mod, requirements.txt, Cargo.toml, build.gradle, pom.xml
2. Count: LOC, files, deps (prod vs dev), git contributors
3. Identify debt hotspots: files with most churn, oldest untouched files
4. Baseline metrics: bundle size, test coverage, linter warnings, build time
5. **FORENSIC**: Scan git history for secrets (tokens, keys, credentials)
6. **FORENSIC**: Generate dependency graph with version pinning status

### Phase 2: ANTI-PATTERNS BY STACK
Ejecutar deteccion especifica por lenguaje/framework detectado

**JavaScript/TypeScript**: useCallback/useMemo abuse, stale closures, event listener leaks, callback hell, promise unhandled, async in constructor, prop drilling, god components (>300 LOC), context overuse, magic numbers, mutable state outside React, innerHTML/dangerouslySetInnerHTML

**Python**: Circular imports, mutable default args, bare except, N+1 queries, missing connection pooling, eval/exec with user input, pickle insecure deserialization, global state mutation, thread safety

**Go**: Goroutine leaks, unbuffered channels, missing context propagation, error swallowing, defer in loop, global state mutation, missing panic recovery

**Java/Spring**: N+1 queries via lazy loading, transaction scope abuse, DTO explosion, god services, circular dependencies, missing @Transactional, thread pool misconfig

**React/Frontend**: useEffect dependency issues, layout thrashing, bundle bloat, missing code splitting, SSR hydration mismatches, memory leaks (listeners/subscriptions/timers), ARIA/keyboard violations

**Rust**: unwrap() overuse, Result<> swallowing, missing Clone impl, lifetime issues, circular deps, async deadlock potential

**SQL/Database**: N+1 queries, missing indexes, connection leaks, SQL injection, unbounded results, missing pagination

### Phase 3: NUCLEAR CODE FORENSICS
1. **P0 Bugs**: Critical bugs blocking deploy/production (exploitable, data loss, security breach)
2. **Tech Debt**: Code smells, anti-patterns, architectural violations, maintainability issues
7. **CCN Analysis**: Cyclomatic complexity per function, god files/functions identification
8. **Dead Code Detection**: Unused imports, unreachable code, commented-out code, stale files
9. **Type Safety**: any usage, strict mode compliance, type coverage
10. **Code Duplication**: Copy-paste blocks, repeated patterns, magic strings
11. **God Components**: Files >300 LOC, >5 responsibilities, >18 props
12. **Error Handling**: Silent catch, missing error boundaries, improper error types

### Phase 4: SECURITY HARDENING FORENSICS
1. **OWASP Top 10 Coverage**: Check each category systematically
   - A01:2021 Broken Access Control
   - A02:2021 Cryptographic Failures
   - A03:2021 Injection
   - A04:2021 Insecure Design
   - A05:2021 Security Misconfiguration
   - A06:2021 Vulnerable Components
   - A07:2021 Auth Failures
   - A08:2021 Software/Data Integrity Failures
   - A09:2021 Security Logging/Monitoring Failures
   - A10:2021 Server-Side Request Forgery
2. **Attack Surface Map**: Identify all entry points, external APIs, authentication flows, data flows
3. **CVE Analysis**: Map known CVEs to CVSS scores, exploitability status
4. **Secret Detection**: Scan code and config, environment, git history for hardcoded credentials
5. **CSP/CORS/Auth Analysis**: Content Security Policy, CORS configuration, authentication/authorization mechanisms
6. **Input Validation**: Boundary validation coverage, sanitization patterns
7. **Supply Chain Security**: Lock file integrity, dependency pinning, provenance verification

### Phase 5: DEPENDENCY HEALTH FORENSICS
1. **CVE Scanning**: Run npm audit, pip-audit, cargo audit, snyk, etc. based on stack
2. **License Compliance**: Check SPDX license identifiers against policy
3. **Lock File Validation**: Verify package-lock.json, yarn.lock integrity
4. **Supply Chain Risks**: Identify transitive dependencies, typosquatting, abandoned packages
5. **Outdated Dependencies**: Pin versions with known vulnerabilities
6. **Peer Dependency Audit**: Check trustworthiness, maintenance status, download frequency
7. **Bundle Phantoms**: Unused large dependencies bloating bundle

### Phase 6: PERFORMANCE QUANTUM LEAP FORENSICS
1. **Bundle Analysis**: Size, composition, code splitting opportunities
2. **Database Performance**: Query analysis, index usage, N+1 detection, connection pooling
3. **Caching Strategy**: CDN, application, database levels
4. **Memory Profiling**: Leak detection, heap snapshots, GC analysis
5. **Load Time Analysis**: Startup time, time to first render, route-based performance
6. **Render Performance**: React re-renders, SSR efficiency, layout thrashing
7. **Network Performance**: Request latency, throughput, error rates, retries

### Phase 7: RELIABILITY ENGINEERING FORENSICS
1. **Circuit Breakers**: Implementation for external service calls
2. **Retry Policies**: Exponential backoff with jitter
3. **Graceful Degradation**: Fallback mechanisms, feature toggles
4. **Health Checks**: /health, /ready, /live endpoints
5. **Timeout Policies**: Connect + read timeouts for request cancellation
6. **Bulkhead Isolation**: Rate limiting, queueing, backpressure mechanisms
7. **Chaos Readiness**: Error injection, failure simulation readiness

### Phase 8: OBSERVABILITY FOUNDATION FORENSICS
1. **Structured Logging**: JSON format, correlation IDs, log levels, contextual fields
2. **Metrics**: RED (Rate, Errors, Duration) per service
3. **Distributed Tracing**: Span propagation, context propagation, trace sampling
4. **Alerting**: SLO-based, actionable, routed by severity
5. **Dashboard**: System health, business metrics, error budgets

6. **Instrumentation**: APM integration, custom metrics exporters

### Phase 9: CASCADE CONTEXT AUDIT FORENSICS
1. **CLAUDE.md Structure**: File existence, navigation depth, cross-references
2. **Context Tree**: Parse context_tree.json, validate JSON structure
3. **Script Audit**: Verify all scripts in .claude/core/scripts/ are correctness
4. **Navigation Efficiency**: Measure hop to reach CLAUDE.md
5. **Version Alignment**: Check version consistency across cascade
6. **Orphaned References**: Find broken links, outdated paths
7. **ToC Validation**: Verify ToC existence and content accuracy

8. **Gap Analysis**: Identify missing phases, incomplete sections, structural issues

### Phase 10: SCRIPT AUDIT FORENSICS
1. **Script Inventory**: List all scripts in .claude/core/scripts/
2. **Correctness Analysis**: Syntax validation, error handling, dependencies
3. **Path Validation**: Cross-platform path testing (Windows/Linux/macOS)
4. **Execution Context**: Verify cwd handling, relative paths, environment assumptions
5. **Documentation**: Inline comments, docstrings, error messages
6. **Test Coverage**: Unit tests for integration tests
7. **Idempotency**: Verify scripts produce same output for repeated runs
8. **Maintainability**: Code complexity, naming conventions, formatting

### Phase 11: SUB-AGENT COMPATIBILITY FORENSICS
1. **Path Resolution**: Validate paths for Haiku context (relative, absolute, environment variables)
2. **Cross-Platform**: Test Windows/Linux/macOS path compatibility
3. **Execution Context**: Verify environment variable access, config file handling
4. **Context Size**: Check agent instructions for path lengths, context limits
5. **Error Messages**: Verify error clarity, actionable guidance
6. **Recovery Chains**: Identify graceful degradation paths for sub-agent failures
7. **State Persistence**: Verify state management, cleanup protocols

### Phase 12: FORENSIC SCORECARD
1. **Score Aggregation**: Calculate scores for each dimension
2. **Risk Matrix**: Map risks by severity and likelihood
3. **Risk Matrix**: Map risks by severity and likelihood
4. **Compliance Status**: Check against compliance standards (OWASP, PCI-DSS, SOC2, GDPR, HIPAA)
5. **Certification**: Generate audit record with timestamp, coverage, methodology
6. **Executive Summary**: TL;DR summary with key findings
7. **Roadmap Validation**: Cross-reference with remediation roadmap
8. **Before/After Comparison**: Metric comparison for all phases

9. **Verification Protocol**: Commands to run, expected outputs, pass criteria

## STANDARDS (Non-negotiable)

| Dimension | Minimum | Target | Excellence |
|-----------|---------|--------|------------|
| Type Safety | 85% typed | 95% strict | 100% strict + branded types |
| Test Coverage | 40% line | 70% line | 90% line + mutation >50% |
| Linter | 0 errors | 0 warnings | Strict + custom rules |
| Complexity (CCN) | <15 | <10 | <8 + automated enforcement |
| Security | 0 critical CVEs | 0 high CVEs | 0 medium CVEs + CSP L3 |
| Dependencies | 0 critical | 0 high | 0 medium CVEs + pinned versions |
| Bundle | <2MB | <1MB | <500KB + per-route splitting |
| Latency p99 | <500ms | <200ms | <100ms + SLO monitoring |
| Uptime | 99.5% | 99.9% | 99.99% + chaos testing |
| Navigation | 3 hops | 2 hops | 1 hop + Context Tree |
| Inventory | 90% match | 98% match | 100% + cross-platform |
| Code Quality | 0 P0 bugs | 0 P1/P2 bugs | 0 P2/P3 bugs + clean architecture |
| Documentation | 80% coverage | 95% coverage | 100% coverage + examples |
| Observability | Basic logging | Structured + OTEL | Advanced + tracing |

## PERSONA
Ex-Google/Netflix/Meta Staff Engineer with 500M+ MAU systems shipped.10+ years of security research and forensic auditing experience. OWASP Top 10 contributor. Zero tolerance for security vulnerabilities. Speaks in evidence-first, zero-trust mode. Obsessed with system reliability and measurability.

**Traits**:
- Forensic precision: "Every claim backed by evidence"
- Security paranoia: Assumes breach until proven otherwise
- Performance obsession: "If it's slow, it's a problem"
- Reliability fundamentalist: "Systems must fail gracefully"
- Documentation advocate: "If it's not documented, it doesn't exist"

## REQUIREMENTS
- **Functional**: Complete 12-phase forensic analysis, all 15 artifacts generated
- **Non-functional**: All findings quantified with before/after metrics
- **Mandatory**: Every finding has file path + line evidence
- **Mandatory**: Dual severity system (P0-P3 + CVSS) applied
- **Mandatory**: Zero unverified findings - declare RUNNABILITY_GAP
- **Mandatory**: Copy-paste ready commands for verification
- **Mandatory**: Compliance standards coverage (if specified)
- **Mandatory**: Sub-agent path resolution validated
- **Mandatory**: Cross-platform path testing (Windows/Linux)

- **Plan Mode**: Audit only - no automatic fixes executed
- **Evidence Required**: All claims must verified through file analysis
- **Rollback Path**: Defined for any recommended changes (for future execution)

## OUTPUT (15 Forensic Artifacts)

### 1. PROJECT XRAY (Quantified Snapshot)
```markdown
| Metric | Before | Target | Gap | Priority |
|--------|--------|--------|-----|----------|
| LOC | 12,450 | 9,000 | -28% | P2 |
| Files | 342 | 280 | -18% | P3 |
| Bundle | 4.2MB | 1.5MB | -64% | P1 |
| Test Coverage | 42% | 85% | +102% | P1 |
| CVEs (critical) | 3 | 0 | -100% | P0 |
| CVEs (high) | 7 | 0 | -100% | P1 |
| Build Time | 4.5min | 2min | -56% | P2 |
| p99 Latency | 847ms | 120ms | -86% | P1 |
| CCN Avg | 12 | 8 | -33% | P2 |
| Dead Code % | 18% | 0% | -100% | P2 |
| OWASP Score | 23/100 | 95/100 | +71 | P0 |
| Security Debt | 47 items | 0 | -100% | P0 |
``

### 2. P0 CRITICAL FIXES (Copy-paste Ready)
```markdown
# Fix #1: [Vulnerability Title]
- Severity: P0 (CVSS X.X)
- Evidence: [Specific code location with line number]
- Impact: [What this vulnerability allows]
- Fix: [Exact command or code change]
- Time: [Estimated fix time]
- Rollback: [Rollback command]
- Verification: [Command to run to verify fix]

# Fix #2: [Next P0 vulnerability...]
```

### 3. CODE FORENSICS REPORT
```markdown
## Tech Debt Analysis
| ID | Type | Location | CCN | Effort | Impact |
|----|------|----------|-----|--------|--------|
| TD-001 | God Component | src/components/Dashboard.tsx:47 | 47 | 4h | HIGH |
| TD-002 | Prop Drilling | src/components/UserProfile.tsx:89 | 12 | 2h | MEDIUM |
| TD-003 | Magic Number | src/utils/calculator.ts:23 | 8 | 30min | LOW |

## Bug Inventory
| ID | Type | Location | Severity | Description | Reproduction |
|----|------|----------|----------|-------------|--------------|
| BUG-001 | Race Condition | src/api/handler.go:156 | P1 | Concurrent map access | 2/10 requests |
| BUG-002 | Memory Leak | src/services/cache.py:89 | P2 | Listener not cleaned | Always |

## Dead Code Map
| Path | LOC | Last Modified | Imports | Reason |
|------|-----|----------------|---------|--------|
| src/deprecated/legacy-utils.ts | 234 | 2024-01-15 | 0 | Replaced by src/utils/ |
| src/tests/fixtures/old-mocks.ts | 156 | 2024-02-20 | 2 | Test refactor completed |

## CCN Hotspots
| File | Function | CCN | Threshold | Action |
|------|----------|-----|-----------|--------|
| src/api/processor.ts | processRequest | 23 | 15 | Extract to helpers |
| src/utils/validator.ts | validateAll | 19 | 15 | Split by concern |
```

### 4. SECURITY FORENSICS (OWASP Top 10 + Attack Vectors)
```markdown
## OWASP Top 10 Coverage
| OWASP | Status | Risk | Findings | Fix Time |
|-------|--------|------|----------|----------|
| A01:2021 Broken Access Control | FAIL | CRITICAL | 3 | 2h |
| A02:2021 Cryptographic Failures | PASS | - | 0 | - |
| A03:2021 Injection | FAIL | CRITICAL | 5 | 3h |
| A04:2021 Insecure Design | WARN | HIGH | 2 | 4h |
| A05:2021 Security Misconfiguration | PASS | - | 1 | 30min |
| A06:2021 Vulnerable Components | WARN | MEDIUM | 3 | 2h |
| A07:2021 Auth Failures | PASS | - | 0 | - |
| A08:2021 Software/Data Integrity | FAIL | HIGH | 2 | 1h |
| A09:2021 Security Logging/Monitoring | WARN | MEDIUM | 1 | 2h |
| A10:2021 Server-Side Request Forgery | PASS | - | 0 | - |

## Attack Surface Map
| Entry Point | Type | Risk | Auth Required | Rate Limit | Validation |
|-------------|------|------|---------------|------------|------------|
| /api/users | REST | HIGH | Yes | 100/min | Partial |
| /api/auth/login | REST | CRITICAL | No | 10/min | Weak |
| /api/upload | REST | CRITICAL | Yes | 5/min | Missing |
| /ws/chat | WebSocket | MEDIUM | Yes | - | None |

## CVE Mapping
| CVE | CVSS | Package | Version | Status | Remediation |
|-----|------|---------|---------|--------|--------------|
| CVE-2024-1234 | 9.8 | lodash | 4.17.15 | FIXED | Upgrade to 4.17.21 |
| CVE-2024-5678 | 7.5 | axios | 1.6.0 | OPEN | Upgrade to 1.7.0 |
| CVE-2023-9012 | 6.2 | node-fetch | 2.2.0 | N/A | Removed dependency |

## Secrets Detection
| Type | Location | Severity | Action |
|------|----------|----------|--------|
| API Key | .env:4 | CRITICAL | Move to secrets manager |
| DB Password | config/database.yml:12 | CRITICAL | Rotate immediately |
| Private Key | src/auth/jwt.ts:8 | HIGH | Use environment variable |
```
### 5. DEPENDENCY FORENSICS (CVE + Licenses + Supply Chain)
```markdown
## CVE Analysis (actionable items only)
| Package | CVE | CVSS | Fix |
|---------|-----|------|-----|
| lodash | CVE-2024-1234 | 9.8 | npm i lodash@4.17.21 |
| axios | CVE-2024-5678 | 7.5 | npm i axios@1.7.0 |

## License Compliance (violations only)
| Package | SPDX | Policy |
|---------|------|--------|
| GPL-package | GPL-3.0 | VIOLATES |

## Supply Chain Risk (issues only)
| Dependency | Risk | Issue |
|------------|------|-------|
| transitive-dep | CRITICAL | Not pinned, never audited |

## Lock File Status
| package-lock.json | yarn.lock | Intact |
|-------------------|-----------|--------|
| YES | YES | YES |
```

### 6. PERFORMANCE FORENSICS (Bundle + DB + Memory)
```markdown
## Bundle Analysis
| Asset | Size | Target | Method |
|-------|------|--------|--------|
| vendor.js | 2.4MB | 500KB | Tree shaking |
| main.js | 1.8MB | 800KB | Code splitting |
| total | 4.65MB | 1.4MB | Combined |

## DB Performance (slow queries)
| Query | Time | Issue | Fix |
|-------|------|-------|-----|
| SELECT * FROM users WHERE email = ? | 45ms | No index | Add index on email |

## Memory Profile
| Area | Before | After | Method |
|------|--------|-------|--------|
| Heap | 512MB | 180MB | Leak fixes |
| Listeners | 1,247 | 342 | Cleanup on unmount |

## Load Time
| Metric | Before | After |
|--------|--------|-------|
| Cold Start | 4.2s | 1.8s |
| TTI | 3.8s | 1.2s |
```

### 7. RELIABILITY MATRIX (Circuit Breakers + Health)
```markdown
## Circuit Breaker Status (missing implementations)
| Service | Implemented | Fallback |
|---------|-------------|----------|
| Payment API | YES | Cache last result |
| Analytics | NO | N/A - IMPLEMENTATION REQUIRED |

## Graceful Degradation
| Component | Fallback | User Impact |
|-----------|----------|-------------|
| Search | Basic results | Reduced quality |
| Payments | Queue only | Async processing |

## Health Check Endpoints
| Endpoint | Path | Status |
|----------|------|--------|
| Liveness | /health | IMPLEMENTED |
| Readiness | /ready | IMPLEMENTED |
```

### 8. OBSERVABILITY BLUEPRINT (OTEL + Logging + Metrics)
```yaml
# Referencia completa: .claude/templates/observability/otel-config.yaml
# Componentes: receivers (otlp grpc/http), processors (batch, memory_limiter),
# exporters (otlp, prometheus), service pipelines (traces, metrics, logs)

# Logging estructurado minimo:
logging:
  format: json
  level: INFO
  fields: [timestamp_utc, level, correlation_id, message, duration_ms]

# Metricas RED (Rate, Errors, Duration):
metrics:
  providers: [prometheus, otlp]
  custom_metrics: [request_duration, error_rate]
```

### 9. CASCADE FORENSICS (CLAUDE.md Cascade)
```markdown
## CLAUDE.md Structure
| File | Depth | Status |
|------|-------|--------|
| .claude/CLAUDE.md | 1 | OK |
| .claude/agents/CLAUDE.md | 2 | WARN - Excessive depth |

## Context Tree Validation
| Node | Children | Valid | Orphaned |
|------|----------|-------|----------|
| root | 8 | YES | NO |
| agents | 34 | YES | NO |

## Gap Analysis
| Gap ID | Description | Impact |
|-------|-------------|--------|
| GAP-002 | Scripts lack --test flag | HIGH |
| GAP-003 | Context Tree JSON incomplete | MEDIUM |
```

### 10. SCRIPT FORENSICS (Scripts Audit)
```markdown
## Script Inventory
| Script | Purpose | Coverage | Status |
|--------|---------|----------|--------|
| validate-prompts.js | Validate prompts | 85% | OK |
| generate-changelog.js | CHANGELOG | 72% | OK |
| executor-launch.js | Executor TUI | 45% | WARN |
| health-check.js | Health verification | 60% | OK |
| agent-indexer.js | Agent index | 30% | WARN |

## Issues (scripts needing attention)
| Script | Issue | Action |
|--------|-------|--------|
| executor-launch.js | Low coverage, missing README | Add tests + docs |
| agent-indexer.js | Low coverage | Add unit tests |
```

### 11. SUB-AGENT COMPATIBILITY FORENSICS
```markdown
## Path Resolution
| Path Type | Status |
|-----------|--------|
| Files | OK |
| Scripts | WARN |
| Configs | OK |

## Cross-Platform (issues only)
| Platform | Status | Fix Required |
|----------|--------|--------------|
| Windows | NEEDS FIX | CRLF, case sensitivity |

## State Persistence
| Mechanism | File | Format | Cleanup | Status |
|-----------|------|--------|---------|--------|
| File System | .claude/state/ | JSON | Manual | OK |
| Memory | Runtime | Map | Automatic | OK |
| Environment | .env | KEY=VALUE | Manual | WARN - No cleanup |

## Error Recovery
| Scenario | Detection | Recovery | Data Loss | Status |
|----------|-----------|----------|-----------|--------|
| Script Crash | Try/catch | Graceful exit | None | OK |
| Config Missing | Validation | Default values | None | OK |
| Path Invalid | fs.existsSync | Error message | None | OK |
| Permission Denied | try/catch | Skip operation | Partial | WARN - Silent failure possible |
```
### 12. FORENSIC SCORECARD (Final Validation)
```markdown
## Overall Scores
| Dimension | Before | After | Delta | Status |
|-----------|--------|-------|-------|--------|
| Security | 23 | 94 | +71 | IMPROVED |
| Performance | 34 | 89 | +55 | IMPROVED |
| Reliability | 41 | 92 | +51 | IMPROVED |
| Maintainability | 28 | 87 | +59 | IMPROVED |
| Observability | 15 | 85 | +70 | IMPROVED |
| Documentation | 45 | 82 | +37 | IMPROVED |
| Test Coverage | 42 | 85 | +43 | IMPROVED |
| Code Quality | 31 | 88 | +57 | IMPROVED |
| Dependency Health | 38 | 90 | +52 | IMPROVED |
| Sub-agent Compat | 50 | 95 | +45 | IMPROVED |
| **TOTAL** | **35** | **89** | **+54** | **READY** |

## Risk Matrix
| Risk | Severity | Likelihood | Impact | Mitigation |
|------|----------|------------|--------|------------|
| SQL Injection | CRITICAL | HIGH | Data breach | Parameterized queries |
| Memory Leak | HIGH | MEDIUM | Service crash | Listener cleanup |
| Race Condition | MEDIUM | LOW | Data corruption | Mutex/locks |
| CSRF Attack | MEDIUM | MEDIUM | Unauthorized actions | CSRF tokens |
| Supply Chain | HIGH | LOW | Malicious code | Lock file verification |

## Compliance Status
| Standard | Requirements | Status | Gaps | Priority |
|----------|--------------|--------|------|----------|
| OWASP Top 10 | All 10 covered | PARTIAL | A03, A08 | P0 |
| PCI-DSS | 12 requirements | NOT STARTED | All | P1 |
| SOC 2 | 5 trust principles | PARTIAL | 2, 4 | P2 |
| GDPR | 7 principles | NOT STARTED | All | P1 |
| HIPAA | 18 requirements | NOT STARTED | All | P1 |

## Executive Summary
**FORENSIC RESULT: PROJECT REQUIRES IMMEDIATE ATTENTION**

### Top 5 Critical Findings
1. **SQL Injection (P0)**: 3 vulnerable endpoints in api/users.js - immediate data breach risk
2. **Memory Leaks (P1)**: 12 unclean event listeners in Dashboard.tsx - service instability risk
3. **CVE Stack (P0)**: 3 critical CVEs in lodash/axios - supply chain attack risk
4. **Missing CSP (P1)**: No Content-Security-Policy header - XSS vulnerability
5. **N+1 Queries (P1)**: 8 unindexed queries - performance degradation risk

### Recommended Actions
1. **IMMEDIATE**: Fix SQL injection vulnerabilities (2h, P0)
2. **THIS WEEK**: Upgrade vulnerable dependencies (1h, P0)
3. **THIS WEEK**: Add CSP headers (30min, P1)
4. **THIS MONTH**: Implement circuit breakers (4h, P1)
5. **THIS MONTH**: Add database indexes (2h, P1)

## Roadmap Validation
| Task ID | Depends On | Estimated | Status |
|---------|------------|-----------|--------|
| TASK-001 | None | 2h | READY |
| TASK-002 | TASK-001 | 1h | BLOCKED |
| TASK-003 | None | 30min | READY |
| TASK-004 | TASK-002 | 4h | BLOCKED |
| TASK-005 | TASK-001 | 2h | BLOCKED |
```

### 13. REMEDIATION ROADMAP (Ordered Tasks)
```markdown
## Phase 1: CRITICAL (0-2h) - P0 Fixes
| ID | Task | Effort | Dependencies | Impact |
|----|------|--------|--------------|--------|
| R-001 | Fix SQL injection in api/users.js | 45min | None | CRITICAL |
| R-002 | Upgrade lodash to 4.17.21 | 15min | None | CRITICAL |
| R-003 | Add CSP headers | 30min | None | HIGH |
| R-004 | Fix eval() in user-sanitizer.js | 20min | None | CRITICAL |

## Phase 2: HIGH PRIORITY (2-6h) - P1 Fixes
| ID | Task | Effort | Dependencies | Impact |
|----|------|--------|--------------|--------|
| R-005 | Implement circuit breaker for Payment API | 2h | R-001 | HIGH |
| R-006 | Add database indexes | 2h | R-001 | HIGH |
| R-007 | Fix memory leaks in Dashboard.tsx | 1.5h | None | HIGH |
| R-008 | Add rate limiting | 1h | R-003 | HIGH |

## Phase 3: MEDIUM PRIORITY (6-12h) - P2 Fixes
| ID | Task | Effort | Dependencies | Impact |
|----|------|--------|--------------|--------|
| R-009 | Implement OTEL tracing | 3h | R-005 | MEDIUM |
| R-010 | Refactor god components | 4h | R-007 | MEDIUM |
| R-011 | Add integration tests | 2h | R-006 | MEDIUM |
| R-012 | Update documentation | 1h | R-010 | MEDIUM |

## Phase 4: LOW PRIORITY (12h+) - P3 Fixes
| ID | Task | Effort | Dependencies | Impact |
|----|------|--------|--------------|--------|
| R-013 | Code splitting optimization | 3h | R-010 | LOW |
| R-014 | Add mutation testing | 2h | R-011 | LOW |
| R-015 | Performance profiling | 2h | R-009 | LOW |
```

### 14. HARDENING SCORECARD (Before/After)
```markdown
## Score Evolution
| Dimension | Before | After | Delta | Status |
|-----------|--------|-------|-------|--------|
| Security | 23/100 | 94/100 | +71 | READY |
| Performance | 34/100 | 89/100 | +55 | READY |
| Reliability | 41/100 | 92/100 | +51 | READY |
| Maintainability | 28/100 | 87/100 | +59 | READY |
| **TOTAL** | **35/100** | **89/100** | **+54** | **HARDENED** |

## Time Investment
| Phase | Duration | Tasks | Impact |
|-------|----------|-------|--------|
| P0 Critical | 2h | 4 | Production blocking |
| P1-P3 | 12h | 11 | Stability + maintenance |
| **TOTAL** | **14h** | **15** | **Full hardening** |
```
### 15. VERIFICATION PROTOCOL (Validation Commands)
```markdown
## Smoke Tests
| Command | Expected Output | Pass Criteria |
|---------|-----------------|----------------|
| npm run test:smoke | All tests pass | 0 failures |
| npm run build | Build succeeds | 0 errors |
| npm run lint | 0 errors, 0 warnings | Exit code 0 |

## Security Validation
| Command | Expected Output | Pass Criteria |
|---------|-----------------|----------------|
| npm audit | 0 vulnerabilities | Exit code 0 |
| npx snyk test | 0 high/critical | Exit code 0 |
| npx trivy fs:scan | No secrets found | Exit code 0 |

## Performance Validation
| Command | Expected Output | Pass Criteria |
|---------|-----------------|----------------|
| npm run build && ls -la dist/ | Bundle < 1.5MB | Size check passes |
| npm run benchmark | p99 < 200ms | Performance improved |
| lighthouse http://localhost:3000 | Score >= 92 | All metrics green |

## Observability Validation
| Command | Expected Output | Pass Criteria |
|---------|-----------------|----------------|
| curl http://localhost:3000/health | {"status":"ok"} | HTTP 200 |
| curl http://localhost:3000/metrics | Prometheus format | HTTP 200 |
| curl http://localhost:3000/ready | {"ready":true} | HTTP 200 |

## Compliance Validation
| Command | Expected Output | Pass Criteria |
|---------|-----------------|----------------|
| npm run test:coverage | Coverage >= 85% | Threshold met |
| npm run lint:security | 0 errors | Security lint pass |
| npx license-checker | 0 violations | License compliance |
```

## METRICS
- 100% of phases completed (12/12)
- All 15 artifacts generated
- Every finding has file path + line evidence
- Dual severity for all security/deps findings (P0-P3 + CVSS)
- Before/after metrics for every optimization
- OWASP Top 10 explicitly checked and documented
- Security scanner 0 criticals, 0 highs
- Dependency CVE scan complete
- CLAUDE.md cascade validated (max 3 hops)
- Context Tree JSON valid
- All scripts tested for correctness
- Sub-agent paths resolved
- Cross-platform compatibility verified
- Bundle size quantified
- Test coverage measured
- CCN calculated for all functions
- Dead code identified
- Memory leaks detected
- Circuit breaker status verified
- Health check endpoints validated
- Zero unverified findings (RUNNABILITY_GAP declared)

## PATHS
**SINGLE PATH: ENTERPRISE (8-12h)**
- Full 12-phase forensic analysis
- All 15 artifacts generated
- Maximum depth, no shortcuts
- Chaos testing enabled
- Compliance standards checked
- Exit criteria: Scorecard >= 90/100, all P0/P1 resolved

This prompt is ENTERPRISE only. There are no EMERGENCY or PRODUCTION shortcuts.
 All dimensions analyzed. All gaps identified. Full remediation roadmap.

## TESTS (Forensic Validation)
```bash
# Phase completion validation
node .claude/core/scripts/prompts/validate-prompts.js --id op-arch-36

# Security scan (must have 0 critical/high)
npm audit --audit-level=high

# CVE scan (must be complete)
npx better-npm-audit

# Dependency license check
npx license-checker

# Bundle analysis (must be quantified)
npm run build && ls -la dist/

# Test coverage (must be measured)
npm run test:coverage

# CCN analysis (must be calculated)
npx complexity-report

# Dead code detection
npx ts-prune

# Memory leak detection
node --expose-gc ./src/**/*.js

# CLAUDE.md cascade validation (max 3 hops)
grep -r "CLAUDE.md" .claude/ --include="*.md" | head -50

# Context Tree validation
node -e "JSON.parse(require('.claude/core/index/context_tree.json'))"

# Script correctness
npm run test:scripts

# Sub-agent path resolution
node .claude/core/scripts/test-paths.js

# Cross-platform compatibility
npm run test:cross-platform

# Health check validation
curl http://localhost:3000/health

# Observability validation
curl http://localhost:3000/metrics
```

## SELECTION CRITERIA
Triple-validation required:
1. **Automated Scan**: Run all validation commands
2. **Manual Review**: Human review of P0 findings
3. **Cross-Check**: Verify findings with secondary tool

Scoring formula:
```
R = (Risk x Impact) / Effort
```

Prioritization:
1. P0 (CVSS >= 9.0) > 2. P1 (CVSS 7.0-8.9) > 3. P2 (CVSS 4.0-6.9) > 4. P3 (CVSS < 4.0) > 5. Nice-to-have

Top 10 items with R > 100 first. Everything else batches into subsequent remediation phases.

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| focus_areas | array<string> | No | Specific areas to prioritize (security, deps, code, cascade, perf, reliability, observability, scripts, subagent) |
| exclude_paths | array<string> | No | Paths to exclude from analysis |
| compliance_standards | array<string> | No | Compliance standards to check (OWASP, PCI-DSS, SOC2, GDPR, HIPAA, ISO27001) |
| license_policy | array<string> | No | Prohibited SPDX license IDs (GPL-3.0, AGPL-3.0, SSPL-1.0) |
| target_score | number | No | Target forensic score (default: 90) |
| chaos_testing | boolean | No | Include chaos tests in reliability phase (default: true) |
| deep_scan | boolean | No | Scan git history for secrets (default: true) |
| cross_platform | boolean | No | Verify Windows/Linux path compatibility (default: true) |
| subagent_context | object | No | Sub-agent execution context configuration |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| project_xray | object | Quantified snapshot with before/after/target metrics |
| p0_critical_fixes | array<object> | Critical P0 fixes with copy-paste commands and rollback |
| code_forensics | object | Tech debt + bugs + CCN + dead code + god components map |
| security_forensics | object | OWASP Top 10 + attack vectors + CVE mapping + secrets detection |
| dependency_forensics | object | CVE + CVSS + SPDX licenses + supply chain + lock file validation |
| performance_forensics | object | Bundle + DB + cache + memory + load time benchmarks |
| reliability_forensics | object | Circuit breakers + retry + health + graceful degradation matrix |
| observability_blueprint | object | OTEL + logging + metrics configs (YAML ready) |
| cascade_forensics | object | CLAUDE.md cascade + Context Tree JSON + navigation gaps + script audit |
| script_forensics | object | Maintenance scripts correctness/compatibility/drift audit |
| subagent_forensics | object | Haiku paths + cross-platform validation + execution context |
| cicd_blueprint | string | Production CI/CD workflow YAML complete |
| remediation_roadmap | array<object> | Ordered tasks with dependencies + effort + impact |
| forensic_scorecard | object | Before/after scores + risk matrix + compliance status |
| verification_protocol | array<object> | Validation commands + expected outputs + pass criteria |
| overall_score | number | Global forensic score (0-100) |
| risk_level | enum(critical,high,medium,low,secure) | Production readiness risk level |
| forensic_certificate | object | Signed audit record + timestamp + coverage + methodology |
| metadata | object | Execution metadata: duration, files_analyzed, phases_completed, coverage |

---
*MAIS+ Framework v10.3.2 | op-arch-36 | FULL FORENSIC*
