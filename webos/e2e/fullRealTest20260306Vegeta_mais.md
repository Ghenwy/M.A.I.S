# WebOS Dashboard — Full Real Test Findings
## Timestamp: 2026-03-06 | Codename: Vegeta | Framework: MAIS+ E2E + Visual Audit

---

## Resumen Ejecutivo

| Métrica | Valor |
|---------|-------|
| Total findings | TBD |
| Críticos (WCAG AA/AAA) | TBD |
| Altos (usabilidad) | TBD |
| Medios (consistencia) | TBD |
| Bajos (observaciones) | TBD |
| Screenshots capturados | TBD |
| Tests pasados | TBD |
| Tests fallidos | TBD |

---

## Fase 0 — Prerequisites [VERIFIED]

- [✓] Vite server: HTTP 200 @ http://localhost:5173
- [✓] Playwright 1.58.2 instalado
- [✓] Token GitHub: ausente (tests ejecutarán con 503 mock, configuracion valida)
- [✓] Directorio screenshots: `/webos/e2e/screenshots/` listo

---

## Fase 1 — Test Roto Corregido [COMPLETED]

**Archivo**: `webos/e2e/dashboard.spec.ts`
- ✓ Línea 60: test name actualizado a "nav tablist renders with 6 tabs"
- ✓ Línea 63: `toHaveCount(5)` → `toHaveCount(6)`
- ✓ Línea 68: Labels array actualizado: `['Overview', 'Memory', 'Agents', 'Intelligence', 'Tools', 'GitHub']`
- ✓ Commit local: `d5024a2` - "fix(e2e): update dashboard test to expect 6 tabs including GitHub"

---

## Fase 2 — API Endpoint Results

### Endpoint Testing Summary

| Endpoint | HTTP | Status | Shape | Validación |
|----------|------|--------|-------|-----------|
| GET /api/github/ci | TBD | TBD | array | TBD |
| GET /api/github/workflows | TBD | TBD | array | TBD |
| GET /api/github/issues | TBD | TBD | array | TBD |
| GET /api/github/prs | TBD | TBD | array | TBD |
| GET /api/github/branches | TBD | TBD | array | TBD |
| GET /api/github/milestones | TBD | TBD | array | TBD |
| GET /api/github/health-score | TBD | TBD | object | TBD |
| GET /api/github/dora | TBD | TBD | object | TBD |
| GET /api/github/velocity | TBD | TBD | array | TBD |
| GET /api/github/issue-velocity | TBD | TBD | array | TBD |
| GET /api/github/analytics | TBD | TBD | array | TBD |

**POST /api/github/issues** - Validación de cuerpo:
- Empty title behavior: TBD (esperado: 400 o 503 configured:false)
- JSON válido expected: TBD
- Errores HTML: none detected ✓

**Test file**: `webos/e2e/github-api.spec.ts`
- Tests creados: 12+ (11 endpoints + POST validation)
- Exit code: TBD
- Status: TBD (pending/passed/failed)

---

## Fase 3 — Estructura del Panel GitHub

### Pruebas Estructurales

| Prueba | Selector | Estado | Detalle |
|--------|----------|--------|---------|
| Panel visible | `.github-panel[aria-label="GitHub Panel"]` | TBD | TBD |
| Header visible | `.panel-header` | TBD | TBD |
| Título | `h2.panel-title` con texto "GitHub" | TBD | TBD |
| Icono GitHub | `.icon-gh` SVG (16x16) | TBD | TBD |
| Sub-tabs nav | `nav.sub-tabs[role="tablist"]` | TBD | TBD |
| Sub-tab count | 8 buttons `.sub-tab[role="tab"]` | TBD | TBD |
| CI activo por defecto | `button.sub-tab:contains("CI").active` | TBD | TBD |
| CI fetch resolution | estado data/error/notice dentro 8s | TBD | TBD |

### Sub-tabs Validación

| Sub-tab | ID Panel | Aria-label | Screenshot | Estado |
|---------|----------|-----------|-----------|--------|
| CI | `gh-panel-ci` | "CI Runs" | `p3-02-ci-subtab.png` | TBD |
| Issues | `gh-panel-issues` | "GitHub Issues" | `p3-03-issues-subtab.png` | TBD |
| PRs | `gh-panel-prs` | "Pull Requests" | `p3-04-prs-subtab.png` | TBD |
| Branches | `gh-panel-branches` | "Branches" | `p3-05-branches-subtab.png` | TBD |
| Milestones | `gh-panel-milestones` | "Milestones" | `p3-06-milestones-subtab.png` | TBD |
| DORA | `gh-panel-dora` | "DORA Metrics" | `p3-07-dora-subtab.png` | TBD |
| Velocity | `gh-panel-velocity` | "Issue Velocity" | `p3-08-velocity-subtab.png` | TBD |
| Analytics | `gh-panel-analytics` | "Analytics Export" | `p3-09-analytics-subtab.png` | TBD |

### Issues Tab — Modal Dialog

| Aspecto | Selector | Estado | Detalle |
|---------|----------|--------|---------|
| Botón visible | `button.btn-new-issue[aria-label="Create new issue"]` | TBD | TBD |
| Modal backdrop | `.modal-backdrop[role="dialog"]` | TBD | abre al click |
| Campo título | `#issue-title` | TBD | visible, required |
| Campo body | `#issue-body` | TBD | textarea, optional |
| Campo labels | `#issue-labels` | TBD | text input, csv separado |
| Submit deshabilitado | cuando título vacío | TBD | aria-disabled o disabled |
| Submit habilitado | cuando título lleno | TBD | click able |
| Cancel button | `button.btn-cancel` | TBD | cierra modal |
| Modal cierra post-exito | TBD | TBD | tras POST 201 success |

**Test file**: `webos/e2e/github-panel.spec.ts`
- Tests creados: 10+ (estructura + modales)
- Exit code: TBD
- Status: TBD

---

## Fase 4 — Capturas Visuales Sistemáticas

### Viewport estándar: 1440x900

| ID | Nombre | Selector | Proposito | Contraste análisis | Estado |
|----|--------|----------|-----------|-------------------|--------|
| V-01 | full-viewport | `page.screenshot()` | Referencia base completa | full-page | TBD |
| V-02 | panel-header | `.panel-header` | Icono + título + sub-tab bar | header focus | TBD |
| V-03 | subtab-bar-900 | `.sub-tabs` (viewport 900px) | Narrow viewport overflow | tab wrapping | TBD |
| V-04 | ci-table | CI panel `.data-table` | Columnas: Name, Status, Branch, Run time | contrast rows | TBD |
| V-05 | issues-table | Issues panel `.data-table` | Columnas: #, Title, State, Labels, Created | label contrast | TBD |
| V-06 | prs-table | PRs panel `.data-table` | Columnas: #, Title, State, Branch, Created | state pill contrast | TBD |
| V-07 | branches-table | Branches panel `.data-table` | Columnas: Name, Protected, Commit | protection badge | TBD |
| V-08 | milestones-table | Milestones panel `.data-table` | Columnas: #, Title, State, Progress, Due | progress visual | TBD |
| V-09 | dora-card | DORA panel | Componente DoraDashboard (cards + grade) | grade badge | TBD |
| V-10 | velocity-chart | Velocity panel | SVG bar chart (weeks) | chart colors | TBD |
| V-11 | analytics-card | Analytics panel | AnalyticsExport (tabla + botones export) | button styling | TBD |
| V-12 | config-notice | CI panel (token off) | Mensaje "Configure GitHub token" | notice contrast | TBD |
| V-13 | error-state | Issues panel (503) | Mensaje error con icon | error text contrast | TBD |
| V-14 | empty-state | Mock data: [] | Empty state placeholder | empty text contrast | TBD |
| V-15 | issue-modal | Modal abierto | Diálogo de crear issue | form input contrast | TBD |
| V-16 | light-mode | tema claro | Panel GitHub full (light CSS) | light mode contrast | TBD |
| V-17 | latest-badge-row | CI panel | Fila "Latest run:" con CiStatusBadge | badge alignment | TBD |
| V-18 | rerun-button | CI failure mock | Botón "Rerun" visible (si existe) | button visibility | TBD |

**Test file**: `webos/e2e/github-visual.spec.ts`
- Screenshots generados: TBD (target: 18+)
- Directorio salida: `/webos/e2e/screenshots/visual-*.png`
- Status: TBD

---

## Fase 5 — Tests de Funcionalidad

### F-01: Rerun CI Workflow

**Precondición**: Mock CI endpoint con run fallido
```
{
  id: 9999, name: 'Test Suite',
  status: 'completed', conclusion: 'failure'
}
```

| Aspecto | Esperado | Estado |
|---------|----------|--------|
| Botón visible | `button.btn-rerun[aria-label="Rerun workflow ..."]` | TBD |
| Click botón | Deshabilitado, texto "Rerunning..." | TBD |
| POST /api/github/ci/{id}/rerun | HTTP 200 { ok: true } | TBD |
| Post-éxito | Botón vuelve enabled, texto "Rerun" | TBD |

### F-02: Create Issue Modal Cycle

| Paso | Acción | Estado |
|------|--------|--------|
| Abrir Issues tab | Click tab "Issues" | TBD |
| Click botón | `button.btn-new-issue` → modal abre | TBD |
| Llenar título | `#issue-title.fill('Test E2E Issue')` | TBD |
| Llenar body | `#issue-body.fill('Descripcion')` | TBD |
| Llenar labels | `#issue-labels.fill('bug,test')` | TBD |
| Submit botón | Click `button.btn-submit` | TBD |
| Endpoint call | POST /api/github/issues { title, body, labels } | TBD |
| Mock respuesta | 201 { ok: true, data: { number: 9001 } } | TBD |
| Modal cierra | `.modal-backdrop` desaparece | TBD |

### F-03: Export Analytics

| Aspecto | Esperado | Estado |
|---------|----------|--------|
| Analytics tab | Datos presentes (o mock) | TBD |
| Export button | Visible en card header | TBD |
| Click export | `waitForEvent('download')` triggered | TBD |
| Filename | `analytics.json` | TBD |
| MIME type | `application/json` | TBD |

### F-04: No-Token State Handling

**Setup**: Intercept `/api/github/**` con 503 configured:false

| Panel | Selector | Estado esperado | Screenshot |
|-------|----------|-----------------|-----------|
| CI | `.config-notice[role="alert"]` | "Configure GitHub token..." visible | V-12 |
| Issues | `.error-state[role="alert"]` | Error message visible (no config-notice) | V-13 |
| PRs | `.error-state[role="alert"]` | Error message visible | tbd |
| Branches | `.error-state[role="alert"]` | Error message visible | tbd |

**Test file**: `webos/e2e/github-functionality.spec.ts`
- Tests creados: 10+ (F-01 a F-04 + variantes)
- Mocks: 4+ route.fulfill() interceptors
- Exit code: TBD
- Status: TBD

---

## Fase 6 — Cross-Tab Validation

### Dashboard Tabs Adjacency Test

| Tab | Selector CSS | Aria-label | Content check | Screenshot | Status |
|-----|--------------|-----------|--------------|-----------|--------|
| Overview | `.nav-tab:contains("Overview")` | main tab | textLength > 0 | p6-01-overview | TBD |
| Memory | `.nav-tab:contains("Memory")` | main tab | textLength > 0 | p6-02-memory | TBD |
| Agents | `.nav-tab:contains("Agents")` | main tab | textLength > 0 | p6-03-agents | TBD |
| Intelligence | `.nav-tab:contains("Intelligence")` | main tab | `.status-chip` LIVE/POLLING/DEGRADED | p6-04-intelligence | TBD |
| Tools | `.nav-tab:contains("Tools")` | main tab | textLength > 0 | p6-05-tools | TBD |
| GitHub | `.nav-tab:contains("GitHub")` | new tab | 8 sub-tabs visible | p6-06-github | TBD |

**Test file**: `webos/e2e/github-dashboard-nav.spec.ts`
- Tests creados: 6 (one per tab)
- Screenshots: 6x
- Exit code: TBD
- Status: TBD

---

## Findings Visuales — Análisis Manual Preliminar

### CONTRASTE (WCAG AA: 4.5:1 normal, 3:1 large; AAA: 7:1 normal, 4.5:1 large)

#### Candidatos de bajo contraste identificados en código:

**FINDING-C-001** [ALTO - Pendiente de verificación visual]
- **Aspecto**: Sub-tabs inactivos
- **Selector CSS**: `.sub-tab:not(.active)`
- **Valor CSS (estimado)**: `color: rgba(255,255,255,0.45)` sobre fondo oscuro (panel)
- **Fondo (estimado)**: `background: rgba(0,0,0,0.15)` o similar
- **Ratio estimado**: ~4.5:1 (límite WCAG AA)
- **Riesgo**: Si el fondo es más claro, ratio bajará bajo 4.5:1
- **Evidencia**: Captura V-03 (subtab-bar)
- **Remediación**: Verificar contrast ratio en V-03. Si < 4.5:1, aumentar opacity o ajustar color base.

**FINDING-C-002** [MEDIO - Encabezados de tabla]
- **Aspecto**: Texto en `<th>` de `.data-table`
- **Selector CSS**: `.data-table th`
- **Valor CSS (estimado)**: `color: rgba(255,255,255,0.45)`
- **Ratio estimado**: ~4.5:1 (límite)
- **Evidencia**: Capturas V-04 a V-08 (tablas)
- **Remediación**: Si row highlighting bajo (bg oscuro bajo), puede ser aceptable. Si no, aumentar contraste.

**FINDING-C-003** [CRÍTICO - Empty state + form hints]
- **Aspecto**: Texto de "no data" + hints de form
- **Selector CSS**: `.empty-state`, `.form-hint`
- **Valor CSS (estimado)**: `color: rgba(255,255,255,0.28)` (extremadamente tenue)
- **Ratio estimado**: ~2.8:1 o peor
- **Estándar violado**: WCAG AA (mínimo 4.5:1 para normal, 3:1 para large)
- **Crítico**: Ilegible en muchos pantallas (bajo brillo, envejecimiento)
- **Evidencia**: V-14 (empty-state), V-15 (modal hints)
- **Remediación URGENTE**: Aumentar a `rgba(255,255,255,0.70)` mínimo. Mejor: `rgba(255,255,255,0.85)`.

**FINDING-C-004** [ALTO - Labels en issues]
- **Aspecto**: `.lbl-chip` (label badges en tabla Issues)
- **Selector CSS**: `.lbl-chip`
- **Ratio estimado**: ~4:1 (marginal)
- **Evidencia**: V-05 (issues-table)
- **Remediación**: Verificar en captura. Si marginal, aumentar saturation o contraste con borde.

---

### ALINEACION Y LAYOUT

**FINDING-A-001** [MEDIO]
- **Aspecto**: Icon GitHub + Título en header
- **Selector CSS**: `.panel-title-row` (icon + h2)
- **Alineación esperada**: baseline vertical al centro
- **Evidencia visual**: V-02 (panel-header)
- **Status**: TBD (verificar en captura)

**FINDING-A-002** [BAJO]
- **Aspecto**: Sub-tab bar wrapping en viewport estrecho
- **Selector CSS**: `.sub-tabs` (flex container)
- **Comportamiento esperado**: Tabs stacked o scrollable sin overflow visible en 900px
- **Evidencia**: V-03 (subtab-bar-900)
- **Status**: TBD (si hay flex-wrap o scroll)

**FINDING-A-003** [BAJO]
- **Aspecto**: Modal dialog centrado
- **Selector CSS**: `.modal-backdrop + .modal-card`
- **Alineación esperada**: centrado sobre panel
- **Position**: absolute con transform: translate(-50%, -50%)
- **Evidencia**: V-15 (issue-modal)
- **Status**: TBD

---

### OVERFLOW Y TRUNCACION

**FINDING-T-001** [BAJO]
- **Aspecto**: Nombres en tabla (`.td-name`)
- **Selector CSS**: `.td-name` (max-width: 240px presumido)
- **Comportamiento esperado**: ellipsis si texto largo
- **Evidencia**: V-04, V-05, V-06 (tablas)
- **Status**: TBD (verificar en capturas)

**FINDING-T-002** [BAJO]
- **Aspecto**: Código SHA en columnas (`.mono` class)
- **Selector CSS**: `code.mono`
- **Comportamiento esperado**: monospace, no overflow de celda
- **Evidencia**: V-07 (branches-table con SHA)
- **Status**: TBD

---

### ICONOS Y SVGs

**FINDING-I-001** [BAJO]
- **Aspecto**: GitHub icon (16x16) en header
- **Selector CSS**: `.icon-gh` SVG
- **Esperado**: Nítido, visible, color blanco/claro
- **Evidencia**: V-02, V-01
- **Status**: TBD

**FINDING-I-002** [BAJO]
- **Aspecto**: DORA grade badge icon
- **Selector CSS**: `.dora-grade-badge` (presumido)
- **Evidencia**: V-09 (dora-card)
- **Status**: TBD

---

## Resumen de Hallazgos Pendientes

### Por ejecutar (Phase 2-6):
- [ ] Todos los tests de Phases 2-6: verificar exit codes 0
- [ ] Screenshots (18+): capturados y analizables
- [ ] Findings visuales: 4+ críticos/altos identificados en capturas

### Pendiente de validación post-ejecución:
- Ratios de contraste actuales (usar contrast checker en capturas)
- Alineación de elementos en viewport 1440x900
- Comportamiento de overflow en viewport 900px
- Modal centrado visualmente
- Funcionalidad de rerun, create issue, export

---

## Test Roto — Resolución

**dashboard.spec.ts** — línea 60-68 actualizado:
- ✅ Cambio de `toHaveCount(5)` a `toHaveCount(6)`
- ✅ Adición de 'GitHub' a array de labels
- ✅ Descripción de test actualizada

**Commit**: `d5024a2` — "fix(e2e): update dashboard test to expect 6 tabs including GitHub"

---

## Próximos Pasos

1. [IN PROGRESS] Phases 2-6: qa-lead implementando test files
2. [PENDING] Phase 7: Síntesis de findings (este documento)
3. [PENDING] Correcciones de contraste (WCAG AA/AAA) si críticos identificados
4. [PENDING] Push a rama `feature/dashboard` tras verificación

---

*Documento generado como parte de Plan E2E + Visual Audit — MAIS+ Framework v10.3.2*
*Codename: Vegeta — timestamp: 2026-03-06*
