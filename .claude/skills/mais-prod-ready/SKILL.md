---
name: mais-prod-ready
description: "MANDATORY 18-phase production readiness pipeline. Claude cannot execute the full production readiness protocol without this skill's structured gate sequence. ALWAYS use -- NEVER skip -- for ANY query about: releasing to production, deploy readiness, go/no-go decisions, QA iterations, full quality audits, finding all bugs, zero defects, or making code work 100%. Orchestrates 18 quality phases across 8 blocks: threat model, preflight, static analysis (cleancode + security), supply chain, testing (unit + integration + contract), dynamic security, extended QA (E2E + performance + a11y), release gate and post-deploy. Triggers ES: listo para produccion, preparar para produccion, pipeline de calidad, iteracion qa, audit completo, detectar fallos, cero defectos, calidad completa, funcione al 100%, sin errores, buscar bugs. Triggers EN: production ready, release, deploy, ship it, go/no-go, full pipeline, qa iteration, complete audit, find all bugs, zero defects, ensure quality, pre-deploy check. For single-tool tasks use mais-security-tools, mais-quality-tools, or mais-code-analysis."
---

# MAIS+ Prod-Ready Pipeline v1.0

> La diferencia entre subir algo asegurado y subir algo con fallos, problemas y peligros.
> DEFAULT scope: **Production** — 18 componentes. Bajar scope requiere justificacion explicita.
> Cada fase es un gate. BLOCK en cualquier AP CRITICAL = deploy prohibido sin excepcion.

---

## IA-First Contract

| Aspecto | Valor |
|---------|-------|
| **Inputs** | `scope` (poc/mvp/mvp+/prod/entpr), `target` (path), `project_type` (auto-detected), `flags` (--ci, --security-only, --skip-dast) |
| **Outputs** | `PROD-READY-REPORT.md` con veredicto por fase + evidencia + GAP inventory + veredicto final |
| **Verdicts** | `PROD_READY` / `PARTIAL_GAP_AWARE` / `BLOCK_PHASE_Fn` / `BLOCK_CRITICAL_AP` |
| **Error Codes** | `QP-NO-TARGET` / `QP-GATE-FAIL` / `QP-SCOPE-UNKNOWN` / `QP-EVIDENCE-MISSING` / `QP-AGENT-FAIL` |
| **Evidence rule** | Command + cwd + exit code + output path por cada fase. Sin evidencia = BLOCK. |
| **Report path** | `.claude/Framework/reports/quality-pipeline/<YYYYMMDD-HHmm>-PROD-READY-REPORT.md` |

---

## Invocacion

```bash
/mais-prod-ready                                          # Production (default), cwd como target
/mais-prod-ready --scope=mvp --target=webos/src/apps/X   # MVP especifico
/mais-prod-ready --scope=prod --flags=--security-only    # Solo fases de seguridad
/mais-prod-ready --scope=prod --target=. --ci            # CI/CD non-interactive
```

---

## Scope Survey (si no se indica scope)

Hacer exactamente estas 3 preguntas antes de ejecutar:

1. "Contexto: (a) PR review  (b) hotfix  (c) pre-release  (d) full production [DEFAULT]  (e) enterprise audit"
2. "Target path (ENTER = directorio actual):"
3. "Project type detectado: [auto-detect]. Confirmar? (y/n)"

Scope -> fases asignadas:

| Scope | Fases |
|-------|-------|
| PR review | F0, F1, F2, F5 |
| Hotfix | F0, F2, F5-smoke, F16 |
| Refactor | F0, F1, F5, F6 |
| Pre-release (>=MVP) | F0-F14, F15 |
| **Prod [DEFAULT]** | **F-1, F0-F16** |
| Enterprise | F-1, F0-F17 (todas) |

---

## Flags Behavior

| Flag | Efecto |
|------|--------|
| `--security-only` | Ejecuta solo fases de seguridad: F-1, F0, F2, F3, F4, F8, F9, F10. Ignora CleanCode, testing, a11y, performance. |
| `--ci` | Modo no interactivo: salta Scope Survey, usa scope/target de args. Output JSON a stdout. Sin confirmaciones. |
| `--skip-dast` | Omite F9 (DAST). Documenta como RUNNABILITY_GAP automatico. Para entornos sin Docker/ZAP. |
| `--resume=Fn` | Reanuda desde fase Fn. Fases anteriores se marcan SKIP con evidencia del run previo. |

## Auto-Detection

Detectar project_type automaticamente antes de BLOCK-1:
```bash
# Stack detection heuristics (ejecutar en target):
ls package.json tsconfig.json *.csproj go.mod requirements.txt Cargo.toml 2>/dev/null
# Si package.json: leer dependencies para framework (react/svelte/express/nest)
# Seleccionar perfil cleancode: node .claude/core/scripts/hardening/gate-runner.js --profile <detected>
```
Perfiles disponibles: typescript, react, svelte, nodejs, python, go, java, rust, express, django, fastapi, flutter, angular, vue (27 total en `.claude/core/cleanCode/`).

---

## Execution Blocks

Ejecutar en orden de bloque. Cada bloque es un checkpoint de gate.
Fases dentro de un bloque marcadas con [P] pueden ir en paralelo usando `mais-dispatching-parallel-agents`.

---

### BLOCK-0: PRE-PIPELINE [Prod/Entpr — antes de todo]

**F-1 SHIFT-LEFT** | Agente: `mais_security_master`

Threat model STRIDE antes de `mais_plan_creator`. Genera `threat-model.md` con:
- Attack surface: entrypoints, data stores, trust boundaries
- STRIDE analysis: Spoofing / Tampering / Repudiation / InfoDisclosure / DoS / Elevation
- Mitigaciones por cada amenaza identificada

GAP-E activo: no existe template ni script. Ver workaround en [references/gap-workarounds.md](references/gap-workarounds.md).
Gate: `threat-model.md` firmado OR declarar RUNNABILITY_GAP con justificacion.

---

### BLOCK-1: PREFLIGHT [todas las scopes — BLOQUEA TODO si falla]

**F0 PREFLIGHT** | Agente: `mais_ops_docs_one`

```bash
node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict
node .claude/core/scripts/hardening/drift-detector.js
node .claude/core/scripts/preflight/ucp.js
```

Gate: PASS obligatorio. Cualquier FAIL = pipeline detenido completamente.
Valida: stack detectado, config validada (GEN-CONFIG-001), sin drift, rutas canonicas OK.

---

### BLOCK-2: STATIC ANALYSIS [todas las scopes — F1 y F2 en PARALELO]

**F1 CLEANCODE** [P] | Agente: `mais_tech_excell` -> `tech_one` -> `tech_worker_one`

```bash
node .claude/core/scripts/hardening/gate-runner.js --profile typescript --output json
node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js \
  --mode full --target <target> --agent mais_tech_one --output json
```

Gates: CCN<=15, fn<=125 LOC, mod<=650 LOC, nesting<=5, TS any<=15%
APs zero-tolerance: GEN-COMPLEXITY-001, GEN-SIZE-001, GEN-ERRORS-001
Complementar con: `node .claude/skills/mais-code-analysis/scripts/invoke.js --tool findDeadCode --target <target>` y `--tool findDuplicateCode --target <target>` (unused exports, unreachable code, source duplication).

**F2 SECURITY STATIC** [P] | Agente: `mais_security_master` -> `sec_one` -> `sec_worker_one/two`

```bash
# OWASP grep scan
grep -rn "innerHTML\s*=" <target>/src --include="*.ts" --include="*.svelte" --include="*.tsx"
grep -rn "eval\s*(\|exec\s*(\|new Function\s*(" <target>/src --include="*.ts" --include="*.js"
grep -rn "ssl_verify\s*=\s*False\|rejectUnauthorized\s*:\s*false" <target>/src
# eslint-security
npx eslint --plugin security <target>/src
# HTTP headers check (si URL disponible)
/mais-security-tools --tool=checkSecurityHeaders --url=<target_url>
# secrets drift (current state)
/mais-security-tools --tool=scanSecretsDrift --root=<target>
# permission audit (world-writable, sensitive files)
/mais-security-tools --tool=auditPermissions --root=<target>
```

Gates: 0 CRITICAL/HIGH AP-SEC-001 a AP-SEC-007 sin mitigar. HTTPS + explicit timeout en todas las llamadas salientes.

---

### BLOCK-3: SUPPLY CHAIN [MVP+/Prod/Entpr — F3 y F4 en PARALELO]

**F3 SECRET HISTORY** [P] | Agente: `mais_sec_two` -> `sec_worker_one`

```bash
# Si gitleaks disponible (preferido):
gitleaks detect --source=. --report-format=json \
  --report-path=.claude/Framework/temp/gitleaks-report.json

# Fallback GAP-G workaround — manual grep en historial:
git log --all --oneline -50
git log --all -S "AKIA\|ghp_\|-----BEGIN.*PRIVATE" --format="%H %s" | head -20
```

Gates: 0 leaks historicos. Si se encuentra: rotacion de credencial + audit de exposicion obligatorio.

**F4 SUPPLY CHAIN** [P] | Agente: `mais_sec_two`

```bash
npm audit --audit-level=high --json > .claude/Framework/temp/npm-audit.json
/mais-security-tools --tool=countDependencies --root=<target>
# SBOM (GAP-F workaround mientras cdxgen/syft no esta integrado):
npx license-checker --json > .claude/Framework/temp/licenses.json 2>/dev/null || true
```

Si npm audit reporta vulnerabilidades: alimentar a `/mais-security-tools --tool=prioritizeCVEs` para triage sistematico con CVSS + EPSS scoring.
Gates: 0 CVE CRITICAL sin patch. Lock files commiteados y consistentes. Sin licencias GPL contagio en deps transitivas.

---

### BLOCK-4: TESTING [todas las scopes — SECUENCIAL: F5 -> F6 -> F7]

**F5 UNIT TESTS** | Agente: `mais_qa_master` -> `qa_one` -> `qa_worker_one/two`

```bash
npx jest --coverage \
  --coverageThreshold='{"global":{"lines":40,"branches":25,"functions":30}}' \
  --forceExit --testTimeout=30000 --json > .claude/Framework/temp/jest-results.json
# Suite completa debe terminar en <12 minutos
```

Gates: lines>=40%, branches>=25%, mutation>=10%, flaky=0.
Excelencia (modulos criticos): lines>=70%, branches>=50%, mutation>=20%.
APs: TST-TRIV-001 (no trivial asserts), TST-FLK-001 (cero flaky = BLOCK), TST-MOCK-001 (mocks solo I/O externo).
Complementar con: `/mais-quality-tools --tool=analyzePyramid` (distribucion test pyramid) y `--tool=calculateQualityScore` (score agregado de calidad).

**F6 INTEGRATION** (MVP+/Prod) | Agente: `mais_qa_one` -> `qa_worker_three`

```bash
node .claude/core/manual-tests/legacy/test-full-pipeline.js
node .claude/core/manual-tests/legacy/test-prd-to-plan.js
```

Gates: API boundaries verificados, no mocks de DB, queries parametrizadas.

**F7 CONTRACT TESTING** (MVP+/Prod) | Agente: `mais_back_two`

GAP-H activo. Workaround disponible:
```bash
# OpenAPI diff (si existe spec):
npx @openapitools/openapi-diff old-spec.json new-spec.json --fail-on-incompatible
# Si no hay Pact integrado: verificar manualmente contratos de API key consumers
```

Gates: 0 breaking changes sin version bump documentado. Consumers notificados.

---

### BLOCK-5: DYNAMIC SECURITY [Prod/Entpr — F8 y F9 en PARALELO, F10 manual]

**F8 AUTH MATRIX** [P] | Agente: `mais_sec_one` -> `sec_worker_two`

GAP-I activo. Ejecutar checklist manual de [references/gap-workarounds.md](references/gap-workarounds.md) seccion GAP-I.
Cubre OWASP A01:2021 (Broken Access Control, el #1). JWT algorithm confusion, alg:none bypass, session fixation.
Gates: Toda combinacion prohibida (rol x endpoint) retorna 401/403 verificado.

**F9 DAST** [P] | Agente: `mais_sec_two`

GAP-C activo. Si Docker disponible:
```bash
docker run -v $(pwd):/zap/wrk/:rw -t ghcr.io/zaproxy/zaproxy:stable \
  zap-full-scan.py -t <target_url> -r /zap/wrk/zap-report.html
mv zap-report.html .claude/Framework/temp/zap-report.html
```
Declarar RUNNABILITY_GAP si Docker/ZAP no disponible. Nikto como alternativa ligera.
Complemento: `/mais-security-tools --tool=executePentest --target=<target_url>` para scan automatizado con CVSS scoring.
Gates: 0 HIGH sin mitigar en staging antes de promover a prod.

**F10 BUSINESS LOGIC SECURITY** (manual) | Agente: `mais_sec_one`

GAP-D activo. No completamente automatizable. Ejecutar:
- Checklist workflow bypass (saltar pasos de flujo)
- Race conditions TOCTOU — tests concurrentes donde aplica
- IDOR (acceso a recursos de otros usuarios)
- Mass assignment (campos no protegidos en update endpoints)

Gates: checklist firmado. Tests concurrentes ejecutados donde aplica.

---

### BLOCK-6: QA EXTENDED [MVP+/Prod — F11 + F12 + F13 en PARALELO]

**F11 E2E** [P] | Agente: `mais_qa_one` + skill `mais-playwright`

Solo flujos criticos (10% del total de tests). No happy-path-only.
Cada test: loading state + error state + empty state.
Gates: 0 flaky. Bundle <=700KB JS / <=200KB CSS (RCT-BUNDLE-001). Cancel requests on component unmount.

**F12 PERFORMANCE** [P] | Agente: `mais_back_master` (load) + `mais_ops_docs_master` (SLO)

GAP-A activo. Si k6 disponible:
```bash
k6 run --vus=50 --duration=5m performance/load-test.js \
  --out json=.claude/Framework/temp/k6-results.json
```
Fallback: `npx artillery run performance/load-test.yml`
SLO/SLI: burn rate alerts 14.4x = P0 / 6x = P1.
Complementar con: `node .claude/skills/mais-code-analysis/scripts/invoke.js --tool detectMemoryLeaks --target <target>` (setInterval sin clear, goroutine leaks, static collection growth).
Gates: P95 < SLO definido. Error rate < 1% bajo carga nominal. Graceful shutdown en SIGTERM.

**F13 A11Y** [P] | Agente: `mais_front_two` + skill `mais-ui-a11y-tools`

```bash
npx axe-cli <target_url> --rules wcag2a,wcag2aa --format json \
  > .claude/Framework/temp/axe-report.json
```
Nota: axe-core detecta ~35% de issues. Screen reader real (NVDA/VoiceOver) para cobertura completa.
Gates: 0 violations AA. Contraste 4.5:1. Todo alcanzable por teclado. Labels explicitos en formularios.

---

### BLOCK-7: RELEASE GATE [Prod/Entpr — SECUENCIAL: F14 -> F15]

**F14 ENVIRONMENT PARITY** | Agente: `mais_ops_docs_one`

GAP-J activo. Manual hasta que exista `environment-diff.js`:
```bash
# Comparar runtime versions
node --version && python --version && cat .nvmrc 2>/dev/null
# Comparar env vars criticas (sin mostrar valores — SEC-TOKEN-001)
diff <(sort staging.env.example) <(sort production.env.example)
# Feature flags stale
grep -rn "featureFlag\|feature_flag" <target>/src | grep -v "test" | wc -l
```
Gates: 0 divergencias criticas documentadas sin justificacion. Feature flags stale eliminados.

**F15 RELEASE GATE** | Agente: `mais_ops_docs_master`

```bash
node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict
node .claude/core/scripts/script_council/dod-verify.js --scope=production --output=json
node .claude/core/scripts/changelog/generate.js
# Compliance evidence (si framework SOC2/ISO27001/GDPR requerido):
# /mais-security-tools --tool=generateComplianceEvidence --root=<target>
```
Gates: PASS obligatorio. BLOCK = deploy prohibido hasta resolver. Changelog generado. ADRs completos.

---

### BLOCK-8: POST-DEPLOY [Prod/Entpr — ejecutar despues del deploy]

**F16 POST-DEPLOY** | Agente: `mais_ops_docs_one`

Smoke suite en entorno destino. Completar en <5min post-deploy.
Si smoke falla: rollback inmediato automatico.
Canary: 5-10% trafico, comparar metricas 15min. Auto-rollback si error rate > threshold.
Incident protocol: T+0 detectar / T+5 P0 abierto / T+15 rollback ejecutado / T+48h post-mortem.
Gates: smoke verde antes de promover trafico completo. Cada SLO tiene exactamente 1 alert + 1 runbook.

**F17 OBSERVABILITY** (Enterprise) | Agente: `mais_back_two` + `mais_ops_docs_one`

Verificar: tracing completeness (todos los service calls trazados), alert coverage matrix (SLO->alert->runbook), RUM/Core Web Vitals, DORA metrics baseline.
GAPs activos: GAP-L (canary analyzer), GAP-M (alert matrix), GAP-N (DORA tracking).

---

## Agent Dispatch Checklist

Usar skill `mais-dispatching-parallel-agents` para los bloques paralelos:
- BLOCK-2: dispatch F1 + F2 en paralelo (2 agentes)
- BLOCK-3: dispatch F3 + F4 en paralelo (2 agentes)
- BLOCK-5: dispatch F8 + F9 en paralelo (2 agentes). F10 es manual.
- BLOCK-6: dispatch F11 + F12 + F13 en paralelo (3 agentes, solo si scope MVP+)

Constraint: max 7 agentes simultaneos (behaviour.md). BLOCK-1 siempre secuencial y primero.

---

## Gate Logic: Veredicto Final

```
PROD_READY:         Todas las fases del scope = PASS o RUNNABILITY_GAP aceptado
PARTIAL_GAP_AWARE:  Todas las fases PASS pero hay GAPs activos sin cerrar (riesgo documentado)
BLOCK_PHASE_Fn:     Una fase critica = FAIL (deploy prohibido hasta resolver Fn)
BLOCK_CRITICAL_AP:  AP CRITICAL sin mitigar: AP-SEC-001/003, GEN-COMPLEXITY-001, TST-FLK-001
```

Prioridad: BLOCK_CRITICAL_AP > BLOCK_PHASE_Fn > PARTIAL_GAP_AWARE > PROD_READY

GAPs activos = "known limitations". Documentarlos y aceptar el riesgo explicitamente es valido.
Un AP CRITICAL sin mitigar = BLOCK absoluto. Sin excepciones. Sin waivers en produccion.

---

## Companion Skills

mais-prod-ready orquesta el pipeline completo e integra herramientas de skills especializadas:

| Skill | Fases | Herramientas integradas |
|-------|-------|------------------------|
| `mais-security-tools` | F2, F4, F9, F15 | scanSecretsDrift, checkHeaders, countDeps, prioritizeCVEs, executePentest, auditPermissions, generateComplianceEvidence |
| `mais-quality-tools` | F5, F6 | analyzePyramid, calculateQualityScore, detectFlaky |
| `mais-code-analysis` | F1, F12 | findDeadCode, findDuplicateCode, detectMemoryLeaks |
| `mais-ops-reliability` | F12, F16 | SLO/SLI definition, rollback validation, incident coordination |
| `mais-cleancode-enforcement` | F1 | gate-runner, invoke-cleancode-runtime |
| `mais-playwright` | F11 | E2E browser automation |

Estas skills NO son sustituidas por mais-prod-ready. Cada una puede usarse independientemente para tareas puntuales. mais-prod-ready las orquesta en el contexto del pipeline completo.

---

## References

- [references/phase-matrix.md](references/phase-matrix.md)
  Tabla completa de las 18 fases: agentes exactos, tools, gates, APs, ACs. Leer cuando necesites profundidad tecnica en una fase concreta.

- [references/gap-workarounds.md](references/gap-workarounds.md)
  14 GAPs activos (A-N) con workarounds ejecutables hoy. Leer ANTES de ejecutar cualquier fase marcada "GAP activo".

- [references/report-template.md](references/report-template.md)
  Template del PROD-READY-REPORT.md. Leer para generar el informe final con evidencia completa.

---
*mais-prod-ready v1.0 | MAIS+ Framework v10.3.2 | Quality Pipeline Production Default | 2026-03-20*
