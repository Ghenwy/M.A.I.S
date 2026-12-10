# Quality Pipeline — MAIS+ v10.3.2
> Pipeline completo: CleanCode + Seguridad + QA + Contrato + Observabilidad + Performance + Resiliencia + Release.
> Aplica a: app, API, microservicio, frontend, CLI, libreria.

---

## Cuando ejecutar

| Contexto | Fases minimas |
|----------|---------------|
| PR review | F0, F1, F2, F5 |
| Hotfix | F0, F2, F5-smoke, F16 |
| Refactor | F0, F1, F5, F6 |
| Pre-release (>=MVP) | F0-F13, F15 |
| Auditoria completa | Todas |

---

## Scope Matrix

> **DEFAULT: Prod.** Incluye: ThreatModel + Preflight + CleanCode + SecStatic + SecHistory + SupplyChain + Unit + Integration + Contract + AuthMatrix + DAST + BusinessSec + E2E + Performance + A11y + EnvParity + ReleaseGate + PostDeploy. Bajar scope es excepcion justificada. Subir a Entpr es voluntario. (LINT+BUILD+SMOKE+UNIT+UNIT critical modules+E2E+VISUAL+CONTRACT+A11Y+LOG+SMOKE-POST+SBOM)

| Scope | Fases obligatorias | QA Gates |
|-------|--------------------|----------|
| PoC | F0, F1, F2, F5 | LINT+BUILD+SMOKE+UNIT |
| MVP | F0-F2, F4, F5, F11 | +UNIT critical modules |
| MVP+ | F0-F8, F11, F12 | +E2E+VISUAL+CONTRACT |
| **Prod** *(DEFAULT)* | **F-1, F0-F16** | **+A11Y+LOG+SMOKE-POST+SBOM** |
| Entpr | Todas | +AUTHMATRIX+CHAOS+DORA |

```bash
node .claude/core/scripts/scope/scope-calculator.js --scope=<poc|mvp|mvp+|production|enterprise>
node .claude/core/scripts/hardening/gate-runner.js --scope=<scope> --output=json
```

---

## Metodologia de Testing

| Situacion | Metodologia | Razon |
|-----------|-------------|-------|
| Logica, bugfixes deterministicos, modulos | TDD | ciclo red-green-refactor |
| Features, flujos de usuario, integracion visible | ATDD | criterios de aceptacion primero |
| Trabajo mixto | ATDD outside + TDD inside | |
| Usuario especifica otra | Respetar siempre | override total |

Arquitectura por defecto: **Hexagonal** (ports+adapters). Escalar a Clean Architecture solo si ADR-004:
5+ use cases orquestados, 10+ entidades con reglas complejas, o capa de adaptadores cross-cutting explicitamente necesaria.

---

## FASES

### F-1 — SHIFT-LEFT `[Prod/Entpr — antes de plan_creator]`
- **Agentes**: `mais_security_master`
- **Accion**: Threat model STRIDE (Spoofing/Tampering/Repudiation/InfoDisclosure/DoS/Elevation). Requiere `threat-model.md` con attack surface + mitigaciones antes de `mais_plan_creator`.
- **Security req en PRD**: `mais_prd_gen` debe incluir seccion de requisitos de seguridad — sin ellos el plan no los implementa.
- **Gap activo**: GAP-E — no existe script ni template. Entrega: `threat-model.md` firmado.

### F0 — PREFLIGHT `[todas las scopes]`
- **Agentes**: `mais_ops_docs_one`
- **Tools**: `framework-health.js --check all` | `drift-detector.js` | `ucp.js` (context provider)
- **Gates**: PASS/BLOCK — cualquier FAIL bloquea el pipeline completo.
- **Valida**: stack detectado, config validada al inicio (GEN-CONFIG-001), sin drift de framework, rutas canonicas OK.

### F1 — CLEANCODE `[todas las scopes]`
- **Agentes**: `mais_tech_excell` → `tech_one` → `tech_worker_one`
- **Tools**: `gate-runner.js` + 27 perfiles YAML en `.claude/core/cleanCode/` (general, typescript, react, svelte, nodejs, python, go…)
- **Gates**: CCN<=15 | fn<=125 LOC | mod<=650 LOC | nesting<=5 | TS any<=15% | ratio_funcs_ccn_le_15>=95%
- **APs criticos**: GEN-COMPLEXITY-001 / GEN-SIZE-001 / GEN-ERRORS-001 (no silent catch) / GEN-MUTABILITY-001 / TS-ANY-001 / TS-PROM-001 / TS-EXHAUST-001
- **AC**: 0 violaciones AP-TECH-001 a AP-TECH-005. CCN>15 = zero-tolerance, bloquea merge.

### F2 — SECURITY STATIC `[todas las scopes]`
- **Agentes**: `mais_security_master` → `sec_one` → `sec_worker_one/two`
- **Tools**: `mais-security-tools` skill | eslint-plugin-security | grep OWASP A01-A10
- **Cubre**: SQL injection (AP-BACK-001) / XSS/innerHTML (JS-DOMXSS-001) / eval/exec prohibidos / CSRF tokens / HTTP headers / no ssl_verify=False / schema validation (zod/pydantic/joi)
- **APs**: AP-SEC-001 a AP-SEC-007. SEC-TOKEN-001: nunca exponer tokens en logs ni output.
- **AC**: 0 CRITICAL/HIGH sin mitigar. HTTPS + explicit timeout en todas las llamadas salientes.

### F3 — SECRET HISTORY SCAN `[MVP+ / Prod / Entpr]`
- **Agentes**: `mais_sec_two` → `sec_worker_one`
- **Tools**: `gitleaks --source git` (historial completo) | `trufflehog filesystem --directory=.`
- **Razon**: estado actual puede estar limpio pero tokens comprometidos en commits anteriores siguen validos.
- **Gap activo**: GAP-G — no esta integrado en pipeline actual.
- **AC**: 0 leaks historicos. Si se encuentra: rotacion de credencial + audit de exposicion.

### F4 — SUPPLY CHAIN `[MVP / Prod / Entpr]`
- **Agentes**: `mais_sec_two`
- **Tools**: `npm audit --audit-level=high` | `pip-audit` | Trivy | cdxgen/syft (SBOM)
- **SBOM**: inventario completo de dependencias transitivas + versiones + licencias — responde "estas afectado por CVE-X?" en <24h.
- **Gap activo**: GAP-F (SBOM generation). License compliance: verificar GPL contagio en deps transitivas.
- **AC**: 0 CVE CRITICAL sin patch. Lock files commiteados y consistentes. Sin licencias incompatibles.

### F5 — UNIT TESTS `[todas las scopes]`
- **Agentes**: `mais_qa_master` → `qa_one` → `qa_worker_one/two`
- **Distribucion**: 60-70% del total de tests. BDD format: `describe('context') + it('should behavior')`. AAA pattern (Arrange/Act/Assert).
- **Tools**: `testing.yaml` gates | jest/vitest/pytest. Suite max 12 minutos (FAIL si excede).
- **Gates minimos**: lines>=40%, branches>=25%, mutation>=10%, flaky=0.
- **Gates excelencia** (modulos criticos): lines>=70%, branches>=50%, mutation>=20%.
- **APs**: TST-TRIV-001 (no trivial asserts) / TST-SNAP-001 (no snapshots en logica de negocio) / TST-FLK-001 (cero flaky) / TST-MOCK-001 (mocks solo para I/O externo).
- **AC**: min 1 test de error/timeout path por caso critico. No shared mutable state entre tests.

### F6 — INTEGRATION TESTS `[MVP+ / Prod / Entpr]`
- **Agentes**: `mais_qa_one` → `qa_worker_three`
- **Distribucion**: 20-30% del total. Infra real o testcontainers — NO mocks de DB.
- **Tools**: `.claude/core/manual-tests/legacy/test-full-pipeline.js` | `.claude/core/manual-tests/legacy/test-prd-to-plan.js`
- **Cubre**: API boundaries, DB integration, service borders, external service mocking.
- **AC**: contratos de API verificados, no unbounded result sets, queries parametrizadas.

### F7 — CONTRACT TESTING `[MVP+ / Prod / Entpr]`
- **Agentes**: `mais_back_two`
- **Tools**: Pact.io (consumer-driven contracts) | openapi-diff (schema drift detection)
- **Razon**: el backend puede cambiar un campo y todos los unit tests pasan — el consumer lo detecta aqui.
- **Cubre**: REST contracts, event schema validation (Kafka/queues), gRPC protobuf drift.
- **Gap activo**: GAP-H — Pact no esta integrado.
- **AC**: 0 breaking changes sin version bump documentado. Consumers notificados.

### F8 — AUTH MATRIX `[Prod / Entpr]`
- **Agentes**: `mais_sec_one` → `sec_worker_two`
- **Accion**: matrix sistematica rol x endpoint x permiso — admin/user/guest/service contra cada ruta.
- **Cubre**: OWASP A01:2021 Broken Access Control (el #1). JWT algorithm confusion / alg:none bypass / session fixation.
- **Gap activo**: GAP-I — sin protocolo ni script actualmente.
- **AC**: 0 accesos incorrectos. Toda combinacion prohibida retorna 401/403 verificado.

### F9 — DAST `[Prod / Entpr]`
- **Agentes**: `mais_sec_two`
- **Tools**: OWASP ZAP `zap-full-scan.py` | Nikto (complementario)
- **Cubre**: inyeccion activa, XSS reflejado/almacenado, CORS misconfiguration, subdomain takeover, certificate expiry, rate limiting bajo carga.
- **Gap activo**: GAP-C — ZAP no esta en pipeline CI actual.
- **AC**: 0 HIGH sin mitigar en entorno de staging antes de prod.

### F10 — BUSINESS LOGIC SEC `[Prod / Entpr]`
- **Agentes**: `mais_sec_one`
- **Cubre**: workflow bypass (saltar pasos de un flujo), race conditions (TOCTOU), IDOR (acceso a recursos de otros usuarios), mass assignment.
- **Gap activo**: GAP-D — no automatizable completamente, requiere checklist manual + tests dirigidos.
- **AC**: checklist firmado. Race conditions verificadas con tests concurrentes donde aplica.

### F11 — E2E `[MVP+ / Prod / Entpr]`
- **Agentes**: `mais_qa_one`
- **Distribucion**: 10% del total. Solo flujos criticos de usuario — no happy-path-only.
- **Tools**: `mais-playwright` skill | Playwright. Cada test: loading state + error state + empty state.
- **AC**: 0 flaky. Cancel requests on component unmount. Bundle <=700KB JS / <=200KB CSS (RCT-BUNDLE-001).

### F12 — PERFORMANCE `[MVP+ / Prod / Entpr]`
- **Agentes**: `mais_back_master` (load) + `mais_ops_docs_master` (SLO)
- **Tools**: k6 (load/stress/spike) + `reliability-forensics.js` | Artillery (alternativa)
- **SLO/SLI**: error budget definido + burn rate alerts: 14.4x consumo = P0 / 6x = P1.
- **Gaps activos**: GAP-A (k6 skill) + GAP-B (chaos/resilience — pod failures, network partitions, Chaos Monkey/Litmus).
- **AC**: P95 latencia < SLO definido. Error rate < 1% bajo carga nominal. Graceful shutdown en SIGTERM.

### F13 — A11Y `[MVP+ / Prod / Entpr]`
- **Agentes**: `mais_front_two`
- **Tools**: `mais-ui-a11y-tools` skill | axe-core | Colour Contrast Analyser
- **Cubre WCAG 2.1 AA**: contraste 4.5:1 (texto normal) / 3:1 (texto grande) | navegacion por teclado completa | ARIA roles | alt text | `prefers-reduced-motion`.
- **Nota**: axe-core detecta ~35% de issues — screen reader real (NVDA/VoiceOver) necesario para cobertura completa.
- **AC**: 0 violations AA. Toda funcionalidad alcanzable por teclado. Formularios: labels explicitos.

### F14 — ENVIRONMENT PARITY `[Prod / Entpr]`
- **Agentes**: `mais_ops_docs_one`
- **Accion**: diff entre staging y prod — runtime versions (Node/Python/DB), env vars, feature flags, config activa.
- **Gap activo**: GAP-J — `environment-diff.js` no existe. Config drift es causa #1 de "funciona en staging, falla en prod".
- **AC**: 0 divergencias criticas documentadas sin justificacion. Feature flags auditados (eliminar flags stale).

### F15 — RELEASE GATE `[MVP / Prod / Entpr]`
- **Agentes**: `mais_ops_docs_master`
- **Tools**: `release-gate.js --profile production` | `dod-verify.js` | `CHANGELOG.md` (hand-written)
- **Valida**: todos los APs previos pasados | entrada en CHANGELOG.md para los cambios visibles | ADRs para decisiones significativas | no commented-out code.
- **Rollback drill**: GAP-K — procedimiento de rollback debe ser ejercido periodicamente, no solo documentado.
- **AC**: PASS obligatorio. BLOCK = deploy prohibido hasta resolver.

### F16 — POST-DEPLOY `[Prod / Entpr]`
- **Agentes**: `mais_ops_docs_one`
- **Tools**: smoke suite en entorno destino | canary analyzer (GAP-L)
- **Protocolo**: smoke OK en <5min tras deploy. Si falla: rollback inmediato automatico.
- **Canary**: desplegar 5-10% trafico, comparar metricas canary vs baseline durante 15min. Auto-rollback si error rate > threshold.
- **Incident protocol**: T+0 detectar / T+5 P0 abierto / T+15 rollback ejecutado / T+48h post-mortem.
- **AC**: smoke verde antes de promover trafico completo. Alert coverage: cada SLO tiene exactamente 1 alert + 1 runbook.

### F17 — OBSERVABILITY AUDIT `[Prod / Entpr]`
- **Agentes**: `mais_back_two` + `mais_ops_docs_one`
- **Tools**: `observability-blueprint.js` | distributed tracing (Jaeger/OTEL)
- **Cubre**: tracing completeness (todos los service calls trazados) | alert coverage matrix (SLO→alert→runbook) | RUM/Core Web Vitals en produccion | DORA metrics (Deployment Freq / Lead Time / Change Failure Rate / MTTR).
- **Gaps activos**: GAP-L (canary analyzer) + GAP-M (alert matrix) + GAP-N (DORA tracking).
- **AC**: sin puntos ciegos en tracing. Cada SLO tiene runbook. DORA baseline establecido.

---

## Anti-Patrones Criticos — Referencia Rapida

| ID | Dominio | Que detecta | Severidad |
|----|---------|-------------|-----------|
| GEN-COMPLEXITY-001 | CleanCode | CCN > 15 | CRITICAL |
| GEN-SIZE-001 | CleanCode | fn>125 LOC o mod>650 LOC | CRITICAL |
| GEN-ERRORS-001 | CleanCode | catch vacio / except:pass | CRITICAL |
| GEN-MUTABILITY-001 | CleanCode | estado mutable compartido | HIGH |
| TS-ANY-001 | TypeScript | uso de `any` > 15% | HIGH |
| TS-PROM-001 | TypeScript | floating promises | HIGH |
| TS-EXHAUST-001 | TypeScript | switch sin default exhaustivo | MEDIUM |
| TST-TRIV-001 | Testing | `expect(true).toBe(true)` | HIGH |
| TST-FLK-001 | Testing | test flaky (tiempo/orden dependiente) | CRITICAL |
| TST-SNAP-001 | Testing | snapshot en logica de negocio | MEDIUM |
| AP-SEC-001 | Security | eval/exec con input usuario | CRITICAL |
| AP-SEC-002 | Security | innerHTML= sin sanitizar | CRITICAL |
| AP-SEC-003 | Security | SQL concatenado (no parametrizado) | CRITICAL |
| JS-DOMXSS-001 | Security | innerHTML= directo | CRITICAL |
| AP-BACK-001 | Backend | query sin parametrizar | CRITICAL |
| RCT-BUNDLE-001 | Frontend | bundle >700KB JS / >200KB CSS | HIGH |

---

## GAPs Activos

| ID | Categoria | Gap | Tool | Agente responsable | P |
|----|-----------|-----|------|--------------------|---|
| GAP-A | Performance | Load testing (k6/Artillery) — falta skill | k6 | `mais_back_master` | P1 |
| GAP-B | Resilience | Chaos engineering (pod/network failures) | Chaos Monkey / Litmus | `mais_back_master` | P1 |
| GAP-C | Sec DAST | ZAP active scan no integrado en CI | `zap-full-scan.py` | `mais_sec_two` | P0 |
| GAP-D | Business sec | Logic bypass / race conditions / IDOR | checklist + tests dirigidos | `mais_sec_one` | P1 |
| GAP-E | Shift-left | Threat modeling STRIDE — sin template ni protocolo | `threat-model.md` | `mais_security_master` | P0 |
| GAP-F | Supply chain | SBOM generation — sin script | cdxgen / syft | `mais_sec_two` | P1 |
| GAP-G | Supply chain | Secret scan historial git | `gitleaks --source git` | `mais_sec_worker_one` | P0 |
| GAP-H | Contract | Pact/CDC consumer-driven contracts | pact.io | `mais_back_two` | P1 |
| GAP-I | Auth | Authorization matrix (rol x endpoint) | script custom | `mais_sec_one` | P0 |
| GAP-J | Env parity | Staging vs prod config diff | `environment-diff.js` | `mais_ops_docs_one` | P1 |
| GAP-K | Deploy | Rollback drill periodico automatizado | runbook exercise | `mais_ops_docs_master` | P1 |
| GAP-L | Deploy | Canary automated metric analysis | custom | `mais_ops_docs_one` | P1 |
| GAP-M | Observ | Alert coverage matrix (SLO→alert→runbook) | custom | `mais_ops_docs_one` | P1 |
| GAP-N | Observ | DORA metrics tracking | custom | `mais_ops_docs_master` | P2 |

**Cobertura actual**: ~68% (sin GAPs). Con P0 GAPs cerrados: ~82%. Con todos los GAPs: ~96%.
Restante 4%: red team humano periodico + formal verification para logica critica.

---

## Verificacion Final

```bash
# Health + release gate
node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict
node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict
node .claude/core/scripts/script_council/dod-verify.js --scope=<scope> --output=json

# CleanCode por stack
node .claude/core/scripts/hardening/gate-runner.js --profile typescript --output json

# Informe de actividad de git (no versionado; CHANGELOG.md se escribe a mano)
node .claude/core/scripts/changelog/generate.js

# Cobertura + mutation
npx jest --coverage --coverageThreshold='{"global":{"lines":40,"branches":25}}'
```

---
*MAIS+ Framework v10.3.2 | Quality Pipeline | Verified: 2026-03-20*
