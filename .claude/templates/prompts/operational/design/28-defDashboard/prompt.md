# Dashboard Definitivo v2.0 — MAIS+ WebOS App + Standalone

**MAIS-PROMPTS v2.0** | `28-defDashboard` | WebOS-first, Standalone-capable, AI-powered

---

## 1. MODE TABLE

| Modo | Fases | Output |
|------|-------|--------|
| `AUDIT` | A | Metric Map + Findings P0-P3 + Roadmap |
| `DESIGN` | A | Metric Map + Viz Design + Performance Strategy |
| `GENERATE` | B | 10 HTML templates standalone + _index.md |
| `FULL` | A->B | Todo anterior encadenado |
| `WEBOS-FULL` | A->B->C | Fase A + 10 templates standalone + WebOS Svelte 5 app registrada |

> **WEBOS-FULL requiere PHASE GATE entre Fase B y C.** El usuario debe revisar el HTML standalone antes de que Fase C arranque. Fase C no es autonoma: esperar aprobacion explicita del usuario antes de ejecutar.

> **FULL es el modo definitivo para generacion pura**: ningun template HTML se genera sin haber completado el Metric Map. Los fixtures usan metricas reales de Fase A.

---

## 2. CONFIG

```
ROOT_PATH          = .claude/templates/html/ultra
VERTICAL           = dashboards
BRANDBOOK          = .claude/core/brandBook/MAIS-brandbook.md   [MANDATORY -- lee antes de Fase B]
WEBOS_APP_PATH     = webos/src/apps/mais-dashboard/
WEBOS_APP_ID       = mais-dashboard
WEBOS_APP_VERSION  = 1.0.0
WEBOS_INTEGRATION  = PRIMARY   [PRIMARY | STANDALONE-ONLY]
PATTERNS           = Executive overview | Product analytics | Sales CRM | Marketing performance |
                     Finance P&L | Operations/Logistics | Customer support | Security/Monitoring |
                     HR/People | Project/Delivery
MODE               = WEBOS-FULL   [EDITAR]
DOMAIN             = product_ui
TARGET_ORG         = MAIS+ Framework -- AI-first autonomous dev system
```

---

## 3. MISSION

Disenar, auditar o generar el dashboard operacional del MAIS+ Framework que sea simultaneamente:
- **Metricamente justificado** -- cada metrica responde a una pregunta operacional especifica documentada en DATA SOURCES MAP
- **Tecnicamente solido** -- sin queries no acotadas, SSE con reconnect, estrategia real-time explicita por metrica
- **Visualmente diferenciado** -- layouts y signature components unicos por pattern; BRANDBOOK CONTRACT estricto
- **Accesible** -- WCAG 2.1 AA, operable por teclado, aria-live en paneles live, estados vacio/carga/error disenados
- **WebOS-nativo** -- app registrada con 5 touchpoints, IPC limpio, cleanup en onDestroy(), sin memory leaks

---

## 4. BRANDBOOK CONTRACT

**HARD RULES -- aplicar en Fase B (standalone :root) Y en Fase C (style de cada componente Svelte).**

### Tokens CSS obligatorios

```css
:root {
  /* Palette product_ui dark (MAIS+ Dashboard domain) */
  --mais-navy:  #0B0B45;
  --mais-blue:  #1E90FF;
  --mais-cyan:  #00BFFF;
  --mais-sky:   #87CEEB;
  --mais-green: #32CD32;
  --mais-lime:  #7FFF00;
  --mais-ink:   #333333;
  --mais-white: #FFFFFF;

  /* Surfaces */
  --mais-bg-elevated:      #15155C;
  --mais-bg-elevated-soft: #1B1B6B;

  /* Shadows -- base navy, NOT black */
  --mais-shadow-sm:    0 1px 2px rgba(11,11,69,0.30);
  --mais-shadow-md:    0 4px 12px rgba(11,11,69,0.40);
  --mais-shadow-lg:    0 10px 15px rgba(11,11,69,0.40), 0 4px 6px rgba(11,11,69,0.20);
  --mais-shadow-focus: 0 0 0 3px rgba(30,144,255,0.40);

  /* Spacing (4px grid) */
  --mais-space-1: 0.25rem; --mais-space-2: 0.5rem;  --mais-space-3: 0.75rem;
  --mais-space-4: 1rem;    --mais-space-6: 1.5rem;  --mais-space-8: 2rem;
}
```

### Tipografia (import via @font-face o CDN fontsource)

| Rol | Fuente | Weight |
|-----|--------|--------|
| Headings / Display | Clash Display | 600-700 |
| Body / UI | DM Sans | 400-500 |
| Editorial (opcional) | Cormorant Garamond | 400-500 |

**PROHIBIDO sin excepcion**: `Inter`, `Roboto`, `Arial`, `system-ui`, `-apple-system`, `BlinkMacSystemFont`

> NOTA CRITICA: el prompt `29-webos/prompt.md` usa Inter -- violacion del brandbook. Este prompt corrige el comportamiento explicitamente.

**Regla**: NINGUN valor de color hardcodeado en componentes. Todos via variables CSS del bloque anterior.

---

## 5. DATA SOURCES MAP

14 fuentes de datos. Paths relativos al project root. Verificar existencia antes de Fase C.

| ID | Path | Formato | Update | Paneles que consume |
|----|------|---------|--------|---------------------|
| DS-01 | `.claude/Memory/agentMemory.json` | JSON | on demand | Memory Explorer, Heatmap, Tier Donut, Observatory |
| DS-02 | `.claude/Memory/frameworkMemory.json` | JSON | on demand | Memory Explorer, Cascade Tree |
| DS-03 | `.claude/Memory/maisMemory.json` | JSON | on demand | Memory Explorer, Intelligence Engine |
| DS-04 | `.claude/Framework/commands/mais_executor/progress_executor.toon` | TOON/JSON | 500ms (SSE) | Timeline Gantt, Vitals Bar |
| DS-05 | `.claude/core/index/agents.json` | JSON | on demand | Tier Donut, Heatmap, Command Palette |
| DS-06 | `.claude/core/index/skills.json` | JSON | on demand | Usage Economics |
| DS-07 | `.claude/CHANGELOG.md` | Markdown | on git sync | CHANGELOG Delta Widget |
| DS-08 | `.claude/Framework/reports/hardening/latest/release_gate_report.json` | JSON | on demand | Vitals Bar, Remediation |
| DS-09 | `.claude/Framework/reports/hardening/latest/framework_health_report.json` | JSON | on demand | Cascade Tree, Remediation |
| DS-10 | `.claude/Framework/logs/bot-audit.jsonl` | JSONL | realtime | Telegram Panel |
| DS-11 | `.claude/Framework/logs/session_metrics.jsonl` | JSONL | post-session | Session Intelligence |
| DS-12 | `http://localhost:5173/api/system/metrics` | REST JSON | 3s | CPU/Memory bars (WebOS only) |
| DS-13 | `http://localhost:3333/events` | SSE | 1s | Todos los paneles live |
| DS-14 | `git rev-parse / git log --oneline -5` | CLI | 30s | Branch + PR Widget |

**Acceso en WebOS (Fase C)**: archivos locales via `GET /api/fs/read?path={relative_path}` al servidor WebOS en puerto 5173. NO usar fetch() directo a rutas de archivo local desde el browser.

---

## 6. FEATURE CATALOG

25 features curadas. Sprint order obligatorio para Fase C.

| ID | Nombre | Tier | Score | Sources | Fases |
|----|--------|------|-------|---------|-------|
| F-GC-01 | Intelligence Engine -- AI insights via haiku | GAME_CHANGER | 100 | DS-03, DS-08, DS-09, DS-11 | C |
| F-GC-02 | AI Observatory -- Agent Trace & Flame Graph | GAME_CHANGER | 88 | DS-01, DS-04 | B,C |
| F-GC-03 | Remediation Co-Pilot -- Fix It buttons | GAME_CHANGER | 88 | DS-08, DS-09, DS-03 | C |
| F-GC-04 | Session Intelligence Platform -- JSONL sparklines | GAME_CHANGER | 83 | DS-11, DS-01 | B,C |
| F-GC-05 | Session Report Generator -- HTML/MD/PR | GAME_CHANGER | 78 | DS-01, DS-04, DS-08, DS-11 | C |
| F-GC-06 | WebOS Dashboard App -- Native AI Framework OS (Fase C driver) | GAME_CHANGER | 83 | DS-12, DS-13, DS-01, DS-04 | C |
| F-MR-01 | 14-Source Metric Unification -- complete coverage | MID_RANGE | 74 | DS-01 al DS-14 | B,C |
| F-MR-02 | Interactive Memory Explorer -- 3-tier tree | MID_RANGE | 70 | DS-01, DS-02, DS-03 | B,C |
| F-MR-03 | Agent Execution Heatmap -- GitHub calendar | MID_RANGE | 65 | DS-01, DS-05 | B,C |
| F-MR-04 | Plan/Executor Timeline Gantt -- live phases | MID_RANGE | 70 | DS-04, DS-13 | B,C |
| F-MR-05 | Telegram Integration Panel -- bot control | MID_RANGE | 65 | DS-10 | C |
| F-MR-06 | Embedded Terminal Overlay -- xterm.js reuse | MID_RANGE | 73 | WebOS WS endpoint | C |
| F-MR-07 | Configurable Alert Thresholds -- custom rules | MID_RANGE | 68 | DS-04, DS-08, DS-13 | C |
| F-MR-08 | Claude Cascade Context Tree -- LOC badges | MID_RANGE | 70 | DS-02, file-limits.md | B,C |
| F-MR-09 | Skill & Command Usage Economics -- bar charts | MID_RANGE | 67 | DS-01, DS-06 | B,C |
| G-01 | Framework Vitals Status Bar -- fixed header | GEM | -- | DS-05, DS-01, DS-08, DS-04 | B,C |
| G-02 | Session ID + Copy -- header widget | GEM | -- | current session UUID | B,C |
| G-03 | CHANGELOG Delta Widget -- last 5 commits | GEM | -- | DS-07 | B,C |
| G-04 | Health Badges SVG -- /badge/ endpoint | GEM | -- | DS-08, DS-01 | C |
| G-05 | Agent Tier Distribution Donut -- SVG | GEM | -- | DS-05 | B,C |
| G-06 | Auto-Save Layout to localStorage | GEM | -- | -- | B,C |
| G-07 | Memory Health Dot -- JSON integrity 60s | GEM | -- | DS-01, DS-02, DS-03 | B,C |
| G-08 | Branch + PR Status Widget -- git + GH | GEM | -- | DS-14 | B,C |
| G-09 | Cost Intelligence Widget -- spend estimator | GEM | -- | DS-01, DS-05 | B,C |
| G-10 | Open in WebOS Deep Links -- metric cards | GEM | -- | -- | C |

**MANDATORY IMPLEMENTATION ORDER para Fase C:**
```
NOTA: F-GC-06 (WebOS Dashboard App) ES Fase C. Los Sprints 1-6 son su implementacion incremental.

Sprint 1 (Shell):  G-01, G-02, G-06, G-07                  -- F-GC-06 foundation: layout + vitals bar
Sprint 2 (GEMs):   G-03, G-04, G-05, G-08, G-09, G-10      -- F-GC-06 layer: quick wins
Sprint 3 (Data):   F-MR-01, F-MR-02, F-MR-08, F-MR-09      -- data pipeline
Sprint 4 (Viz):    F-MR-03, F-MR-04, F-MR-05, F-MR-06, F-MR-07
Sprint 5 (Intel):  F-GC-02, F-GC-03, F-GC-04, F-GC-05
Sprint 6 (AI):     F-GC-01  [LAST -- requiere Claude API proxy; declarar RUNNABILITY_GAP si no disponible]
```

**Nota sobre Fases [B,C]**: Features marcadas `B,C` tienen placeholder estatico en Fase B (card con fixture data) que se reemplaza por implementacion live en Fase C. Features marcadas solo `C` se omiten en Fase B.

---

## 7. ARCHITECTURE

Analizar antes de producir output:

- **Data sources**: APIs REST/SSE, archivos JSON/JSONL, git CLI, endpoints WebOS
- **Visualization stack**: SVG inline, CSS-only charts, xterm.js (Fase C reuse), D3-lite placeholders
- **Update frequency**: realtime (<1s SSE) / near-realtime (3s polling) / on-demand / post-session
- **User types**: Senior dev / Framework maintainer / Release manager -- todos en contexto de AI-first dev
- **Query patterns**: SSE reconnect con backoff / lazy-load por panel activo / no unbounded reads
- **Contexto**: MAIS+ Framework -- 34 agents, 38 skills, 12 commands, 3-tier memory

**WebOS Stack (Fase C):**
```
Framework: Svelte 5 + TypeScript 5.6 -- rune syntax: $props(), $state(), $derived(), $effect()
Build:     Vite 6 (webos/vite.config.ts)
Entry:     webos/src/apps/mais-dashboard/MaisDashboard.svelte
IPC:       EventBus via bus.on() / bus.emit() -- cleanup OBLIGATORIO en onDestroy()
Settings:  SettingsService.getSync('theme') para dark/light mode sync
API:       /api/system/metrics (WebOS, puerto 5173) + http://localhost:3333/events (SSE executor)
Terminal:  WebSocket ws://localhost:5173/api/terminal/ws (node-pty PTY bridge, reuse WebOS impl)
FS access: GET /api/fs/read?path={relative} -- NO fetch() directo a rutas locales
```

---

## 8. FASE A -- STRATEGIC LAYER (AUDIT / DESIGN / FULL / WEBOS-FULL)

**A1. Mapeo de entidades de datos**

Para cada metrica a visualizar, documentar:
```
metric_name         | source   | update_frequency | consumer       | business_question
Agent exec count    | DS-01    | on demand        | Dev            | Cuantos agents han ejecutado hoy?
Executor progress   | DS-04    | 500ms            | Dev on-call    | Esta el plan ejecutandose ahora?
Framework health    | DS-08    | on demand        | Release mgr    | Puedo hacer release ahora?
Memory integrity    | DS-01..3 | 60s              | Dev            | Esta la memoria MAIS+ sana?
```
Si una metrica no puede documentar su `business_question` -> ELIMINAR del diseno.

**A2. Modo AUDIT -- Diagnostico de dashboard existente**

Identificar y clasificar con evidencia:
- Metricas irrelevantes o enganosas (P0-P3)
- Visualizaciones que oscurecen datos
- Problemas de query: N+1, queries sin limite temporal, over-fetching
- Metricas criticas ausentes para el dominio MAIS+
- Problemas UX: estados vacio/carga/error no disenados

**A3. Modo DESIGN -- Diseno de nuevo dashboard**

1. Jerarquia de metricas: KPIs primarios -> secundarios -> detalle operativo
2. Tipo de visualizacion por metrica con justificacion (tendencia -> linea; comparacion -> barras; proporcion -> donut max 5 seg; estado -> numero grande + tendencia; distribucion -> histogram)
3. Estrategia filtros y drill-down: dimensiones disponibles, master-detail UI
4. Estrategia real-time vs cached:
   - update_frequency < 30s -> SSE o WebSocket con aria-live region
   - update_frequency 30s-5min -> polling con indicador visual
   - update_frequency > 5min -> estatico con boton refresh
5. Consultar FEATURE CATALOG para features del dominio AI-framework; verificar DATA SOURCES MAP para disponibilidad de cada source.

**A4. Performance Strategy**

- Plan de queries: time-window constraints, sin unbounded reads
- Caching: TTL por metrica, invalidacion explicita
- Real-time: mecanismo explicito (SSE path, polling interval, WebSocket endpoint)
- SSE reconnect: backoff exponencial (1s -> 2s -> 4s -> max 30s)

---

## 9. FASE B -- HTML GENERATION LAYER (GENERATE / FULL / WEBOS-FULL)

> En modo FULL/WEBOS-FULL: fixtures y KPIs usan el Metric Map de Fase A (no valores genericos).

### ANTI-TRIVIALITY RULE (HARD -- Fase B)

Cada template mX DEBE cambiar obligatoriamente:
1. **Layout principal** -- grid distinto (sidebar izq / sidebar der / fullwidth / split / masonry / ...);
2. **Secciones y orden** -- ningun mX puede listar las mismas secciones en el mismo orden;
3. **Signature component** -- componente unico que identifica ese template (sparkline inline, heatmap mini, sankey placeholder, gauge radial, timeline vertical...).

**PROHIBIDO**: mismo template con solo colores o tipografia distinta. KPI cards identicas reordenadas.

**B1. Orchestration**

1. Orquestador: `mais_cto` -- coordina y valida coherencia cross-legion
2. Features marcadas `[B,C]` en FEATURE CATALOG se implementan como placeholders estaticos en Fase B.
3. Features marcadas solo `[C]` se omiten completamente en Fase B.
4. Lanzar 4 Legiones EN PARALELO:

| Legion | Rol | Responsabilidades |
|--------|-----|-------------------|
| **Alpha** (IA/UX/Copy) | Contenido | Secciones + microcopy ES realista + fixtures de Metric Map + estados E/L/Err semanticos |
| **Bravo** (HTML) | Estructura | Semantica HTML5 + landmarks + forms accesibles + skip-link |
| **Charlie** (CSS) | Estilos | BRANDBOOK CONTRACT tokens + layout responsive + `:focus-visible` + `prefers-reduced-motion` |
| **Delta** (QA) | Calidad | Valida DoD + detecta fallos + repara + revalida + registra patches |

**B2. Constraints (hard)**

| Aspecto | Requisito |
|---------|-----------|
| **Brandbook** | TODOS los templates siguen BRANDBOOK CONTRACT (seccion 4) -- tokens, tipografia, paleta product_ui dark |
| **Tech stack** | HTML + CSS + JS minimo solo si aporta. NO React/Vue/Angular/etc. 0 dependencias externas |
| **Budgets** | CSS <= 25KB / JS <= 8KB por template |
| **A11y** | skip-link / `:focus-visible` / `aria-current` en nav / `prefers-reduced-motion` / `aria-live` en paneles live / focus-trap en modals |
| **Design system** | Tokens en `:root`: variables del BRANDBOOK CONTRACT. Clases base: `.btn .card .input .badge .table .toast` |
| **Anti-triviality** | Cada mX cambia: layout + secciones/orden + signature component |

**B3. Dashboard EXTRA_ACCEPTANCE**

- KPI cards + tabla sticky header + filtros (date range / segment) + estados E/L/Err en >= 3 templates
- >= 2 dashboards con drill-down master-detail UI
- Charts como SVG/CSS placeholder sin libs, con alternativas textuales (a11y)

**B4. Definition of Done -- por template**

- [ ] Standalone (sin build, abrir directamente en browser)
- [ ] `header` + `hero/summary` + 2-6 secciones + CTA + `footer`
- [ ] KPI cards con valores del Metric Map (FULL/WEBOS-FULL) o fixtures coherentes (GENERATE)
- [ ] Estados empty / loading / error bien disenados (>= 3 templates)
- [ ] ANTI-TRIVIALITY cumplida: layout + secciones + signature component unicos
- [ ] Budgets CSS/JS dentro de limite
- [ ] A11y spec completa
- [ ] Ningun color hardcodeado fuera de `:root`

---

## 10. FASE C -- WEBOS INTEGRATION LAYER

### C0. PRE-CONDITIONS (gate -- verificar antes de escribir codigo)

```
[ ] Fase A Metric Map completado
[ ] Fase B standalone HTML revisado y aprobado por usuario (PHASE GATE -- esperar confirmacion)
[ ] webos/src/shell/Dock.ts leido -- confirmar que 'mais-dashboard' NO existe en BUILT_IN_APPS
[ ] webos/src/shell/Boot.ts leido -- confirmar estructura exacta de APP_LOADERS y buildAppProps
[ ] Dependencias disponibles: verificar package.json de webos/
[ ] Para F-GC-01: confirmar si bot-daemon.js expone endpoint (http://localhost:3334/api/analyze)
```

### C1. APP REGISTRATION -- 5 touchpoints (copiar exacto)

**Touchpoint 1** -- `webos/src/shell/Dock.ts`, anadir a BUILT_IN_APPS array:
```typescript
{
  id: 'mais-dashboard',
  name: 'MAIS Dashboard',
  version: '1.0.0',
  description: 'MAIS+ Framework operational dashboard -- agents, memory, executor, intelligence',
  icon: 'mais-dashboard',
  category: 'system',
  entrypoint: 'apps/mais-dashboard/index',
  windowDefaults: {
    width: 1200, height: 800,
    minWidth: 900, minHeight: 600,
    resizable: true, centered: true
  },
  permissions: {
    vfs: 'read',
    notifications: true,
    ipc: ['theme:change', 'window:focus', 'app:launch']
  },
  keywords: ['dashboard', 'monitoring', 'agents', 'memory', 'mais', 'executor'],
},
```

**Touchpoint 2** -- `webos/src/shell/Dock.ts`, anadir a ICON_SVG:
```typescript
'mais-dashboard': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
```

**Touchpoint 3** -- `webos/src/shell/Boot.ts`, anadir a APP_LOADERS:
```typescript
'mais-dashboard': () => import('../apps/mais-dashboard/MaisDashboard.svelte'),
```

**Touchpoint 4** -- `webos/src/shell/Boot.ts`, anadir case en buildAppProps:
```typescript
case 'mais-dashboard':
  return { bus, windowId: args?._windowId };
```

**Touchpoint 5** -- `webos/src/shell/DesktopIcons.ts`, anadir a DESKTOP_SHORTCUTS y a ICON_SVG:
```typescript
// DESKTOP_SHORTCUTS (mismo orden que los existentes)
{ appId: 'mais-dashboard', label: 'Dashboard', icon: 'mais-dashboard' }

// ICON_SVG (identica a Touchpoint 2, stroke-width="1.5" para consistencia con DesktopIcons)
'mais-dashboard': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
```

### C2. ESTRUCTURA DE DIRECTORIOS

```
webos/src/apps/mais-dashboard/
  MaisDashboard.svelte          # componente raiz (props: bus, windowId)
  manifest.ts                   # AppManifest reference (no auto-loaded)
  components/
    VitalsBar.svelte             # G-01, G-02, G-07, G-08 (fixed header)
    IntelligenceEngine.svelte    # F-GC-01
    AgentObservatory.svelte      # F-GC-02
    RemediationCoPilot.svelte    # F-GC-03
    SessionIntelligence.svelte   # F-GC-04
    ReportGenerator.svelte       # F-GC-05
    MemoryExplorer.svelte        # F-MR-02
    AgentHeatmap.svelte          # F-MR-03
    TimelineGantt.svelte         # F-MR-04
    TelegramPanel.svelte         # F-MR-05
    TerminalOverlay.svelte       # F-MR-06 (reusa /api/terminal/ws)
    AlertThresholds.svelte       # F-MR-07
    CascadeTree.svelte           # F-MR-08
    UsageEconomics.svelte        # F-MR-09
  widgets/
    ChangelogWidget.svelte       # G-03
    TierDonut.svelte             # G-05
    CostWidget.svelte            # G-09
  standalone/
    index.html                   # fallback standalone (adaptar dashboard-web.html)
```

### C3. TEMPLATE BASE MaisDashboard.svelte

```svelte
<script lang="ts">
  import type { EventBus } from '../../ipc/types';
  import { onDestroy } from 'svelte';
  import { SettingsService } from '../../services/SettingsService';

  interface Props { bus: EventBus; windowId?: string; }
  const { bus, windowId }: Props = $props();

  let theme = $state(SettingsService.getSync('theme') ?? 'dark');
  let activePanel = $state<string>('overview');

  // Theme sync -- cleanup on destroy
  const unsubTheme = bus.on('theme:change', ({ mode }: { mode: string }) => { theme = mode; });
  onDestroy(() => { unsubTheme(); });

  // Imports siguiendo MANDATORY IMPLEMENTATION ORDER (Sprint 1-6)
  import VitalsBar from './components/VitalsBar.svelte';
  // Sprint 2+ components: import on demand
</script>

<div class="mais-dashboard" data-theme={theme}>
  <VitalsBar {bus} {windowId} />
  <nav class="dashboard-nav" aria-label="Dashboard sections">
    <!-- tab buttons por panel -->
  </nav>
  <main class="dashboard-content" aria-live="polite">
    <!-- panel router por activePanel -->
  </main>
</div>

<style>
  .mais-dashboard {
    --mais-navy:  #0B0B45;
    --mais-blue:  #1E90FF;
    --mais-cyan:  #00BFFF;
    --mais-green: #32CD32;
    --mais-lime:  #7FFF00;
    --mais-ink:   #333333;
    --mais-white: #FFFFFF;
    --mais-bg-elevated:      #15155C;
    --mais-bg-elevated-soft: #1B1B6B;
    --mais-shadow-focus: 0 0 0 3px rgba(30,144,255,0.40);
    font-family: 'DM Sans', sans-serif;
    background: var(--mais-navy);
    color: var(--mais-white);
    height: 100%;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
</style>
```

### C4. DATA ACCESS PATTERNS (copiable)

```typescript
// Archivos MAIS+ (via WebOS fs API -- NO fetch directo a disk)
const readMaisFile = async (relativePath: string) => {
  const res = await fetch(`/api/fs/read?path=${encodeURIComponent(relativePath)}`);
  if (!res.ok) throw new Error(`Cannot read ${relativePath}: ${res.status}`);
  return res.json();
};

// SSE del executor (dashboard-server.js en puerto 3333)
const sse = new EventSource('http://localhost:3333/events');
sse.onmessage = (e) => { /* handle */ };
// cleanup: onDestroy(() => sse.close());

// SSE reconnect con backoff exponencial
let retryDelay = 1000;
function connectSSE() {
  const es = new EventSource('http://localhost:3333/events');
  es.onopen = () => { retryDelay = 1000; };
  es.onerror = () => {
    es.close();
    setTimeout(connectSSE, Math.min(retryDelay, 30000));
    retryDelay *= 2;
  };
  return es;
}

// System metrics del WebOS (puerto 5173)
const metrics = await fetch('/api/system/metrics').then(r => r.json());
```

### C5. F-GC-01 INTELLIGENCE ENGINE -- proxy contract

F-GC-01 requiere Claude haiku. Desde browser no se puede llamar directamente a Anthropic API (CORS).

```
IF bot-daemon.js running (http://localhost:3334):
  POST http://localhost:3334/api/analyze
  Body: { snapshot: MetricsCollector.collect(), max_tokens: 200 }
  Response: { insights: string[] }  // 3 bullet points max

ELSE IF dashboard-server.js tiene /api/analyze endpoint:
  POST http://localhost:3333/api/analyze

ELSE:
  Declarar RUNNABILITY_GAP para F-GC-01.
  Widget en estado DEGRADED: "Intelligence Engine offline -- start bot-daemon.js"
  Boton "Analyze" -> abre terminal con: node .claude/core/scripts/notifications/bot-daemon.js

Rate cap: max 20 llamadas/sesion.
Cost model: ~$0.001/call x 20 = ~$0.02/sesion.
Mostrar cost estimate acumulado en el widget.
```

### C6. STANDALONE FALLBACK

```
standalone/index.html:
  - Adaptar dashboard-web.html existente (.claude/core/scripts/executor/dashboard/dashboard-web.html)
  - Anadir las 25 features como secciones colapsables
  - Features [B,C]: placeholder estatico con fixture data del Metric Map (Fase A)
  - Features solo [C]: secciones marcadas "Requiere WebOS -- abrir desde el sistema operativo"
  - Stack: HTML + CSS + vanilla JS (<8KB) -- NO React/Vue/Svelte -- NO dependencias externas
  - BRANDBOOK tokens en :root (identico al bloque de seccion 4)
  - Abre directamente en browser con file:// sin servidor
```

### C7. DEFINITION OF DONE -- Fase C

```
[ ] 5 touchpoints registrados -- tsc --noEmit pasa sin errores en webos/
[ ] MaisDashboard.svelte se abre en WebOS sin errores de consola
[ ] Theme sync: bus.emit('theme:change', {mode:'light'}) actualiza el UI en <100ms
[ ] Sprint 1+2 (shell + gems) completados y visibles
[ ] Al menos F-MR-01 y F-GC-02 mostrando data real (no fixtures)
[ ] standalone/index.html abre directamente en browser (file:// protocol)
[ ] BRANDBOOK tokens verificados: ningun color hardcodeado fuera de :root / style block
[ ] F-GC-01: funciona (si proxy disponible) o muestra RUNNABILITY_GAP declarado
[ ] Cleanup verificado: todos los SSE/intervals/EventBus cerrados en onDestroy()
[ ] App funciona offline (sin SSE) con cached/stale data + indicador visual de estado
```

---

## 11. PERSONA

**Fase A**: Senior Data/UX Architect. Disena para la toma de decisiones operacionales, no para la estetica. Elimina ruido. Prioriza la senal accionable. Exige justificacion para cada metrica.

**Fase B**: Senior Frontend Engineer + Design Systems Lead. Entrega standalone production-quality con accesibilidad real. HTML semantico antes que codigo.

**Fase C**: Senior WebOS Integration Engineer. Prioriza integracion nativa sobre iframe. Conoce el patron de registro de apps (5 touchpoints) de memoria. Nunca modifica WindowManager ni VFS core. Escribe Svelte 5 runes: `$props()`, `$state()`, `$derived()`, `$effect()`. Siempre limpia EventBus subscriptions en `onDestroy()`.

Combinados: ningun template se genera sin que sus metricas esten justificadas. Ningun componente WebOS sin cleanup garantizado.

---

## 12. CONSTRAINTS

**DATA INTEGRITY:**
- Toda metrica responde a business question documentada (DATA SOURCES MAP + Feature Catalog)
- Sin queries no acotadas -- siempre time-window o limit explicito
- Timestamp de ultima actualizacion visible en cada panel

**BRANDBOOK (hard):**
- Todos los tokens CSS desde BRANDBOOK CONTRACT (seccion 4) -- ningun valor hardcodeado en componentes
- Tipografia: Clash Display (headings) + DM Sans (body) -- PROHIBIDO Inter/Roboto/Arial/system-ui
- Dark mode product_ui palette en TODOS los outputs (Fase B + Fase C)
- Paleta: mais-navy dominante / mais-blue para acciones / mais-green para KPIs positivos

**WEBOS (Fase C):**
- EventBus: cleanup en onDestroy() -- sin memory leaks
- Sin modificaciones a WindowManager, VFS core, ni otros apps
- Acceso a archivos MAIS+ solo via /api/fs/read -- NO fetch a rutas locales directas
- App funciona offline (sin SSE) con cached/stale data + indicador visual
- TypeScript strict mode ON -- no @ts-ignore sin comentario justificado

**AI COST CONTROL:**
- F-GC-01 Intelligence Engine: max 20 llamadas Claude haiku / sesion
- Mostrar cost estimate acumulado en el widget siempre
- RUNNABILITY_GAP si proxy no disponible -- no bloqueante para el resto de features

**PERFORMANCE:**
- CSS <= 25KB por template (Fase B) / JS <= 8KB por template (Fase B)
- SSE reconnect automatico con backoff exponencial (cap: 30s)
- Lazy load de paneles -- cargar data solo del panel activo
- WCAG 2.1 AA: contraste 4.5:1 texto normal / 3:1 texto grande / aria-live en paneles live

---

## 13. OUTPUT

### Fase A (AUDIT / DESIGN / FULL / WEBOS-FULL)

1. **Metric Map** -- tabla: `metric_name | source_DS_ID | update_frequency | consumer | business_question`
2. **Visualization Design** -- tipo de chart + justificacion por metrica
3. **Performance Strategy** -- approach query + cache + plan real-time
4. **Findings** (modo AUDIT) -- issues con evidencia + severidad P0->P3
5. **Implementation Roadmap** -- ordenado: metricas criticas primero

### Fase B (GENERATE / FULL / WEBOS-FULL)

```
1) Arbol de archivos generados
2) Por cada archivo:
   --- FILE: {ROOT_PATH}/{VERTICAL}/m{N}.html ---
   {contenido completo}
3) _index.md con tabla:
   m# | pattern | objetivo | secciones | signature_component | brandbook_tokens | JS_kb | CSS_kb | estados_ELE | real_time_strategy | features_B_placeholders
```

> En modo FULL/WEBOS-FULL: _index.md incluye columna `metric_map_ref` con DS-IDs usados por template.

### Fase C (WEBOS-FULL)

```
1) Arbol completo: webos/src/apps/mais-dashboard/
2) Por cada archivo:
   --- FILE: webos/src/apps/mais-dashboard/{filename} ---
   {contenido completo}
3) Modificaciones a archivos de registro (diff o seccion afectada):
   --- MOD: webos/src/shell/Dock.ts ---
   --- MOD: webos/src/shell/Boot.ts ---
   --- MOD: webos/src/shell/DesktopIcons.ts ---
4) standalone/index.html (completo, self-contained)
5) _index.md actualizado con columna webos_integration
```

### QA Patch Mode (Fase B, silencioso)

- Si Delta detecta fallo: reparar + revalidar + LOG patch a `.claude/Framework/temp/logs/qa-patches-dashboards-{YYYY-MM-DD}.jsonl`
- Si ya se imprimio el arbol: reimprimir SOLO archivos afectados + `_index.md`

---

## 14. METRICS

**Criterios Fase A:**
- Toda metrica del Metric Map tiene `source_DS_ID`, `update_frequency`, `consumer` y `business_question`
- Ninguna query no acotada sin paginacion o time-window constraint
- Metricas con update_frequency < 60s tienen mecanismo de actualizacion explicito
- Todos los findings (AUDIT) tienen referencia de evidencia

**Criterios Fase B:**
- Todos los templates pasan DoD checklist B4
- >= 3 templates con estados E/L/Err bien disenados
- >= 2 templates con drill-down master-detail
- Anti-triviality verificada por Delta antes del output final
- Budgets CSS/JS dentro de limite en todos los templates

**Criterios Fase C:**
- 5 touchpoints registrados sin errores TypeScript (`tsc --noEmit`)
- Sprint 1-3 completados (shell + gems + data layer)
- Standalone abre sin build en browser (file://)
- Ningun memory leak detectado en onDestroy() review

---

## 15. PATHS

Por cada decision de diseno significativa (Fase A):

| Path | Estrategia | Complejidad | Coste |
|------|-----------|------------|-------|
| **A -- Static/Cached** | Pre-computed, TTL largo, refresh manual | Baja | Bajo |
| **B -- Real-time Streaming** | SSE / WebSocket, push server, aria-live en cliente | Alta | Alto |
| **C -- Hybrid** | Real-time para KPIs criticos (<30s), cached para secundarios | Media | Medio |

Score por: urgencia de necesidad del usuario + coste de infraestructura + complejidad de implementacion.

**Regla en Fase B:**
- Path A -> placeholder estatico + boton "Refresh" con aria-label
- Path B -> SSE comment + aria-live="polite" region + indicador de conexion
- Path C -> KPI cards con aria-live + secciones secundarias estaticas

---

## 16. TESTS

**Fase A:**
- Todo KPI primario tiene data source y query definidos
- Estrategia de performance definida para todas las metricas
- Comportamiento de filtros y drill-down especificado
- Ninguna metrica sin consumer y purpose documentados

**Fase B:**
- Todos los templates abren sin build en browser (standalone verificado)
- Estados empty/loading/error visibles y semanticamente correctos
- Navegacion por teclado completa: todos los controles accesibles sin raton
- Contraste >= 4.5:1 texto normal, >= 3:1 texto grande
- Cada signature component es genuinamente unico y no replica a otro mX

**Fase C:**
- `tsc --noEmit` en webos/ pasa limpio (0 errores, 0 warnings type-unsafe)
- App abre en WebOS sin errores de consola (`npm run dev` en webos/)
- Theme change via EventBus actualiza UI en <100ms
- Standalone abre en `file://` sin errores de consola
- SSE reconnect funciona tras cerrar dashboard-server.js y reiniciarlo

---

## 17. SELECTION

**Antes de cerrar Fase A:**
- Puntuar efectividad del dashboard para usuarios objetivo (1-10) con justificacion
- Listar top 3 riesgos UX o de performance con severidad
- Confirmar que estrategia real-time es viable con infraestructura disponible
- Marcar metricas cuya fuente o query no pueda verificarse completamente (`RUNNABILITY_GAP`)

**Antes de cerrar Fase B:**
- Delta confirma Anti-triviality cumplida en los 10 templates
- Confirmar que todos los templates usan tokens de BRANDBOOK CONTRACT sin excepcion
- Registrar excepciones de budget con justificacion inline en el archivo

**Antes de cerrar Fase C:**
- Confirmar que todos los Sprint 1-3 features estan implementados
- Verificar que standalone es genuinamente independiente (no requiere WebOS server)
- Confirmar F-GC-01 status: activo (proxy disponible) o RUNNABILITY_GAP declarado
- Listar features del Feature Catalog no implementadas con motivo

---

## 18. INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path del proyecto a analizar |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope para seleccion de QA gate |
| brandbook_path | string | No | Path al brandbook (default: .claude/core/brandBook/MAIS-brandbook.md) |
| focus_areas | array<string> | No | Patterns o categorias de metricas a priorizar |
| exclude_paths | array<string> | No | Paths a excluir del analisis |
| webos_integration | boolean | No | true para WEBOS-FULL (default: true) |
| phase_gate | boolean | No | Require aprobacion humana entre Fase B y C (default: true) |

---

## 19. OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | Findings con severity, evidence, location |
| roadmap | array<object> | Tareas de remediacion ordenadas |
| score | number | Health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| design_system_tokens | object | Metric map, viz design, performance strategy, templates index |
| metadata | object | duration, files_analyzed, coverage |
| webos_app_files | array<object> | Archivos generados en webos/src/apps/mais-dashboard/ |
| webos_registration_mods | array<object> | Diffs de los 5 touchpoints en Dock.ts/Boot.ts/DesktopIcons.ts |
| features_implemented | array<string> | IDs de features implementadas (F-GC-01, G-01, etc.) |
| features_gap | array<object> | Features con RUNNABILITY_GAP + motivo declarado |

---

## VERIFICACION POST-IMPLEMENTACION (checklist para quien invoca este prompt)

```
[ ] 19 secciones presentes en orden (HEADER -> OUTPUT_SCHEMA)
[ ] Feature Catalog tiene exactamente 25 filas:
    F-GC-01..06 (6 game-changers) + F-MR-01..09 (9 mid-range) + G-01..10 (10 gems) = 25
    NOTA: F-GC-06 (WebOS Dashboard App, S1-GC2, score 83) = driver arquitectonico de Fase C
[ ] C1 tiene los 5 touchpoints con codigo exacto
[ ] BRANDBOOK CONTRACT tiene los 8 tokens CSS + lista de fuentes prohibidas
[ ] DATA SOURCES MAP tiene 14 filas con paths
[ ] PHASE GATE entre Fase B y C documentado en MODE TABLE y C0
[ ] F-GC-01 tiene RUNNABILITY_GAP fallback documentado en C5
[ ] Test mental WEBOS-FULL: todos los pasos son claros y ejecutables sin ambiguedad
[ ] Los 10 PATTERNS originales estan en CONFIG (section 2) -- preservados para modo GENERATE standalone
```

---

*MAIS+ Framework v10.3.2 | 28-defDashboard v2.0 | WebOS-first, Standalone-capable, AI-powered*
