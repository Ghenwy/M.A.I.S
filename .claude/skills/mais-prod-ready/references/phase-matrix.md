# Phase Matrix — mais-prod-ready

Referencia tecnica completa de las 17 fases. Usar cuando SKILL.md no tenga suficiente detalle.

---

## F-1 — SHIFT-LEFT

| Campo | Valor |
|-------|-------|
| Scope | Prod / Entpr |
| Agente | `mais_security_master` |
| Cuando | Antes de `mais_plan_creator` — threat model en PRD, no al final |
| Metodologia | STRIDE: Spoofing / Tampering / Repudiation / InfoDisclosure / DoS / Elevation |
| Entregable | `threat-model.md`: attack surface + trust boundaries + amenazas + mitigaciones |
| Gap activo | GAP-E — no existe template ni script |
| AC | `threat-model.md` firmado por security_master antes de pasar a planificacion |

**Por que importa**: security requirements en el PRD garantizan que el plan las implementa. Sin ellos, la seguridad se convierte en retrofit costoso en F2/F9.

---

## F0 — PREFLIGHT

| Campo | Valor |
|-------|-------|
| Scope | Todas |
| Agente | `mais_ops_docs_one` |
| Tools | `framework-health.js` / `drift-detector.js` / `ucp.js` |
| Gate | PASS/BLOCK — bloquea todo el pipeline si falla |
| Valida | Stack detectado, config validada al inicio (GEN-CONFIG-001), sin drift de framework, rutas canonicas OK |
| AC | Cero FAIL. Si algun check falla: corregir antes de continuar. |

---

## F1 — CLEANCODE

| Campo | Valor |
|-------|-------|
| Scope | Todas |
| Agentes | `mais_tech_excell` -> `tech_one` -> `tech_worker_one` |
| Tools | `gate-runner.js` + 27 perfiles YAML + `mais-cleancode-enforcement` skill |
| Perfiles disponibles | angular, astro, dart, django, dotnet, express, fastapi, flask, flutter, general, go, html5, java, javascript, mcp, nodejs, php, python, react, rust, springboot, typescript, vue + svelte |

Gates numericos:

| Metrica | Limite | Severidad |
|---------|--------|-----------|
| CCN por funcion | <= 15 | CRITICAL (AP-TECH-001) |
| Funcion LOC | <= 125 | CRITICAL (AP-TECH-002) |
| Modulo LOC | <= 650 | HIGH |
| Nesting depth | <= 5 | HIGH |
| TS any ratio | <= 15% | HIGH (TS-ANY-001) |
| ratio_funcs_ccn_le_15 | >= 95% | HIGH |

Anti-patrones F1:

| ID | Que detecta | Accion |
|----|-------------|--------|
| GEN-COMPLEXITY-001 | CCN > 15 | zero-tolerance, bloquea merge, refactor obligatorio |
| GEN-SIZE-001 | fn>125 LOC o mod>650 LOC | extraccion de funciones/modulos |
| GEN-ERRORS-001 | catch vacio / except:pass | never silent catch — siempre log + re-raise |
| GEN-MUTABILITY-001 | estado mutable compartido | inmutabilidad por defecto |
| TS-ANY-001 | `any` > 15% | prefer `unknown`, typed contracts |
| TS-PROM-001 | floating promises | await o .catch() explicito siempre |
| TS-EXHAUST-001 | switch sin default exhaustivo | agregar default o never assertion |

---

## F2 — SECURITY STATIC

| Campo | Valor |
|-------|-------|
| Scope | Todas |
| Agentes | `mais_security_master` -> `sec_one` -> `sec_worker_one/two` |
| Tools | `mais-security-tools` skill / eslint-plugin-security / grep OWASP A01-A10 |

OWASP coverage por anti-patron:

| AP ID | OWASP | Que detecta |
|-------|-------|-------------|
| AP-SEC-001 | A03:Injection | eval() / exec() / new Function() con input usuario |
| AP-SEC-002 | A03:XSS | innerHTML= sin sanitizar (= JS-DOMXSS-001) |
| AP-SEC-003 | A03:Injection | SQL concatenado — no parametrizado (= AP-BACK-001) |
| AP-SEC-004 | A02:Crypto | ssl_verify=False / rejectUnauthorized:false |
| AP-SEC-005 | A05:Misconfig | default credentials / debug endpoints activos |
| AP-SEC-006 | A07:Auth | JWT sin validacion de algoritmo |
| AP-SEC-007 | A09:Logging | tokens/credenciales en logs (SEC-TOKEN-001) |
| JS-DOMXSS-001 | A03:XSS | innerHTML= directo en JS/TS/Svelte |
| AP-BACK-001 | A03:Injection | query string concatenada en ORM/raw SQL |

AC F2: HTTPS en toda llamada saliente. Explicit timeout (connect + read) en todo outbound HTTP.

---

## F3 — SECRET HISTORY SCAN

| Campo | Valor |
|-------|-------|
| Scope | MVP+ / Prod / Entpr |
| Agentes | `mais_sec_two` -> `sec_worker_one` |
| Tools | gitleaks (preferido) / trufflehog / grep en git log |
| Gap activo | GAP-G — no integrado en CI actual |

Por que el estado actual puede estar limpio pero el historial no: tokens comprometidos en commits anteriores siguen siendo validos aunque el archivo haya sido modificado o eliminado. Un attacker con acceso al repo puede recuperarlos con `git log -p`.

---

## F4 — SUPPLY CHAIN

| Campo | Valor |
|-------|-------|
| Scope | MVP / Prod / Entpr |
| Agente | `mais_sec_two` |
| Tools | npm audit / pip-audit / Trivy / cdxgen / syft / license-checker |
| Gap activo | GAP-F (SBOM generation sin script) |

SBOM responde: "estas afectado por CVE-X?" en <24h con inventario completo de dependencias transitivas + versiones + licencias.

License compliance: verificar GPL contagio en deps transitivas (LGPL puede requerir disclosure).

---

## F5 — UNIT TESTS

| Campo | Valor |
|-------|-------|
| Scope | Todas |
| Agentes | `mais_qa_master` -> `qa_one` -> `qa_worker_one/two` |
| Tools | jest / vitest / pytest + stryker (mutation) |
| Distribucion | 60-70% del total de tests |
| Formato | BDD: `describe('context') + it('should behavior')`. AAA: Arrange/Act/Assert |
| Suite max | 12 minutos (FAIL si excede) |

Coverage gates:

| Gate | Global | Critico |
|------|--------|---------|
| Lines | >= 40% | >= 70% |
| Branches | >= 25% | >= 50% |
| Mutation | >= 10% | >= 20% |
| Flaky | = 0 | = 0 (BLOCK absoluto) |

Nota: mutation >= 10% es floor minimo. Para modulos de negocio criticos, 20%+ es excelencia real.

---

## F6 — INTEGRATION TESTS

| Campo | Valor |
|-------|-------|
| Scope | MVP+ / Prod / Entpr |
| Agentes | `mais_qa_one` -> `qa_worker_three` |
| Distribucion | 20-30% del total |
| Regla | Infra real o testcontainers — NUNCA mocks de DB en integration |
| Cubre | API boundaries, DB integration, service borders, external service mocking |

---

## F7 — CONTRACT TESTING

| Campo | Valor |
|-------|-------|
| Scope | MVP+ / Prod / Entpr |
| Agente | `mais_back_two` |
| Tools | Pact.io (consumer-driven) / openapi-diff (schema drift) |
| Gap activo | GAP-H — Pact no integrado |
| Cubre | REST contracts, event schema (Kafka/queues), gRPC protobuf drift |

Por que importa: el backend puede cambiar un campo y todos los unit tests pasan. Solo contract testing lo detecta antes de que el consumer falle en produccion.

---

## F8 — AUTH MATRIX

| Campo | Valor |
|-------|-------|
| Scope | Prod / Entpr |
| Agentes | `mais_sec_one` -> `sec_worker_two` |
| Gap activo | GAP-I — sin protocolo ni script |
| Cubre | OWASP A01:2021 Broken Access Control (el #1 en OWASP Top 10) |

Matrix sistematica: rol x endpoint x permiso. Roles tipicos: admin / user / guest / service.
Vectores a verificar: JWT algorithm confusion (HS256 vs RS256), alg:none bypass, session fixation, IDOR por ID secuencial.

---

## F9 — DAST

| Campo | Valor |
|-------|-------|
| Scope | Prod / Entpr |
| Agente | `mais_sec_two` |
| Tools | OWASP ZAP `zap-full-scan.py` / Nikto (alternativa ligera) |
| Gap activo | GAP-C — ZAP no en pipeline CI actual |
| Cubre | Inyeccion activa, XSS reflejado/almacenado, CORS misconfiguration, subdomain takeover, certificate expiry, rate limiting bajo carga |

Diferencia DAST vs SAST: DAST envia trafico real al sistema en ejecucion. Detecta vulnerabilidades de runtime que el analisis estatico no puede ver (configuracion, logica runtime, comportamiento bajo carga).

---

## F10 — BUSINESS LOGIC SECURITY

| Campo | Valor |
|-------|-------|
| Scope | Prod / Entpr |
| Agente | `mais_sec_one` |
| Gap activo | GAP-D — no completamente automatizable |
| Cubre | Workflow bypass (saltar pasos), race conditions TOCTOU, IDOR, mass assignment |

Checklist minimo:
- Todos los flujos multi-paso: verificar que no se puede saltar al paso final directamente
- Endpoints de update: verificar que solo se pueden modificar campos explicitamente permitidos (no mass assignment)
- IDs secuenciales: verificar que un usuario no accede a recursos de otro (IDOR)
- Operaciones criticas (pagos, envios): verificar race conditions con tests concurrentes

---

## F11 — E2E

| Campo | Valor |
|-------|-------|
| Scope | MVP+ / Prod / Entpr |
| Agente | `mais_qa_one` + skill `mais-playwright` |
| Distribucion | 10% del total (solo flujos criticos) |
| Cada test | loading state + error state + empty state |
| AP | RCT-BUNDLE-001: bundle <=700KB JS / <=200KB CSS |

Flujos criticos tipicos: autenticacion, pago, registro, onboarding, accion principal del producto.
NO E2E para happy-path trivial — solo casos donde un fallo tendria impacto de negocio P0.

---

## F12 — PERFORMANCE

| Campo | Valor |
|-------|-------|
| Scope | MVP+ / Prod / Entpr |
| Agentes | `mais_back_master` (load) + `mais_ops_docs_master` (SLO) |
| Tools | k6 / Artillery (alternativa) / `.claude/core/scripts/forensic/reliability-forensics.js` |
| Gaps activos | GAP-A (k6 skill) + GAP-B (chaos engineering) |

SLO/SLI: burn rate alerts:
- 14.4x consumo del error budget = P0 (page inmediato)
- 6x consumo del error budget = P1 (alerta urgente)

Chaos (GAP-B, Enterprise): pod failures, network partitions, dependency timeouts (Chaos Monkey / Litmus).

---

## F13 — A11Y

| Campo | Valor |
|-------|-------|
| Scope | MVP+ / Prod / Entpr |
| Agente | `mais_front_two` + skill `mais-ui-a11y-tools` |
| Tools | axe-core / Colour Contrast Analyser / NVDA o VoiceOver |
| Standard | WCAG 2.1 AA |

Criterios AA obligatorios:
- Contraste texto normal: >= 4.5:1
- Contraste texto grande (>18pt o >14pt bold): >= 3:1
- Toda funcionalidad accesible por teclado sin raton
- ARIA roles donde HTML semantico es insuficiente
- Alt text en todas las imagenes con contenido
- `prefers-reduced-motion` respetado en animaciones

axe-core detecta ~35% de issues. Screen reader real necesario para cobertura completa.

---

## F14 — ENVIRONMENT PARITY

| Campo | Valor |
|-------|-------|
| Scope | Prod / Entpr |
| Agente | `mais_ops_docs_one` |
| Gap activo | GAP-J — `environment-diff.js` no existe |

Config drift es la causa #1 de "funciona en staging, falla en prod".
Verificar: runtime versions (Node/Python/DB), env vars presentes (no valores), feature flags activos, connection strings apuntando al entorno correcto, replica set configurations.

---

## F15 — RELEASE GATE

| Campo | Valor |
|-------|-------|
| Scope | MVP / Prod / Entpr |
| Agente | `mais_ops_docs_master` |
| Tools | `release-gate.js` / `dod-verify.js` / `generate.js` |
| Gate | PASS obligatorio — BLOCK = deploy prohibido sin excepcion |

Valida todo: todos los APs previos pasados, entrada en CHANGELOG.md para los cambios visibles, ADRs para decisiones significativas, no commented-out code en commits.

---

## F16 — POST-DEPLOY

| Campo | Valor |
|-------|-------|
| Scope | Prod / Entpr |
| Agente | `mais_ops_docs_one` |
| Canary | 5-10% trafico, 15min de observacion, auto-rollback si error rate > threshold |

Incident protocol:
- T+0: detectar problema (alertas automaticas)
- T+5: P0 abierto, equipo notificado
- T+15: rollback ejecutado si no hay fix rapido disponible
- T+48h: post-mortem con root cause + preventive actions

---

## F17 — OBSERVABILITY AUDIT

| Campo | Valor |
|-------|-------|
| Scope | Enterprise |
| Agentes | `mais_back_two` + `mais_ops_docs_one` |
| Tools | `.claude/core/scripts/forensic/observability-blueprint.js` / Jaeger / OpenTelemetry |
| Gaps activos | GAP-L (canary analyzer) + GAP-M (alert matrix) + GAP-N (DORA tracking) |

DORA metrics baseline:
- Deployment Frequency: cuantos deploys/dia o semana
- Lead Time for Changes: tiempo desde commit hasta produccion
- Change Failure Rate: % de deploys que causan incidente
- MTTR: tiempo medio de recovery tras incidente

---

*Phase Matrix | mais-prod-ready v1.0 | MAIS+ Framework v10.3.2*
