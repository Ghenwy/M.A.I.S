# Plan Definitivo de Remediacion en 10 Sprints

Generado automaticamente: 2026-03-24T08:59:20.504Z

Source of Truth: [product-degradation-census.md](/home/eco-user/projects/M.A.I.S/docs/audits/enterprise-repo/product-degradation-census.md)

Snapshot usado: `314` findings abiertos desde la corrida `2026-03-24T08:40:48.124Z`.

Resumen del SOT: P0 23 | P1 147 | P2 138 | P3 6

## Reglas de gobierno

- Todo cierre se valida regenerando `npm run census:product`; no se marca nada como resuelto por criterio manual.
- Ninguna sprint puede dar entrada a feature work nuevo si no cierra findings del SOT.
- El orden de las sprints se rige por severidad, dependencia y honestidad de gates.
- Los fixes rápidos desbloquean gates; los fixes correctos dejan el sistema listo para no-regresión.

## Distribucion global por sprint

| Sprint | Objetivo | Findings | P0 | P1 | P2 | P3 |
|---|---|---:|---:|---:|---:|---:|
| 1 | Verdad operativa y gates honestos | 0 | 0 | 0 | 0 | 0 |
| 2 | Agent Lab a verde total | 16 | 13 | 3 | 0 | 0 |
| 3 | WebOS gate recovery I | 68 | 0 | 68 | 0 | 0 |
| 4 | WebOS E2E tranche A | 5 | 5 | 0 | 0 | 0 |
| 5 | WebOS E2E tranche B y cierre del suite | 5 | 5 | 0 | 0 | 0 |
| 6 | WebOS lint tranche A: plataforma y seguridad | 44 | 0 | 24 | 20 | 0 |
| 7 | WebOS lint tranche B: dominios y UI | 92 | 0 | 43 | 49 | 0 |
| 8 | A11Y a cero | 9 | 0 | 9 | 0 | 0 |
| 9 | Svelte warnings, runtime y drift documental | 75 | 0 | 0 | 69 | 6 |
| 10 | Convergencia enterprise y sign-off | 0 | 0 | 0 | 0 | 0 |

## Sprint 1 - Verdad operativa y gates honestos

Objetivo: Cerrar gaps de CI, verdad operativa, `.claude` y cobertura del propio censo antes del resto del programa.

Carga actual del SOT: 0 findings (P0 0 | P1 0 | P2 0 | P3 0)

Criterios de salida:
- Root + `.claude` sin hallazgos abiertos o con delta explícito replanificado desde el SOT.
- CI ejecuta gates honestos para `webos lint`, `agent-lab playwright`, secret history scan y SBOM.
- El censo no colapsa gates rojos heterogéneos en findings genéricos.

### Lane A

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane B

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane C

Findings asignados: 0

- Sin findings asignados desde el SOT actual.


## Sprint 2 - Agent Lab a verde total

Objetivo: Cerrar el dominio `agent-lab` completo: audit, build, Playwright y compatibilidad post-migración `/api/v2`.

Carga actual del SOT: 16 findings (P0 13 | P1 3 | P2 0 | P3 0)

Criterios de salida:
- `agent_lab_check`, `agent_lab_test`, `agent_lab_playwright`, `agent_lab_npm_audit` y `agent_lab_build` en verde.
- Dominio `agent-lab` sin findings abiertos en el siguiente censo.

### Lane A

Findings asignados: 4

- `PD-agent-lab-001` | `P0` | `security` | `agent-lab/package-lock.json` | undici: high vulnerability
  Evidencia: undici -> high; fixAvailable=true; via=Undici: Malicious WebSocket 64-bit length overflows parser and crashes the client, Undici has an HTTP Request/Response Smuggling issue, Undici has Unbounded Memory Consumption in WebSocket permessage-deflate Decompression
  Fix rapido: Actualizar undici o la cadena transitiva hasta una versión parchada y regenerar lockfile.
  Cierre: `cd agent-lab && npm audit --audit-level=high --json`
- `PD-agent-lab-014` | `P1` | `security` | `agent-lab/package-lock.json` | devalue: moderate vulnerability
  Evidencia: devalue -> moderate; fixAvailable=true; via=devalue has prototype pollution in devalue.parse and devalue.unflatten, Sveltejs devalue's `devalue.parse` and `devalue.unflatten` emit objects with `__proto__` own properties
  Fix rapido: Actualizar devalue o la cadena transitiva hasta una versión parchada y regenerar lockfile.
  Cierre: `cd agent-lab && npm audit --audit-level=high --json`
- `PD-agent-lab-015` | `P1` | `security` | `agent-lab/server/capabilities/eval-api/service.js` | Interpolación shell por string en runtime
  Evidencia: execSync con template literal en 27: staticData = execSync(`node ${scriptPath} --output json`, {
  Fix rapido: Reemplazar `execSync` por `spawnSync`/`spawn` con `args[]` explícitos.
  Cierre: `Static scan sin `execSync` interpolado en runtime productivo`
- `PD-agent-lab-016` | `P1` | `security` | `agent-lab/server/capabilities/rsi-api/service.js` | Interpolación shell por string en runtime
  Evidencia: execSync con template literal en 59: staticDiag = execSync(`node ${scriptPath} --diagnose-only --all-eligible`, {
  Fix rapido: Reemplazar `execSync` por `spawnSync`/`spawn` con `args[]` explícitos.
  Cierre: `Static scan sin `execSync` interpolado en runtime productivo`

### Lane B

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane C

Findings asignados: 12

- `PD-agent-lab-002` | `P0` | `e2e` | `agent-lab/e2e/01-app-boot.spec.ts` | E2E roto en 01-app-boot.spec.ts
  Evidencia: agent-lab/e2e/01-app-boot.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`
- `PD-agent-lab-003` | `P0` | `e2e` | `agent-lab/e2e/02-api-contracts.spec.ts` | E2E roto en 02-api-contracts.spec.ts
  Evidencia: agent-lab/e2e/02-api-contracts.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`
- `PD-agent-lab-004` | `P0` | `e2e` | `agent-lab/e2e/03-control-panel.spec.ts` | E2E roto en 03-control-panel.spec.ts
  Evidencia: agent-lab/e2e/03-control-panel.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`
- `PD-agent-lab-005` | `P0` | `e2e` | `agent-lab/e2e/04-score-matrix.spec.ts` | E2E roto en 04-score-matrix.spec.ts
  Evidencia: agent-lab/e2e/04-score-matrix.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`
- `PD-agent-lab-006` | `P0` | `e2e` | `agent-lab/e2e/05-agent-selection.spec.ts` | E2E roto en 05-agent-selection.spec.ts
  Evidencia: agent-lab/e2e/05-agent-selection.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`
- `PD-agent-lab-007` | `P0` | `e2e` | `agent-lab/e2e/06-iter-status.spec.ts` | E2E roto en 06-iter-status.spec.ts
  Evidencia: agent-lab/e2e/06-iter-status.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`
- `PD-agent-lab-008` | `P0` | `e2e` | `agent-lab/e2e/07-regression-alert.spec.ts` | E2E roto en 07-regression-alert.spec.ts
  Evidencia: agent-lab/e2e/07-regression-alert.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`
- `PD-agent-lab-009` | `P0` | `e2e` | `agent-lab/e2e/08-rsi-history.spec.ts` | E2E roto en 08-rsi-history.spec.ts
  Evidencia: agent-lab/e2e/08-rsi-history.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`
- `PD-agent-lab-010` | `P0` | `e2e` | `agent-lab/e2e/09-terminal-pane.spec.ts` | E2E roto en 09-terminal-pane.spec.ts
  Evidencia: agent-lab/e2e/09-terminal-pane.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`
- `PD-agent-lab-011` | `P0` | `e2e` | `agent-lab/e2e/10-sse-integration.spec.ts` | E2E roto en 10-sse-integration.spec.ts
  Evidencia: agent-lab/e2e/10-sse-integration.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`
- `PD-agent-lab-012` | `P0` | `e2e` | `agent-lab/e2e/11-running-state.spec.ts` | E2E roto en 11-running-state.spec.ts
  Evidencia: agent-lab/e2e/11-running-state.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`
- `PD-agent-lab-013` | `P0` | `e2e` | `agent-lab/e2e/12-accessibility.spec.ts` | E2E roto en 12-accessibility.spec.ts
  Evidencia: agent-lab/e2e/12-accessibility.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd agent-lab && npx playwright test --reporter=line`


## Sprint 3 - WebOS gate recovery I

Objetivo: Recuperar compilación TypeScript y tests unitarios/integrados de `webos` como base del resto del burn-down.

Carga actual del SOT: 68 findings (P0 0 | P1 68 | P2 0 | P3 0)

Criterios de salida:
- `webos_tsc`, `webos_tsc_node` y `webos_test_run` en verde.
- No quedan findings `typecheck`, `test` ni `build` abiertos de `webos`.

### Lane A

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane B

Findings asignados: 68

- `PD-webos-262` | `P1` | `typecheck` | `webos/src/apps/mais-dashboard/studio-panel-model.ts` | TS6305: Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/agent-studio/types.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/agent-studio/types.ts'.
  Evidencia: TS6305 en 4:8, 6:48 -> Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/agent-studio/types.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/…
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc --noEmit --pretty false`
- `PD-webos-263` | `P1` | `typecheck` | `webos/src/apps/mais-dashboard/studio-panel-model.ts` | TS7006: Parameter 'row' implicitly has an 'any' type.
  Evidencia: TS7006 en 145:42 -> Parameter 'row' implicitly has an 'any' type.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc --noEmit --pretty false`
- `PD-webos-264` | `P1` | `typecheck` | `webos/src/server/__tests__/graceful-shutdown.test.ts` | TS2322: Type '() => { port: number; }' is not assignable to type '() => string | AddressInfo | null'.
  Evidencia: TS2322 en 15:3 -> Type '() => { port: number; }' is not assignable to type '() => string | AddressInfo | null'.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-265` | `P1` | `typecheck` | `webos/src/server/__tests__/vite-fs-plugin.test.ts` | TS2304: Cannot find name 'beforeAll'.
  Evidencia: TS2304 en 91:3 -> Cannot find name 'beforeAll'.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-266` | `P1` | `typecheck` | `webos/src/server/capabilities/agent-studio/__tests__/service.test.ts` | TS2322: Type '(parserPath: string) => { buildDashboardData: (workspacePath: string) => unknown; }' is not assignable to type '(parserPath: string) => DashboardParserModule'.
  Evidencia: TS2322 en 134:7, 175:7, 196:7 -> Type '(parserPath: string) => { buildDashboardData: (workspacePath: string) => unknown; }' is not assignable to type '(parserPath: string) => DashboardParserModule'.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-267` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts` | TS2304: Cannot find name 'vi'.
  Evidencia: TS2304 en 18:1, 25:5 -> Cannot find name 'vi'.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-268` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts` | TS2304: Cannot find name 'beforeEach'.
  Evidencia: TS2304 en 24:3 -> Cannot find name 'beforeEach'.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-269` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/schema.test.ts` | TS2304: Cannot find name 'vi'.
  Evidencia: TS2304 en 19:18, 33:18, 47:18, 61:18 -> Cannot find name 'vi'.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-270` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2307: Cannot find module '../_shared/errors' or its corresponding type declarations.
  Evidencia: TS2307 en 7:33 -> Cannot find module '../_shared/errors' or its corresponding type declarations.
  Fix rapido: Corregir la ruta/import o instalar la dependencia faltante.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-271` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'value' does not exist on type 'Result<unknown[]>'.
  Evidencia: TS2339 en 108:35, 109:21, 112:21, 113:21, 114:21, 133:21 (+6 más) -> Property 'value' does not exist on type 'Result<unknown[]>'.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-272` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'code' does not exist on type 'Error'.
  Evidencia: TS2339 en 167:13, 182:13, 234:13, 326:13, 341:13, 354:13 (+2 más) -> Property 'code' does not exist on type 'Error'.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-273` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'error' does not exist on type 'Result<unknown[]>'.
  Evidencia: TS2339 en 82:21, 83:21, 84:21, 85:21, 86:21 -> Property 'error' does not exist on type 'Result<unknown[]>'.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-274` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'value' does not exist on type 'Result<string>'.
  Evidencia: TS2339 en 161:21 -> Property 'value' does not exist on type 'Result<string>'.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-275` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'error' does not exist on type 'Result<string>'.
  Evidencia: TS2339 en 173:21, 174:21, 175:21, 176:21, 177:21, 188:21 (+9 más) -> Property 'error' does not exist on type 'Result<string>'.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-276` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'value' does not exist on type 'Result<unknown>'.
  Evidencia: TS2339 en 207:21, 229:21, 391:21 -> Property 'value' does not exist on type 'Result<unknown>'.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-277` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'error' does not exist on type 'Result<unknown>'.
  Evidencia: TS2339 en 240:21, 241:21, 242:21, 360:21, 361:21, 362:21 -> Property 'error' does not exist on type 'Result<unknown>'.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-278` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'value' does not exist on type 'Result<boolean>'.
  Evidencia: TS2339 en 253:21, 263:21 -> Property 'value' does not exist on type 'Result<boolean>'.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-279` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'value' does not exist on type 'Result<{ stat: Stats; contentType: string; stream: ReadStream; }>'.
  Evidencia: TS2339 en 280:21, 300:21, 306:21 -> Property 'value' does not exist on type 'Result<{ stat: Stats; contentType: string; stream: ReadStream; }>'.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-280` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | TS2339: Property 'error' does not exist on type 'Result<{ stat: Stats; contentType: string; stream: ReadStream; }>'.
  Evidencia: TS2339 en 319:21, 320:21, 321:21, 332:21, 333:21, 334:21 -> Property 'error' does not exist on type 'Result<{ stat: Stats; contentType: string; stream: ReadStream; }>'.
  Fix rapido: Actualizar la interfaz/tipo o proteger el acceso con un narrowing correcto.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-281` | `P1` | `typecheck` | `webos/src/server/capabilities/filesystem-read/router.ts` | TS2345: Argument of type 'CapabilityError | undefined' is not assignable to parameter of type 'CapabilityError'.
  Evidencia: TS2345 en 12:41, 29:41, 46:41, 69:41 -> Argument of type 'CapabilityError | undefined' is not assignable to parameter of type 'CapabilityError'.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-282` | `P1` | `typecheck` | `webos/src/server/capabilities/shell-stream/__tests__/service.test.ts` | TS2352: Conversion of type 'ServerResponse<IncomingMessage>' to type 'Record<string, unknown>' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
  Evidencia: TS2352 en 142:8 -> Conversion of type 'ServerResponse<IncomingMessage>' to type 'Record<string, unknown>' may be a mistake because neither type sufficiently overlaps with the other. If this was inte…
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-283` | `P1` | `typecheck` | `webos/src/server/capabilities/system-info/__tests__/service.test.ts` | TS18046: 'metrics.loadAvg' is of type 'unknown'.
  Evidencia: TS18046 en 55:16, 56:16, 57:16 -> 'metrics.loadAvg' is of type 'unknown'.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-284` | `P1` | `typecheck` | `webos/src/server/middleware/__tests__/correlation.test.ts` | TS2352: Conversion of type 'IncomingMessage' to type 'Record<string, unknown>' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
  Evidencia: TS2352 en 58:13, 77:6 -> Conversion of type 'IncomingMessage' to type 'Record<string, unknown>' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert…
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-285` | `P1` | `typecheck` | `webos/src/server/middleware/__tests__/jwt-auth.test.ts` | TS2345: Argument of type 'MockRequest' is not assignable to parameter of type 'AuthenticatedRequest'.
  Evidencia: TS2345 en 137:16, 154:16, 168:16, 184:16, 198:16, 211:16 (+8 más) -> Argument of type 'MockRequest' is not assignable to parameter of type 'AuthenticatedRequest'.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-286` | `P1` | `typecheck` | `webos/src/server/middleware/jwt-auth.ts` | TS2362: The left-hand side of an arithmetic operation must be of type 'any', 'number', 'bigint' or an enum type.
  Evidencia: TS2362 en 441:37 -> The left-hand side of an arithmetic operation must be of type 'any', 'number', 'bigint' or an enum type.
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-287` | `P1` | `typecheck` | `webos/src/server/middleware/jwt-auth.ts` | TS2739: Type 'Record<string, unknown>' is missing the following properties from type 'JwtPayload': sub, iat, exp
  Evidencia: TS2739 en 501:7 -> Type 'Record<string, unknown>' is missing the following properties from type 'JwtPayload': sub, iat, exp
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-288` | `P1` | `typecheck` | `webos/src/server/middleware/oauth-resource-guard.ts` | TS2322: Type 'string | string[]' is not assignable to type 'string | undefined'.
  Evidencia: TS2322 en 76:5 -> Type 'string | string[]' is not assignable to type 'string | undefined'.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-289` | `P1` | `typecheck` | `webos/src/server/middleware/oauth-resource-guard.ts` | TS2345: Argument of type 'string | string[]' is not assignable to parameter of type 'string'.
  Evidencia: TS2345 en 100:25, 108:24, 126:22, 86:24 -> Argument of type 'string | string[]' is not assignable to parameter of type 'string'.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-290` | `P1` | `typecheck` | `webos/src/server/redis-client.ts` | TS2352: Conversion of type 'Record<string, unknown>' to type 'RawRedisClient' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
  Evidencia: TS2352 en 106:21 -> Conversion of type 'Record<string, unknown>' to type 'RawRedisClient' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert …
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-291` | `P1` | `typecheck` | `webos/src/server/redis-client.ts` | TS2345: Argument of type '(err: Error) => void' is not assignable to parameter of type '(arg?: unknown) => void'.
  Evidencia: TS2345 en 109:31 -> Argument of type '(err: Error) => void' is not assignable to parameter of type '(arg?: unknown) => void'.
  Fix rapido: Alinear el tipo esperado con el valor real o normalizar el contrato antes de asignarlo.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-292` | `P1` | `typecheck` | `webos/src/server/vite-health-plugin.ts` | TS7053: Element implicitly has an 'any' type because expression of type 'string' can't be used to index type '{ redis?: HealthCheck | undefined; filesystem?: HealthCheck | undefined; oauth?: HealthCheck | undefined; memory?: HealthCheck | undefined; }'.
  Evidencia: TS7053 en 104:7 -> Element implicitly has an 'any' type because expression of type 'string' can't be used to index type '{ redis?: HealthCheck | undefined; filesystem?: HealthCheck | undefined; oaut…
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc -p tsconfig.node.json --noEmit --pretty false`
- `PD-webos-293` | `P1` | `typecheck` | `webos/src/shell/desktop/DesktopContextMenu.ts` | TS2614: Module '"*.svelte"' has no exported member 'ContextMenuItem'. Did you mean to use 'import ContextMenuItem from "*.svelte"' instead?
  Evidencia: TS2614 en 6:15 -> Module '"*.svelte"' has no exported member 'ContextMenuItem'. Did you mean to use 'import ContextMenuItem from "*.svelte"' instead?
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc --noEmit --pretty false`
- `PD-webos-294` | `P1` | `typecheck` | `webos/src/shell/desktop/DesktopContextMenuHandler.ts` | TS2614: Module '"*.svelte"' has no exported member 'ContextMenuItem'. Did you mean to use 'import ContextMenuItem from "*.svelte"' instead?
  Evidencia: TS2614 en 10:15 -> Module '"*.svelte"' has no exported member 'ContextMenuItem'. Did you mean to use 'import ContextMenuItem from "*.svelte"' instead?
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc --noEmit --pretty false`
- `PD-webos-295` | `P1` | `typecheck` | `webos/src/tests/security/auth-matrix.test.ts` | TS6305: Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/middleware/jwt-auth.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/server/middleware/jwt-auth.ts'.
  Evidencia: TS6305 en 149:52, 153:54, 209:52, 213:54, 281:52, 285:54 (+3 más) -> Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/middleware/jwt-auth.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/server/middl…
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc --noEmit --pretty false`
- `PD-webos-296` | `P1` | `typecheck` | `webos/src/tests/security/filesystem-delete.test.ts` | TS6305: Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-write/service.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-write/service.ts'.
  Evidencia: TS6305 en 22:5 -> Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-write/service.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webo…
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc --noEmit --pretty false`
- `PD-webos-297` | `P1` | `typecheck` | `webos/src/tests/security/filesystem-policy.test.ts` | TS6305: Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-read/policy.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-read/policy.ts'.
  Evidencia: TS6305 en 19:50 -> Output file '/home/eco-user/projects/M.A.I.S/webos/src/server/capabilities/filesystem-read/policy.d.ts' has not been built from source file '/home/eco-user/projects/M.A.I.S/webos/…
  Fix rapido: Corregir el error de tipado en el punto señalado y volver a ejecutar el compilador.
  Cierre: `cd webos && npx tsc --noEmit --pretty false`
- `PD-webos-086` | `P1` | `test` | `webos/src/api/__tests__/token-routes-snapshot-integration.test.ts` | Test roto en token-routes-snapshot-integration.test.ts
  Evidencia: webos/src/api/__tests__/token-routes-snapshot-integration.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-087` | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/acceptance/audit-workflow.test.ts` | Test roto en audit-workflow.test.ts
  Evidencia: webos/src/apps/mais-audit/__tests__/acceptance/audit-workflow.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-088` | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/acceptance/browser-safety.test.ts` | Test roto en browser-safety.test.ts
  Evidencia: webos/src/apps/mais-audit/__tests__/acceptance/browser-safety.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-089` | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/unit/LLMAdapter.test.ts` | Test roto en LLMAdapter.test.ts
  Evidencia: webos/src/apps/mais-audit/__tests__/unit/LLMAdapter.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-090` | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/unit/QualityAdapter.test.ts` | Test roto en QualityAdapter.test.ts
  Evidencia: webos/src/apps/mais-audit/__tests__/unit/QualityAdapter.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-091` | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/unit/QualityTools.test.ts` | Test roto en QualityTools.test.ts
  Evidencia: webos/src/apps/mais-audit/__tests__/unit/QualityTools.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-092` | `P1` | `test` | `webos/src/apps/mais-audit/__tests__/unit/SecurityAdapter.test.ts` | Test roto en SecurityAdapter.test.ts
  Evidencia: webos/src/apps/mais-audit/__tests__/unit/SecurityAdapter.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-093` | `P1` | `test` | `webos/src/apps/mais-audit/adapters/__tests__/CleanCodeAdapter.test.ts` | Test roto en CleanCodeAdapter.test.ts
  Evidencia: webos/src/apps/mais-audit/adapters/__tests__/CleanCodeAdapter.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-094` | `P1` | `test` | `webos/src/apps/mais-audit/adapters/__tests__/SchedulerAdapter.test.ts` | Test roto en SchedulerAdapter.test.ts
  Evidencia: webos/src/apps/mais-audit/adapters/__tests__/SchedulerAdapter.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-095` | `P1` | `test` | `webos/src/apps/mais-audit/adapters/__tests__/StorageAdapter.test.ts` | Test roto en StorageAdapter.test.ts
  Evidencia: webos/src/apps/mais-audit/adapters/__tests__/StorageAdapter.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-096` | `P1` | `test` | `webos/src/apps/mais-audit/adapters/__tests__/TokenAdapter.test.ts` | Test roto en TokenAdapter.test.ts
  Evidencia: webos/src/apps/mais-audit/adapters/__tests__/TokenAdapter.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-097` | `P1` | `test` | `webos/src/apps/mais-dashboard/__tests__/dashboard-smoke.test.ts` | Test roto en dashboard-smoke.test.ts
  Evidencia: webos/src/apps/mais-dashboard/__tests__/dashboard-smoke.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-098` | `P1` | `test` | `webos/src/apps/mais-dashboard/api/__tests__/githubApi.test.ts` | Test roto en githubApi.test.ts
  Evidencia: webos/src/apps/mais-dashboard/api/__tests__/githubApi.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-099` | `P1` | `test` | `webos/src/apps/maistack/domain/run/__tests__/RunLauncher.test.ts` | Test roto en RunLauncher.test.ts
  Evidencia: webos/src/apps/maistack/domain/run/__tests__/RunLauncher.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-100` | `P1` | `test` | `webos/src/apps/maistack/domain/sessions/__tests__/MetaWriteQueue.test.ts` | Test roto en MetaWriteQueue.test.ts
  Evidencia: webos/src/apps/maistack/domain/sessions/__tests__/MetaWriteQueue.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-101` | `P1` | `test` | `webos/src/apps/maistack/domain/sessions/SessionManager.edge.test.ts` | Test roto en SessionManager.edge.test.ts
  Evidencia: webos/src/apps/maistack/domain/sessions/SessionManager.edge.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-102` | `P1` | `test` | `webos/src/apps/maistack/providers/__tests__/useGitState.test.ts` | Test roto en useGitState.test.ts
  Evidencia: webos/src/apps/maistack/providers/__tests__/useGitState.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-103` | `P1` | `test` | `webos/src/apps/maistack/providers/__tests__/useGitState2.test.ts` | Test roto en useGitState2.test.ts
  Evidencia: webos/src/apps/maistack/providers/__tests__/useGitState2.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-104` | `P1` | `test` | `webos/src/middleware/__tests__/auth-middleware.test.ts` | Test roto en auth-middleware.test.ts
  Evidencia: webos/src/middleware/__tests__/auth-middleware.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-105` | `P1` | `test` | `webos/src/server/__tests__/graceful-shutdown.test.ts` | Test roto en graceful-shutdown.test.ts
  Evidencia: webos/src/server/__tests__/graceful-shutdown.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-106` | `P1` | `test` | `webos/src/server/__tests__/rate-limiter.test.ts` | Test roto en rate-limiter.test.ts
  Evidencia: webos/src/server/__tests__/rate-limiter.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-107` | `P1` | `test` | `webos/src/server/__tests__/timeout-middleware.test.ts` | Test roto en timeout-middleware.test.ts
  Evidencia: webos/src/server/__tests__/timeout-middleware.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-108` | `P1` | `test` | `webos/src/server/__tests__/vite-fs-plugin.test.ts` | Test roto en vite-fs-plugin.test.ts
  Evidencia: webos/src/server/__tests__/vite-fs-plugin.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-109` | `P1` | `test` | `webos/src/server/__tests__/vite-github-plugin.test.ts` | Test roto en vite-github-plugin.test.ts
  Evidencia: webos/src/server/__tests__/vite-github-plugin.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-110` | `P1` | `test` | `webos/src/server/middleware/__tests__/jwt-auth.test.ts` | Test roto en jwt-auth.test.ts
  Evidencia: webos/src/server/middleware/__tests__/jwt-auth.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-111` | `P1` | `test` | `webos/src/services/__tests__/CsrfService.test.ts` | Test roto en CsrfService.test.ts
  Evidencia: webos/src/services/__tests__/CsrfService.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-112` | `P1` | `test` | `webos/src/services/__tests__/MaisPathService.test.ts` | Test roto en MaisPathService.test.ts
  Evidencia: webos/src/services/__tests__/MaisPathService.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-113` | `P1` | `test` | `webos/src/services/__tests__/MetricsService.test.ts` | Test roto en MetricsService.test.ts
  Evidencia: webos/src/services/__tests__/MetricsService.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-114` | `P1` | `test` | `webos/src/services/__tests__/SettingsService.test.ts` | Test roto en SettingsService.test.ts
  Evidencia: webos/src/services/__tests__/SettingsService.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-115` | `P1` | `test` | `webos/src/shell/desktop/__tests__/DesktopConfigService.test.ts` | Test roto en DesktopConfigService.test.ts
  Evidencia: webos/src/shell/desktop/__tests__/DesktopConfigService.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-116` | `P1` | `test` | `webos/src/tests/security/auth-matrix.test.ts` | Test roto en auth-matrix.test.ts
  Evidencia: webos/src/tests/security/auth-matrix.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`
- `PD-webos-117` | `P1` | `test` | `webos/src/vfs/__tests__/VirtualFileSystem.test.ts` | Test roto en VirtualFileSystem.test.ts
  Evidencia: webos/src/vfs/__tests__/VirtualFileSystem.test.ts aparece en la salida de fallo de Vitest
  Fix rapido: Corregir el primer assertion roto y volver a ejecutar el archivo afectado.
  Cierre: `cd webos && npm run test:run -- --reporter=dot`

### Lane C

Findings asignados: 0

- Sin findings asignados desde el SOT actual.


## Sprint 4 - WebOS E2E tranche A

Objetivo: Estabilizar el primer bloque de specs E2E críticos de `webos` con selectors y fixtures deterministas.

Carga actual del SOT: 5 findings (P0 5 | P1 0 | P2 0 | P3 0)

Criterios de salida:
- Verdes `agent-studio-panel`, `apps-exploration`, `apps`, `audit-full` y `dashboard-full` con `retries: 0`.
- Se eliminan dependencias frágiles de orden/tiempo en esos flujos.

### Lane A

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane B

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane C

Findings asignados: 5

- `PD-webos-001` | `P0` | `e2e` | `webos/e2e/agent-studio-panel.spec.ts` | E2E roto en agent-studio-panel.spec.ts
  Evidencia: webos/e2e/agent-studio-panel.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd webos && npx playwright test --reporter=line`
- `PD-webos-002` | `P0` | `e2e` | `webos/e2e/apps-exploration.spec.ts` | E2E roto en apps-exploration.spec.ts
  Evidencia: webos/e2e/apps-exploration.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd webos && npx playwright test --reporter=line`
- `PD-webos-003` | `P0` | `e2e` | `webos/e2e/apps.spec.ts` | E2E roto en apps.spec.ts
  Evidencia: webos/e2e/apps.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd webos && npx playwright test --reporter=line`
- `PD-webos-004` | `P0` | `e2e` | `webos/e2e/audit-full.spec.ts` | E2E roto en audit-full.spec.ts
  Evidencia: webos/e2e/audit-full.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd webos && npx playwright test --reporter=line`
- `PD-webos-006` | `P0` | `e2e` | `webos/e2e/dashboard-full.spec.ts` | E2E roto en dashboard-full.spec.ts
  Evidencia: webos/e2e/dashboard-full.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd webos && npx playwright test --reporter=line`


## Sprint 5 - WebOS E2E tranche B y cierre del suite

Objetivo: Cerrar el resto del suite Playwright de `webos` y convertirlo en gate blocking real.

Carga actual del SOT: 5 findings (P0 5 | P1 0 | P2 0 | P3 0)

Criterios de salida:
- `webos_playwright` verde completo y sin `timed_out`.
- No quedan findings `e2e` abiertos en `webos`.

### Lane A

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane B

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane C

Findings asignados: 5

- `PD-webos-005` | `P0` | `e2e` | `webos/e2e/color-contrast.spec.ts` | E2E roto en color-contrast.spec.ts
  Evidencia: webos/e2e/color-contrast.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd webos && npx playwright test --reporter=line`
- `PD-webos-007` | `P0` | `e2e` | `webos/e2e/desktop-features.spec.ts` | E2E roto en desktop-features.spec.ts
  Evidencia: webos/e2e/desktop-features.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd webos && npx playwright test --reporter=line`
- `PD-webos-008` | `P0` | `e2e` | `webos/e2e/fork-tabs.spec.ts` | E2E roto en fork-tabs.spec.ts
  Evidencia: webos/e2e/fork-tabs.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd webos && npx playwright test --reporter=line`
- `PD-webos-009` | `P0` | `e2e` | `webos/e2e/github-api.spec.ts` | E2E roto en github-api.spec.ts
  Evidencia: webos/e2e/github-api.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd webos && npx playwright test --reporter=line`
- `PD-webos-298` | `P0` | `e2e` | `webos/e2e/github-audit.spec.ts` | E2E roto en github-audit.spec.ts
  Evidencia: webos/e2e/github-audit.spec.ts aparece en la salida de fallo de Playwright
  Fix rapido: Corregir la expectativa/fixture del spec y reejecutar el suite con retries 0.
  Cierre: `cd webos && npx playwright test --reporter=line`


## Sprint 6 - WebOS lint tranche A: plataforma y seguridad

Objetivo: Reducir lint de backend/core/platform en `webos` para desbloquear la parte más riesgosa del gate.

Carga actual del SOT: 44 findings (P0 0 | P1 24 | P2 20 | P3 0)

Criterios de salida:
- Cero findings `lint` abiertos en `api`, `server`, `middleware`, `ipc`, `tests/security`, `filesystem-read` y `vite-*`.
- Las reglas de seguridad/async/typing asociadas quedan cubiertas con tests donde toque.

### Lane A

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane B

Findings asignados: 44

- `PD-webos-011` | `P1` | `lint` | `webos/src/api/__tests__/token-routes-audit-integration.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 28:24, 31:19, 97:12, 99:42, 99:56 (5 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-012` | `P1` | `lint` | `webos/src/api/__tests__/token-routes-snapshot-integration.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 12:46, 140:12, 142:42, 142:56, 25:42, 437:10 (+2 más) (8 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-013` | `P1` | `lint` | `webos/src/api/__tests__/token-routes.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 49:30 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-014` | `P1` | `lint` | `webos/src/api/token-capabilities/file-ages.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 47:46, 54:19, 8:43, 8:53 (4 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-015` | `P1` | `lint` | `webos/src/api/token-capabilities/schedule-run-now.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 13:19, 3:42, 3:52 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-016` | `P1` | `lint` | `webos/src/api/token-capabilities/snapshot.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 14:43, 14:53, 31:19 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-017` | `P1` | `lint` | `webos/src/api/token-capabilities/usage-trends.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 53:46, 53:56, 93:19 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-043` | `P1` | `lint` | `webos/src/ipc/EventBus.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 6:53, 7:57 (2 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-044` | `P1` | `lint` | `webos/src/middleware/auth-middleware.example.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 128:35, 133:21 (2 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-045` | `P1` | `lint` | `webos/src/server/__tests__/queue-processor.integration.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 113:11, 116:92, 118:80 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-046` | `P1` | `lint` | `webos/src/server/__tests__/rate-limiter.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 292:16, 300:16, 305:16, 305:43, 32:11, 421:16 (+6 más) (12 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-047` | `P1` | `lint` | `webos/src/server/__tests__/timeout-middleware.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 196:16, 197:16, 298:36, 310:36, 320:38, 54:16 (+1 más) (7 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-048` | `P1` | `lint` | `webos/src/server/__tests__/vite-cleancode-plugin.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 18:42, 29:8 (2 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-049` | `P1` | `lint` | `webos/src/server/__tests__/vite-github-plugin.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 189:101, 196:10, 218:91, 219:77 (4 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-050` | `P1` | `lint` | `webos/src/server/__tests__/vite-health-plugin.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 10:82 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-051` | `P1` | `lint` | `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 21:28 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-052` | `P1` | `lint` | `webos/src/server/capabilities/filesystem-read/__tests__/schema.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 24:48, 38:48, 52:48, 70:48, 83:46, 90:46 (6 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-053` | `P1` | `lint` | `webos/src/server/capabilities/filesystem-read/__tests__/service.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 13:22, 14:24 (2 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-054` | `P1` | `lint` | `webos/src/server/capabilities/oauth/oauth-router.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 125:20, 125:31, 125:42, 152:35, 187:28, 187:54 (+2 más) (8 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-055` | `P1` | `lint` | `webos/src/server/capabilities/users/__tests__/router.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 100:28, 119:28, 13:17, 137:28, 155:28, 169:28 (+8 más) (14 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-056` | `P1` | `lint` | `webos/src/server/example-timeout-usage.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 28:28 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-057` | `P1` | `lint` | `webos/src/server/middleware/__tests__/jwt-auth.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 132:17, 140:24, 141:24, 142:24, 149:17, 163:17 (+34 más) (40 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-058` | `P1` | `lint` | `webos/src/server/timeout-middleware.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 174:13, 213:13, 256:35 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-059` | `P1` | `lint` | `webos/src/server/vite-fs-plugin.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 171:16, 171:26, 171:37 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-187` | `P2` | `lint` | `webos/src/api/__tests__/token-routes-audit-integration.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 62:7, 63:22, 77:9 (3 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-188` | `P2` | `lint` | `webos/src/api/__tests__/token-routes-snapshot-integration.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 112:9, 97:7, 98:22 (3 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-189` | `P2` | `lint` | `webos/src/api/__tests__/token-routes.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 43:11, 62:11 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-214` | `P2` | `lint` | `webos/src/ipc/EventBus.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 49:24, 69:21 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-215` | `P2` | `lint` | `webos/src/server/__tests__/vite-audit-plugin.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 1045:27, 163:21, 195:21, 282:29, 381:25, 395:24 (+18 más) (24 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-216` | `P2` | `lint` | `webos/src/server/__tests__/vite-fs-plugin.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 175:12, 183:12, 184:12, 209:11, 233:11, 260:11 (+4 más) (10 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-217` | `P2` | `lint` | `webos/src/server/__tests__/vite-github-plugin.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 199:11, 221:11 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-218` | `P2` | `lint` | `webos/src/server/__tests__/vite-health-plugin.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 114:21, 61:21 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-219` | `P2` | `lint` | `webos/src/server/capabilities/filesystem-read/__tests__/policy.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 110:14, 111:14, 112:14, 113:14, 121:14, 122:14 (+1 más) (7 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-220` | `P2` | `lint` | `webos/src/server/capabilities/filesystem-read/router.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 106:23 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-221` | `P2` | `lint` | `webos/src/server/capabilities/oauth/__tests__/oauth.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 212:14, 213:14, 254:14, 297:14, 298:14, 316:14 (6 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-222` | `P2` | `lint` | `webos/src/server/capabilities/oauth/token-store.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 209:5 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-223` | `P2` | `lint` | `webos/src/server/capabilities/shell-exec/router.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 16:43 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-224` | `P2` | `lint` | `webos/src/server/capabilities/shell-stream/router.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 18:43 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-225` | `P2` | `lint` | `webos/src/server/middleware/jwt-auth.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 240:39 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-226` | `P2` | `lint` | `webos/src/server/middleware/rate-limiter.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 207:21, 247:20 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-227` | `P2` | `lint` | `webos/src/server/redis-client.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 165:9, 196:9, 217:9, 238:9, 259:9 (5 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-228` | `P2` | `lint` | `webos/src/server/vite-audit-plugin.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 207:7, 208:9, 225:11 (3 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-238` | `P2` | `lint` | `webos/src/tests/security/auth-matrix.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 144:12 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-239` | `P2` | `lint` | `webos/src/tests/security/filesystem-policy.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 138:12, 72:12, 73:12, 74:12, 95:12 (5 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`

### Lane C

Findings asignados: 0

- Sin findings asignados desde el SOT actual.


## Sprint 7 - WebOS lint tranche B: dominios y UI

Objetivo: Cerrar el resto del lint funcional/UI de `webos` y dejar `webos_lint` definitivamente en verde.

Carga actual del SOT: 92 findings (P0 0 | P1 43 | P2 49 | P3 0)

Criterios de salida:
- `webos_lint` verde completo.
- No quedan findings `lint` abiertos en `webos`.

### Lane A

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane B

Findings asignados: 92

- `PD-webos-010` | `P1` | `lint` | `webos/src/__tests__/utils/testHelpers.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 227:65, 315:20, 321:19 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-018` | `P1` | `lint` | `webos/src/apps/file-explorer/__tests__/ContextMenuActions.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 105:67, 22:10, 23:58 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-019` | `P1` | `lint` | `webos/src/apps/file-explorer/__tests__/fileExplorerState.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 1033:28, 1047:28, 1061:28, 185:24, 259:24, 272:24 (+32 más) (38 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-020` | `P1` | `lint` | `webos/src/apps/file-explorer/FileExplorer.svelte` | svelte/valid-compile: Definition for rule 'svelte/valid-compile' was not found.
  Evidencia: svelte/valid-compile en 22:3 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint svelte/valid-compile en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-021` | `P1` | `lint` | `webos/src/apps/mais-audit/__tests__/acceptance/audit-workflow.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 379:31, 400:31, 424:29 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-022` | `P1` | `lint` | `webos/src/apps/mais-audit/adapters/__tests__/CleanCodeAdapter.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 631:25 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-023` | `P1` | `lint` | `webos/src/apps/mais-audit/adapters/__tests__/StorageAdapter.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 106:33 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-024` | `P1` | `lint` | `webos/src/apps/mais-audit/domain/__tests__/audit-model.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 313:41, 325:41 (2 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-025` | `P1` | `lint` | `webos/src/apps/mais-dashboard/components/PanelGrid.svelte` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 12:43, 13:10 (2 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-026` | `P1` | `lint` | `webos/src/apps/mais-dashboard/components/TabContent.svelte` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 8:11 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-027` | `P1` | `lint` | `webos/src/apps/mais-dashboard/domain/dashboard/__tests__/PanelConfig.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 358:50, 366:55 (2 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-028` | `P1` | `lint` | `webos/src/apps/mais-dashboard/domain/dashboard/__tests__/PanelRegistry.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 210:53, 218:48 (2 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-029` | `P1` | `lint` | `webos/src/apps/mais-dashboard/domain/dashboard/__tests__/TabOrchestrator.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 105:48, 113:55, 160:50, 168:45, 97:61 (5 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-030` | `P1` | `lint` | `webos/src/apps/mais-dashboard/domain/dashboard/types.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 37:58 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-031` | `P1` | `lint` | `webos/src/apps/mais-dashboard/domain/github/__tests__/GithubApiService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 165:12, 183:12, 201:12, 233:12, 251:12, 268:12 (+23 más) (29 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-032` | `P1` | `lint` | `webos/src/apps/mais-dashboard/MaisDashboard.svelte` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 23:46 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-033` | `P1` | `lint` | `webos/src/apps/maistack/domain/chat/__tests__/EngineEventProcessor.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 52:78 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-034` | `P1` | `lint` | `webos/src/apps/maistack/domain/providers/__tests__/CliBackgroundWatcher.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 116:17, 117:24, 118:15 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-035` | `P1` | `lint` | `webos/src/apps/maistack/domain/run/__tests__/RunLauncher.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 532:95 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-036` | `P1` | `lint` | `webos/src/apps/maistack/domain/sessions/__tests__/SessionFilters.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 10:20 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-037` | `P1` | `lint` | `webos/src/apps/maistack/domain/sessions/__tests__/SessionOrchestrator.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 136:28, 178:28, 190:28 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-038` | `P1` | `lint` | `webos/src/apps/maistack/providers/__tests__/useGitState.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 17:20 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-039` | `P1` | `lint` | `webos/src/apps/maistack/utils/__tests__/uuid.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 127:25, 133:18, 142:18, 148:18, 157:18, 163:18 (+10 más) (16 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-040` | `P1` | `lint` | `webos/src/apps/preferences/__tests__/Preferences.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 11:48, 144:22, 177:22, 248:17, 273:17, 293:17 (+5 más) (11 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-041` | `P1` | `lint` | `webos/src/apps/system-monitor/__tests__/SystemMonitor.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 154:20, 155:20, 167:54, 191:54, 210:54, 232:18 (+7 más) (13 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-042` | `P1` | `lint` | `webos/src/apps/terminal/__tests__/Terminal.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 102:67, 142:33, 219:57, 294:39, 305:39, 316:39 (+1 más) (7 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-060` | `P1` | `lint` | `webos/src/services/__tests__/LauncherService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 106:20, 124:20, 135:20, 92:20, 95:20 (5 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-061` | `P1` | `lint` | `webos/src/services/__tests__/MaisPathService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 105:18, 117:25, 13:25, 21:23, 32:18, 44:25 (+3 más) (9 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-062` | `P1` | `lint` | `webos/src/services/__tests__/MetricsService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 28:19, 60:24, 61:24, 62:24 (4 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-063` | `P1` | `lint` | `webos/src/services/__tests__/SettingsService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 12:36 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-064` | `P1` | `lint` | `webos/src/services/__tests__/UserService.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 136:26, 164:23, 264:49, 36:35, 490:14, 629:65 (6 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-065` | `P1` | `lint` | `webos/src/shell/__tests__/Dock.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 149:25, 240:94, 248:23, 254:24, 331:23, 360:23 (+6 más) (12 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-066` | `P1` | `lint` | `webos/src/shell/__tests__/ShellWidgets.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 288:76, 670:29, 671:29, 685:29, 686:29, 698:29 (+23 más) (29 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-067` | `P1` | `lint` | `webos/src/shell/desktop/__tests__/DesktopContextMenuHandler.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 264:24, 278:24, 345:25 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-068` | `P1` | `lint` | `webos/src/shell/desktop/__tests__/DesktopIconDragController.extra.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 21:26 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-069` | `P1` | `lint` | `webos/src/shell/desktop/__tests__/DesktopIconDragController.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 20:26 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-070` | `P1` | `lint` | `webos/src/vfs/__tests__/IDBAdapter.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 141:32, 149:27, 157:27 (3 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-071` | `P1` | `lint` | `webos/src/vfs/__tests__/VirtualFileSystem.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 221:25, 239:25, 257:25, 275:25, 289:25 (5 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-072` | `P1` | `lint` | `webos/src/wm/__tests__/DragController.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 192:89, 207:21, 223:74, 237:74, 250:74, 267:74 (6 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-073` | `P1` | `lint` | `webos/src/wm/__tests__/ResizeController.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 145:101, 165:101, 186:101, 206:101, 227:101, 248:101 (+2 más) (8 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-074` | `P1` | `lint` | `webos/src/wm/__tests__/SnapZoneManager.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 12:23, 32:25 (2 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-075` | `P1` | `lint` | `webos/src/wm/__tests__/WindowManager.full.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 65:20, 66:28, 67:31, 85:26 (4 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-076` | `P1` | `lint` | `webos/src/wm/__tests__/WindowManager.test.ts` | @typescript-eslint/no-explicit-any: Unexpected any. Specify a different type.
  Evidencia: @typescript-eslint/no-explicit-any en 25:26 (1 ocurrencia(s))
  Fix rapido: Sustituir `any` por un tipo concreto o por `unknown` con narrowing explícito.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-186` | `P2` | `lint` | `webos/src/__tests__/acceptance/popover-focus-trap.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 98:22 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-190` | `P2` | `lint` | `webos/src/apps/calculator/CalcEngine.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 101:23, 107:19, 75:24, 81:15, 83:17, 85:25 (+1 más) (7 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-191` | `P2` | `lint` | `webos/src/apps/mais-audit/__tests__/acceptance/audit-workflow.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 1074:16, 1186:12, 1187:12, 218:14, 219:14, 222:14 (+31 más) (37 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-192` | `P2` | `lint` | `webos/src/apps/mais-audit/MaisAudit.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 77:12 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-193` | `P2` | `lint` | `webos/src/apps/mais-dashboard/components/AgentRoster.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 209:22 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-194` | `P2` | `lint` | `webos/src/apps/mais-dashboard/MaisDashboard.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 29:12 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-195` | `P2` | `lint` | `webos/src/apps/mais-dashboard/widgets/AgentUsageDonut.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 48:24, 48:46 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-196` | `P2` | `lint` | `webos/src/apps/maistack/components/__tests__/FileTreeActions.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 528:31 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-197` | `P2` | `lint` | `webos/src/apps/maistack/components/__tests__/MessageBubble.edit.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 134:5 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-198` | `P2` | `lint` | `webos/src/apps/maistack/domain/chat/ChatEngine.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 575:14 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-261` | `P2` | `lint` | `webos/src/apps/maistack/domain/chat/EngineEventProcessor.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 150:53 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-199` | `P2` | `lint` | `webos/src/apps/maistack/domain/context/__tests__/ContextUsageExtractor.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 60:14, 61:14, 62:14, 63:14 (4 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-200` | `P2` | `lint` | `webos/src/apps/maistack/domain/filetree/useFileTreeInteractions.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 29:22 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-201` | `P2` | `lint` | `webos/src/apps/maistack/domain/sessions/__tests__/SessionOrchestrator.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 106:17, 118:17, 141:17, 155:17, 179:17, 191:17 (+13 más) (19 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-202` | `P2` | `lint` | `webos/src/apps/maistack/domain/sessions/SessionManager.edge.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 106:14, 107:14, 108:14, 128:14, 157:14, 158:14 (+2 más) (8 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-203` | `P2` | `lint` | `webos/src/apps/maistack/domain/sessions/SessionManager.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 245:14, 246:14, 247:14, 260:14, 385:14, 386:14 (+2 más) (8 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-204` | `P2` | `lint` | `webos/src/apps/maistack/domain/shared/__tests__/ToolMetaNormalizer.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 58:12 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-205` | `P2` | `lint` | `webos/src/apps/maistack/domain/state/__tests__/useProjectHealth.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 122:14, 123:14, 138:14, 35:14, 36:14, 37:14 (6 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-299` | `P2` | `lint` | `webos/src/apps/maistack/domain/tabs/__tests__/ForkHappyPath.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 135:12, 184:12, 185:12 (3 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-206` | `P2` | `lint` | `webos/src/apps/maistack/domain/tabs/__tests__/TabManager.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 103:21 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-207` | `P2` | `lint` | `webos/src/apps/maistack/domain/useMaiStackEffects.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 188:27 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-208` | `P2` | `lint` | `webos/src/apps/maistack/e2e/maistack.spec.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 108:12, 42:12, 87:12 (3 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-209` | `P2` | `lint` | `webos/src/apps/maistack/MaiStack.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 312:12, 611:39 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-210` | `P2` | `lint` | `webos/src/apps/maistack/services/__tests__/file-operations.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 352:14, 353:14, 354:14, 364:14, 365:14, 366:14 (+11 más) (17 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-211` | `P2` | `lint` | `webos/src/apps/preferences/__tests__/PreferenceDomain.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 106:12, 115:12, 124:12, 125:12, 146:12, 155:12 (+27 más) (33 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-212` | `P2` | `lint` | `webos/src/apps/text-editor/__tests__/UndoManager.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 103:14, 104:14, 112:14, 113:14, 114:14, 115:14 (+8 más) (14 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-213` | `P2` | `lint` | `webos/src/apps/text-editor/TextEditor.svelte` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 368:35 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-229` | `P2` | `lint` | `webos/src/services/__tests__/CsrfService.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 194:23, 216:24 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-230` | `P2` | `lint` | `webos/src/services/__tests__/LauncherService.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 14:7 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-231` | `P2` | `lint` | `webos/src/services/__tests__/NotificationService.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 13:7 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-232` | `P2` | `lint` | `webos/src/services/AudioService.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 83:17, 84:20 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-233` | `P2` | `lint` | `webos/src/shell/__tests__/TopPanelPopovers.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 111:20, 126:17 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-234` | `P2` | `lint` | `webos/src/shell/__tests__/Wallpaper.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 14:7 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-235` | `P2` | `lint` | `webos/src/shell/desktop/DesktopIconDragController.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 181:19 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-236` | `P2` | `lint` | `webos/src/shell/PopoverManager.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 57:42 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-237` | `P2` | `lint` | `webos/src/shell/TopPanel.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 162:25 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-240` | `P2` | `lint` | `webos/src/vfs/__tests__/IDBAdapter.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 41:26, 56:25, 65:26, 97:21 (4 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-241` | `P2` | `lint` | `webos/src/vfs/__tests__/LocalStorageAdapter.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 146:21, 35:26, 50:25, 59:26, 92:21 (5 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-242` | `P2` | `lint` | `webos/src/vfs/__tests__/MemoryAdapter.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 100:21, 119:14, 128:21, 157:7, 160:14, 169:14 (+7 más) (13 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-243` | `P2` | `lint` | `webos/src/vfs/__tests__/ServerAdapter.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 50:25 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-244` | `P2` | `lint` | `webos/src/vfs/IDBAdapter.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 196:27, 207:27, 218:27, 230:27 (4 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-245` | `P2` | `lint` | `webos/src/wm/__tests__/DragController.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 175:24 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-246` | `P2` | `lint` | `webos/src/wm/__tests__/ResizeController.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 118:22, 149:23, 158:14, 169:23, 178:14, 179:14 (+13 más) (19 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-247` | `P2` | `lint` | `webos/src/wm/__tests__/SnapZoneManager.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 116:14, 129:14, 65:14, 78:14, 91:14 (5 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-248` | `P2` | `lint` | `webos/src/wm/__tests__/StateStore.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 60:14, 69:14 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-249` | `P2` | `lint` | `webos/src/wm/__tests__/WindowManager.full.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 160:14, 206:21, 219:21, 247:21, 273:23, 277:22 (+16 más) (22 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-250` | `P2` | `lint` | `webos/src/wm/__tests__/WindowManager.test.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 43:12, 45:12 (2 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-251` | `P2` | `lint` | `webos/src/wm/ResizeController.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 102:20 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`
- `PD-webos-252` | `P2` | `lint` | `webos/src/wm/WindowManager.ts` | @typescript-eslint/no-non-null-assertion: Forbidden non-null assertion.
  Evidencia: @typescript-eslint/no-non-null-assertion en 165:22 (1 ocurrencia(s))
  Fix rapido: Resolver la violación de ESLint @typescript-eslint/no-non-null-assertion en las líneas reportadas.
  Cierre: `cd webos && npm run lint -- --format json`

### Lane C

Findings asignados: 0

- Sin findings asignados desde el SOT actual.


## Sprint 8 - A11Y a cero

Objetivo: Eliminar todos los findings de accesibilidad detectables automáticamente y dejar la navegación fiable.

Carga actual del SOT: 9 findings (P0 0 | P1 9 | P2 0 | P3 0)

Criterios de salida:
- No quedan findings `a11y` abiertos.
- Labels, foco y roles quedan alineados con el censo y el gate.

### Lane A

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane B

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane C

Findings asignados: 9

- `PD-webos-077` | `P1` | `a11y` | `webos/src/apps/file-explorer/FileExplorer.svelte` | a11y_no_noninteractive_tabindex: noninteractive element cannot have nonnegative tabIndex value
  Evidencia: Warn en 81:1 -> noninteractive element cannot have nonnegative tabIndex value
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Cierre: `cd webos && npm run check`
- `PD-webos-078` | `P1` | `a11y` | `webos/src/apps/file-explorer/FileExplorer.svelte` | a11y_no_noninteractive_element_interactions: Non-interactive element `<div>` should not be assigned mouse or keyboard event listeners
  Evidencia: Warn en 81:1 -> Non-interactive element `<div>` should not be assigned mouse or keyboard event listeners
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Cierre: `cd webos && npm run check`
- `PD-webos-079` | `P1` | `a11y` | `webos/src/apps/file-explorer/FileGrid.svelte` | a11y_role_supports_aria_props_implicit: The attribute 'aria-selected' is not supported by the role 'button'. This role is implicit on the element `<button>`
  Evidencia: Warn en 62:7 -> The attribute 'aria-selected' is not supported by the role 'button'. This role is implicit on the element `<button>`
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Cierre: `cd webos && npm run check`
- `PD-webos-080` | `P1` | `a11y` | `webos/src/apps/image-viewer/ImageViewer.svelte` | a11y_no_noninteractive_element_interactions: Non-interactive element `<div>` should not be assigned mouse or keyboard event listeners
  Evidencia: Warn en 140:1 -> Non-interactive element `<div>` should not be assigned mouse or keyboard event listeners
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Cierre: `cd webos && npm run check`
- `PD-webos-081` | `P1` | `a11y` | `webos/src/apps/mais-audit/components/ScheduleConfig.svelte` | a11y_label_has_associated_control: A form label must be associated with a control
  Evidencia: Warn en 212:9, 242:9 -> A form label must be associated with a control
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Cierre: `cd webos && npm run check`
- `PD-webos-082` | `P1` | `a11y` | `webos/src/apps/maistack/components/CodeBlock.svelte` | a11y_no_noninteractive_tabindex: noninteractive element cannot have nonnegative tabIndex value
  Evidencia: Warn en 97:3 -> noninteractive element cannot have nonnegative tabIndex value
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Cierre: `cd webos && npm run check`
- `PD-webos-083` | `P1` | `a11y` | `webos/src/apps/maistack/components/SessionBrowser.svelte` | a11y_interactive_supports_focus: Elements with the 'dialog' interactive role must have a tabindex value
  Evidencia: Warn en 76:1 -> Elements with the 'dialog' interactive role must have a tabindex value
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Cierre: `cd webos && npm run check`
- `PD-webos-084` | `P1` | `a11y` | `webos/src/components/InputDialog.svelte` | a11y_interactive_supports_focus: Elements with the 'dialog' interactive role must have a tabindex value
  Evidencia: Warn en 89:5 -> Elements with the 'dialog' interactive role must have a tabindex value
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Cierre: `cd webos && npm run check`
- `PD-webos-085` | `P1` | `a11y` | `webos/src/components/SearchOverlay.svelte` | a11y_interactive_supports_focus: Elements with the 'dialog' interactive role must have a tabindex value
  Evidencia: Warn en 90:3 -> Elements with the 'dialog' interactive role must have a tabindex value
  Fix rapido: Alinear el markup con el rol/atributo correcto y asegurar foco/label explícitos.
  Cierre: `cd webos && npm run check`


## Sprint 9 - Svelte warnings, runtime y drift documental

Objetivo: Eliminar warnings reactivos/Svelte, problemas de runtime y drift documental que erosionan la confianza del producto.

Carga actual del SOT: 75 findings (P0 0 | P1 0 | P2 69 | P3 6)

Criterios de salida:
- No quedan findings `svelte`, `runtime` ni `docs-drift` abiertos.
- El dossier ejecutivo refleja el snapshot real de la evidencia fresca.

### Lane A

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane B

Findings asignados: 7

- `PD-webos-253` | `P2` | `runtime` | `webos/src/server/capabilities/system-info/service.ts` | Comando síncrono en runtime productivo
  Evidencia: execSync detectado en 17: const dfOutput = execSync('df -B1 / 2>/dev/null', { encoding: 'utf-8' });
  Fix rapido: Mover la llamada a `spawn`/`spawnSync` con arrays explícitos y manejo de error estructurado.
  Cierre: `Static scan sin `execSync` en runtime productivo`
- `PD-webos-254` | `P3` | `runtime` | `webos/src/apps/file-explorer/ContextMenuActions.ts` | Promise rejection tragada sin observabilidad
  Evidencia: empty catch detectado en 55: navigator.clipboard.writeText(entry.path).catch(() => {});
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Cierre: `Static scan sin empty catches en runtime productivo`
- `PD-webos-255` | `P3` | `runtime` | `webos/src/apps/image-viewer/ImageViewer.svelte` | Promise rejection tragada sin observabilidad
  Evidencia: empty catch detectado en 78: canvasRef.containerElement.requestFullscreen().catch(() => {});
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Cierre: `Static scan sin empty catches en runtime productivo`
- `PD-webos-256` | `P3` | `runtime` | `webos/src/apps/mais-dashboard/standalone/index.html` | Promise rejection tragada sin observabilidad
  Evidencia: empty catch detectado en 783: navigator.clipboard.writeText(window._maisFullSid).catch(function(){});
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Cierre: `Static scan sin empty catches en runtime productivo`
- `PD-webos-257` | `P3` | `runtime` | `webos/src/apps/maistack/services/file-operations.ts` | Promise rejection tragada sin observabilidad
  Evidencia: empty catch detectado en 92: navigator.clipboard.writeText(path).catch(() => {});
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Cierre: `Static scan sin empty catches en runtime productivo`
- `PD-webos-258` | `P3` | `runtime` | `webos/src/apps/preferences/Preferences.svelte` | Promise rejection tragada sin observabilidad
  Evidencia: empty catch detectado en 72: fontSizeDebounce = setTimeout(() => SettingsService.set('fontSize', value).catch(() => {}), 300);
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Cierre: `Static scan sin empty catches en runtime productivo`
- `PD-webos-259` | `P3` | `runtime` | `webos/src/services/AudioService.ts` | Promise rejection tragada sin observabilidad
  Evidencia: empty catch detectado en 129: SettingsService.set('soundVolume', this.volume).catch(() => {});
  Fix rapido: Registrar el error o devolver feedback explícito en lugar de tragar la rejection.
  Cierre: `Static scan sin empty catches en runtime productivo`

### Lane C

Findings asignados: 68

- `PD-webos-118` | `P2` | `svelte` | `webos/src/apps/file-explorer/FileExplorer.svelte` | state_referenced_locally: This reference only captures the initial value of `props`. Did you mean to reference it inside a closure instead?
  Evidencia: Warn en 23:35, 23:46 -> This reference only captures the initial value of `props`. Did you mean to reference it inside a closure instead?
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Cierre: `cd webos && npm run check`
- `PD-webos-119` | `P2` | `svelte` | `webos/src/apps/file-explorer/Sidebar.svelte` | css_unused_selector: Unused CSS selector ".sidebar-item"
  Evidencia: Warn en 288:5 -> Unused CSS selector ".sidebar-item"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-120` | `P2` | `svelte` | `webos/src/apps/file-explorer/Sidebar.svelte` | css_unused_selector: Unused CSS selector ".nav-item"
  Evidencia: Warn en 288:20 -> Unused CSS selector ".nav-item"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-121` | `P2` | `svelte` | `webos/src/apps/image-viewer/ImageViewer.svelte` | state_referenced_locally: This reference only captures the initial value of `imageList`. Did you mean to reference it inside a closure instead?
  Evidencia: Warn en 17:40 -> This reference only captures the initial value of `imageList`. Did you mean to reference it inside a closure instead?
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Cierre: `cd webos && npm run check`
- `PD-webos-122` | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/AgentObservatory.svelte` | css_unused_selector: Unused CSS selector ".spinner"
  Evidencia: Warn en 433:3, 446:5 -> Unused CSS selector ".spinner"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-123` | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/PlanAnalytics.svelte` | css_unused_selector: Unused CSS selector ".state-msg"
  Evidencia: Warn en 300:3 -> Unused CSS selector ".state-msg"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-124` | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/PlanList.svelte` | state_referenced_locally: This reference only captures the initial value of `plans`. Did you mean to reference it inside a closure instead?
  Evidencia: Warn en 52:28 -> This reference only captures the initial value of `plans`. Did you mean to reference it inside a closure instead?
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Cierre: `cd webos && npm run check`
- `PD-webos-125` | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/PlanList.svelte` | state_referenced_locally: This reference only captures the initial value of `onRefresh`. Did you mean to reference it inside a closure instead?
  Evidencia: Warn en 52:35 -> This reference only captures the initial value of `onRefresh`. Did you mean to reference it inside a closure instead?
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Cierre: `cd webos && npm run check`
- `PD-webos-126` | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/PlanMetrics.svelte` | css_unused_selector: Unused CSS selector ".sk-block"
  Evidencia: Warn en 262:5 -> Unused CSS selector ".sk-block"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-127` | `P2` | `svelte` | `webos/src/apps/mais-dashboard/components/RemediationCoPilot.svelte` | css_unused_selector: Unused CSS selector ".state-msg"
  Evidencia: Warn en 147:3 -> Unused CSS selector ".state-msg"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-128` | `P2` | `svelte` | `webos/src/apps/mais-dashboard/MaisDashboard.svelte` | state_referenced_locally: This reference only captures the initial value of `bus`. Did you mean to reference it inside a closure instead?
  Evidencia: Warn en 20:22 -> This reference only captures the initial value of `bus`. Did you mean to reference it inside a closure instead?
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Cierre: `cd webos && npm run check`
- `PD-webos-129` | `P2` | `svelte` | `webos/src/apps/mais-dashboard/widgets/AgentUsageDonut.svelte` | css_unused_selector: Unused CSS selector ".state-msg"
  Evidencia: Warn en 182:3 -> Unused CSS selector ".state-msg"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-130` | `P2` | `svelte` | `webos/src/apps/mais-dashboard/widgets/CostWidget.svelte` | css_unused_selector: Unused CSS selector ".state-msg"
  Evidencia: Warn en 141:3 -> Unused CSS selector ".state-msg"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-131` | `P2` | `svelte` | `webos/src/apps/maistack/components/GitCommitPanel.svelte` | state_referenced_locally: This reference only captures the initial value of `message`. Did you mean to reference it inside a closure instead?
  Evidencia: Warn en 10:29 -> This reference only captures the initial value of `message`. Did you mean to reference it inside a closure instead?
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Cierre: `cd webos && npm run check`
- `PD-webos-132` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-backdrop"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-backdrop"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-133` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-panel"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-panel"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-134` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-header"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-header"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-135` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-title"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-title"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-136` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-close"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-close"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-137` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-close:hover"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-close:hover"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-138` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-close:focus-visible"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-close:focus-visible"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-139` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-body"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-body"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-140` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-optional"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-optional"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-141` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-key-row"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-key-row"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-142` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-key-input"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-key-input"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-143` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-show-key"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-144` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key:hover"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-show-key:hover"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-145` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key:focus-visible"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-show-key:focus-visible"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-146` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-footer"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-footer"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-147` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-btn"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-148` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn--cancel"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-btn--cancel"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-149` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn--cancel:hover"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-btn--cancel:hover"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-150` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn--save"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-btn--save"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-151` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn--save:hover"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-btn--save:hover"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-152` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-btn:focus-visible"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-btn:focus-visible"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-153` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-label"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-label"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-154` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-input"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-input"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-155` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-input:focus"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-input:focus"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-156` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderConfigSections.svelte` | css_unused_selector: Unused CSS selector ".ps-input:focus-visible"
  Evidencia: Warn en 197:8 -> Unused CSS selector ".ps-input:focus-visible"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-157` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | state_referenced_locally: This reference only captures the initial value of `initialConfig`. Did you mean to reference it inside a derived instead?
  Evidencia: Warn en 22:70 -> This reference only captures the initial value of `initialConfig`. Did you mean to reference it inside a derived instead?
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Cierre: `cd webos && npm run check`
- `PD-webos-158` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-section"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-section"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-159` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-section--active"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-section--active"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-160` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-active-section"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-active-section"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-161` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-section-title"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-section-title"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-162` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-section-active-indicator"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-section-active-indicator"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-163` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-group"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-radio-group"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-164` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-label"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-radio-label"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-165` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-label:hover"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-radio-label:hover"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-166` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-label--selected"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-radio-label--selected"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-167` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-label input[type="radio"]"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-radio-label input[type="radio"]"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-168` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-radio-text"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-radio-text"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-169` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-active-badge"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-active-badge"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-170` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-toggle-field"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-toggle-field"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-171` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-toggle-label"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-toggle-label"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-172` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-toggle-label input[type="checkbox"]"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-toggle-label input[type="checkbox"]"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-173` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-optional"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-optional"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-174` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-key-row"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-key-row"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-175` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-key-input"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-key-input"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-176` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-show-key"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-177` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key:hover"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-show-key:hover"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-178` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-show-key:focus-visible"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-show-key:focus-visible"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-179` | `P2` | `svelte` | `webos/src/apps/maistack/components/ProviderSettings.svelte` | css_unused_selector: Unused CSS selector ".ps-note"
  Evidencia: Warn en 162:8 -> Unused CSS selector ".ps-note"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-180` | `P2` | `svelte` | `webos/src/apps/system-monitor/CpuRing.svelte` | css_unused_selector: Unused CSS selector ".cpu-ring-track"
  Evidencia: Warn en 98:5 -> Unused CSS selector ".cpu-ring-track"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-181` | `P2` | `svelte` | `webos/src/apps/system-monitor/CpuRing.svelte` | css_unused_selector: Unused CSS selector ".cpu-ring-fill"
  Evidencia: Warn en 98:22 -> Unused CSS selector ".cpu-ring-fill"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-182` | `P2` | `svelte` | `webos/src/apps/system-monitor/MemoryBars.svelte` | css_unused_selector: Unused CSS selector ".memory-bar-fill"
  Evidencia: Warn en 168:5 -> Unused CSS selector ".memory-bar-fill"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-183` | `P2` | `svelte` | `webos/src/apps/system-monitor/SystemMonitor.svelte` | css_unused_selector: Unused CSS selector ".monitor-tab"
  Evidencia: Warn en 179:8 -> Unused CSS selector ".monitor-tab"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-184` | `P2` | `svelte` | `webos/src/apps/system-monitor/SystemMonitor.svelte` | css_unused_selector: Unused CSS selector ".section-tab"
  Evidencia: Warn en 179:8 -> Unused CSS selector ".section-tab"
  Fix rapido: Eliminar el selector muerto o reconectar la clase al markup real.
  Cierre: `cd webos && npm run check`
- `PD-webos-185` | `P2` | `svelte` | `webos/src/components/InputDialog.svelte` | state_referenced_locally: This reference only captures the initial value of `defaultValue`. Did you mean to reference it inside a closure instead?
  Evidencia: Warn en 30:27 -> This reference only captures the initial value of `defaultValue`. Did you mean to reference it inside a closure instead?
  Fix rapido: Mover la referencia a una closure reactiva, `onMount` o una derivación estable.
  Cierre: `cd webos && npm run check`


## Sprint 10 - Convergencia enterprise y sign-off

Objetivo: Consumir cualquier residual del SOT y converger a `0` findings abiertos / `0` waivers activos.

Carga actual del SOT: 0 findings (P0 0 | P1 0 | P2 0 | P3 0)

Criterios de salida:
- `npm run census:product` produce `0` findings abiertos.
- Todos los gates principales quedan en `PASS` sin timeouts ni quarantines ocultas.

### Lane A

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane B

Findings asignados: 0

- Sin findings asignados desde el SOT actual.

### Lane C

Findings asignados: 0

- Sin findings asignados desde el SOT actual.
