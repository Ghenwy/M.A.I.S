# Product Degradation Census

Generado: 2026-03-24T08:59:19.820Z
Run base: 2026-03-24T08:40:48.124Z
Fuente normalizada: `docs/audits/enterprise-repo/evidence/product-census-latest-findings.json`

Regenerar:

```bash
npm run census:product
```

## Resumen Ejecutivo

- Hallazgos abiertos totales: 314
- Severidades: P0=23, P1=147, P2=138, P3=6
- Waivers activos: 0
- Bloqueadores de sign-off detectados: 26

## Estado Global Por Dominio

| Dominio | Hallazgos | P0 | P1 | P2 | P3 | Gates OK | Gates KO |
|---|---:|---:|---:|---:|---:|---:|---:|
| root | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| webos | 298 | 10 | 144 | 138 | 6 | 3 | 5 |
| agent-lab | 16 | 13 | 3 | 0 | 0 | 3 | 2 |
| .claude | 0 | 0 | 0 | 0 | 0 | 5 | 0 |

## Snapshot De Gates

### root

- `root_npm_audit` | PASS | Root npm audit

### webos

- `webos_check` | PASS | WebOS svelte-check
- `webos_lint` | FAIL | WebOS lint JSON
- `webos_test_run` | FAIL | WebOS unit tests
- `webos_playwright` | TIMEOUT | WebOS Playwright
- `webos_npm_audit` | PASS | WebOS npm audit
- `webos_tsc` | FAIL | WebOS TypeScript app compile
- `webos_tsc_node` | FAIL | WebOS TypeScript node compile
- `webos_build` | PASS | WebOS build

### agent-lab

- `agent_lab_check` | PASS | Agent Lab check
- `agent_lab_test` | PASS | Agent Lab tests
- `agent_lab_playwright` | FAIL | Agent Lab Playwright
- `agent_lab_npm_audit` | FAIL | Agent Lab npm audit
- `agent_lab_build` | PASS | Agent Lab build

### .claude

- `claude_test_runner` | PASS | .claude master test runner
- `claude_framework_health` | PASS | .claude framework health
- `claude_policy_engine` | PASS | .claude policy engine
- `claude_policy_portfolio_sync` | PASS | .claude policy portfolio sync
- `claude_policy_claims_sync` | PASS | .claude policy claims sync

## Hallazgos Abiertos Por Severidad

### P0

<a id="pd-webos-001"></a>
- `PD-webos-001` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `webos/e2e/agent-studio-panel.spec.ts`
  Evidencia: `cd webos && npx playwright test --reporter=line` -> webos/e2e/agent-studio-panel.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd webos && npx playwright test --reporter=line

<a id="pd-webos-002"></a>
- `PD-webos-002` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `webos/e2e/apps-exploration.spec.ts`
  Evidencia: `cd webos && npx playwright test --reporter=line` -> webos/e2e/apps-exploration.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd webos && npx playwright test --reporter=line

<a id="pd-webos-003"></a>
- `PD-webos-003` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `webos/e2e/apps.spec.ts`
  Evidencia: `cd webos && npx playwright test --reporter=line` -> webos/e2e/apps.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd webos && npx playwright test --reporter=line

<a id="pd-webos-004"></a>
- `PD-webos-004` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `webos/e2e/audit-full.spec.ts`
  Evidencia: `cd webos && npx playwright test --reporter=line` -> webos/e2e/audit-full.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd webos && npx playwright test --reporter=line

<a id="pd-webos-005"></a>
- `PD-webos-005` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `webos/e2e/color-contrast.spec.ts`
  Evidencia: `cd webos && npx playwright test --reporter=line` -> webos/e2e/color-contrast.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd webos && npx playwright test --reporter=line

<a id="pd-webos-006"></a>
- `PD-webos-006` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `webos/e2e/dashboard-full.spec.ts`
  Evidencia: `cd webos && npx playwright test --reporter=line` -> webos/e2e/dashboard-full.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd webos && npx playwright test --reporter=line

<a id="pd-webos-007"></a>
- `PD-webos-007` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `webos/e2e/desktop-features.spec.ts`
  Evidencia: `cd webos && npx playwright test --reporter=line` -> webos/e2e/desktop-features.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd webos && npx playwright test --reporter=line

<a id="pd-webos-008"></a>
- `PD-webos-008` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `webos/e2e/fork-tabs.spec.ts`
  Evidencia: `cd webos && npx playwright test --reporter=line` -> webos/e2e/fork-tabs.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd webos && npx playwright test --reporter=line

<a id="pd-webos-009"></a>
- `PD-webos-009` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `webos/e2e/github-api.spec.ts`
  Evidencia: `cd webos && npx playwright test --reporter=line` -> webos/e2e/github-api.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd webos && npx playwright test --reporter=line

<a id="pd-webos-298"></a>
- `PD-webos-298` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `webos/e2e/github-audit.spec.ts`
  Evidencia: `cd webos && npx playwright test --reporter=line` -> webos/e2e/github-audit.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/10-webos_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd webos && npx playwright test --reporter=line

<a id="pd-agent-lab-001"></a>
- `PD-agent-lab-001` | `P0` | `open` | `validated-live` | `security`
  Ruta: `agent-lab/package-lock.json`
  Evidencia: `cd agent-lab && npm audit --audit-level=high --json` -> undici -> high; fixAvailable=true; via=Undici: Malicious WebSocket 64-bit length overflows parser and crashes the client, Undici has an HTTP Request/Response Smuggling issue, Undici has Unbounded Memory Consumption in WebSocket permessage-deflate Decompression
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/18-agent_lab_npm_audit.stdout.log`
  Impacto: mantiene exposición supply-chain y bloquea sign-off enterprise mientras el gate de seguridad siga rojo.
  Fix rapido: Actualizar undici o la cadena transitiva hasta una versión parchada y regenerar lockfile.
  Fix correcto: Cerrar la CVE con actualización compatible, validar regresión y mantener el audit en verde en CI.
  Prueba de cierre: cd agent-lab && npm audit --audit-level=high --json

<a id="pd-agent-lab-002"></a>
- `PD-agent-lab-002` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/01-app-boot.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/01-app-boot.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

<a id="pd-agent-lab-003"></a>
- `PD-agent-lab-003` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/02-api-contracts.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/02-api-contracts.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

<a id="pd-agent-lab-004"></a>
- `PD-agent-lab-004` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/03-control-panel.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/03-control-panel.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

<a id="pd-agent-lab-005"></a>
- `PD-agent-lab-005` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/04-score-matrix.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/04-score-matrix.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

<a id="pd-agent-lab-006"></a>
- `PD-agent-lab-006` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/05-agent-selection.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/05-agent-selection.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

<a id="pd-agent-lab-007"></a>
- `PD-agent-lab-007` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/06-iter-status.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/06-iter-status.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

<a id="pd-agent-lab-008"></a>
- `PD-agent-lab-008` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/07-regression-alert.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/07-regression-alert.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

<a id="pd-agent-lab-009"></a>
- `PD-agent-lab-009` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/08-rsi-history.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/08-rsi-history.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

<a id="pd-agent-lab-010"></a>
- `PD-agent-lab-010` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/09-terminal-pane.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/09-terminal-pane.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

<a id="pd-agent-lab-011"></a>
- `PD-agent-lab-011` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/10-sse-integration.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/10-sse-integration.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

<a id="pd-agent-lab-012"></a>
- `PD-agent-lab-012` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/11-running-state.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/11-running-state.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

<a id="pd-agent-lab-013"></a>
- `PD-agent-lab-013` | `P0` | `open` | `validated-live` | `e2e`
  Ruta: `agent-lab/e2e/12-accessibility.spec.ts`
  Evidencia: `cd agent-lab && npx playwright test --reporter=line` -> agent-lab/e2e/12-accessibility.spec.ts aparece en la salida de fallo de Playwright
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/17-agent_lab_playwright.stdout.log`
  Impacto: rompe cobertura de flujo crítico y mantiene un release blocker visible en la suite E2E.
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Fix correcto: Hacer el test resistente a orden, estado visual y timing no determinista del flujo real.
  Prueba de cierre: cd agent-lab && npx playwright test --reporter=line

### P1

<a id="pd-webos-262"></a>
- `PD-webos-262` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/apps/mais-dashboard/studio-panel-model.ts`
  Lineas: 4:8, 6:48
  Evidencia: `cd webos && npx tsc --noEmit --pretty false` -> TS6305 en 4:8, 6:48 -> Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/agent-studio/types.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/…
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/12-webos_tsc.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc --noEmit --pretty false

<a id="pd-webos-263"></a>
- `PD-webos-263` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/apps/mais-dashboard/studio-panel-model.ts`
  Lineas: 145:42
  Evidencia: `cd webos && npx tsc --noEmit --pretty false` -> TS7006 en 145:42 -> Parameter 'row' implicitly has an 'any' type.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/12-webos_tsc.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc --noEmit --pretty false

<a id="pd-webos-264"></a>
- `PD-webos-264` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/__tests__/graceful-shutdown.test.ts`
  Lineas: 15:3
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2322 en 15:3 -> Type '() => { port: number; }' is not assignable to type '() => string | AddressInfo | null'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Fix correcto: Corregir el boundary tipado para que el dato se valide/normalize en el adapter y no aguas abajo.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-265"></a>
- `PD-webos-265` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/__tests__/vite-fs-plugin.test.ts`
  Lineas: 91:3
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2304 en 91:3 -> Cannot find name 'beforeAll'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-266"></a>
- `PD-webos-266` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/agent-studio/__tests__/service.test.ts`
  Lineas: 134:7, 175:7, 196:7
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2322 en 134:7, 175:7, 196:7 -> Type '(parserPath: string) => { buildDashboardData: (workspacePath: string) => unknown; }' is not assignable to type '(parserPath: string) => DashboardParserModule'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Fix correcto: Corregir el boundary tipado para que el dato se valide/normalize en el adapter y no aguas abajo.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-267"></a>
- `PD-webos-267` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts`
  Lineas: 18:1, 25:5
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2304 en 18:1, 25:5 -> Cannot find name 'vi'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-268"></a>
- `PD-webos-268` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts`
  Lineas: 24:3
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2304 en 24:3 -> Cannot find name 'beforeEach'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-269"></a>
- `PD-webos-269` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/schema.test.ts`
  Lineas: 19:18, 33:18, 47:18, 61:18
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2304 en 19:18, 33:18, 47:18, 61:18 -> Cannot find name 'vi'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-270"></a>
- `PD-webos-270` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 7:33
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2307 en 7:33 -> Cannot find module '../_shared/errors' or its corresponding type declarations.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir la ruta/import o instalar la dependencia faltante.
  Fix correcto: Revisar la topología de módulos y aliases para evitar drift entre runtime y typecheck.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-271"></a>
- `PD-webos-271` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 108:35, 109:21, 112:21, 113:21, 114:21, 133:21, 135:21, 143:21, 51:35, 52:21, 54:21, 62:21
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2339 en 108:35, 109:21, 112:21, 113:21, 114:21, 133:21 (+6 más) -> Property 'value' does not exist on type 'Result<unknown[]>'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Fix correcto: Sincronizar el contrato entre productor y consumidor del dato.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-272"></a>
- `PD-webos-272` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 167:13, 182:13, 234:13, 326:13, 341:13, 354:13, 369:13, 76:13
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2339 en 167:13, 182:13, 234:13, 326:13, 341:13, 354:13 (+2 más) -> Property 'code' does not exist on type 'Error'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Fix correcto: Sincronizar el contrato entre productor y consumidor del dato.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-273"></a>
- `PD-webos-273` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 82:21, 83:21, 84:21, 85:21, 86:21
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2339 en 82:21, 83:21, 84:21, 85:21, 86:21 -> Property 'error' does not exist on type 'Result<unknown[]>'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Fix correcto: Sincronizar el contrato entre productor y consumidor del dato.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-274"></a>
- `PD-webos-274` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 161:21
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2339 en 161:21 -> Property 'value' does not exist on type 'Result<string>'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Fix correcto: Sincronizar el contrato entre productor y consumidor del dato.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-275"></a>
- `PD-webos-275` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 173:21, 174:21, 175:21, 176:21, 177:21, 188:21, 189:21, 190:21, 191:21, 347:21, 348:21, 349:21, 375:21, 376:21, 377:21
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2339 en 173:21, 174:21, 175:21, 176:21, 177:21, 188:21 (+9 más) -> Property 'error' does not exist on type 'Result<string>'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Fix correcto: Sincronizar el contrato entre productor y consumidor del dato.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-276"></a>
- `PD-webos-276` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 207:21, 229:21, 391:21
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2339 en 207:21, 229:21, 391:21 -> Property 'value' does not exist on type 'Result<unknown>'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Fix correcto: Sincronizar el contrato entre productor y consumidor del dato.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-277"></a>
- `PD-webos-277` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 240:21, 241:21, 242:21, 360:21, 361:21, 362:21
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2339 en 240:21, 241:21, 242:21, 360:21, 361:21, 362:21 -> Property 'error' does not exist on type 'Result<unknown>'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Fix correcto: Sincronizar el contrato entre productor y consumidor del dato.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-278"></a>
- `PD-webos-278` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 253:21, 263:21
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2339 en 253:21, 263:21 -> Property 'value' does not exist on type 'Result<boolean>'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Fix correcto: Sincronizar el contrato entre productor y consumidor del dato.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-279"></a>
- `PD-webos-279` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 280:21, 300:21, 306:21
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2339 en 280:21, 300:21, 306:21 -> Property 'value' does not exist on type 'Result<{ stat: Stats; contentType: string; stream: ReadStream; }>'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Fix correcto: Sincronizar el contrato entre productor y consumidor del dato.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-280"></a>
- `PD-webos-280` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 319:21, 320:21, 321:21, 332:21, 333:21, 334:21
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2339 en 319:21, 320:21, 321:21, 332:21, 333:21, 334:21 -> Property 'error' does not exist on type 'Result<{ stat: Stats; contentType: string; stream: ReadStream; }>'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Fix correcto: Sincronizar el contrato entre productor y consumidor del dato.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-281"></a>
- `PD-webos-281` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/filesystem-read/router.ts`
  Lineas: 12:41, 29:41, 46:41, 69:41
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2345 en 12:41, 29:41, 46:41, 69:41 -> Argument of type 'CapabilityError | undefined' is not assignable to parameter of type 'CapabilityError'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Fix correcto: Corregir el boundary tipado para que el dato se valide/normalize en el adapter y no aguas abajo.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-282"></a>
- `PD-webos-282` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/shell-stream/__tests__/service.test.ts`
  Lineas: 142:8
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2352 en 142:8 -> Conversion of type 'ServerResponse<IncomingMessage>' to type 'Record<string, unknown>' may be a mistake because neither type sufficiently overlaps with the other. If this was inte…
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-283"></a>
- `PD-webos-283` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/capabilities/system-info/__tests__/service.test.ts`
  Lineas: 55:16, 56:16, 57:16
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS18046 en 55:16, 56:16, 57:16 -> 'metrics.loadAvg' is of type 'unknown'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-284"></a>
- `PD-webos-284` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/middleware/__tests__/correlation.test.ts`
  Lineas: 58:13, 77:6
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2352 en 58:13, 77:6 -> Conversion of type 'IncomingMessage' to type 'Record<string, unknown>' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert…
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-285"></a>
- `PD-webos-285` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/middleware/__tests__/jwt-auth.test.ts`
  Lineas: 137:16, 154:16, 168:16, 184:16, 198:16, 211:16, 224:16, 244:16, 262:16, 277:16, 297:16, 333:16, 356:16, 370:16
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2345 en 137:16, 154:16, 168:16, 184:16, 198:16, 211:16 (+8 más) -> Argument of type 'MockRequest' is not assignable to parameter of type 'AuthenticatedRequest'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Fix correcto: Corregir el boundary tipado para que el dato se valide/normalize en el adapter y no aguas abajo.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-286"></a>
- `PD-webos-286` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/middleware/jwt-auth.ts`
  Lineas: 441:37
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2362 en 441:37 -> The left-hand side of an arithmetic operation must be of type 'any', 'number', 'bigint' or an enum type.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-287"></a>
- `PD-webos-287` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/middleware/jwt-auth.ts`
  Lineas: 501:7
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2739 en 501:7 -> Type 'Record<string, unknown>' is missing the following properties from type 'JwtPayload': sub, iat, exp
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-288"></a>
- `PD-webos-288` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/middleware/oauth-resource-guard.ts`
  Lineas: 76:5
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2322 en 76:5 -> Type 'string | string[]' is not assignable to type 'string | undefined'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Fix correcto: Corregir el boundary tipado para que el dato se valide/normalize en el adapter y no aguas abajo.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-289"></a>
- `PD-webos-289` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/middleware/oauth-resource-guard.ts`
  Lineas: 100:25, 108:24, 126:22, 86:24
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2345 en 100:25, 108:24, 126:22, 86:24 -> Argument of type 'string | string[]' is not assignable to parameter of type 'string'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Fix correcto: Corregir el boundary tipado para que el dato se valide/normalize en el adapter y no aguas abajo.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-290"></a>
- `PD-webos-290` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/redis-client.ts`
  Lineas: 106:21
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2352 en 106:21 -> Conversion of type 'Record<string, unknown>' to type 'RawRedisClient' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert …
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-291"></a>
- `PD-webos-291` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/redis-client.ts`
  Lineas: 109:31
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS2345 en 109:31 -> Argument of type '(err: Error) => void' is not assignable to parameter of type '(arg?: unknown) => void'.
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Fix correcto: Corregir el boundary tipado para que el dato se valide/normalize en el adapter y no aguas abajo.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-292"></a>
- `PD-webos-292` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/server/vite-health-plugin.ts`
  Lineas: 104:7
  Evidencia: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false` -> TS7053 en 104:7 -> Element implicitly has an 'any' type because expression of type 'string' can't be used to index type '{ redis?: HealthCheck | undefined; filesystem?: HealthCheck | undefined; oaut…
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/13-webos_tsc_node.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false

<a id="pd-webos-293"></a>
- `PD-webos-293` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/shell/desktop/DesktopContextMenu.ts`
  Lineas: 6:15
  Evidencia: `cd webos && npx tsc --noEmit --pretty false` -> TS2614 en 6:15 -> Module '"*.svelte"' has no exported member 'ContextMenuItem'. Did you mean to use 'import ContextMenuItem from "*.svelte"' instead?
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/12-webos_tsc.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc --noEmit --pretty false

<a id="pd-webos-294"></a>
- `PD-webos-294` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/shell/desktop/DesktopContextMenuHandler.ts`
  Lineas: 10:15
  Evidencia: `cd webos && npx tsc --noEmit --pretty false` -> TS2614 en 10:15 -> Module '"*.svelte"' has no exported member 'ContextMenuItem'. Did you mean to use 'import ContextMenuItem from "*.svelte"' instead?
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/12-webos_tsc.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc --noEmit --pretty false

<a id="pd-webos-295"></a>
- `PD-webos-295` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/tests/security/auth-matrix.test.ts`
  Lineas: 149:52, 153:54, 209:52, 213:54, 281:52, 285:54, 326:54, 361:54, 370:54
  Evidencia: `cd webos && npx tsc --noEmit --pretty false` -> TS6305 en 149:52, 153:54, 209:52, 213:54, 281:52, 285:54 (+3 más) -> Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/middleware/jwt-auth.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/server/middl…
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/12-webos_tsc.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc --noEmit --pretty false

<a id="pd-webos-296"></a>
- `PD-webos-296` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/tests/security/filesystem-delete.test.ts`
  Lineas: 22:5
  Evidencia: `cd webos && npx tsc --noEmit --pretty false` -> TS6305 en 22:5 -> Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-write/service.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webo…
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/12-webos_tsc.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc --noEmit --pretty false

<a id="pd-webos-297"></a>
- `PD-webos-297` | `P1` | `open` | `validated-live` | `typecheck`
  Ruta: `webos/src/tests/security/filesystem-policy.test.ts`
  Lineas: 19:50
  Evidencia: `cd webos && npx tsc --noEmit --pretty false` -> TS6305 en 19:50 -> Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-read/policy.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/…
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/12-webos_tsc.stdout.log`
  Impacto: rompe la señal del compilador y reduce la capacidad del repositorio para detectar incompatibilidades de contrato.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Fix correcto: Ajustar contratos, adapters o tipos compartidos para que el compilador quede como fuente de verdad.
  Prueba de cierre: cd webos && npx tsc --noEmit --pretty false

<a id="pd-webos-010"></a>
- `PD-webos-010` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/__tests__/utils/testHelpers.ts`
  Lineas: 227:65, 315:20, 321:19
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 227:65, 315:20, 321:19 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-011"></a>
- `PD-webos-011` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/api/__tests__/token-routes-audit-integration.test.ts`
  Lineas: 28:24, 31:19, 97:12, 99:42, 99:56
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 28:24, 31:19, 97:12, 99:42, 99:56 (5 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-012"></a>
- `PD-webos-012` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/api/__tests__/token-routes-snapshot-integration.test.ts`
  Lineas: 12:46, 140:12, 142:42, 142:56, 25:42, 437:10, 63:24, 66:19
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 12:46, 140:12, 142:42, 142:56, 25:42, 437:10 (+2 más) (8 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-013"></a>
- `PD-webos-013` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/api/__tests__/token-routes.test.ts`
  Lineas: 49:30
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 49:30 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-014"></a>
- `PD-webos-014` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/api/token-capabilities/file-ages.ts`
  Lineas: 47:46, 54:19, 8:43, 8:53
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 47:46, 54:19, 8:43, 8:53 (4 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-015"></a>
- `PD-webos-015` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/api/token-capabilities/schedule-run-now.ts`
  Lineas: 13:19, 3:42, 3:52
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 13:19, 3:42, 3:52 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-016"></a>
- `PD-webos-016` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/api/token-capabilities/snapshot.ts`
  Lineas: 14:43, 14:53, 31:19
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 14:43, 14:53, 31:19 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-017"></a>
- `PD-webos-017` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/api/token-capabilities/usage-trends.ts`
  Lineas: 53:46, 53:56, 93:19
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 53:46, 53:56, 93:19 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-018"></a>
- `PD-webos-018` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/file-explorer/__tests__/ContextMenuActions.test.ts`
  Lineas: 105:67, 22:10, 23:58
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 105:67, 22:10, 23:58 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-019"></a>
- `PD-webos-019` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/file-explorer/__tests__/fileExplorerState.test.ts`
  Lineas: 1033:28, 1047:28, 1061:28, 185:24, 259:24, 272:24, 283:24, 295:24, 350:24, 434:24, 511:24, 673:45, 673:64, 673:73, 680:20, 681:51, 689:25, 691:45, 691:64, 691:73, 698:20, 699:51, 720:45, 720:64, 720:73, 727:20, 728:51, 736:25, 738:45, 738:64, 738:73, 745:20, 746:51, 755:24, 782:26, 783:24, 803:24, 889:24
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 1033:28, 1047:28, 1061:28, 185:24, 259:24, 272:24 (+32 más) (38 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-020"></a>
- `PD-webos-020` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/file-explorer/FileExplorer.svelte`
  Lineas: 22:3
  Evidencia: `cd webos && npm run lint -- --format json` -> svelte/valid-compile en 22:3 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint svelte/valid-compile en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-021"></a>
- `PD-webos-021` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-audit/__tests__/acceptance/audit-workflow.test.ts`
  Lineas: 379:31, 400:31, 424:29
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 379:31, 400:31, 424:29 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-022"></a>
- `PD-webos-022` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-audit/adapters/__tests__/CleanCodeAdapter.test.ts`
  Lineas: 631:25
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 631:25 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-023"></a>
- `PD-webos-023` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-audit/adapters/__tests__/StorageAdapter.test.ts`
  Lineas: 106:33
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 106:33 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-024"></a>
- `PD-webos-024` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-audit/domain/__tests__/audit-model.test.ts`
  Lineas: 313:41, 325:41
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 313:41, 325:41 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-025"></a>
- `PD-webos-025` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-dashboard/components/PanelGrid.svelte`
  Lineas: 12:43, 13:10
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 12:43, 13:10 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-026"></a>
- `PD-webos-026` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-dashboard/components/TabContent.svelte`
  Lineas: 8:11
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 8:11 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-027"></a>
- `PD-webos-027` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-dashboard/domain/dashboard/__tests__/PanelConfig.test.ts`
  Lineas: 358:50, 366:55
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 358:50, 366:55 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-028"></a>
- `PD-webos-028` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-dashboard/domain/dashboard/__tests__/PanelRegistry.test.ts`
  Lineas: 210:53, 218:48
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 210:53, 218:48 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-029"></a>
- `PD-webos-029` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-dashboard/domain/dashboard/__tests__/TabOrchestrator.test.ts`
  Lineas: 105:48, 113:55, 160:50, 168:45, 97:61
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 105:48, 113:55, 160:50, 168:45, 97:61 (5 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-030"></a>
- `PD-webos-030` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-dashboard/domain/dashboard/types.ts`
  Lineas: 37:58
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 37:58 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-031"></a>
- `PD-webos-031` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-dashboard/domain/github/__tests__/GithubApiService.test.ts`
  Lineas: 165:12, 183:12, 201:12, 233:12, 251:12, 268:12, 300:12, 316:12, 334:12, 352:12, 370:12, 387:12, 406:12, 422:12, 440:12, 456:12, 474:25, 490:25, 502:25, 514:25, 531:25, 550:25, 557:30, 565:25, 571:42, 583:25, 595:25, 610:25, 616:42
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 165:12, 183:12, 201:12, 233:12, 251:12, 268:12 (+23 más) (29 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-032"></a>
- `PD-webos-032` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-dashboard/MaisDashboard.svelte`
  Lineas: 23:46
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 23:46 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-033"></a>
- `PD-webos-033` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/chat/__tests__/EngineEventProcessor.test.ts`
  Lineas: 52:78
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 52:78 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-034"></a>
- `PD-webos-034` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/providers/__tests__/CliBackgroundWatcher.test.ts`
  Lineas: 116:17, 117:24, 118:15
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 116:17, 117:24, 118:15 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-035"></a>
- `PD-webos-035` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/run/__tests__/RunLauncher.test.ts`
  Lineas: 532:95
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 532:95 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-036"></a>
- `PD-webos-036` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/sessions/__tests__/SessionFilters.test.ts`
  Lineas: 10:20
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 10:20 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-037"></a>
- `PD-webos-037` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/sessions/__tests__/SessionOrchestrator.test.ts`
  Lineas: 136:28, 178:28, 190:28
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 136:28, 178:28, 190:28 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-038"></a>
- `PD-webos-038` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/providers/__tests__/useGitState.test.ts`
  Lineas: 17:20
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 17:20 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-039"></a>
- `PD-webos-039` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/utils/__tests__/uuid.test.ts`
  Lineas: 127:25, 133:18, 142:18, 148:18, 157:18, 163:18, 172:25, 178:18, 187:25, 193:18, 203:25, 211:18, 221:25, 228:18, 237:25, 243:18
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 127:25, 133:18, 142:18, 148:18, 157:18, 163:18 (+10 más) (16 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-040"></a>
- `PD-webos-040` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/preferences/__tests__/Preferences.test.ts`
  Lineas: 11:48, 144:22, 177:22, 248:17, 273:17, 293:17, 332:20, 47:22, 53:15, 67:17, 91:17
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 11:48, 144:22, 177:22, 248:17, 273:17, 293:17 (+5 más) (11 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-041"></a>
- `PD-webos-041` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/system-monitor/__tests__/SystemMonitor.test.ts`
  Lineas: 154:20, 155:20, 167:54, 191:54, 210:54, 232:18, 398:29, 402:39, 406:31, 408:26, 410:28, 6:18, 96:18
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 154:20, 155:20, 167:54, 191:54, 210:54, 232:18 (+7 más) (13 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-042"></a>
- `PD-webos-042` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/terminal/__tests__/Terminal.test.ts`
  Lineas: 102:67, 142:33, 219:57, 294:39, 305:39, 316:39, 358:35
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 102:67, 142:33, 219:57, 294:39, 305:39, 316:39 (+1 más) (7 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-043"></a>
- `PD-webos-043` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/ipc/EventBus.ts`
  Lineas: 6:53, 7:57
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 6:53, 7:57 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-044"></a>
- `PD-webos-044` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/middleware/auth-middleware.example.ts`
  Lineas: 128:35, 133:21
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 128:35, 133:21 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-045"></a>
- `PD-webos-045` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/__tests__/queue-processor.integration.test.ts`
  Lineas: 113:11, 116:92, 118:80
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 113:11, 116:92, 118:80 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-046"></a>
- `PD-webos-046` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/__tests__/rate-limiter.test.ts`
  Lineas: 292:16, 300:16, 305:16, 305:43, 32:11, 421:16, 430:16, 451:46, 466:15, 63:55, 73:30, 78:11
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 292:16, 300:16, 305:16, 305:43, 32:11, 421:16 (+6 más) (12 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-047"></a>
- `PD-webos-047` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/__tests__/timeout-middleware.test.ts`
  Lineas: 196:16, 197:16, 298:36, 310:36, 320:38, 54:16, 55:16
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 196:16, 197:16, 298:36, 310:36, 320:38, 54:16 (+1 más) (7 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-048"></a>
- `PD-webos-048` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/__tests__/vite-cleancode-plugin.test.ts`
  Lineas: 18:42, 29:8
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 18:42, 29:8 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-049"></a>
- `PD-webos-049` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/__tests__/vite-github-plugin.test.ts`
  Lineas: 189:101, 196:10, 218:91, 219:77
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 189:101, 196:10, 218:91, 219:77 (4 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-050"></a>
- `PD-webos-050` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/__tests__/vite-health-plugin.test.ts`
  Lineas: 10:82
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 10:82 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-051"></a>
- `PD-webos-051` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts`
  Lineas: 21:28
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 21:28 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-052"></a>
- `PD-webos-052` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/schema.test.ts`
  Lineas: 24:48, 38:48, 52:48, 70:48, 83:46, 90:46
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 24:48, 38:48, 52:48, 70:48, 83:46, 90:46 (6 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-053"></a>
- `PD-webos-053` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts`
  Lineas: 13:22, 14:24
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 13:22, 14:24 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-054"></a>
- `PD-webos-054` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/capabilities/oauth/oauth-router.ts`
  Lineas: 125:20, 125:31, 125:42, 152:35, 187:28, 187:54, 234:35, 425:35
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 125:20, 125:31, 125:42, 152:35, 187:28, 187:54 (+2 más) (8 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-055"></a>
- `PD-webos-055` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/capabilities/users/__tests__/router.test.ts`
  Lineas: 100:28, 119:28, 13:17, 137:28, 155:28, 169:28, 183:28, 201:28, 219:30, 224:30, 240:28, 52:17, 53:17, 77:28
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 100:28, 119:28, 13:17, 137:28, 155:28, 169:28 (+8 más) (14 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-056"></a>
- `PD-webos-056` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/example-timeout-usage.ts`
  Lineas: 28:28
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 28:28 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-057"></a>
- `PD-webos-057` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/middleware/__tests__/jwt-auth.test.ts`
  Lineas: 132:17, 140:24, 141:24, 142:24, 149:17, 163:17, 170:30, 179:17, 187:24, 188:24, 189:24, 193:17, 201:24, 202:24, 206:17, 214:24, 215:24, 219:17, 227:24, 228:24, 239:17, 247:24, 248:24, 257:17, 265:24, 266:24, 272:17, 280:24, 281:24, 292:17, 300:24, 301:24, 328:17, 335:54, 340:36, 351:17, 360:24, 364:17, 365:17, 373:24
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 132:17, 140:24, 141:24, 142:24, 149:17, 163:17 (+34 más) (40 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-058"></a>
- `PD-webos-058` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/timeout-middleware.ts`
  Lineas: 174:13, 213:13, 256:35
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 174:13, 213:13, 256:35 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-059"></a>
- `PD-webos-059` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/vite-fs-plugin.ts`
  Lineas: 171:16, 171:26, 171:37
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 171:16, 171:26, 171:37 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-060"></a>
- `PD-webos-060` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/services/__tests__/LauncherService.test.ts`
  Lineas: 106:20, 124:20, 135:20, 92:20, 95:20
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 106:20, 124:20, 135:20, 92:20, 95:20 (5 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-061"></a>
- `PD-webos-061` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/services/__tests__/MaisPathService.test.ts`
  Lineas: 105:18, 117:25, 13:25, 21:23, 32:18, 44:25, 58:25, 80:18, 92:18
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 105:18, 117:25, 13:25, 21:23, 32:18, 44:25 (+3 más) (9 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-062"></a>
- `PD-webos-062` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/services/__tests__/MetricsService.test.ts`
  Lineas: 28:19, 60:24, 61:24, 62:24
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 28:19, 60:24, 61:24, 62:24 (4 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-063"></a>
- `PD-webos-063` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/services/__tests__/SettingsService.test.ts`
  Lineas: 12:36
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 12:36 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-064"></a>
- `PD-webos-064` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/services/__tests__/UserService.test.ts`
  Lineas: 136:26, 164:23, 264:49, 36:35, 490:14, 629:65
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 136:26, 164:23, 264:49, 36:35, 490:14, 629:65 (6 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-065"></a>
- `PD-webos-065` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/shell/__tests__/Dock.test.ts`
  Lineas: 149:25, 240:94, 248:23, 254:24, 331:23, 360:23, 363:24, 489:50, 502:22, 505:18, 516:37, 517:83
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 149:25, 240:94, 248:23, 254:24, 331:23, 360:23 (+6 más) (12 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-066"></a>
- `PD-webos-066` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/shell/__tests__/ShellWidgets.test.ts`
  Lineas: 288:76, 670:29, 671:29, 685:29, 686:29, 698:29, 699:29, 710:29, 714:88, 722:29, 726:89, 735:29, 739:89, 748:29, 751:89, 759:29, 762:79, 770:29, 773:82, 782:29, 786:82, 795:29, 799:76, 808:29, 812:80, 821:29, 825:78, 834:29, 835:29
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 288:76, 670:29, 671:29, 685:29, 686:29, 698:29 (+23 más) (29 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-067"></a>
- `PD-webos-067` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/shell/desktop/__tests__/DesktopContextMenuHandler.test.ts`
  Lineas: 264:24, 278:24, 345:25
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 264:24, 278:24, 345:25 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-068"></a>
- `PD-webos-068` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/shell/desktop/__tests__/DesktopIconDragController.extra.test.ts`
  Lineas: 21:26
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 21:26 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-069"></a>
- `PD-webos-069` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/shell/desktop/__tests__/DesktopIconDragController.test.ts`
  Lineas: 20:26
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 20:26 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-070"></a>
- `PD-webos-070` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/vfs/__tests__/IDBAdapter.test.ts`
  Lineas: 141:32, 149:27, 157:27
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 141:32, 149:27, 157:27 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-071"></a>
- `PD-webos-071` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/vfs/__tests__/VirtualFileSystem.test.ts`
  Lineas: 221:25, 239:25, 257:25, 275:25, 289:25
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 221:25, 239:25, 257:25, 275:25, 289:25 (5 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-072"></a>
- `PD-webos-072` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/__tests__/DragController.test.ts`
  Lineas: 192:89, 207:21, 223:74, 237:74, 250:74, 267:74
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 192:89, 207:21, 223:74, 237:74, 250:74, 267:74 (6 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-073"></a>
- `PD-webos-073` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/__tests__/ResizeController.test.ts`
  Lineas: 145:101, 165:101, 186:101, 206:101, 227:101, 248:101, 266:101, 286:74
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 145:101, 165:101, 186:101, 206:101, 227:101, 248:101 (+2 más) (8 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-074"></a>
- `PD-webos-074` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/__tests__/SnapZoneManager.test.ts`
  Lineas: 12:23, 32:25
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 12:23, 32:25 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-075"></a>
- `PD-webos-075` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/__tests__/WindowManager.full.test.ts`
  Lineas: 65:20, 66:28, 67:31, 85:26
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 65:20, 66:28, 67:31, 85:26 (4 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-076"></a>
- `PD-webos-076` | `P1` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/__tests__/WindowManager.test.ts`
  Lineas: 25:26
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-explicit-any en 25:26 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Fix correcto: Modelar el contrato de datos en puertos/tipos compartidos para evitar `any` transitorio.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-077"></a>
- `PD-webos-077` | `P1` | `open` | `validated-live` | `a11y`
  Ruta: `webos/src/apps/file-explorer/FileExplorer.svelte`
  Lineas: 81:1
  Evidencia: `cd webos && npm run check` -> Warn en 81:1 -> noninteractive element cannot have nonnegative tabIndex value
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: degrada accesibilidad WCAG, navegación por teclado o semántica ARIA en UI productiva
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Fix correcto: Corregir semántica, añadir test de a11y/teclado y volver a validar con `svelte-check`.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-078"></a>
- `PD-webos-078` | `P1` | `open` | `validated-live` | `a11y`
  Ruta: `webos/src/apps/file-explorer/FileExplorer.svelte`
  Lineas: 81:1
  Evidencia: `cd webos && npm run check` -> Warn en 81:1 -> Non-interactive element `<div>` should not be assigned mouse or keyboard event listeners
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: degrada accesibilidad WCAG, navegación por teclado o semántica ARIA en UI productiva
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Fix correcto: Corregir semántica, añadir test de a11y/teclado y volver a validar con `svelte-check`.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-079"></a>
- `PD-webos-079` | `P1` | `open` | `validated-live` | `a11y`
  Ruta: `webos/src/apps/file-explorer/FileGrid.svelte`
  Lineas: 62:7
  Evidencia: `cd webos && npm run check` -> Warn en 62:7 -> The attribute 'aria-selected' is not supported by the role 'button'. This role is implicit on the element `<button>`
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: degrada accesibilidad WCAG, navegación por teclado o semántica ARIA en UI productiva
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Fix correcto: Corregir semántica, añadir test de a11y/teclado y volver a validar con `svelte-check`.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-080"></a>
- `PD-webos-080` | `P1` | `open` | `validated-live` | `a11y`
  Ruta: `webos/src/apps/image-viewer/ImageViewer.svelte`
  Lineas: 140:1
  Evidencia: `cd webos && npm run check` -> Warn en 140:1 -> Non-interactive element `<div>` should not be assigned mouse or keyboard event listeners
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: degrada accesibilidad WCAG, navegación por teclado o semántica ARIA en UI productiva
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Fix correcto: Corregir semántica, añadir test de a11y/teclado y volver a validar con `svelte-check`.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-081"></a>
- `PD-webos-081` | `P1` | `open` | `validated-live` | `a11y`
  Ruta: `webos/src/apps/mais-audit/components/ScheduleConfig.svelte`
  Lineas: 212:9, 242:9
  Evidencia: `cd webos && npm run check` -> Warn en 212:9, 242:9 -> A form label must be associated with a control
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: degrada accesibilidad WCAG, navegación por teclado o semántica ARIA en UI productiva
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Fix correcto: Corregir semántica, añadir test de a11y/teclado y volver a validar con `svelte-check`.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-082"></a>
- `PD-webos-082` | `P1` | `open` | `validated-live` | `a11y`
  Ruta: `webos/src/apps/maistack/components/CodeBlock.svelte`
  Lineas: 97:3
  Evidencia: `cd webos && npm run check` -> Warn en 97:3 -> noninteractive element cannot have nonnegative tabIndex value
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: degrada accesibilidad WCAG, navegación por teclado o semántica ARIA en UI productiva
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Fix correcto: Corregir semántica, añadir test de a11y/teclado y volver a validar con `svelte-check`.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-083"></a>
- `PD-webos-083` | `P1` | `open` | `validated-live` | `a11y`
  Ruta: `webos/src/apps/maistack/components/SessionBrowser.svelte`
  Lineas: 76:1
  Evidencia: `cd webos && npm run check` -> Warn en 76:1 -> Elements with the 'dialog' interactive role must have a tabindex value
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: degrada accesibilidad WCAG, navegación por teclado o semántica ARIA en UI productiva
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Fix correcto: Corregir semántica, añadir test de a11y/teclado y volver a validar con `svelte-check`.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-084"></a>
- `PD-webos-084` | `P1` | `open` | `validated-live` | `a11y`
  Ruta: `webos/src/components/InputDialog.svelte`
  Lineas: 89:5
  Evidencia: `cd webos && npm run check` -> Warn en 89:5 -> Elements with the 'dialog' interactive role must have a tabindex value
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: degrada accesibilidad WCAG, navegación por teclado o semántica ARIA en UI productiva
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Fix correcto: Corregir semántica, añadir test de a11y/teclado y volver a validar con `svelte-check`.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-085"></a>
- `PD-webos-085` | `P1` | `open` | `validated-live` | `a11y`
  Ruta: `webos/src/components/SearchOverlay.svelte`
  Lineas: 90:3
  Evidencia: `cd webos && npm run check` -> Warn en 90:3 -> Elements with the 'dialog' interactive role must have a tabindex value
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: degrada accesibilidad WCAG, navegación por teclado o semántica ARIA en UI productiva
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Fix correcto: Corregir semántica, añadir test de a11y/teclado y volver a validar con `svelte-check`.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-086"></a>
- `PD-webos-086` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/api/__tests__/token-routes-snapshot-integration.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/api/__tests__/token-routes-snapshot-integration.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-087"></a>
- `PD-webos-087` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-audit/__tests__/acceptance/audit-workflow.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-audit/__tests__/acceptance/audit-workflow.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-088"></a>
- `PD-webos-088` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-audit/__tests__/acceptance/browser-safety.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-audit/__tests__/acceptance/browser-safety.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-089"></a>
- `PD-webos-089` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-audit/__tests__/unit/LLMAdapter.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-audit/__tests__/unit/LLMAdapter.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-090"></a>
- `PD-webos-090` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-audit/__tests__/unit/QualityAdapter.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-audit/__tests__/unit/QualityAdapter.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-091"></a>
- `PD-webos-091` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-audit/__tests__/unit/QualityTools.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-audit/__tests__/unit/QualityTools.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-092"></a>
- `PD-webos-092` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-audit/__tests__/unit/SecurityAdapter.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-audit/__tests__/unit/SecurityAdapter.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-093"></a>
- `PD-webos-093` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-audit/adapters/__tests__/CleanCodeAdapter.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-audit/adapters/__tests__/CleanCodeAdapter.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-094"></a>
- `PD-webos-094` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-audit/adapters/__tests__/SchedulerAdapter.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-audit/adapters/__tests__/SchedulerAdapter.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-095"></a>
- `PD-webos-095` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-audit/adapters/__tests__/StorageAdapter.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-audit/adapters/__tests__/StorageAdapter.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-096"></a>
- `PD-webos-096` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-audit/adapters/__tests__/TokenAdapter.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-audit/adapters/__tests__/TokenAdapter.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-097"></a>
- `PD-webos-097` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-dashboard/__tests__/dashboard-smoke.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-dashboard/__tests__/dashboard-smoke.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-098"></a>
- `PD-webos-098` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/mais-dashboard/api/__tests__/githubApi.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/mais-dashboard/api/__tests__/githubApi.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-099"></a>
- `PD-webos-099` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/maistack/domain/run/__tests__/RunLauncher.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/maistack/domain/run/__tests__/RunLauncher.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-100"></a>
- `PD-webos-100` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/maistack/domain/sessions/__tests__/MetaWriteQueue.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/maistack/domain/sessions/__tests__/MetaWriteQueue.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-101"></a>
- `PD-webos-101` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/maistack/domain/sessions/SessionManager.edge.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/maistack/domain/sessions/SessionManager.edge.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-102"></a>
- `PD-webos-102` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/maistack/providers/__tests__/useGitState.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/maistack/providers/__tests__/useGitState.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-103"></a>
- `PD-webos-103` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/apps/maistack/providers/__tests__/useGitState2.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/apps/maistack/providers/__tests__/useGitState2.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-104"></a>
- `PD-webos-104` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/middleware/__tests__/auth-middleware.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/middleware/__tests__/auth-middleware.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-105"></a>
- `PD-webos-105` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/server/__tests__/graceful-shutdown.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/server/__tests__/graceful-shutdown.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-106"></a>
- `PD-webos-106` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/server/__tests__/rate-limiter.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/server/__tests__/rate-limiter.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-107"></a>
- `PD-webos-107` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/server/__tests__/timeout-middleware.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/server/__tests__/timeout-middleware.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-108"></a>
- `PD-webos-108` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/server/__tests__/vite-fs-plugin.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/server/__tests__/vite-fs-plugin.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-109"></a>
- `PD-webos-109` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/server/__tests__/vite-github-plugin.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/server/__tests__/vite-github-plugin.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-110"></a>
- `PD-webos-110` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/server/middleware/__tests__/jwt-auth.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/server/middleware/__tests__/jwt-auth.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-111"></a>
- `PD-webos-111` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/services/__tests__/CsrfService.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/services/__tests__/CsrfService.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-112"></a>
- `PD-webos-112` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/services/__tests__/MaisPathService.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/services/__tests__/MaisPathService.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-113"></a>
- `PD-webos-113` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/services/__tests__/MetricsService.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/services/__tests__/MetricsService.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-114"></a>
- `PD-webos-114` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/services/__tests__/SettingsService.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/services/__tests__/SettingsService.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-115"></a>
- `PD-webos-115` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/shell/desktop/__tests__/DesktopConfigService.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/shell/desktop/__tests__/DesktopConfigService.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-116"></a>
- `PD-webos-116` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/tests/security/auth-matrix.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/tests/security/auth-matrix.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-webos-117"></a>
- `PD-webos-117` | `P1` | `open` | `validated-live` | `test`
  Ruta: `webos/src/vfs/__tests__/VirtualFileSystem.test.ts`
  Evidencia: `cd webos && npm run test:run -- --reporter=dot` -> webos/src/vfs/__tests__/VirtualFileSystem.test.ts aparece en la salida de fallo de Vitest
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stderr.log`, `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/09-webos_test_run.stdout.log`
  Impacto: mantiene regresiones abiertas en la suite automatizada del dominio.
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Fix correcto: Reparar la causa raíz y reforzar el contrato que debería haberla prevenido.
  Prueba de cierre: cd webos && npm run test:run -- --reporter=dot

<a id="pd-agent-lab-014"></a>
- `PD-agent-lab-014` | `P1` | `open` | `validated-live` | `security`
  Ruta: `agent-lab/package-lock.json`
  Evidencia: `cd agent-lab && npm audit --audit-level=high --json` -> devalue -> moderate; fixAvailable=true; via=devalue has prototype pollution in devalue.parse and devalue.unflatten, Sveltejs devalue's `devalue.parse` and `devalue.unflatten` emit objects with `__proto__` own properties
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/18-agent_lab_npm_audit.stdout.log`
  Impacto: mantiene exposición supply-chain y bloquea sign-off enterprise mientras el gate de seguridad siga rojo.
  Fix rapido: Actualizar devalue o la cadena transitiva hasta una versión parchada y regenerar lockfile.
  Fix correcto: Cerrar la CVE con actualización compatible, validar regresión y mantener el audit en verde en CI.
  Prueba de cierre: cd agent-lab && npm audit --audit-level=high --json

<a id="pd-agent-lab-015"></a>
- `PD-agent-lab-015` | `P1` | `open` | `validated-static` | `security`
  Ruta: `agent-lab/server/capabilities/eval-api/service.js`
  Lineas: 27
  Evidencia: `static runtime pattern scan` -> execSync con template literal en 27: staticData = execSync(`node ${scriptPath} --output json`, {
  Impacto: mantiene shelling por string en superficie de runtime y aumenta riesgo de quoting roto o evolución insegura.
  Fix rapido: Reemplazar `execSync` por `spawnSync`/`spawn` con `args[]` explícitos.
  Fix correcto: Mover la ejecución a un adapter de proceso seguro con validación de argumentos y timeout común.
  Prueba de cierre: Static scan sin `execSync` interpolado en runtime productivo

<a id="pd-agent-lab-016"></a>
- `PD-agent-lab-016` | `P1` | `open` | `validated-static` | `security`
  Ruta: `agent-lab/server/capabilities/rsi-api/service.js`
  Lineas: 59
  Evidencia: `static runtime pattern scan` -> execSync con template literal en 59: staticDiag = execSync(`node ${scriptPath} --diagnose-only --all-eligible`, {
  Impacto: mantiene shelling por string en superficie de runtime y aumenta riesgo de quoting roto o evolución insegura.
  Fix rapido: Reemplazar `execSync` por `spawnSync`/`spawn` con `args[]` explícitos.
  Fix correcto: Mover la ejecución a un adapter de proceso seguro con validación de argumentos y timeout común.
  Prueba de cierre: Static scan sin `execSync` interpolado en runtime productivo

### P2

<a id="pd-webos-118"></a>
- `PD-webos-118` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/file-explorer/FileExplorer.svelte`
  Lineas: 23:35, 23:46
  Evidencia: `cd webos && npm run check` -> Warn en 23:35, 23:46 -> This reference only captures the initial value of `props`. Did you mean to reference it inside a closure instead?
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: mantiene warnings de reactividad y puede ocultar capturas de estado no actualizadas.
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Fix correcto: Reestructurar la creación del estado para que el ownership y el lifecycle queden explícitos.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-119"></a>
- `PD-webos-119` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/file-explorer/Sidebar.svelte`
  Lineas: 288:5
  Evidencia: `cd webos && npm run check` -> Warn en 288:5 -> Unused CSS selector ".sidebar-item"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-120"></a>
- `PD-webos-120` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/file-explorer/Sidebar.svelte`
  Lineas: 288:20
  Evidencia: `cd webos && npm run check` -> Warn en 288:20 -> Unused CSS selector ".nav-item"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-121"></a>
- `PD-webos-121` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/image-viewer/ImageViewer.svelte`
  Lineas: 17:40
  Evidencia: `cd webos && npm run check` -> Warn en 17:40 -> This reference only captures the initial value of `imageList`. Did you mean to reference it inside a closure instead?
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: mantiene warnings de reactividad y puede ocultar capturas de estado no actualizadas.
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Fix correcto: Reestructurar la creación del estado para que el ownership y el lifecycle queden explícitos.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-122"></a>
- `PD-webos-122` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/mais-dashboard/components/AgentObservatory.svelte`
  Lineas: 433:3, 446:5
  Evidencia: `cd webos && npm run check` -> Warn en 433:3, 446:5 -> Unused CSS selector ".spinner"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-123"></a>
- `PD-webos-123` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/mais-dashboard/components/PlanAnalytics.svelte`
  Lineas: 300:3
  Evidencia: `cd webos && npm run check` -> Warn en 300:3 -> Unused CSS selector ".state-msg"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-124"></a>
- `PD-webos-124` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/mais-dashboard/components/PlanList.svelte`
  Lineas: 52:28
  Evidencia: `cd webos && npm run check` -> Warn en 52:28 -> This reference only captures the initial value of `plans`. Did you mean to reference it inside a closure instead?
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: mantiene warnings de reactividad y puede ocultar capturas de estado no actualizadas.
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Fix correcto: Reestructurar la creación del estado para que el ownership y el lifecycle queden explícitos.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-125"></a>
- `PD-webos-125` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/mais-dashboard/components/PlanList.svelte`
  Lineas: 52:35
  Evidencia: `cd webos && npm run check` -> Warn en 52:35 -> This reference only captures the initial value of `onRefresh`. Did you mean to reference it inside a closure instead?
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: mantiene warnings de reactividad y puede ocultar capturas de estado no actualizadas.
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Fix correcto: Reestructurar la creación del estado para que el ownership y el lifecycle queden explícitos.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-126"></a>
- `PD-webos-126` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/mais-dashboard/components/PlanMetrics.svelte`
  Lineas: 262:5
  Evidencia: `cd webos && npm run check` -> Warn en 262:5 -> Unused CSS selector ".sk-block"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-127"></a>
- `PD-webos-127` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/mais-dashboard/components/RemediationCoPilot.svelte`
  Lineas: 147:3
  Evidencia: `cd webos && npm run check` -> Warn en 147:3 -> Unused CSS selector ".state-msg"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-128"></a>
- `PD-webos-128` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/mais-dashboard/MaisDashboard.svelte`
  Lineas: 20:22
  Evidencia: `cd webos && npm run check` -> Warn en 20:22 -> This reference only captures the initial value of `bus`. Did you mean to reference it inside a closure instead?
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: mantiene warnings de reactividad y puede ocultar capturas de estado no actualizadas.
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Fix correcto: Reestructurar la creación del estado para que el ownership y el lifecycle queden explícitos.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-129"></a>
- `PD-webos-129` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/mais-dashboard/widgets/AgentUsageDonut.svelte`
  Lineas: 182:3
  Evidencia: `cd webos && npm run check` -> Warn en 182:3 -> Unused CSS selector ".state-msg"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-130"></a>
- `PD-webos-130` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/mais-dashboard/widgets/CostWidget.svelte`
  Lineas: 141:3
  Evidencia: `cd webos && npm run check` -> Warn en 141:3 -> Unused CSS selector ".state-msg"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-131"></a>
- `PD-webos-131` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/GitCommitPanel.svelte`
  Lineas: 10:29
  Evidencia: `cd webos && npm run check` -> Warn en 10:29 -> This reference only captures the initial value of `message`. Did you mean to reference it inside a closure instead?
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: mantiene warnings de reactividad y puede ocultar capturas de estado no actualizadas.
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Fix correcto: Reestructurar la creación del estado para que el ownership y el lifecycle queden explícitos.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-132"></a>
- `PD-webos-132` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-backdrop"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-133"></a>
- `PD-webos-133` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-panel"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-134"></a>
- `PD-webos-134` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-header"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-135"></a>
- `PD-webos-135` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-title"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-136"></a>
- `PD-webos-136` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-close"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-137"></a>
- `PD-webos-137` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-close:hover"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-138"></a>
- `PD-webos-138` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-close:focus-visible"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-139"></a>
- `PD-webos-139` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-body"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-140"></a>
- `PD-webos-140` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-optional"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-141"></a>
- `PD-webos-141` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-key-row"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-142"></a>
- `PD-webos-142` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-key-input"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-143"></a>
- `PD-webos-143` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-show-key"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-144"></a>
- `PD-webos-144` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-show-key:hover"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-145"></a>
- `PD-webos-145` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-show-key:focus-visible"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-146"></a>
- `PD-webos-146` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-footer"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-147"></a>
- `PD-webos-147` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-btn"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-148"></a>
- `PD-webos-148` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-btn--cancel"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-149"></a>
- `PD-webos-149` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-btn--cancel:hover"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-150"></a>
- `PD-webos-150` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-btn--save"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-151"></a>
- `PD-webos-151` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-btn--save:hover"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-152"></a>
- `PD-webos-152` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-btn:focus-visible"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-153"></a>
- `PD-webos-153` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-label"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-154"></a>
- `PD-webos-154` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-input"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-155"></a>
- `PD-webos-155` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-input:focus"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-156"></a>
- `PD-webos-156` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderConfigSections.svelte`
  Lineas: 197:8
  Evidencia: `cd webos && npm run check` -> Warn en 197:8 -> Unused CSS selector ".ps-input:focus-visible"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-157"></a>
- `PD-webos-157` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 22:70
  Evidencia: `cd webos && npm run check` -> Warn en 22:70 -> This reference only captures the initial value of `initialConfig`. Did you mean to reference it inside a derived instead?
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: mantiene warnings de reactividad y puede ocultar capturas de estado no actualizadas.
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Fix correcto: Reestructurar la creación del estado para que el ownership y el lifecycle queden explícitos.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-158"></a>
- `PD-webos-158` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-section"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-159"></a>
- `PD-webos-159` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-section--active"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-160"></a>
- `PD-webos-160` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-active-section"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-161"></a>
- `PD-webos-161` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-section-title"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-162"></a>
- `PD-webos-162` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-section-active-indicator"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-163"></a>
- `PD-webos-163` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-radio-group"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-164"></a>
- `PD-webos-164` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-radio-label"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-165"></a>
- `PD-webos-165` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-radio-label:hover"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-166"></a>
- `PD-webos-166` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-radio-label--selected"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-167"></a>
- `PD-webos-167` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-radio-label input[type="radio"]"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-168"></a>
- `PD-webos-168` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-radio-text"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-169"></a>
- `PD-webos-169` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-active-badge"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-170"></a>
- `PD-webos-170` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-toggle-field"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-171"></a>
- `PD-webos-171` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-toggle-label"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-172"></a>
- `PD-webos-172` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-toggle-label input[type="checkbox"]"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-173"></a>
- `PD-webos-173` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-optional"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-174"></a>
- `PD-webos-174` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-key-row"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-175"></a>
- `PD-webos-175` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-key-input"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-176"></a>
- `PD-webos-176` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-show-key"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-177"></a>
- `PD-webos-177` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-show-key:hover"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-178"></a>
- `PD-webos-178` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-show-key:focus-visible"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-179"></a>
- `PD-webos-179` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/maistack/components/ProviderSettings.svelte`
  Lineas: 162:8
  Evidencia: `cd webos && npm run check` -> Warn en 162:8 -> Unused CSS selector ".ps-note"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-180"></a>
- `PD-webos-180` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/system-monitor/CpuRing.svelte`
  Lineas: 98:5
  Evidencia: `cd webos && npm run check` -> Warn en 98:5 -> Unused CSS selector ".cpu-ring-track"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-181"></a>
- `PD-webos-181` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/system-monitor/CpuRing.svelte`
  Lineas: 98:22
  Evidencia: `cd webos && npm run check` -> Warn en 98:22 -> Unused CSS selector ".cpu-ring-fill"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-182"></a>
- `PD-webos-182` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/system-monitor/MemoryBars.svelte`
  Lineas: 168:5
  Evidencia: `cd webos && npm run check` -> Warn en 168:5 -> Unused CSS selector ".memory-bar-fill"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-183"></a>
- `PD-webos-183` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/system-monitor/SystemMonitor.svelte`
  Lineas: 179:8
  Evidencia: `cd webos && npm run check` -> Warn en 179:8 -> Unused CSS selector ".monitor-tab"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-184"></a>
- `PD-webos-184` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/apps/system-monitor/SystemMonitor.svelte`
  Lineas: 179:8
  Evidencia: `cd webos && npm run check` -> Warn en 179:8 -> Unused CSS selector ".section-tab"
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: añade ruido de calidad y dificulta distinguir warnings reales de deuda visual o de mantenimiento.
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Fix correcto: Reducir CSS zombie y añadir revisión de clases usadas/no usadas por componente.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-185"></a>
- `PD-webos-185` | `P2` | `open` | `validated-live` | `svelte`
  Ruta: `webos/src/components/InputDialog.svelte`
  Lineas: 30:27
  Evidencia: `cd webos && npm run check` -> Warn en 30:27 -> This reference only captures the initial value of `defaultValue`. Did you mean to reference it inside a closure instead?
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/07-webos_check.stdout.log`
  Impacto: mantiene warnings de reactividad y puede ocultar capturas de estado no actualizadas.
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Fix correcto: Reestructurar la creación del estado para que el ownership y el lifecycle queden explícitos.
  Prueba de cierre: cd webos && npm run check

<a id="pd-webos-186"></a>
- `PD-webos-186` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/__tests__/acceptance/popover-focus-trap.test.ts`
  Lineas: 98:22
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 98:22 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-187"></a>
- `PD-webos-187` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/api/__tests__/token-routes-audit-integration.test.ts`
  Lineas: 62:7, 63:22, 77:9
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 62:7, 63:22, 77:9 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-188"></a>
- `PD-webos-188` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/api/__tests__/token-routes-snapshot-integration.test.ts`
  Lineas: 112:9, 97:7, 98:22
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 112:9, 97:7, 98:22 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-189"></a>
- `PD-webos-189` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/api/__tests__/token-routes.test.ts`
  Lineas: 43:11, 62:11
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 43:11, 62:11 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-190"></a>
- `PD-webos-190` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/calculator/CalcEngine.ts`
  Lineas: 101:23, 107:19, 75:24, 81:15, 83:17, 85:25, 95:23
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 101:23, 107:19, 75:24, 81:15, 83:17, 85:25 (+1 más) (7 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-191"></a>
- `PD-webos-191` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-audit/__tests__/acceptance/audit-workflow.test.ts`
  Lineas: 1074:16, 1186:12, 1187:12, 218:14, 219:14, 222:14, 223:14, 257:14, 258:14, 259:14, 260:14, 261:14, 282:14, 297:14, 394:14, 682:14, 683:14, 684:14, 685:14, 686:14, 687:14, 688:14, 700:14, 701:14, 702:14, 706:14, 707:14, 708:14, 720:14, 784:14, 786:14, 787:14, 799:14, 811:14, 852:14, 905:14, 934:14
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 1074:16, 1186:12, 1187:12, 218:14, 219:14, 222:14 (+31 más) (37 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-192"></a>
- `PD-webos-192` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-audit/MaisAudit.svelte`
  Lineas: 77:12
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 77:12 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-193"></a>
- `PD-webos-193` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-dashboard/components/AgentRoster.svelte`
  Lineas: 209:22
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 209:22 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-194"></a>
- `PD-webos-194` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-dashboard/MaisDashboard.svelte`
  Lineas: 29:12
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 29:12 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-195"></a>
- `PD-webos-195` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/mais-dashboard/widgets/AgentUsageDonut.svelte`
  Lineas: 48:24, 48:46
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 48:24, 48:46 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-196"></a>
- `PD-webos-196` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/components/__tests__/FileTreeActions.test.ts`
  Lineas: 528:31
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 528:31 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-197"></a>
- `PD-webos-197` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/components/__tests__/MessageBubble.edit.test.ts`
  Lineas: 134:5
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 134:5 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-198"></a>
- `PD-webos-198` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/chat/ChatEngine.ts`
  Lineas: 575:14
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 575:14 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-261"></a>
- `PD-webos-261` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/chat/EngineEventProcessor.ts`
  Lineas: 150:53
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 150:53 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-199"></a>
- `PD-webos-199` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/context/__tests__/ContextUsageExtractor.test.ts`
  Lineas: 60:14, 61:14, 62:14, 63:14
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 60:14, 61:14, 62:14, 63:14 (4 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-200"></a>
- `PD-webos-200` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/filetree/useFileTreeInteractions.ts`
  Lineas: 29:22
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 29:22 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-201"></a>
- `PD-webos-201` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/sessions/__tests__/SessionOrchestrator.test.ts`
  Lineas: 106:17, 118:17, 141:17, 155:17, 179:17, 191:17, 255:17, 344:17, 358:17, 370:17, 382:17, 394:17, 411:17, 426:17, 440:17, 475:17, 492:17, 62:17, 86:17
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 106:17, 118:17, 141:17, 155:17, 179:17, 191:17 (+13 más) (19 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-202"></a>
- `PD-webos-202` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/sessions/SessionManager.edge.test.ts`
  Lineas: 106:14, 107:14, 108:14, 128:14, 157:14, 158:14, 187:14, 188:14
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 106:14, 107:14, 108:14, 128:14, 157:14, 158:14 (+2 más) (8 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-203"></a>
- `PD-webos-203` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/sessions/SessionManager.test.ts`
  Lineas: 245:14, 246:14, 247:14, 260:14, 385:14, 386:14, 403:14, 412:14
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 245:14, 246:14, 247:14, 260:14, 385:14, 386:14 (+2 más) (8 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-204"></a>
- `PD-webos-204` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/shared/__tests__/ToolMetaNormalizer.test.ts`
  Lineas: 58:12
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 58:12 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-205"></a>
- `PD-webos-205` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/state/__tests__/useProjectHealth.test.ts`
  Lineas: 122:14, 123:14, 138:14, 35:14, 36:14, 37:14
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 122:14, 123:14, 138:14, 35:14, 36:14, 37:14 (6 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-299"></a>
- `PD-webos-299` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/tabs/__tests__/ForkHappyPath.test.ts`
  Lineas: 135:12, 184:12, 185:12
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 135:12, 184:12, 185:12 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-206"></a>
- `PD-webos-206` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/tabs/__tests__/TabManager.test.ts`
  Lineas: 103:21
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 103:21 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-207"></a>
- `PD-webos-207` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/domain/useMaiStackEffects.ts`
  Lineas: 188:27
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 188:27 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-208"></a>
- `PD-webos-208` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/e2e/maistack.spec.ts`
  Lineas: 108:12, 42:12, 87:12
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 108:12, 42:12, 87:12 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-209"></a>
- `PD-webos-209` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/MaiStack.svelte`
  Lineas: 312:12, 611:39
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 312:12, 611:39 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-210"></a>
- `PD-webos-210` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/maistack/services/__tests__/file-operations.test.ts`
  Lineas: 352:14, 353:14, 354:14, 364:14, 365:14, 366:14, 378:14, 379:14, 380:14, 594:20, 595:31, 610:20, 611:31, 626:20, 627:31, 642:20, 643:31
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 352:14, 353:14, 354:14, 364:14, 365:14, 366:14 (+11 más) (17 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-211"></a>
- `PD-webos-211` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/preferences/__tests__/PreferenceDomain.test.ts`
  Lineas: 106:12, 115:12, 124:12, 125:12, 146:12, 155:12, 164:12, 178:12, 179:12, 188:12, 189:12, 203:12, 204:12, 216:12, 217:12, 218:12, 225:12, 226:12, 233:12, 234:12, 248:12, 249:12, 250:12, 283:14, 292:14, 293:14, 300:14, 310:14, 317:14, 318:14, 79:12, 88:12, 97:12
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 106:12, 115:12, 124:12, 125:12, 146:12, 155:12 (+27 más) (33 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-212"></a>
- `PD-webos-212` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/text-editor/__tests__/UndoManager.test.ts`
  Lineas: 103:14, 104:14, 112:14, 113:14, 114:14, 115:14, 130:14, 203:14, 51:21, 52:14, 71:14, 72:14, 81:14, 82:14
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 103:14, 104:14, 112:14, 113:14, 114:14, 115:14 (+8 más) (14 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-213"></a>
- `PD-webos-213` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/apps/text-editor/TextEditor.svelte`
  Lineas: 368:35
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 368:35 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-214"></a>
- `PD-webos-214` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/ipc/EventBus.ts`
  Lineas: 49:24, 69:21
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 49:24, 69:21 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-215"></a>
- `PD-webos-215` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/__tests__/vite-audit-plugin.test.ts`
  Lineas: 1045:27, 163:21, 195:21, 282:29, 381:25, 395:24, 415:21, 486:27, 497:24, 546:27, 569:21, 588:21, 603:21, 619:21, 692:27, 702:27, 769:27, 776:27, 848:27, 862:27, 869:27, 895:21, 968:25, 978:27
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 1045:27, 163:21, 195:21, 282:29, 381:25, 395:24 (+18 más) (24 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-216"></a>
- `PD-webos-216` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/__tests__/vite-fs-plugin.test.ts`
  Lineas: 175:12, 183:12, 184:12, 209:11, 233:11, 260:11, 287:11, 324:11, 350:11, 378:11
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 175:12, 183:12, 184:12, 209:11, 233:11, 260:11 (+4 más) (10 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-217"></a>
- `PD-webos-217` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/__tests__/vite-github-plugin.test.ts`
  Lineas: 199:11, 221:11
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 199:11, 221:11 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-218"></a>
- `PD-webos-218` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/__tests__/vite-health-plugin.test.ts`
  Lineas: 114:21, 61:21
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 114:21, 61:21 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-219"></a>
- `PD-webos-219` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts`
  Lineas: 110:14, 111:14, 112:14, 113:14, 121:14, 122:14, 134:14
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 110:14, 111:14, 112:14, 113:14, 121:14, 122:14 (+1 más) (7 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-220"></a>
- `PD-webos-220` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/capabilities/filesystem-read/router.ts`
  Lineas: 106:23
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 106:23 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-221"></a>
- `PD-webos-221` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/capabilities/oauth/__tests__/oauth.test.ts`
  Lineas: 212:14, 213:14, 254:14, 297:14, 298:14, 316:14
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 212:14, 213:14, 254:14, 297:14, 298:14, 316:14 (6 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-222"></a>
- `PD-webos-222` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/capabilities/oauth/token-store.ts`
  Lineas: 209:5
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 209:5 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-223"></a>
- `PD-webos-223` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/capabilities/shell-exec/router.ts`
  Lineas: 16:43
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 16:43 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-224"></a>
- `PD-webos-224` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/capabilities/shell-stream/router.ts`
  Lineas: 18:43
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 18:43 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-225"></a>
- `PD-webos-225` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/middleware/jwt-auth.ts`
  Lineas: 240:39
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 240:39 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-226"></a>
- `PD-webos-226` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/middleware/rate-limiter.ts`
  Lineas: 207:21, 247:20
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 207:21, 247:20 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-227"></a>
- `PD-webos-227` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/redis-client.ts`
  Lineas: 165:9, 196:9, 217:9, 238:9, 259:9
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 165:9, 196:9, 217:9, 238:9, 259:9 (5 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-228"></a>
- `PD-webos-228` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/server/vite-audit-plugin.ts`
  Lineas: 207:7, 208:9, 225:11
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 207:7, 208:9, 225:11 (3 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-229"></a>
- `PD-webos-229` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/services/__tests__/CsrfService.test.ts`
  Lineas: 194:23, 216:24
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 194:23, 216:24 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-230"></a>
- `PD-webos-230` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/services/__tests__/LauncherService.test.ts`
  Lineas: 14:7
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 14:7 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-231"></a>
- `PD-webos-231` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/services/__tests__/NotificationService.test.ts`
  Lineas: 13:7
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 13:7 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-232"></a>
- `PD-webos-232` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/services/AudioService.ts`
  Lineas: 83:17, 84:20
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 83:17, 84:20 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-233"></a>
- `PD-webos-233` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/shell/__tests__/TopPanelPopovers.test.ts`
  Lineas: 111:20, 126:17
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 111:20, 126:17 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-234"></a>
- `PD-webos-234` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/shell/__tests__/Wallpaper.test.ts`
  Lineas: 14:7
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 14:7 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-235"></a>
- `PD-webos-235` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/shell/desktop/DesktopIconDragController.ts`
  Lineas: 181:19
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 181:19 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-236"></a>
- `PD-webos-236` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/shell/PopoverManager.ts`
  Lineas: 57:42
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 57:42 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-237"></a>
- `PD-webos-237` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/shell/TopPanel.ts`
  Lineas: 162:25
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 162:25 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-238"></a>
- `PD-webos-238` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/tests/security/auth-matrix.test.ts`
  Lineas: 144:12
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 144:12 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-239"></a>
- `PD-webos-239` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/tests/security/filesystem-policy.test.ts`
  Lineas: 138:12, 72:12, 73:12, 74:12, 95:12
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 138:12, 72:12, 73:12, 74:12, 95:12 (5 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-240"></a>
- `PD-webos-240` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/vfs/__tests__/IDBAdapter.test.ts`
  Lineas: 41:26, 56:25, 65:26, 97:21
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 41:26, 56:25, 65:26, 97:21 (4 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-241"></a>
- `PD-webos-241` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/vfs/__tests__/LocalStorageAdapter.test.ts`
  Lineas: 146:21, 35:26, 50:25, 59:26, 92:21
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 146:21, 35:26, 50:25, 59:26, 92:21 (5 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-242"></a>
- `PD-webos-242` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/vfs/__tests__/MemoryAdapter.test.ts`
  Lineas: 100:21, 119:14, 128:21, 157:7, 160:14, 169:14, 20:25, 29:25, 40:21, 56:14, 57:14, 62:14, 88:25
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 100:21, 119:14, 128:21, 157:7, 160:14, 169:14 (+7 más) (13 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-243"></a>
- `PD-webos-243` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/vfs/__tests__/ServerAdapter.test.ts`
  Lineas: 50:25
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 50:25 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-244"></a>
- `PD-webos-244` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/vfs/IDBAdapter.ts`
  Lineas: 196:27, 207:27, 218:27, 230:27
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 196:27, 207:27, 218:27, 230:27 (4 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-245"></a>
- `PD-webos-245` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/__tests__/DragController.test.ts`
  Lineas: 175:24
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 175:24 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-246"></a>
- `PD-webos-246` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/__tests__/ResizeController.test.ts`
  Lineas: 118:22, 149:23, 158:14, 169:23, 178:14, 179:14, 190:23, 199:14, 210:23, 219:14, 220:14, 231:24, 240:14, 241:14, 252:23, 261:14, 270:23, 279:14, 290:23
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 118:22, 149:23, 158:14, 169:23, 178:14, 179:14 (+13 más) (19 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-247"></a>
- `PD-webos-247` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/__tests__/SnapZoneManager.test.ts`
  Lineas: 116:14, 129:14, 65:14, 78:14, 91:14
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 116:14, 129:14, 65:14, 78:14, 91:14 (5 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-248"></a>
- `PD-webos-248` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/__tests__/StateStore.test.ts`
  Lineas: 60:14, 69:14
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 60:14, 69:14 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-249"></a>
- `PD-webos-249` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/__tests__/WindowManager.full.test.ts`
  Lineas: 160:14, 206:21, 219:21, 247:21, 273:23, 277:22, 281:18, 289:19, 318:21, 331:21, 344:21, 359:21, 404:21, 429:35, 433:22, 437:14, 438:14, 462:29, 464:21, 489:21, 536:21, 554:21
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 160:14, 206:21, 219:21, 247:21, 273:23, 277:22 (+16 más) (22 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-250"></a>
- `PD-webos-250` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/__tests__/WindowManager.test.ts`
  Lineas: 43:12, 45:12
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 43:12, 45:12 (2 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-251"></a>
- `PD-webos-251` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/ResizeController.ts`
  Lineas: 102:20
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 102:20 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-252"></a>
- `PD-webos-252` | `P2` | `open` | `validated-live` | `lint`
  Ruta: `webos/src/wm/WindowManager.ts`
  Lineas: 165:22
  Evidencia: `cd webos && npm run lint -- --format json` -> @typescript-eslint/no-non-null-assertion en 165:22 (1 ocurrencia(s))
  Artefactos: `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z/08-webos_lint.stdout.log`
  Impacto: mantiene deuda real de lint y reduce la capacidad del gate para detectar regresiones nuevas.
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Fix correcto: Alinear el archivo con las reglas del stack y dejar el lint de ese archivo a cero.
  Prueba de cierre: cd webos && npm run lint -- --format json

<a id="pd-webos-253"></a>
- `PD-webos-253` | `P2` | `open` | `validated-static` | `runtime`
  Ruta: `webos/src/server/capabilities/system-info/service.ts`
  Lineas: 17
  Evidencia: `static runtime pattern scan` -> execSync detectado en 17: const dfOutput = execSync('df -B1 / 2>/dev/null', { encoding: 'utf-8' });
  Impacto: bloquea el event loop, complica observabilidad de errores y dificulta endurecer el boundary de procesos.
  Fix rapido: Mover la llamada a `spawn`/`spawnSync` con arrays explícitos y manejo de error estructurado.
  Fix correcto: Encapsular la obtención de datos del sistema o scripts en adapters de proceso con timeouts y tipado común.
  Prueba de cierre: Static scan sin `execSync` en runtime productivo

### P3

<a id="pd-webos-254"></a>
- `PD-webos-254` | `P3` | `open` | `validated-static` | `runtime`
  Ruta: `webos/src/apps/file-explorer/ContextMenuActions.ts`
  Lineas: 55
  Evidencia: `static runtime pattern scan` -> empty catch detectado en 55: navigator.clipboard.writeText(entry.path).catch(() => {});
  Impacto: oculta errores reales al usuario y al operador, y degrada la capacidad de diagnóstico.
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Fix correcto: Centralizar el manejo de errores async con logging/telemetry y estados de UX claros.
  Prueba de cierre: Static scan sin empty catches en runtime productivo

<a id="pd-webos-255"></a>
- `PD-webos-255` | `P3` | `open` | `validated-static` | `runtime`
  Ruta: `webos/src/apps/image-viewer/ImageViewer.svelte`
  Lineas: 78, 80
  Evidencia: `static runtime pattern scan` -> empty catch detectado en 78: canvasRef.containerElement.requestFullscreen().catch(() => {});
  Impacto: oculta errores reales al usuario y al operador, y degrada la capacidad de diagnóstico.
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Fix correcto: Centralizar el manejo de errores async con logging/telemetry y estados de UX claros.
  Prueba de cierre: Static scan sin empty catches en runtime productivo

<a id="pd-webos-256"></a>
- `PD-webos-256` | `P3` | `open` | `validated-static` | `runtime`
  Ruta: `webos/src/apps/mais-dashboard/standalone/index.html`
  Lineas: 783
  Evidencia: `static runtime pattern scan` -> empty catch detectado en 783: navigator.clipboard.writeText(window._maisFullSid).catch(function(){});
  Impacto: oculta errores reales al usuario y al operador, y degrada la capacidad de diagnóstico.
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Fix correcto: Centralizar el manejo de errores async con logging/telemetry y estados de UX claros.
  Prueba de cierre: Static scan sin empty catches en runtime productivo

<a id="pd-webos-257"></a>
- `PD-webos-257` | `P3` | `open` | `validated-static` | `runtime`
  Ruta: `webos/src/apps/maistack/services/file-operations.ts`
  Lineas: 92
  Evidencia: `static runtime pattern scan` -> empty catch detectado en 92: navigator.clipboard.writeText(path).catch(() => {});
  Impacto: oculta errores reales al usuario y al operador, y degrada la capacidad de diagnóstico.
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Fix correcto: Centralizar el manejo de errores async con logging/telemetry y estados de UX claros.
  Prueba de cierre: Static scan sin empty catches en runtime productivo

<a id="pd-webos-258"></a>
- `PD-webos-258` | `P3` | `open` | `validated-static` | `runtime`
  Ruta: `webos/src/apps/preferences/Preferences.svelte`
  Lineas: 72, 81
  Evidencia: `static runtime pattern scan` -> empty catch detectado en 72: fontSizeDebounce = setTimeout(() => SettingsService.set('fontSize', value).catch(() => {}), 300);
  Impacto: oculta errores reales al usuario y al operador, y degrada la capacidad de diagnóstico.
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Fix correcto: Centralizar el manejo de errores async con logging/telemetry y estados de UX claros.
  Prueba de cierre: Static scan sin empty catches en runtime productivo

<a id="pd-webos-259"></a>
- `PD-webos-259` | `P3` | `open` | `validated-static` | `runtime`
  Ruta: `webos/src/services/AudioService.ts`
  Lineas: 129, 134, 159
  Evidencia: `static runtime pattern scan` -> empty catch detectado en 129: SettingsService.set('soundVolume', this.volume).catch(() => {});
  Impacto: oculta errores reales al usuario y al operador, y degrada la capacidad de diagnóstico.
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Fix correcto: Centralizar el manejo de errores async con logging/telemetry y estados de UX claros.
  Prueba de cierre: Static scan sin empty catches en runtime productivo

## Hallazgos Abiertos Por Tipo

### security

- [`PD-agent-lab-001`](#pd-agent-lab-001) | `P0` | `security` | `agent-lab/package-lock.json` | undici: high vulnerability
- [`PD-agent-lab-014`](#pd-agent-lab-014) | `P1` | `security` | `agent-lab/package-lock.json` | devalue: moderate vulnerability
- [`PD-agent-lab-015`](#pd-agent-lab-015) | `P1` | `security` | `agent-lab/server/capabilities/eval-api/service.js` | Interpolación shell por string en runtime
- [`PD-agent-lab-016`](#pd-agent-lab-016) | `P1` | `security` | `agent-lab/server/capabilities/rsi-api/service.js` | Interpolación shell por string en runtime

### ci

- Sin hallazgos en este tipo.

### build

- Sin hallazgos en este tipo.

### typecheck

- [`PD-webos-262`](#pd-webos-262) | `P1` | `typecheck` | `webos/src/apps/mais-dashboard/studio-panel-model.ts` | TS6305: Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/agent-studio/types.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/agent-studio/types.ts'.
- [`PD-webos-263`](#pd-webos-263) | `P1` | `typecheck` | `webos/src/apps/mais-dashboard/studio-panel-model.ts` | TS7006: Parameter 'row' implicitly has an 'any' type.
- [`PD-webos-264`](#pd-webos-264) | `P1` | `typecheck` | `webos/src/server/__tests__/graceful-shutdown.test.ts` | TS2322: Type '() => { port: number; }' is not assignable to type '() => string | AddressInfo | null'.
- [`PD-webos-265`](#pd-webos-265) | `P1` | `typecheck` | `webos/src/server/__tests__/vite-fs-plugin.test.ts` | TS2304: Cannot find name 'beforeAll'.
- [`PD-webos-266`](#pd-webos-266) | `P1` | `typecheck` | `webos/src/server/capabilities/agent-studio/__tests__/service.test.ts` | TS2322: Type '(parserPath: string) => { buildDashboardData: (workspacePath: string) => unknown; }' is not assignable to type '(parserPath: string) => DashboardParserModule'.
- [`PD-webos-267`](#pd-webos-267) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts` | TS2304: Cannot find name 'vi'.
- [`PD-webos-268`](#pd-webos-268) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts` | TS2304: Cannot find name 'beforeEach'.
- [`PD-webos-269`](#pd-webos-269) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/schema.test.ts` | TS2304: Cannot find name 'vi'.
- [`PD-webos-270`](#pd-webos-270) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2307: Cannot find module '../_shared/errors' or its corresponding type declarations.
- [`PD-webos-271`](#pd-webos-271) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'value' does not exist on type 'Result<unknown[]>'.
- [`PD-webos-272`](#pd-webos-272) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'code' does not exist on type 'Error'.
- [`PD-webos-273`](#pd-webos-273) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'error' does not exist on type 'Result<unknown[]>'.
- [`PD-webos-274`](#pd-webos-274) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'value' does not exist on type 'Result<string>'.
- [`PD-webos-275`](#pd-webos-275) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'error' does not exist on type 'Result<string>'.
- [`PD-webos-276`](#pd-webos-276) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'value' does not exist on type 'Result<unknown>'.
- [`PD-webos-277`](#pd-webos-277) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'error' does not exist on type 'Result<unknown>'.
- [`PD-webos-278`](#pd-webos-278) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'value' does not exist on type 'Result<boolean>'.
- [`PD-webos-279`](#pd-webos-279) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'value' does not exist on type 'Result<{ stat: Stats; contentType: string; stream: ReadStream; }>'.
- [`PD-webos-280`](#pd-webos-280) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'error' does not exist on type 'Result<{ stat: Stats; contentType: string; stream: ReadStream; }>'.
- [`PD-webos-281`](#pd-webos-281) | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/router.ts` | TS2345: Argument of type 'CapabilityError | undefined' is not assignable to parameter of type 'CapabilityError'.
- [`PD-webos-282`](#pd-webos-282) | `P1` | `typecheck` | `webos/src/server/capabilities/shell-stream/__tests__/service.test.ts` | TS2352: Conversion of type 'ServerResponse<IncomingMessage>' to type 'Record<string, unknown>' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
- [`PD-webos-283`](#pd-webos-283) | `P1` | `typecheck` | `webos/src/server/capabilities/system-info/__tests__/service.test.ts` | TS18046: 'metrics.loadAvg' is of type 'unknown'.
- [`PD-webos-284`](#pd-webos-284) | `P1` | `typecheck` | `webos/src/server/middleware/__tests__/correlation.test.ts` | TS2352: Conversion of type 'IncomingMessage' to type 'Record<string, unknown>' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
- [`PD-webos-285`](#pd-webos-285) | `P1` | `typecheck` | `webos/src/server/middleware/__tests__/jwt-auth.test.ts` | TS2345: Argument of type 'MockRequest' is not assignable to parameter of type 'AuthenticatedRequest'.
- [`PD-webos-286`](#pd-webos-286) | `P1` | `typecheck` | `webos/src/server/middleware/jwt-auth.ts` | TS2362: The left-hand side of an arithmetic operation must be of type 'any', 'number', 'bigint' or an enum type.
- [`PD-webos-287`](#pd-webos-287) | `P1` | `typecheck` | `webos/src/server/middleware/jwt-auth.ts` | TS2739: Type 'Record<string, unknown>' is missing the following properties from type 'JwtPayload': sub, iat, exp
- [`PD-webos-288`](#pd-webos-288) | `P1` | `typecheck` | `webos/src/server/middleware/oauth-resource-guard.ts` | TS2322: Type 'string | string[]' is not assignable to type 'string | undefined'.
- [`PD-webos-289`](#pd-webos-289) | `P1` | `typecheck` | `webos/src/server/middleware/oauth-resource-guard.ts` | TS2345: Argument of type 'string | string[]' is not assignable to parameter of type 'string'.
- [`PD-webos-290`](#pd-webos-290) | `P1` | `typecheck` | `webos/src/server/redis-client.ts` | TS2352: Conversion of type 'Record<string, unknown>' to type 'RawRedisClient' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
- [`PD-webos-291`](#pd-webos-291) | `P1` | `typecheck` | `webos/src/server/redis-client.ts` | TS2345: Argument of type '(err: Error) => void' is not assignable to parameter of type '(arg?: unknown) => void'.
- [`PD-webos-292`](#pd-webos-292) | `P1` | `typecheck` | `webos/src/server/vite-health-plugin.ts` | TS7053: Element implicitly has an 'any' type because expression of type 'string' can't be used to index type '{ redis?: HealthCheck | undefined; filesystem?: HealthCheck | undefined; oauth?: HealthCheck | undefined; memory?: HealthCheck | undefined; }'.
- [`PD-webos-293`](#pd-webos-293) | `P1` | `typecheck` | `webos/src/shell/desktop/DesktopContextMenu.ts` | TS2614: Module '"*.svelte"' has no exported member 'ContextMenuItem'. Did you mean to use 'import ContextMenuItem from "*.svelte"' instead?
- [`PD-webos-294`](#pd-webos-294) | `P1` | `typecheck` | `webos/src/shell/desktop/DesktopContextMenuHandler.ts` | TS2614: Module '"*.svelte"' has no exported member 'ContextMenuItem'. Did you mean to use 'import ContextMenuItem from "*.svelte"' instead?
- [`PD-webos-295`](#pd-webos-295) | `P1` | `typecheck` | `webos/src/tests/security/auth-matrix.test.ts` | TS6305: Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/middleware/jwt-auth.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/server/middleware/jwt-auth.ts'.
- [`PD-webos-296`](#pd-webos-296) | `P1` | `typecheck` | `webos/src/tests/security/filesystem-delete.test.ts` | TS6305: Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-write/service.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-write/service.ts'.
- [`PD-webos-297`](#pd-webos-297) | `P1` | `typecheck` | `webos/src/tests/security/filesystem-policy.test.ts` | TS6305: Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-read/policy.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-read/policy.ts'.

### svelte

- [`PD-webos-118`](#pd-webos-118) | `P2` | `svelte` | `webos/src/apps/file-explorer/FileExplorer.svelte` | state_referenced_locally: This reference only captures the initial value of `props`. Did you mean to reference it inside a closure instead?
- [`PD-webos-119`](#pd-webos-119) | `P2` | `svelte` | `webos/src/apps/file-explorer/Sidebar.svelte` | css_unused_selector: Unused CSS selector ".sidebar-item"
- [`PD-webos-120`](#pd-webos-120) | `P2` | `svelte` | `webos/src/apps/file-explorer/Sidebar.svelte` | css_unused_selector: Unused CSS selector ".nav-item"
- [`PD-webos-121`](#pd-webos-121) | `P2` | `svelte` | `webos/src/apps/image-viewer/ImageViewer.svelte` | state_referenced_locally: This reference only captures the initial value of `imageList`. Did you mean to reference it inside a closure instead?
- [`PD-webos-122`](#pd-webos-122) | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/AgentObservatory.svelte` | css_unused_selector: Unused CSS selector ".spinner"
- [`PD-webos-123`](#pd-webos-123) | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/PlanAnalytics.svelte` | css_unused_selector: Unused CSS selector ".state-msg"
- [`PD-webos-124`](#pd-webos-124) | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/PlanList.svelte` | state_referenced_locally: This reference only captures the initial value of `plans`. Did you mean to reference it inside a closure instead?
- [`PD-webos-125`](#pd-webos-125) | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/PlanList.svelte` | state_referenced_locally: This reference only captures the initial value of `onRefresh`. Did you mean to reference it inside a closure instead?
- [`PD-webos-126`](#pd-webos-126) | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/PlanMetrics.svelte` | css_unused_selector: Unused CSS selector ".sk-block"
- [`PD-webos-127`](#pd-webos-127) | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/RemediationCoPilot.svelte` | css_unused_selector: Unused CSS selector ".state-msg"
- [`PD-webos-128`](#pd-webos-128) | `P2` | `svelte` | `webos/src/apps/mais-dashboard/MaisDashboard.svelte` | state_referenced_locally: This reference only captures the initial value of `bus`. Did you mean to reference it inside a closure instead?
- [`PD-webos-129`](#pd-webos-129) | `P2` | `svelte` | `webos/src/apps/mais-dashboard/widgets/AgentUsageDonut.svelte` | css_unused_selector: Unused CSS selector ".state-msg"
- [`PD-webos-130`](#pd-webos-130) | `P2` | `svelte` | `webos/src/apps/mais-dashboard/widgets/CostWidget.svelte` | css_unused_selector: Unused CSS selector ".state-msg"
- [`PD-webos-131`](#pd-webos-131) | `P2` | `svelte` | `webos/src/apps/maistack/components/GitCommitPanel.svelte` | state_referenced_locally: This reference only captures the initial value of `message`. Did you mean to reference it inside a closure instead?
- [`PD-webos-132`](#pd-webos-132) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-backdrop"
- [`PD-webos-133`](#pd-webos-133) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-panel"
- [`PD-webos-134`](#pd-webos-134) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-header"
- [`PD-webos-135`](#pd-webos-135) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-title"
- [`PD-webos-136`](#pd-webos-136) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-close"
- [`PD-webos-137`](#pd-webos-137) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-close:hover"
- [`PD-webos-138`](#pd-webos-138) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-close:focus-visible"
- [`PD-webos-139`](#pd-webos-139) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-body"
- [`PD-webos-140`](#pd-webos-140) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-optional"
- [`PD-webos-141`](#pd-webos-141) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-key-row"
- [`PD-webos-142`](#pd-webos-142) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-key-input"
- [`PD-webos-143`](#pd-webos-143) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key"
- [`PD-webos-144`](#pd-webos-144) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key:hover"
- [`PD-webos-145`](#pd-webos-145) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key:focus-visible"
- [`PD-webos-146`](#pd-webos-146) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-footer"
- [`PD-webos-147`](#pd-webos-147) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn"
- [`PD-webos-148`](#pd-webos-148) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn--cancel"
- [`PD-webos-149`](#pd-webos-149) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn--cancel:hover"
- [`PD-webos-150`](#pd-webos-150) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn--save"
- [`PD-webos-151`](#pd-webos-151) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn--save:hover"
- [`PD-webos-152`](#pd-webos-152) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn:focus-visible"
- [`PD-webos-153`](#pd-webos-153) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-label"
- [`PD-webos-154`](#pd-webos-154) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-input"
- [`PD-webos-155`](#pd-webos-155) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-input:focus"
- [`PD-webos-156`](#pd-webos-156) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-input:focus-visible"
- [`PD-webos-157`](#pd-webos-157) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | state_referenced_locally: This reference only captures the initial value of `initialConfig`. Did you mean to reference it inside a derived instead?
- [`PD-webos-158`](#pd-webos-158) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-section"
- [`PD-webos-159`](#pd-webos-159) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-section--active"
- [`PD-webos-160`](#pd-webos-160) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-active-section"
- [`PD-webos-161`](#pd-webos-161) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-section-title"
- [`PD-webos-162`](#pd-webos-162) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-section-active-indicator"
- [`PD-webos-163`](#pd-webos-163) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-group"
- [`PD-webos-164`](#pd-webos-164) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-label"
- [`PD-webos-165`](#pd-webos-165) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-label:hover"
- [`PD-webos-166`](#pd-webos-166) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-label--selected"
- [`PD-webos-167`](#pd-webos-167) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-label input[type="radio"]"
- [`PD-webos-168`](#pd-webos-168) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-text"
- [`PD-webos-169`](#pd-webos-169) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-active-badge"
- [`PD-webos-170`](#pd-webos-170) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-toggle-field"
- [`PD-webos-171`](#pd-webos-171) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-toggle-label"
- [`PD-webos-172`](#pd-webos-172) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-toggle-label input[type="checkbox"]"
- [`PD-webos-173`](#pd-webos-173) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-optional"
- [`PD-webos-174`](#pd-webos-174) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-key-row"
- [`PD-webos-175`](#pd-webos-175) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-key-input"
- [`PD-webos-176`](#pd-webos-176) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key"
- [`PD-webos-177`](#pd-webos-177) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key:hover"
- [`PD-webos-178`](#pd-webos-178) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key:focus-visible"
- [`PD-webos-179`](#pd-webos-179) | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-note"
- [`PD-webos-180`](#pd-webos-180) | `P2` | `svelte` | `webos/src/apps/system-monitor/CpuRing.svelte` | css_unused_selector: Unused CSS selector ".cpu-ring-track"
- [`PD-webos-181`](#pd-webos-181) | `P2` | `svelte` | `webos/src/apps/system-monitor/CpuRing.svelte` | css_unused_selector: Unused CSS selector ".cpu-ring-fill"
- [`PD-webos-182`](#pd-webos-182) | `P2` | `svelte` | `webos/src/apps/system-monitor/MemoryBars.svelte` | css_unused_selector: Unused CSS selector ".memory-bar-fill"
- [`PD-webos-183`](#pd-webos-183) | `P2` | `svelte` | `webos/src/apps/system-monitor/SystemMonitor.svelte` | css_unused_selector: Unused CSS selector ".monitor-tab"
- [`PD-webos-184`](#pd-webos-184) | `P2` | `svelte` | `webos/src/apps/system-monitor/SystemMonitor.svelte` | css_unused_selector: Unused CSS selector ".section-tab"
- [`PD-webos-185`](#pd-webos-185) | `P2` | `svelte` | `webos/src/components/InputDialog.svelte` | state_referenced_locally: This reference only captures the initial value of `defaultValue`. Did you mean to reference it inside a closure instead?

### lint

- [`PD-webos-010`](#pd-webos-010) | `P1` | `lint` | `webos/src/__tests__/utils/testHelpers.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-011`](#pd-webos-011) | `P1` | `lint` | `webos/src/api/__tests__/token-routes-audit-integration.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-012`](#pd-webos-012) | `P1` | `lint` | `webos/src/api/__tests__/token-routes-snapshot-integration.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-013`](#pd-webos-013) | `P1` | `lint` | `webos/src/api/__tests__/token-routes.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-014`](#pd-webos-014) | `P1` | `lint` | `webos/src/api/token-capabilities/file-ages.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-015`](#pd-webos-015) | `P1` | `lint` | `webos/src/api/token-capabilities/schedule-run-now.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-016`](#pd-webos-016) | `P1` | `lint` | `webos/src/api/token-capabilities/snapshot.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-017`](#pd-webos-017) | `P1` | `lint` | `webos/src/api/token-capabilities/usage-trends.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-018`](#pd-webos-018) | `P1` | `lint` | `webos/src/apps/file-explorer/__tests__/ContextMenuActions.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-019`](#pd-webos-019) | `P1` | `lint` | `webos/src/apps/file-explorer/__tests__/fileExplorerState.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-020`](#pd-webos-020) | `P1` | `lint` | `webos/src/apps/file-explorer/FileExplorer.svelte` | svelte/valid-compile: Definition for rule 'svelte/valid-compile' was not found.
- [`PD-webos-021`](#pd-webos-021) | `P1` | `lint` | `webos/src/apps/mais-audit/__tests__/acceptance/audit-workflow.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-022`](#pd-webos-022) | `P1` | `lint` | `webos/src/apps/mais-audit/adapters/__tests__/CleanCodeAdapter.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-023`](#pd-webos-023) | `P1` | `lint` | `webos/src/apps/mais-audit/adapters/__tests__/StorageAdapter.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-024`](#pd-webos-024) | `P1` | `lint` | `webos/src/apps/mais-audit/domain/__tests__/audit-model.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-025`](#pd-webos-025) | `P1` | `lint` | `webos/src/apps/mais-dashboard/components/PanelGrid.svelte` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-026`](#pd-webos-026) | `P1` | `lint` | `webos/src/apps/mais-dashboard/components/TabContent.svelte` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-027`](#pd-webos-027) | `P1` | `lint` | `webos/src/apps/mais-dashboard/domain/dashboard/__tests__/PanelConfig.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-028`](#pd-webos-028) | `P1` | `lint` | `webos/src/apps/mais-dashboard/domain/dashboard/__tests__/PanelRegistry.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-029`](#pd-webos-029) | `P1` | `lint` | `webos/src/apps/mais-dashboard/domain/dashboard/__tests__/TabOrchestrator.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-030`](#pd-webos-030) | `P1` | `lint` | `webos/src/apps/mais-dashboard/domain/dashboard/types.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-031`](#pd-webos-031) | `P1` | `lint` | `webos/src/apps/mais-dashboard/domain/github/__tests__/GithubApiService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-032`](#pd-webos-032) | `P1` | `lint` | `webos/src/apps/mais-dashboard/MaisDashboard.svelte` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-033`](#pd-webos-033) | `P1` | `lint` | `webos/src/apps/maistack/domain/chat/__tests__/EngineEventProcessor.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-034`](#pd-webos-034) | `P1` | `lint` | `webos/src/apps/maistack/domain/providers/__tests__/CliBackgroundWatcher.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-035`](#pd-webos-035) | `P1` | `lint` | `webos/src/apps/maistack/domain/run/__tests__/RunLauncher.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-036`](#pd-webos-036) | `P1` | `lint` | `webos/src/apps/maistack/domain/sessions/__tests__/SessionFilters.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-037`](#pd-webos-037) | `P1` | `lint` | `webos/src/apps/maistack/domain/sessions/__tests__/SessionOrchestrator.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-038`](#pd-webos-038) | `P1` | `lint` | `webos/src/apps/maistack/providers/__tests__/useGitState.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-039`](#pd-webos-039) | `P1` | `lint` | `webos/src/apps/maistack/utils/__tests__/uuid.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-040`](#pd-webos-040) | `P1` | `lint` | `webos/src/apps/preferences/__tests__/Preferences.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-041`](#pd-webos-041) | `P1` | `lint` | `webos/src/apps/system-monitor/__tests__/SystemMonitor.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-042`](#pd-webos-042) | `P1` | `lint` | `webos/src/apps/terminal/__tests__/Terminal.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-043`](#pd-webos-043) | `P1` | `lint` | `webos/src/ipc/EventBus.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-044`](#pd-webos-044) | `P1` | `lint` | `webos/src/middleware/auth-middleware.example.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-045`](#pd-webos-045) | `P1` | `lint` | `webos/src/server/__tests__/queue-processor.integration.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-046`](#pd-webos-046) | `P1` | `lint` | `webos/src/server/__tests__/rate-limiter.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-047`](#pd-webos-047) | `P1` | `lint` | `webos/src/server/__tests__/timeout-middleware.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-048`](#pd-webos-048) | `P1` | `lint` | `webos/src/server/__tests__/vite-cleancode-plugin.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-049`](#pd-webos-049) | `P1` | `lint` | `webos/src/server/__tests__/vite-github-plugin.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-050`](#pd-webos-050) | `P1` | `lint` | `webos/src/server/__tests__/vite-health-plugin.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-051`](#pd-webos-051) | `P1` | `lint` | `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-052`](#pd-webos-052) | `P1` | `lint` | `webos/src/server/capabilities/filesystem-read/__tests__/schema.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-053`](#pd-webos-053) | `P1` | `lint` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-054`](#pd-webos-054) | `P1` | `lint` | `webos/src/server/capabilities/oauth/oauth-router.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-055`](#pd-webos-055) | `P1` | `lint` | `webos/src/server/capabilities/users/__tests__/router.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-056`](#pd-webos-056) | `P1` | `lint` | `webos/src/server/example-timeout-usage.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-057`](#pd-webos-057) | `P1` | `lint` | `webos/src/server/middleware/__tests__/jwt-auth.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-058`](#pd-webos-058) | `P1` | `lint` | `webos/src/server/timeout-middleware.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-059`](#pd-webos-059) | `P1` | `lint` | `webos/src/server/vite-fs-plugin.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-060`](#pd-webos-060) | `P1` | `lint` | `webos/src/services/__tests__/LauncherService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-061`](#pd-webos-061) | `P1` | `lint` | `webos/src/services/__tests__/MaisPathService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-062`](#pd-webos-062) | `P1` | `lint` | `webos/src/services/__tests__/MetricsService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-063`](#pd-webos-063) | `P1` | `lint` | `webos/src/services/__tests__/SettingsService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-064`](#pd-webos-064) | `P1` | `lint` | `webos/src/services/__tests__/UserService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-065`](#pd-webos-065) | `P1` | `lint` | `webos/src/shell/__tests__/Dock.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-066`](#pd-webos-066) | `P1` | `lint` | `webos/src/shell/__tests__/ShellWidgets.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-067`](#pd-webos-067) | `P1` | `lint` | `webos/src/shell/desktop/__tests__/DesktopContextMenuHandler.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-068`](#pd-webos-068) | `P1` | `lint` | `webos/src/shell/desktop/__tests__/DesktopIconDragController.extra.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-069`](#pd-webos-069) | `P1` | `lint` | `webos/src/shell/desktop/__tests__/DesktopIconDragController.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-070`](#pd-webos-070) | `P1` | `lint` | `webos/src/vfs/__tests__/IDBAdapter.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-071`](#pd-webos-071) | `P1` | `lint` | `webos/src/vfs/__tests__/VirtualFileSystem.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-072`](#pd-webos-072) | `P1` | `lint` | `webos/src/wm/__tests__/DragController.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-073`](#pd-webos-073) | `P1` | `lint` | `webos/src/wm/__tests__/ResizeController.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-074`](#pd-webos-074) | `P1` | `lint` | `webos/src/wm/__tests__/SnapZoneManager.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-075`](#pd-webos-075) | `P1` | `lint` | `webos/src/wm/__tests__/WindowManager.full.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-076`](#pd-webos-076) | `P1` | `lint` | `webos/src/wm/__tests__/WindowManager.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
- [`PD-webos-186`](#pd-webos-186) | `P2` | `lint` | `webos/src/__tests__/acceptance/popover-focus-trap.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-187`](#pd-webos-187) | `P2` | `lint` | `webos/src/api/__tests__/token-routes-audit-integration.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-188`](#pd-webos-188) | `P2` | `lint` | `webos/src/api/__tests__/token-routes-snapshot-integration.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-189`](#pd-webos-189) | `P2` | `lint` | `webos/src/api/__tests__/token-routes.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-190`](#pd-webos-190) | `P2` | `lint` | `webos/src/apps/calculator/CalcEngine.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-191`](#pd-webos-191) | `P2` | `lint` | `webos/src/apps/mais-audit/__tests__/acceptance/audit-workflow.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-192`](#pd-webos-192) | `P2` | `lint` | `webos/src/apps/mais-audit/MaisAudit.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-193`](#pd-webos-193) | `P2` | `lint` | `webos/src/apps/mais-dashboard/components/AgentRoster.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-194`](#pd-webos-194) | `P2` | `lint` | `webos/src/apps/mais-dashboard/MaisDashboard.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-195`](#pd-webos-195) | `P2` | `lint` | `webos/src/apps/mais-dashboard/widgets/AgentUsageDonut.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-196`](#pd-webos-196) | `P2` | `lint` | `webos/src/apps/maistack/components/__tests__/FileTreeActions.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-197`](#pd-webos-197) | `P2` | `lint` | `webos/src/apps/maistack/components/__tests__/MessageBubble.edit.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-198`](#pd-webos-198) | `P2` | `lint` | `webos/src/apps/maistack/domain/chat/ChatEngine.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-261`](#pd-webos-261) | `P2` | `lint` | `webos/src/apps/maistack/domain/chat/EngineEventProcessor.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-199`](#pd-webos-199) | `P2` | `lint` | `webos/src/apps/maistack/domain/context/__tests__/ContextUsageExtractor.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-200`](#pd-webos-200) | `P2` | `lint` | `webos/src/apps/maistack/domain/filetree/useFileTreeInteractions.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-201`](#pd-webos-201) | `P2` | `lint` | `webos/src/apps/maistack/domain/sessions/__tests__/SessionOrchestrator.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-202`](#pd-webos-202) | `P2` | `lint` | `webos/src/apps/maistack/domain/sessions/SessionManager.edge.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-203`](#pd-webos-203) | `P2` | `lint` | `webos/src/apps/maistack/domain/sessions/SessionManager.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-204`](#pd-webos-204) | `P2` | `lint` | `webos/src/apps/maistack/domain/shared/__tests__/ToolMetaNormalizer.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-205`](#pd-webos-205) | `P2` | `lint` | `webos/src/apps/maistack/domain/state/__tests__/useProjectHealth.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-299`](#pd-webos-299) | `P2` | `lint` | `webos/src/apps/maistack/domain/tabs/__tests__/ForkHappyPath.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-206`](#pd-webos-206) | `P2` | `lint` | `webos/src/apps/maistack/domain/tabs/__tests__/TabManager.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-207`](#pd-webos-207) | `P2` | `lint` | `webos/src/apps/maistack/domain/useMaiStackEffects.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-208`](#pd-webos-208) | `P2` | `lint` | `webos/src/apps/maistack/e2e/maistack.spec.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-209`](#pd-webos-209) | `P2` | `lint` | `webos/src/apps/maistack/MaiStack.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-210`](#pd-webos-210) | `P2` | `lint` | `webos/src/apps/maistack/services/__tests__/file-operations.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-211`](#pd-webos-211) | `P2` | `lint` | `webos/src/apps/preferences/__tests__/PreferenceDomain.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-212`](#pd-webos-212) | `P2` | `lint` | `webos/src/apps/text-editor/__tests__/UndoManager.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-213`](#pd-webos-213) | `P2` | `lint` | `webos/src/apps/text-editor/TextEditor.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-214`](#pd-webos-214) | `P2` | `lint` | `webos/src/ipc/EventBus.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-215`](#pd-webos-215) | `P2` | `lint` | `webos/src/server/__tests__/vite-audit-plugin.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-216`](#pd-webos-216) | `P2` | `lint` | `webos/src/server/__tests__/vite-fs-plugin.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-217`](#pd-webos-217) | `P2` | `lint` | `webos/src/server/__tests__/vite-github-plugin.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-218`](#pd-webos-218) | `P2` | `lint` | `webos/src/server/__tests__/vite-health-plugin.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-219`](#pd-webos-219) | `P2` | `lint` | `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-220`](#pd-webos-220) | `P2` | `lint` | `webos/src/server/capabilities/filesystem-read/router.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-221`](#pd-webos-221) | `P2` | `lint` | `webos/src/server/capabilities/oauth/__tests__/oauth.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-222`](#pd-webos-222) | `P2` | `lint` | `webos/src/server/capabilities/oauth/token-store.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-223`](#pd-webos-223) | `P2` | `lint` | `webos/src/server/capabilities/shell-exec/router.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-224`](#pd-webos-224) | `P2` | `lint` | `webos/src/server/capabilities/shell-stream/router.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-225`](#pd-webos-225) | `P2` | `lint` | `webos/src/server/middleware/jwt-auth.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-226`](#pd-webos-226) | `P2` | `lint` | `webos/src/server/middleware/rate-limiter.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-227`](#pd-webos-227) | `P2` | `lint` | `webos/src/server/redis-client.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-228`](#pd-webos-228) | `P2` | `lint` | `webos/src/server/vite-audit-plugin.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-229`](#pd-webos-229) | `P2` | `lint` | `webos/src/services/__tests__/CsrfService.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-230`](#pd-webos-230) | `P2` | `lint` | `webos/src/services/__tests__/LauncherService.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-231`](#pd-webos-231) | `P2` | `lint` | `webos/src/services/__tests__/NotificationService.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-232`](#pd-webos-232) | `P2` | `lint` | `webos/src/services/AudioService.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-233`](#pd-webos-233) | `P2` | `lint` | `webos/src/shell/__tests__/TopPanelPopovers.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-234`](#pd-webos-234) | `P2` | `lint` | `webos/src/shell/__tests__/Wallpaper.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-235`](#pd-webos-235) | `P2` | `lint` | `webos/src/shell/desktop/DesktopIconDragController.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-236`](#pd-webos-236) | `P2` | `lint` | `webos/src/shell/PopoverManager.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-237`](#pd-webos-237) | `P2` | `lint` | `webos/src/shell/TopPanel.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-238`](#pd-webos-238) | `P2` | `lint` | `webos/src/tests/security/auth-matrix.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-239`](#pd-webos-239) | `P2` | `lint` | `webos/src/tests/security/filesystem-policy.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-240`](#pd-webos-240) | `P2` | `lint` | `webos/src/vfs/__tests__/IDBAdapter.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-241`](#pd-webos-241) | `P2` | `lint` | `webos/src/vfs/__tests__/LocalStorageAdapter.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-242`](#pd-webos-242) | `P2` | `lint` | `webos/src/vfs/__tests__/MemoryAdapter.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-243`](#pd-webos-243) | `P2` | `lint` | `webos/src/vfs/__tests__/ServerAdapter.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-244`](#pd-webos-244) | `P2` | `lint` | `webos/src/vfs/IDBAdapter.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-245`](#pd-webos-245) | `P2` | `lint` | `webos/src/wm/__tests__/DragController.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-246`](#pd-webos-246) | `P2` | `lint` | `webos/src/wm/__tests__/ResizeController.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-247`](#pd-webos-247) | `P2` | `lint` | `webos/src/wm/__tests__/SnapZoneManager.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-248`](#pd-webos-248) | `P2` | `lint` | `webos/src/wm/__tests__/StateStore.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-249`](#pd-webos-249) | `P2` | `lint` | `webos/src/wm/__tests__/WindowManager.full.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-250`](#pd-webos-250) | `P2` | `lint` | `webos/src/wm/__tests__/WindowManager.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-251`](#pd-webos-251) | `P2` | `lint` | `webos/src/wm/ResizeController.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
- [`PD-webos-252`](#pd-webos-252) | `P2` | `lint` | `webos/src/wm/WindowManager.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.

### a11y

- [`PD-webos-077`](#pd-webos-077) | `P1` | `a11y` | `webos/src/apps/file-explorer/FileExplorer.svelte` | a11y_no_noninteractive_tabindex: noninteractive element cannot have nonnegative tabIndex value
- [`PD-webos-078`](#pd-webos-078) | `P1` | `a11y` | `webos/src/apps/file-explorer/FileExplorer.svelte` | a11y_no_noninteractive_element_interactions: Non-interactive element `<div>` should not be assigned mouse or keyboard event listeners
- [`PD-webos-079`](#pd-webos-079) | `P1` | `a11y` | `webos/src/apps/file-explorer/FileGrid.svelte` | a11y_role_supports_aria_props_implicit: The attribute 'aria-selected' is not supported by the role 'button'. This role is implicit on the element `<button>`
- [`PD-webos-080`](#pd-webos-080) | `P1` | `a11y` | `webos/src/apps/image-viewer/ImageViewer.svelte` | a11y_no_noninteractive_element_interactions: Non-interactive element `<div>` should not be assigned mouse or keyboard event listeners
- [`PD-webos-081`](#pd-webos-081) | `P1` | `a11y` | `webos/src/apps/mais-audit/components/ScheduleConfig.svelte` | a11y_label_has_associated_control: A form label must be associated with a control
- [`PD-webos-082`](#pd-webos-082) | `P1` | `a11y` | `webos/src/apps/maistack/components/CodeBlock.svelte` | a11y_no_noninteractive_tabindex: noninteractive element cannot have nonnegative tabIndex value
- [`PD-webos-083`](#pd-webos-083) | `P1` | `a11y` | `webos/src/apps/maistack/components/SessionBrowser.svelte` | a11y_interactive_supports_focus: Elements with the 'dialog' interactive role must have a tabindex value
- [`PD-webos-084`](#pd-webos-084) | `P1` | `a11y` | `webos/src/components/InputDialog.svelte` | a11y_interactive_supports_focus: Elements with the 'dialog' interactive role must have a tabindex value
- [`PD-webos-085`](#pd-webos-085) | `P1` | `a11y` | `webos/src/components/SearchOverlay.svelte` | a11y_interactive_supports_focus: Elements with the 'dialog' interactive role must have a tabindex value

### test

- [`PD-webos-086`](#pd-webos-086) | `P1` | `test` | `webos/src/api/__tests__/token-routes-snapshot-integration.test.ts` | Test roto en token-routes-snapshot-integration.test.ts
- [`PD-webos-087`](#pd-webos-087) | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/acceptance/audit-workflow.test.ts` | Test roto en audit-workflow.test.ts
- [`PD-webos-088`](#pd-webos-088) | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/acceptance/browser-safety.test.ts` | Test roto en browser-safety.test.ts
- [`PD-webos-089`](#pd-webos-089) | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/unit/LLMAdapter.test.ts` | Test roto en LLMAdapter.test.ts
- [`PD-webos-090`](#pd-webos-090) | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/unit/QualityAdapter.test.ts` | Test roto en QualityAdapter.test.ts
- [`PD-webos-091`](#pd-webos-091) | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/unit/QualityTools.test.ts` | Test roto en QualityTools.test.ts
- [`PD-webos-092`](#pd-webos-092) | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/unit/SecurityAdapter.test.ts` | Test roto en SecurityAdapter.test.ts
- [`PD-webos-093`](#pd-webos-093) | `P1` | `test` | `webos/src/apps/mais-audit/adapters/__tests__/CleanCodeAdapter.test.ts` | Test roto en CleanCodeAdapter.test.ts
- [`PD-webos-094`](#pd-webos-094) | `P1` | `test` | `webos/src/apps/mais-audit/adapters/__tests__/SchedulerAdapter.test.ts` | Test roto en SchedulerAdapter.test.ts
- [`PD-webos-095`](#pd-webos-095) | `P1` | `test` | `webos/src/apps/mais-audit/adapters/__tests__/StorageAdapter.test.ts` | Test roto en StorageAdapter.test.ts
- [`PD-webos-096`](#pd-webos-096) | `P1` | `test` | `webos/src/apps/mais-audit/adapters/__tests__/TokenAdapter.test.ts` | Test roto en TokenAdapter.test.ts
- [`PD-webos-097`](#pd-webos-097) | `P1` | `test` | `webos/src/apps/mais-dashboard/__tests__/dashboard-smoke.test.ts` | Test roto en dashboard-smoke.test.ts
- [`PD-webos-098`](#pd-webos-098) | `P1` | `test` | `webos/src/apps/mais-dashboard/api/__tests__/githubApi.test.ts` | Test roto en githubApi.test.ts
- [`PD-webos-099`](#pd-webos-099) | `P1` | `test` | `webos/src/apps/maistack/domain/run/__tests__/RunLauncher.test.ts` | Test roto en RunLauncher.test.ts
- [`PD-webos-100`](#pd-webos-100) | `P1` | `test` | `webos/src/apps/maistack/domain/sessions/__tests__/MetaWriteQueue.test.ts` | Test roto en MetaWriteQueue.test.ts
- [`PD-webos-101`](#pd-webos-101) | `P1` | `test` | `webos/src/apps/maistack/domain/sessions/SessionManager.edge.test.ts` | Test roto en SessionManager.edge.test.ts
- [`PD-webos-102`](#pd-webos-102) | `P1` | `test` | `webos/src/apps/maistack/providers/__tests__/useGitState.test.ts` | Test roto en useGitState.test.ts
- [`PD-webos-103`](#pd-webos-103) | `P1` | `test` | `webos/src/apps/maistack/providers/__tests__/useGitState2.test.ts` | Test roto en useGitState2.test.ts
- [`PD-webos-104`](#pd-webos-104) | `P1` | `test` | `webos/src/middleware/__tests__/auth-middleware.test.ts` | Test roto en auth-middleware.test.ts
- [`PD-webos-105`](#pd-webos-105) | `P1` | `test` | `webos/src/server/__tests__/graceful-shutdown.test.ts` | Test roto en graceful-shutdown.test.ts
- [`PD-webos-106`](#pd-webos-106) | `P1` | `test` | `webos/src/server/__tests__/rate-limiter.test.ts` | Test roto en rate-limiter.test.ts
- [`PD-webos-107`](#pd-webos-107) | `P1` | `test` | `webos/src/server/__tests__/timeout-middleware.test.ts` | Test roto en timeout-middleware.test.ts
- [`PD-webos-108`](#pd-webos-108) | `P1` | `test` | `webos/src/server/__tests__/vite-fs-plugin.test.ts` | Test roto en vite-fs-plugin.test.ts
- [`PD-webos-109`](#pd-webos-109) | `P1` | `test` | `webos/src/server/__tests__/vite-github-plugin.test.ts` | Test roto en vite-github-plugin.test.ts
- [`PD-webos-110`](#pd-webos-110) | `P1` | `test` | `webos/src/server/middleware/__tests__/jwt-auth.test.ts` | Test roto en jwt-auth.test.ts
- [`PD-webos-111`](#pd-webos-111) | `P1` | `test` | `webos/src/services/__tests__/CsrfService.test.ts` | Test roto en CsrfService.test.ts
- [`PD-webos-112`](#pd-webos-112) | `P1` | `test` | `webos/src/services/__tests__/MaisPathService.test.ts` | Test roto en MaisPathService.test.ts
- [`PD-webos-113`](#pd-webos-113) | `P1` | `test` | `webos/src/services/__tests__/MetricsService.test.ts` | Test roto en MetricsService.test.ts
- [`PD-webos-114`](#pd-webos-114) | `P1` | `test` | `webos/src/services/__tests__/SettingsService.test.ts` | Test roto en SettingsService.test.ts
- [`PD-webos-115`](#pd-webos-115) | `P1` | `test` | `webos/src/shell/desktop/__tests__/DesktopConfigService.test.ts` | Test roto en DesktopConfigService.test.ts
- [`PD-webos-116`](#pd-webos-116) | `P1` | `test` | `webos/src/tests/security/auth-matrix.test.ts` | Test roto en auth-matrix.test.ts
- [`PD-webos-117`](#pd-webos-117) | `P1` | `test` | `webos/src/vfs/__tests__/VirtualFileSystem.test.ts` | Test roto en VirtualFileSystem.test.ts

### e2e

- [`PD-webos-001`](#pd-webos-001) | `P0` | `e2e` | `webos/e2e/agent-studio-panel.spec.ts` | E2E roto en agent-studio-panel.spec.ts
- [`PD-webos-002`](#pd-webos-002) | `P0` | `e2e` | `webos/e2e/apps-exploration.spec.ts` | E2E roto en apps-exploration.spec.ts
- [`PD-webos-003`](#pd-webos-003) | `P0` | `e2e` | `webos/e2e/apps.spec.ts` | E2E roto en apps.spec.ts
- [`PD-webos-004`](#pd-webos-004) | `P0` | `e2e` | `webos/e2e/audit-full.spec.ts` | E2E roto en audit-full.spec.ts
- [`PD-webos-005`](#pd-webos-005) | `P0` | `e2e` | `webos/e2e/color-contrast.spec.ts` | E2E roto en color-contrast.spec.ts
- [`PD-webos-006`](#pd-webos-006) | `P0` | `e2e` | `webos/e2e/dashboard-full.spec.ts` | E2E roto en dashboard-full.spec.ts
- [`PD-webos-007`](#pd-webos-007) | `P0` | `e2e` | `webos/e2e/desktop-features.spec.ts` | E2E roto en desktop-features.spec.ts
- [`PD-webos-008`](#pd-webos-008) | `P0` | `e2e` | `webos/e2e/fork-tabs.spec.ts` | E2E roto en fork-tabs.spec.ts
- [`PD-webos-009`](#pd-webos-009) | `P0` | `e2e` | `webos/e2e/github-api.spec.ts` | E2E roto en github-api.spec.ts
- [`PD-webos-298`](#pd-webos-298) | `P0` | `e2e` | `webos/e2e/github-audit.spec.ts` | E2E roto en github-audit.spec.ts
- [`PD-agent-lab-002`](#pd-agent-lab-002) | `P0` | `e2e` | `agent-lab/e2e/01-app-boot.spec.ts` | E2E roto en 01-app-boot.spec.ts
- [`PD-agent-lab-003`](#pd-agent-lab-003) | `P0` | `e2e` | `agent-lab/e2e/02-api-contracts.spec.ts` | E2E roto en 02-api-contracts.spec.ts
- [`PD-agent-lab-004`](#pd-agent-lab-004) | `P0` | `e2e` | `agent-lab/e2e/03-control-panel.spec.ts` | E2E roto en 03-control-panel.spec.ts
- [`PD-agent-lab-005`](#pd-agent-lab-005) | `P0` | `e2e` | `agent-lab/e2e/04-score-matrix.spec.ts` | E2E roto en 04-score-matrix.spec.ts
- [`PD-agent-lab-006`](#pd-agent-lab-006) | `P0` | `e2e` | `agent-lab/e2e/05-agent-selection.spec.ts` | E2E roto en 05-agent-selection.spec.ts
- [`PD-agent-lab-007`](#pd-agent-lab-007) | `P0` | `e2e` | `agent-lab/e2e/06-iter-status.spec.ts` | E2E roto en 06-iter-status.spec.ts
- [`PD-agent-lab-008`](#pd-agent-lab-008) | `P0` | `e2e` | `agent-lab/e2e/07-regression-alert.spec.ts` | E2E roto en 07-regression-alert.spec.ts
- [`PD-agent-lab-009`](#pd-agent-lab-009) | `P0` | `e2e` | `agent-lab/e2e/08-rsi-history.spec.ts` | E2E roto en 08-rsi-history.spec.ts
- [`PD-agent-lab-010`](#pd-agent-lab-010) | `P0` | `e2e` | `agent-lab/e2e/09-terminal-pane.spec.ts` | E2E roto en 09-terminal-pane.spec.ts
- [`PD-agent-lab-011`](#pd-agent-lab-011) | `P0` | `e2e` | `agent-lab/e2e/10-sse-integration.spec.ts` | E2E roto en 10-sse-integration.spec.ts
- [`PD-agent-lab-012`](#pd-agent-lab-012) | `P0` | `e2e` | `agent-lab/e2e/11-running-state.spec.ts` | E2E roto en 11-running-state.spec.ts
- [`PD-agent-lab-013`](#pd-agent-lab-013) | `P0` | `e2e` | `agent-lab/e2e/12-accessibility.spec.ts` | E2E roto en 12-accessibility.spec.ts

### contract

- Sin hallazgos en este tipo.

### perf

- Sin hallazgos en este tipo.

### runtime

- [`PD-webos-253`](#pd-webos-253) | `P2` | `runtime` | `webos/src/server/capabilities/system-info/service.ts` | Comando síncrono en runtime productivo
- [`PD-webos-254`](#pd-webos-254) | `P3` | `runtime` | `webos/src/apps/file-explorer/ContextMenuActions.ts` | Promise rejection tragada sin observabilidad
- [`PD-webos-255`](#pd-webos-255) | `P3` | `runtime` | `webos/src/apps/image-viewer/ImageViewer.svelte` | Promise rejection tragada sin observabilidad
- [`PD-webos-256`](#pd-webos-256) | `P3` | `runtime` | `webos/src/apps/mais-dashboard/standalone/index.html` | Promise rejection tragada sin observabilidad
- [`PD-webos-257`](#pd-webos-257) | `P3` | `runtime` | `webos/src/apps/maistack/services/file-operations.ts` | Promise rejection tragada sin observabilidad
- [`PD-webos-258`](#pd-webos-258) | `P3` | `runtime` | `webos/src/apps/preferences/Preferences.svelte` | Promise rejection tragada sin observabilidad
- [`PD-webos-259`](#pd-webos-259) | `P3` | `runtime` | `webos/src/services/AudioService.ts` | Promise rejection tragada sin observabilidad

### docs-drift

- Sin hallazgos en este tipo.

## Quick Wins

- [`PD-webos-262`](#pd-webos-262) | `webos/src/apps/mais-dashboard/studio-panel-model.ts` | Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
- [`PD-webos-263`](#pd-webos-263) | `webos/src/apps/mais-dashboard/studio-panel-model.ts` | Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
- [`PD-webos-264`](#pd-webos-264) | `webos/src/server/__tests__/graceful-shutdown.test.ts` | Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
- [`PD-webos-265`](#pd-webos-265) | `webos/src/server/__tests__/vite-fs-plugin.test.ts` | Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
- [`PD-webos-266`](#pd-webos-266) | `webos/src/server/capabilities/agent-studio/__tests__/service.test.ts` | Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
- [`PD-webos-267`](#pd-webos-267) | `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts` | Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
- [`PD-webos-268`](#pd-webos-268) | `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts` | Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
- [`PD-webos-269`](#pd-webos-269) | `webos/src/server/capabilities/filesystem-read/__tests__/schema.test.ts` | Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
- [`PD-webos-270`](#pd-webos-270) | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | Corregir la ruta/import o instalar la dependencia faltante.
- [`PD-webos-271`](#pd-webos-271) | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
- [`PD-webos-272`](#pd-webos-272) | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
- [`PD-webos-273`](#pd-webos-273) | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
- [`PD-webos-274`](#pd-webos-274) | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
- [`PD-webos-275`](#pd-webos-275) | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
- [`PD-webos-276`](#pd-webos-276) | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
- [`PD-webos-277`](#pd-webos-277) | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
- [`PD-webos-278`](#pd-webos-278) | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
- [`PD-webos-279`](#pd-webos-279) | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
- [`PD-webos-280`](#pd-webos-280) | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
- [`PD-webos-281`](#pd-webos-281) | `webos/src/server/capabilities/filesystem-read/router.ts` | Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.

## Bloqueadores De Sign-Off

- [`PD-webos-001`](#pd-webos-001) | `P0` | `webos/e2e/agent-studio-panel.spec.ts` | E2E roto en agent-studio-panel.spec.ts
- [`PD-webos-002`](#pd-webos-002) | `P0` | `webos/e2e/apps-exploration.spec.ts` | E2E roto en apps-exploration.spec.ts
- [`PD-webos-003`](#pd-webos-003) | `P0` | `webos/e2e/apps.spec.ts` | E2E roto en apps.spec.ts
- [`PD-webos-004`](#pd-webos-004) | `P0` | `webos/e2e/audit-full.spec.ts` | E2E roto en audit-full.spec.ts
- [`PD-webos-005`](#pd-webos-005) | `P0` | `webos/e2e/color-contrast.spec.ts` | E2E roto en color-contrast.spec.ts
- [`PD-webos-006`](#pd-webos-006) | `P0` | `webos/e2e/dashboard-full.spec.ts` | E2E roto en dashboard-full.spec.ts
- [`PD-webos-007`](#pd-webos-007) | `P0` | `webos/e2e/desktop-features.spec.ts` | E2E roto en desktop-features.spec.ts
- [`PD-webos-008`](#pd-webos-008) | `P0` | `webos/e2e/fork-tabs.spec.ts` | E2E roto en fork-tabs.spec.ts
- [`PD-webos-009`](#pd-webos-009) | `P0` | `webos/e2e/github-api.spec.ts` | E2E roto en github-api.spec.ts
- [`PD-webos-298`](#pd-webos-298) | `P0` | `webos/e2e/github-audit.spec.ts` | E2E roto en github-audit.spec.ts
- [`PD-agent-lab-001`](#pd-agent-lab-001) | `P0` | `agent-lab/package-lock.json` | undici: high vulnerability
- [`PD-agent-lab-002`](#pd-agent-lab-002) | `P0` | `agent-lab/e2e/01-app-boot.spec.ts` | E2E roto en 01-app-boot.spec.ts
- [`PD-agent-lab-003`](#pd-agent-lab-003) | `P0` | `agent-lab/e2e/02-api-contracts.spec.ts` | E2E roto en 02-api-contracts.spec.ts
- [`PD-agent-lab-004`](#pd-agent-lab-004) | `P0` | `agent-lab/e2e/03-control-panel.spec.ts` | E2E roto en 03-control-panel.spec.ts
- [`PD-agent-lab-005`](#pd-agent-lab-005) | `P0` | `agent-lab/e2e/04-score-matrix.spec.ts` | E2E roto en 04-score-matrix.spec.ts
- [`PD-agent-lab-006`](#pd-agent-lab-006) | `P0` | `agent-lab/e2e/05-agent-selection.spec.ts` | E2E roto en 05-agent-selection.spec.ts
- [`PD-agent-lab-007`](#pd-agent-lab-007) | `P0` | `agent-lab/e2e/06-iter-status.spec.ts` | E2E roto en 06-iter-status.spec.ts
- [`PD-agent-lab-008`](#pd-agent-lab-008) | `P0` | `agent-lab/e2e/07-regression-alert.spec.ts` | E2E roto en 07-regression-alert.spec.ts
- [`PD-agent-lab-009`](#pd-agent-lab-009) | `P0` | `agent-lab/e2e/08-rsi-history.spec.ts` | E2E roto en 08-rsi-history.spec.ts
- [`PD-agent-lab-010`](#pd-agent-lab-010) | `P0` | `agent-lab/e2e/09-terminal-pane.spec.ts` | E2E roto en 09-terminal-pane.spec.ts
- [`PD-agent-lab-011`](#pd-agent-lab-011) | `P0` | `agent-lab/e2e/10-sse-integration.spec.ts` | E2E roto en 10-sse-integration.spec.ts
- [`PD-agent-lab-012`](#pd-agent-lab-012) | `P0` | `agent-lab/e2e/11-running-state.spec.ts` | E2E roto en 11-running-state.spec.ts
- [`PD-agent-lab-013`](#pd-agent-lab-013) | `P0` | `agent-lab/e2e/12-accessibility.spec.ts` | E2E roto en 12-accessibility.spec.ts
- [`PD-agent-lab-014`](#pd-agent-lab-014) | `P1` | `agent-lab/package-lock.json` | devalue: moderate vulnerability
- [`PD-agent-lab-015`](#pd-agent-lab-015) | `P1` | `agent-lab/server/capabilities/eval-api/service.js` | Interpolación shell por string en runtime
- [`PD-agent-lab-016`](#pd-agent-lab-016) | `P1` | `agent-lab/server/capabilities/rsi-api/service.js` | Interpolación shell por string en runtime

## Waivers Justificados

- No hay waivers activos.

## Historial De Regeneracion

| Run | Generado | Hallazgos | P0 | P1 | P2 | P3 |
|---|---|---:|---:|---:|---:|---:|
| `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-40-48-122Z` | 2026-03-24T08:59:19.820Z | 314 | 23 | 147 | 138 | 6 |
| `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T08-20-29-145Z` | 2026-03-24T08:39:18.739Z | 313 | 22 | 147 | 138 | 6 |
| `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T07-52-11-019Z` | 2026-03-24T08:10:55.245Z | 316 | 24 | 149 | 137 | 6 |
| `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T01-53-57-196Z` | 2026-03-24T02:17:22.488Z | 310 | 18 | 149 | 137 | 6 |
| `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T01-52-36-184Z` | 2026-03-24T02:14:59.538Z | 310 | 18 | 149 | 137 | 6 |
| `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-24T01-20-33-149Z` | 2026-03-24T01:51:51.100Z | 313 | 20 | 150 | 137 | 6 |
| `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-23T23-40-53-037Z` | 2026-03-24T00:03:36.934Z | 283 | 25 | 115 | 136 | 7 |
| `docs/audits/enterprise-repo/evidence/product-census-runs/2026-03-23T23-19-51-591Z` | unknown | 0 | 0 | 0 | 0 | 0 |
