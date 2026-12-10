# Report Template — mais-prod-ready

Template del informe final `PROD-READY-REPORT.md`.
Guardar en: `.claude/Framework/reports/quality-pipeline/<YYYYMMDD-HHmm>-PROD-READY-REPORT.md`

---

## Template Completo

```markdown
# PROD-READY REPORT
> mais-prod-ready v1.0 | MAIS+ Framework v10.3.2

## Header
| Campo | Valor |
|-------|-------|
| Project | <nombre del proyecto o modulo> |
| Target | <path o URL auditada> |
| Date | <ISO 8601: 2026-03-20T14:30:00Z> |
| Scope | Prod / MVP+ / etc. |
| Executed by | mais-prod-ready skill |
| Report path | .claude/Framework/reports/quality-pipeline/<timestamp>-PROD-READY-REPORT.md |

## VERDICT FINAL

> PROD_READY | PARTIAL_GAP_AWARE | BLOCK_PHASE_Fn | BLOCK_CRITICAL_AP

**[Escribir aqui el veredicto final y la razon principal]**

---

## Phase Summary

| Fase | Nombre | Scope | Verdict | Evidence | Notes |
|------|--------|-------|---------|----------|-------|
| F-1 | Shift-Left | Prod | PASS / SKIP / RGAP | threat-model.md | STRIDE completado |
| F0 | Preflight | All | PASS / BLOCK | framework-health exit=0 | All checks green |
| F1 | CleanCode | All | PASS / BLOCK | score=92/A grade | CCN max=8, 0 violations |
| F2 | Security Static | All | PASS / BLOCK | sec-scan.json | 0 CRITICAL/HIGH APs |
| F3 | Secret History | MVP+ | PASS / BLOCK / RGAP | gitleaks-report.json | 0 leaks found |
| F4 | Supply Chain | MVP+ | PASS / BLOCK | npm-audit.json | 0 CRITICAL CVEs |
| F5 | Unit Tests | All | PASS / BLOCK | jest-results.json | lines=72%, branches=51% |
| F6 | Integration | MVP+ | PASS / BLOCK | test-pipeline exit=0 | All API borders verified |
| F7 | Contracts | MVP+ | PASS / BLOCK / RGAP | openapi-diff output | 0 breaking changes |
| F8 | Auth Matrix | Prod | PASS / BLOCK / RGAP | auth-matrix-checklist.md | All 403s verified |
| F9 | DAST | Prod | PASS / BLOCK / RGAP | zap-report.html | 0 HIGH unmitigated |
| F10 | Business Logic | Prod | PASS / BLOCK / RGAP | bls-checklist.md | Signed by sec_one |
| F11 | E2E | MVP+ | PASS / BLOCK | playwright-results.json | 0 flaky, bundle=423KB |
| F12 | Performance | MVP+ | PASS / BLOCK / RGAP | k6-results.json | P95=87ms, err<0.1% |
| F13 | A11y | MVP+ | PASS / BLOCK | axe-report.json | 0 AA violations |
| F14 | Env Parity | Prod | PASS / BLOCK / RGAP | env-diff.txt | 0 critical divergences |
| F15 | Release Gate | MVP+ | PASS / BLOCK | release-gate exit=0 | CHANGELOG.md entry written |
| F16 | Post-Deploy | Prod | PASS / BLOCK / PENDING | smoke-results.json | Execute after deploy |
| F17 | Observability | Entpr | PASS / SKIP / RGAP | obs-audit.json | Tracing complete |

> RGAP = RUNNABILITY_GAP declarado (tool no disponible, riesgo documentado y aceptado)
> SKIP = Fase no requerida para este scope
> PENDING = Ejecutar despues del deploy

---

## Evidence Log

Por cada fase PASS o BLOCK, incluir minimo:

### F0 — Preflight
```
Command: node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict
Cwd: /home/eco-user/projects/M.A.I.S
Exit code: 0
Output (summary):
  Checks: 12/12 PASS
  Drift: none detected
  Context: OK
Report: .claude/Framework/reports/health-<timestamp>.json
Verdict: PASS
```

### F1 — CleanCode
```
Command: node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js --mode full --target webos/src --agent mais_tech_one
Cwd: /home/eco-user/projects/M.A.I.S
Exit code: 0
Output:
  Score: 92/100 [A] | Verdict: PASS
  Files: 47 | Violations: 0 critical, 0 high, 2 medium
  CCN max: 8 | Module LOC max: 312 | TS any: 4.2%
Report: .claude/Framework/reports/cleancode/<timestamp>-tech_one-full.json
Verdict: PASS
```

[... repetir para cada fase ejecutada ...]

---

## Active GAPs (Inherited Risk)

| GAP | Categoria | Workaround usado | Riesgo aceptado | Firmado por |
|-----|-----------|-----------------|-----------------|-------------|
| GAP-C | DAST | Docker ZAP manual | Cobertura DAST manual pre-release | [agent/person] |
| GAP-G | Sec History | gitleaks manual | Sin integracion CI continua | [agent/person] |
| GAP-I | Auth Matrix | Checklist manual | Cobertura manual, no automatizada | [agent/person] |
| ... | ... | ... | ... | ... |

---

## Blocking Issues (si aplica)

Si el veredicto es BLOCK, listar aqui:

### BLOCK-001: [Fase] — [Descripcion]
- **AP/Gate incumplido**: [ID del AP o gate]
- **Evidencia**: [comando + output que demuestra el fallo]
- **Accion requerida**: [que hay que corregir antes del deploy]
- **Responsable**: [agente o persona]
- **ETA**: [estimacion]

---

## Sign-off

| Role | Nombre | Status | Fecha |
|------|--------|--------|-------|
| CleanCode | mais_tech_excell | APPROVED / PENDING | |
| Security | mais_security_master | APPROVED / PENDING | |
| QA | mais_qa_master | APPROVED / PENDING | |
| Ops | mais_ops_docs_master | APPROVED / PENDING | |
| Release Gate | mais_ops_docs_master | PASS / BLOCK | |

## Next Action

```
[ ] PROD_READY     -> Deploy autorizado. Ejecutar F16 post-deploy smoke.
[ ] PARTIAL_GAP_AWARE -> Deploy con riesgo documentado. GAPs registrados en backlog.
[ ] BLOCK_PHASE_Fn -> Corregir fase Fn. Re-ejecutar pipeline desde Fn.
[ ] BLOCK_CRITICAL_AP -> Mitigar AP [ID]. Cero excepciones antes del deploy.
```

---
*PROD-READY-REPORT | mais-prod-ready v1.0 | MAIS+ Framework v10.3.2*
```

---

## Guia de Llenado

### Verdicts por fase

- **PASS**: todos los gates de la fase cumplidos con evidencia
- **BLOCK**: al menos un gate critico incumplido — deploy prohibido hasta resolver
- **RGAP (RUNNABILITY_GAP)**: tool no disponible, riesgo documentado y aceptado explicitamente
- **SKIP**: fase no requerida para el scope seleccionado
- **PENDING**: fase que se ejecuta post-deploy (F16, F17)

### Veredicto final

| Condicion | Veredicto |
|-----------|-----------|
| Todas las fases del scope = PASS | `PROD_READY` |
| Todas las fases PASS + hay RGAP sin cerrar | `PARTIAL_GAP_AWARE` |
| Una o mas fases = BLOCK (non-critical AP) | `BLOCK_PHASE_Fn` |
| AP CRITICAL detectado sin mitigar | `BLOCK_CRITICAL_AP` |

Los BLOCK_CRITICAL_AP anulan cualquier otro veredicto. Un AP CRITICAL sin mitigar = BLOCK absoluto.

### Regla de evidencia (Evidence rule)

Sin evidencia = veredicto invalido. Por cada fase ejecutada capturar minimo:
1. Comando exacto ejecutado
2. Directorio (cwd)
3. Exit code
4. Primeras 5-20 lineas del output (o path al log completo)
5. Path al report JSON generado

Si no puedes ejecutar el comando: declarar RUNNABILITY_GAP con justificacion explicita.
Si simulas el output: violacion absoluta de reglas MAIS+ (No Simulation rule).

---
*Report Template | mais-prod-ready v1.0 | MAIS+ Framework v10.3.2 | 2026-03-20*
