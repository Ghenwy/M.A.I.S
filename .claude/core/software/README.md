# WebOS | MAIS+ Framework v10.3.2

Web Operating System de grado profesional construido sobre MAIS+ Design System.
Stack: Vanilla TypeScript WM + Svelte 5 apps + Vite 6 + CSS Custom Properties.

---

## Indice de Documentos

| # | Archivo | Descripcion |
|---|---------|-------------|
| 01 | 01-architecture.md | Technical Architecture Document: stack decisions, module structure, VFS API, IPC EventBus, WM state, App Manifest |
| 02 | 02-tokens.css | MAIS Token File completo: light/dark mode, estructurales, animaciones, tipografia, keyframes, glass utilities |
| 03 | 03-apps/01-file-explorer.md | File Explorer spec: layout, VFS integration, keyboard shortcuts, estados |
| 04 | 03-apps/02-terminal.md | Terminal spec: comandos, tab completion, ANSI colors, VFS integration |
| 05 | 03-apps/03-text-editor.md | Text Editor spec: syntax highlight 8 lenguajes, multi-tab, find/replace |
| 06 | 03-apps/04-image-viewer.md | Image Viewer spec: zoom 10%-800%, slideshow, GPU-only transforms |
| 07 | 03-apps/05-calculator.md | Calculator spec: Standard/Scientific, keyboard input, history 20 entradas |
| 08 | 03-apps/06-system-monitor.md | System Monitor spec: CPU ring, memory bars, process list virtual, mini mode |
| 09 | 04-components.md | Component Library Plan: 13 componentes con TypeScript interfaces, variants, tokens |
| 10 | 05-roadmap.md | Implementation Roadmap Phases 0-8 con acceptance tests y quality gates |
| 11 | 06-risks.md | Risk Register: 5 technical + 3 performance + 3 brand compliance risks |

---

## SELECTION ANSWERS

### Stack
- **Path C confirmado**: Window Manager/Shell en Vanilla TypeScript strict. Apps en Svelte 5 runes.
- Rationale: WM necesita acceso directo al DOM a 60fps sin VDOM overhead. Apps se benefician de reactividad compile-time de Svelte.

### VFS
- **Path C confirmado**: IndexedDB primario -> localStorage fallback -> memory fallback.
- Pre-flight probe en boot: write test en IDB con timeout 500ms antes de declarar disponibilidad.

### Shadow DOM
- **Path B para apps**: cada app en su propio Shadow DOM para isolacion de estilos.
- **Path A para OS shell**: shell sin Shadow DOM para herencia directa de tokens desde :root.

### Token Completeness
- **SI**: 02-tokens.css cubre todas las superficies. --os-* en :root heredan a todo el arbol DOM.
- Apps Svelte usan :host overrides para variables shadow-isolated.

### 60fps Drag
- **SI verificable**: transform: translate3d() exclusivamente (no layout thrashing).
- will-change: transform solo durante drag activo (add on pointerdown, remove on pointerup).
- pointer capture para events fuera del viewport.
- RAF con delta throttle en drag handlers.

### VFS Fallback Coverage

| Escenario | Nivel Activo | Persistencia | Nota |
|-----------|-------------|--------------|------|
| IDB disponible | IndexedDB | Si, permanente | Modo nominal |
| IDB bloqueado (private mode / ITP) | localStorage | Si, sesion | Capacidad limitada a ~5MB |
| IDB + localStorage bloqueados | Memory | No, solo sesion | Warning visible al usuario |

### Top 3 Riesgos Tecnicos
1. Z-index stacking context fragmentation (backdrop-filter crea nuevo stacking context)
2. IPC EventBus memory leaks (window components sin cleanup de listeners)
3. IndexedDB availability silenciosa (private browsing, Safari ITP, Firefox strict)

### Top 3 Riesgos Brand Compliance
1. Marketing token contamination (#6DBE45 vs #32CD32 green variants mezclados)
2. Light mode regression (dark mode recibe mayoria de atencion en testing)
3. Token drift bajo Svelte scoped styles (inline redefinitions de --os-*)

### Scores
- **Visual Ambition**: 8.5/10 (glass morphism dual-mode + animated WM + professional apps)
- **Implementation Complexity**: 8.0/10 (Shadow DOM isolation + VFS + IPC + 60fps constraint)

### Decision Final
**YES con condiciones**: Proceder con implementacion.
Condicion obligatoria: glass effects y dual-mode (light/dark) verificados y aprobados en Phase 0 antes de continuar con Phase 1.
Si Phase 0 falla en glass verification: simplificar a solid surfaces y re-evaluar.

---

*WebOS | MAIS+ Framework v10.3.2 | Branch: feature/webOS*
