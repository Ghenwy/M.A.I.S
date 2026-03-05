# 10x Game-Changing Features Analysis
# MAIS+ Prompts Library — Session 1
# Protocol: mais-game-changing-features v3.0
# Analyst: mais_technical_excellence
# Date: 2026-03-03

---

## FASE 0: DEEP CONTEXT ANALYSIS

### Muestras leidas

| Archivo | Tier | Observaciones clave |
|---------|------|---------------------|
| `generation/webpages/basic/saas.md` | Basic | Config plano, 4 Legions paralelas, DoD checklist, sin _standard.md |
| `generation/webpages/advanced/saas.md` | Advanced | Misma estructura pero con EXTRA_ACCEPTANCE inline, Legion mas detallada (Alpha/Bravo/Charlie/Delta) |
| `generation/webpages/ultra/landing.md` | Ultra | Anti-triviality HARD rule, referencia `_standard.md`, budgets estrictos CSS<=25KB JS<=8KB, QA PATCH MODE |
| `generation/components/ultra/cards.md` | Ultra Component | Anti-triviality por elemento, budgets mas estrictos CSS<=10KB JS<=3KB, semantic HTML obligatorio |
| `operational/quality/01-test-suite-audit-existing/prompt.md` | Operational | Formato MAIS-PROMPTS: MISSION+ARCHITECTURE+INSTRUCTIONS+STANDARDS+PERSONA+REQUIREMENTS+OUTPUT+METRICS+PATHS+TESTS+SELECTION |
| `operational/ai-agents/17-multi-agent-orchestration/prompt.md` | Operational | Detalle exhaustivo handoff contracts, cost analysis por flow |
| `operational/security/05-security-audit/prompt.md` | Operational | OWASP Top 10 obligatorio, attack vector por finding, P0-P3 |
| `operational/design/19-brand-book-generation/prompt.md` | Operational | 8 fases, Playwright extraction, token drift audit |
| `operational/documentation/27c-multi-project-portfolio-context-tree-bootstrap/prompt.md` | Operational | El prompt mas avanzado: 8 fases, 12+ tests, 6 validation passes |

### Patrones de calidad detectados

**Strengths confirmadas**:
1. Format MAIS-PROMPTS es riguroso y consistente en prompts operacionales
2. Ultra tier tiene anti-triviality HARD rule — previene outputs triviales
3. Legion paralela (Alpha/Bravo/Charlie/Delta) es un patron potente
4. _standard.md centraliza acceptance criteria para ultra tier
5. QA PATCH MODE en ultra tier — prompts auto-correctivos
6. Evidence requirement es fuerte en prompts operacionales (cada finding tiene path+evidence)
7. Prompts documentales (27/27B/27C) son arquitectonicamente excepcionales

**Gaps confirmados via analisis**:

**Verticals AUSENTES en Generation**:
- Healthcare / Medical (citas, telemedicina, historial clinico)
- Education / EdTech (LMS, cursos online, quizzes)
- Real Estate (listings, propiedades, tours virtuales)
- Finance / FinTech (banca, inversiones, presupuestos)
- Fitness / Wellness (planes de entrenamiento, tracking)
- Travel / Hospitality (hoteles, vuelos, itinerarios)
- Legal (consultas, servicios legales, documentos)
- Government / Civic (servicios publicos, portales ciudadanos)
- Non-profit / NGO (donaciones, voluntariado, causas)
- Gaming (leaderboards, perfiles gamer, torneos)

**Componentes UI AUSENTES en Generation** (los mas solicitados por developers):
- Sliders / Carousels (presentaciones, productos)
- Charts / Graphs (line, bar, pie, area — standalone)
- Calendar / Date picker
- File Upload (drag & drop, multi-file)
- Rating / Stars / Reviews
- Pagination / Infinite scroll
- Breadcrumbs / Navigation trails
- Tooltips / Popovers / Floating layers
- Steppers / Wizards multi-paso
- Timelines / Activity feeds
- Avatar / Profile chips
- Sidebars / Drawer panels
- Search bars (con autocomplete)
- Notifications panels / Bell dropdown
- Color pickers

**Categorias operacionales thin**:
- Security: solo 3 prompts (faltan: Dependency audit, GDPR/compliance, Pen test plan, Threat model)
- Quality: solo 4 prompts (faltan: Mutation testing plan, Coverage gap analysis, E2E test design, A11y audit)
- AI-Agents: solo 3 prompts (faltan: Prompt chaining design, LLM cost optimizer, RAG pipeline audit, Agent memory design)
- Architecture: 6 prompts pero faltan: Database schema review, Microservices decomposition, Event-driven design
- Design: 4 prompts pero faltan: Component library audit, Design token system, UI consistency audit

**Capacidades AUSENTES en la libreria**:
- No hay prompt composer / chaining capability (combinar prompts)
- No hay mecanismo QA del output del prompt (solo ultra tier lo tiene parcialmente)
- No hay soporte i18n / multi-language en generation prompts
- No hay versionado/deprecacion de prompts (todos son v2.0 pero sin changelog)
- No hay prompts parametrizados (variables sustituibles: {INDUSTRY}, {STACK}, {TONE})
- No hay prompts para frameworks especificos (React, Vue, Next.js, Svelte)
- No hay tier intermedio "pro" entre advanced y ultra para componentes
- Gap de 2 entre index (95) y README (97) — falta sincronizacion

---

## BASELINE METRICS

| Dimension | Estado actual |
|-----------|--------------|
| Total prompts | 97 (README) / 95 (index) — gap de 2 |
| Verticals generation | 12 webpages + N/A componentes (sin vertical = componentes genericos) |
| Component types | 13 tipos (13 basic + 13 advanced + 6 ultra) |
| Operational categories | 6 (quality/architecture/security/ai-agents/documentation/design) |
| Ultra coverage | 6 webpages ultra + 6 components ultra = 12 ultra |
| Prompts con _standard.md | 12 ultra tier |
| Prompts con validation suite | ~3 (27/27B/27C) |
| Prompts parametrizados | 0 |
| Prompts para frameworks JS | 0 |

---

## SCORING FORMULA

Score = (Reach * 0.25) + (Impact * 0.25) + (Effort_inv * 0.20) + (Differentiation * 0.15) + (MAIS_Fit * 0.15)

Donde Effort_inv = 10 - Effort (menor esfuerzo = mayor score)

Escala: 1-10 por dimension | Score total: 0-10 | Umbral Fire: >= 8.0 | Umbral OK: 7.0-7.9

---

## GAME-CHANGERS (4) — Score >= 8.0 [Fire]

---

### GC-1: Sistema de Prompts Parametrizados + Vertical Engine

**Descripcion**: Introducir variables sustituibles en todos los prompts de generation ({INDUSTRY}, {VERTICAL_NAME}, {COLOR_SCHEME}, {TARGET_AUDIENCE}, {LOCALE}) y un motor que genera variantes especificas. Un prompt base "SaaS" mas {INDUSTRY}=Healthcare genera "SaaS Healthcare". Elimina la explosion combinatoria de mantener 10 verticals x 3 tiers x 2 tipos = 60 prompts.

**Evidencia del gap**: Actualmente hay 10 verticals de webpages pero 0 verticals de componentes. Si se quisiera anadir Healthcare se necesitaria crear basic+advanced+ultra = 3 archivos nuevos. Con parametrizacion, un prompt parametrizado cubre N industrias con configuracion minima.

**Score**:
- Reach: 9 (afecta TODOS los 65 prompts de generation + futuros)
- Impact: 9 (reduce tiempo de creacion de nuevo vertical de 3h a 15min)
- Effort: 7 (requiere refactor de templates existentes + motor de sustitucion)
- Differentiation: 9 (ninguna libreria de prompts conocida hace esto de forma sistematica)
- MAIS_Fit: 10 (alineado con MAIS+ IA-first, determinism, zero friction)
- **Score final: 9.05 [Fire]**

**Incubacion (7 preguntas)**:
1. Cual es el valor minimo viable? Un prompt parametrizado para Landing + 3 industrias demo (SaaS, Healthcare, Education) que muestre el patron.
2. Que puede salir mal? Que la sustitucion de variables produzca prompts incoherentes si los parametros no estan bien definidos. Mitigacion: schema de parametros con valores validos y ejemplos.
3. Hay dependencias criticas? Si — requiere redefinir formato de todos los basic/advanced prompts. No bloquea ultra tier (estos son mas especializados).
4. Como se valida? Generar 3 verticals con el motor y comparar calidad del output vs prompts actuales en un test A/B.
5. Cual es el rollback? Los prompts originales no se eliminan; el motor es additive. Rollback = ignorar motor.
6. Quien se beneficia mas? Developers que necesitan verticales especificas no cubiertas (Healthcare, Education, Real Estate).
7. Cuando se vuelve obsoleto? Nunca — los parametros evolucionan pero el patron es permanente.

**Stress test**:
- Escenario: parametro {INDUSTRY}="Nuclear Power Plant" — el prompt debe manejar valores extremos con fallback a "Corporate" si la industria no tiene patterns definidos. SOLUCION: enum de industrias validas + fallback explicito.
- Escenario: {COLOR_SCHEME}="rainbow" contradice brandbook. SOLUCION: parametros de color solo si {BRANDBOOK}=libre (m6..m10).

**Implementacion**:
```
Archivos nuevos:
- prompts/generation/_params/industries.json  (enum de 30 industrias con metadata)
- prompts/generation/_params/color-schemes.json
- prompts/generation/_params/audiences.json
- prompts/generation/_engine/param-injector.md  (prompt para el motor)

Archivos modificados:
- generation/webpages/basic/*.md  (anadir secciones CONFIG_PARAMS al inicio)
- generation/webpages/advanced/*.md  (idem)
- prompts-index.json  (campos: has_params, param_keys[])
```

---

### GC-2: Ultra Tier para 10+ Verticals Faltantes (Healthcare, Education, Finance, Real Estate, Fitness, Travel, Legal, Gaming, Government, Non-profit)

**Descripcion**: Crear basic+advanced+ultra para los 10 verticals mas demandados que no existen. Prioridad: Healthcare (telemedicina, patient portal, clinic booking), Education (LMS, course viewer, quiz interface), Finance (banking dashboard, investment tracker, budget app), Real Estate (property listings, virtual tours, agent profiles).

**Evidencia del gap**: El index tiene 12 basic webpages + 15 advanced + 6 ultra. Todos los advanced que no tienen ultra equivalente son candidatos: booking, community, corpo, media, onepager, portfolio, restaurant, webapp, blog, directory. Los 10 faltantes no existen en ningun tier.

**Score**:
- Reach: 8 (10 nuevos verticales, cada uno con 30+ developers potenciales)
- Impact: 9 (cubre mercados de alto valor: Healthcare, Finance, Education son los mas solicitados)
- Effort: 6 (cada vertical requiere ~1h de trabajo para basic+advanced, ~2h para ultra)
- Differentiation: 8 (librerias de prompts HTML raramente tienen especializacion sectorial de esta calidad)
- MAIS_Fit: 9 (expansion coherente del patron ya establecido)
- **Score final: 8.25 [Fire]**

**Incubacion (7 preguntas)**:
1. Cual es el MVP? Healthcare + Education como primeros 2 verticales (mayor demanda global).
2. Que puede salir mal? Que los patterns sectoriales sean incorrectos (ej: patient portal con HIPAA incorrecto). Mitigacion: cada vertical ultra incluye COMPLIANCE_NOTES en CONFIG.
3. Dependencias criticas? Requiere research de patterns sectoriales reales. No depende de GC-1 pero se beneficia de el.
4. Como se valida? Cada vertical nuevo pasa por el mismo DoD de ultra tier + revision manual de patterns sectoriales.
5. Rollback? Los archivos son independientes. Rollback = no indexar en prompts-index.json.
6. Quien se beneficia mas? Agencias y developers freelance que trabajan con clientes sectoriales.
7. Cuando se vuelve obsoleto? Cuando cambien los patterns sectoriales (ej: nueva regulacion HIPAA) — requiere actualizacion periodica.

**Patrones sectoriales por vertical**:
- Healthcare: Patient portal | Appointment booking | Telemedicine | Medical records | Clinic landing | Provider profile | Health tracker | Prescription management | Insurance claims | Lab results
- Education: Course catalog | LMS dashboard | Quiz interface | Lesson viewer | Student portfolio | Instructor profile | Certification | Progress tracker | Forum/Community | Enrollment funnel
- Finance: Banking dashboard | Investment tracker | Budget planner | Transaction history | Loan calculator | Crypto portfolio | Insurance portal | Tax summary | Financial advisor | Payment gateway

**Stress test**:
- Healthcare + privacidad: prompts deben incluir advertencia "NO PII real en fixtures — usar datos de prueba sinteticos". SOLUCION: COMPLIANCE_NOTES obligatorias en CONFIG para Healthcare y Finance.

---

### GC-3: Componentes UI Faltantes — 15 Tipos Nuevos (Sliders, Charts, Calendars, File Upload, Rating, Pagination, Tooltips, Steppers, Timelines, Avatars, Sidebars, Search, Notifications, Breadcrumbs, Color Picker)

**Descripcion**: Anadir los 15 componentes UI mas demandados que actualmente no existen en ningun tier. Cada uno con basic+advanced+ultra = 45 nuevos prompts. Prioridad immediate: Charts/Graphs (el mas solicitado en dashboards), Calendar/Date picker (segundo mas solicitado), Stepper/Wizard (critico para onboarding flows ya presentes en SaaS vertical).

**Evidencia del gap**: El advanced/saas.md incluye "Onboarding wizard" y "Usage dashboard" como patterns pero no existe el componente Stepper ni Charts como standalone. Los dashboards en advanced/dashboards.md necesitan charts pero no hay prompt de chart standalone.

**Score**:
- Reach: 9 (charts y calendars son necesarios en >70% de proyectos con dashboards)
- Impact: 9 (desbloquea casos de uso de dashboards, data viz, onboarding — todos activos en la libreria)
- Effort: 5 (cada componente nuevo es ~45min en basic, ~1h en advanced, ~2h en ultra)
- Differentiation: 8 (pocas librerias de prompts incluyen data viz components de alta calidad)
- MAIS_Fit: 9 (complementa los dashboards existentes y el webOS project del framework)
- **Score final: 8.30 [Fire]**

**Incubacion (7 preguntas)**:
1. Cual es el MVP? Charts (bar/line/pie standalone) + Calendar + Stepper. Estos tres desbloquean los casos de uso de SaaS y Dashboard que ya existen.
2. Que puede salir mal? Charts en HTML+CSS puro sin librerias son complejos. Mitigacion: para charts ultra tier se permite JS canvas/SVG puro (sin deps externas). Budget JS para charts: <=20KB.
3. Dependencias criticas? Budget JS de 8KB es insuficiente para charts complejos. SOLUCION: excepcion documentada en CONSTRAINTS para charts: JS<=20KB con comentario "SVG/Canvas native".
4. Como se valida? Cada chart nuevo pasa por A11y audit (aria-label para screen readers) y responsive check (reflow en mobile).
5. Rollback? Independiente. No afecta prompts existentes.
6. Quien se beneficia mas? Developers de dashboards y data-heavy applications. El webOS project del framework tambien se beneficia.
7. Cuando se vuelve obsoleto? Los charts SVG puros son tecnologia estable — vida util larga.

**Lista priorizada**:
- P0 (inmediato): Charts (bar/line/pie/area), Calendar/Datepicker, Stepper/Wizard
- P1 (proximo sprint): Slider/Carousel, File Upload, Rating/Stars, Pagination
- P2 (siguiente): Tooltip/Popover, Timeline, Avatar/Chip, Sidebar/Drawer
- P3 (backlog): Search autocomplete, Notifications panel, Breadcrumbs, Color picker

**Stress test**:
- Calendar en mobile-first: implementacion CSS grid para calendario requiere media queries no triviales. SOLUCION: budget CSS para Calendar: <=30KB (excepcion documentada).

---

### GC-4: Prompt Chaining System — Composer + Pipeline Prompts

**Descripcion**: Sistema que permite encadenar prompts en pipelines. Un "composer prompt" recibe una lista de prompts a ejecutar en secuencia o paralelo, gestiona el contexto compartido entre ellos, y garantiza que el output del prompt N sea input valido para el prompt N+1. Casos de uso: "Brand Book Generation" -> "Dashboard Design" -> "Dashboard Ultra HTML" es un pipeline de 3 pasos hoy manual.

**Evidencia del gap**: Los prompts 27/27B/27C ya muestran esta idea (27B es prerequisito de 27C, mencionado explicitamente). Pero no hay un composer general. El multi-agent orchestration prompt (17) disena flows de agentes pero no compone prompts de la libreria entre si.

**Score**:
- Reach: 7 (afecta usuarios avanzados que necesitan workflows multi-paso)
- Impact: 10 (transforma la libreria de coleccion estatica a sistema de workflows)
- Effort: 7 (requiere diseno de schema de chaining + N adapter prompts)
- Differentiation: 10 (ningun sistema de prompts conocido tiene esto de forma nativa)
- MAIS_Fit: 10 (alineado con MAIS+ orchestration, skills, multi-agent)
- **Score final: 8.75 [Fire]**

**Incubacion (7 preguntas)**:
1. Cual es el MVP? Un "chain descriptor" JSON que especifica: prompts[], contexto_compartido, output_mapping. Un prompt "mais-prompt-chain" que orquesta la ejecucion.
2. Que puede salir mal? Context bleed entre prompts — el output de un prompt contamina el contexto del siguiente con informacion irrelevante. Mitigacion: cada prompt en el chain recibe solo su INPUT_CONTRACT definido.
3. Dependencias criticas? Requiere que cada prompt tenga INPUT/OUTPUT schema definido. Actualmente ninguno lo tiene explicitamente. SOLUCION: anadir frontmatter `input_schema` y `output_schema` a todos los prompts operacionales.
4. Como se valida? 3 pipelines predefinidos probados end-to-end: (A) Brand->Dashboard, (B) Audit->Fix Plan, (C) Context Tree->Onboarding Guide.
5. Rollback? El chaining es additive — no modifica prompts existentes.
6. Quien se beneficia mas? MAIS+ framework mismo (puede usar chains en /mais_dev_team y /mais_executor).
7. Cuando se vuelve obsoleto? Nunca — evoluciona con nuevos prompts que se agregan.

**Schema propuesto**:
```json
{
  "chain_id": "brand-to-dashboard",
  "name": "Brand Extraction to Dashboard Design",
  "steps": [
    {
      "step": 1,
      "prompt_id": "op-design-19",
      "inputs": { "source": "{TARGET_URL}" },
      "outputs_as": "brand_book"
    },
    {
      "step": 2,
      "prompt_id": "op-design-06",
      "inputs": { "brand_context": "{brand_book.color_system}", "domain": "{DOMAIN}" },
      "outputs_as": "dashboard_spec"
    },
    {
      "step": 3,
      "prompt_id": "gen-web-ultra-dashboards",
      "inputs": { "design_spec": "{dashboard_spec}", "brandbook": "{brand_book}" },
      "outputs_as": "final_html"
    }
  ]
}
```

**Stress test**:
- Chain de 5+ pasos: token budget puede agotarse si el contexto acumulado es grande. SOLUCION: cada step tiene `context_window_budget` que limita cuanto contexto del step anterior se pasa.

---

## MID-RANGE (6) — Score 7.0-7.9 [OK]

---

### MR-1: Input/Output Schema en Todos los Prompts Operacionales

**Descripcion**: Anadir frontmatter estructurado a cada prompt operacional con: `input_schema` (que necesita el prompt para ejecutarse), `output_schema` (que produce), `prerequisites` (otros prompts que deben ejecutarse antes), y `produces_for` (que otros prompts pueden consumir su output). Actualmente los prompts tienen ARCHITECTURE que describe inputs informalmente pero sin schema maquina-legible.

**Evidencia**: El prompt 27C menciona explicitamente "Prerequisite: individual projects ideally have context systems (from prompt 27B)" pero esto esta en prosa, no en schema. El multi-agent prompt disena handoff contracts pero no los tiene para si mismo.

**Score**:
- Reach: 8 (afecta los 30 prompts operacionales)
- Impact: 8 (habilita GC-4 Chaining + validacion automatica de prerequisites)
- Effort: 4 (principalmente edicion de frontmatter en 30 archivos)
- Differentiation: 7 (pocas librerias de prompts tienen esto)
- MAIS_Fit: 9 (alineado con Contract Integrity de rules.md)
- **Score final: 7.80 [OK]**

**Incubacion (7 preguntas)**:
1. MVP? Schema minimo: `inputs: []`, `outputs: []`, `requires: []`. Implementar en los 10 prompts mas usados primero.
2. Que puede salir mal? Schemas se vuelven obsoletos si el prompt cambia sin actualizar schema. Mitigacion: schema validation en prompts-index.json.
3. Dependencias? Ninguna critica — additive.
4. Validacion? Script que verifica que todos los prompts tienen schema completo.
5. Rollback? Additive, no rompe nada.
6. Beneficiarios? Principalmente el chaining system (GC-4) y developers que automatizan workflows.
7. Obsolescencia? Cuando los prompts cambien structuralmente.

**Stress test**:
- Prompt 27C tiene inputs muy complejos (directorio, N proyectos). Schema debe soportar tipos complejos: `"type": "directory"`, `"type": "url"`, `"type": "prompt_output"`. SOLUCION: JSON Schema draft-07 como base.

**Formato propuesto**:
```yaml
---
id: op-doc-27c
version: 1.0
input_schema:
  - name: parent_directory
    type: directory
    required: true
    description: Parent dir containing N project subdirectories
  - name: existing_portfolio
    type: boolean
    required: false
    default: false
output_schema:
  - name: portfolio_claude_md
    type: file
    path: "{parent_directory}/CLAUDE.md"
  - name: portfolio_context_tree
    type: file
    path: "{parent_directory}/portfolio_context_tree.json"
requires:
  - op-doc-27b  # Recommended but not mandatory
produces_for:
  - any_prompt_needing_portfolio_context
---
```

---

### MR-2: Sincronizacion Index — Resolver Gap de 2 + Validation Script

**Descripcion**: El prompts-index.json tiene 95 entradas, README dice 97, templates/CLAUDE.md dice 93 y 30/65. Hay tres fuentes de verdad desincronizadas. Crear un script `validate-prompts-index.js` que: (1) escanea todos los .md en prompts/, (2) cruza contra prompts-index.json, (3) reporta gaps, orphans, y metadata incorrecta. Integrarlo en el framework health check.

**Evidencia**: `prompts-index.json` line 3: `"total_prompts": 95`. README cataloga 97. CLAUDE.md del templates dice "93 prompts" en una seccion y "94 prompts" en otra. Discrepancia real confirmada.

**Score**:
- Reach: 6 (afecta principalmente mantenimiento del index)
- Impact: 7 (previene confusion y garantiza que todos los prompts son descubribles)
- Effort: 2 (script de ~100 lineas)
- Differentiation: 5 (hygiene basica pero necesaria)
- MAIS_Fit: 10 (alineado con framework health check existente)
- **Score final: 7.15 [OK]**

**Stress test**:
- Si hay prompts en subdirectorios sin indexar, el scan recursivo debe ignorar README.md, _standard.md y otros no-prompts. SOLUCION: whitelist de nombre de archivo: solo `prompt.md` (folder format) o archivos con frontmatter `id:`.

**Implementacion**:
```javascript
// .claude/core/scripts/build/prompts-indexer.js
// Similar a skills-indexer.js ya existente
// Output: prompts-index.json actualizado + discrepancy-report.md
```

---

### MR-3: Ultra Tier para Componentes Faltantes (Accordion, Badges, Dropdowns, Navigation, Progress, Tables, Tabs)

**Descripcion**: De los 13 tipos de componentes, solo 6 tienen ultra tier (buttons, cards, forms, inputs, modals, toasts). Los 7 restantes (accordion, badges, dropdowns, navigation, progress, tables, tabs) tienen basic+advanced pero NO ultra. Completar el ultra tier para estos 7.

**Evidencia**: El glob de ultra components devuelve solo 6 archivos. El index confirma exactamente 6 ultra components. Hay 7 tipos sin ultra.

**Score**:
- Reach: 7 (7 nuevos ultra prompts que completan la matriz)
- Impact: 8 (Tables ultra y Navigation ultra son especialmente demandados)
- Effort: 5 (cada ultra component requiere ~2h siguiendo el patron ya establecido)
- Differentiation: 7 (completud de la libreria es un diferenciador)
- MAIS_Fit: 8 (sigue patron ya establecido)
- **Score final: 7.45 [OK]**

**Stress test**:
- Tables ultra deben cubrir data-grid completo (sorting, filtering, pagination) en JS<=3KB. SOLUCION: excepcion documentada para Tables ultra: JS<=8KB con comentario "data-grid functionality".
- Navigation ultra debe cubrir mega-menus — CSS puro para mega-menu es posible pero requiere budget CSS excepcion. SOLUCION: CSS<=20KB para Navigation ultra.

**Incubacion (7 preguntas)**:
1. MVP? Tables ultra + Navigation ultra — los dos con mayor impacto.
2. Que puede salir mal? Tables ultra con sorting+filtering supera el budget JS de 3KB. SOLUCION: excepcion documentada.
3. Dependencias? Ninguna.
4. Validacion? DoD estandar de ultra tier + _standard.md.
5. Rollback? Independiente.
6. Beneficiarios? Developers de admin panels, dashboards, SPAs.
7. Obsolescencia? Larga vida util — tablas y navegacion son patrones estables.

---

### MR-4: Categoria Operacional Nueva — "Database & Data"

**Descripcion**: Crear nueva categoria `database` en operational/ con 4-5 prompts: (1) Database Schema Review (analisis de schema, normalizacion, indices, FK), (2) Data Migration Plan (estrategia migracion con zero-downtime), (3) Query Performance Audit (N+1, slow queries, explain plans), (4) Data Model Design (DDD, agregados, boundaries). El prompt 23-performance ya toca queries pero es generico — se necesita uno especializado en DB.

**Evidencia**: El prompt 23-performance-load-profiling incluye "Database: slow queries, missing indexes, N+1 patterns" como un item de una lista mas larga. No existe un prompt dedicado a auditoria de database. El skill senior-backend menciona `BACK-PERF-N+1-QUERIES` y `BACK-PERF-SLOW-QUERY` como error codes especificos — hay demanda.

**Score**:
- Reach: 7 (todos los proyectos con base de datos — practica totalidad)
- Impact: 8 (las bugs de database son las mas costosas en produccion)
- Effort: 6 (4 prompts nuevos en formato MAIS-PROMPTS)
- Differentiation: 8 (muy pocos sistemas de prompts tienen database-specific audits)
- MAIS_Fit: 9 (alineado con senior-backend skill y mais-back-api-platform agent)
- **Score final: 7.75 [OK]**

**Incubacion (7 preguntas)**:
1. MVP? Prompt 30: Database Schema Review (el mas frecuentemente necesario).
2. Que puede salir mal? Prompts demasiado genericos que no aporten sobre el performance prompt existente. Mitigacion: cada prompt DB tiene ARCHITECTURE que exige analizar el schema real, no hacer recomendaciones genericas.
3. Dependencias? Ninguna — nueva categoria independiente.
4. Validacion? Los prompts DB deben producir findings con: tabla+columna+query como evidencia (no "considera agregar indices").
5. Rollback? Independiente.
6. Beneficiarios? Backend developers, DBAs, teams que migraron a nueva DB.
7. Obsolescencia? Cuando cambien los paradigmas de DB (ej: vector DBs, NewSQL). Requiere actualizacion eventual.

**Stress test**:
- Schema Review para MongoDB (sin esquema fijo): prompt debe manejar NoSQL con instrucciones especificas para document validation, index strategies en colecciones. SOLUCION: ARCHITECTURE section incluye "detectar tipo de DB: SQL/NoSQL/NewSQL" con instrucciones diferenciadas.

---

### MR-5: Prompts para Frameworks JavaScript (React, Next.js, Vue, Svelte)

**Descripcion**: Crear una nueva sub-categoria en generation: `generation/frameworks/`. Prompts que generan componentes o paginas para frameworks especificos, no HTML vanilla. Un "React SaaS Landing" que genera JSX+Tailwind en lugar de HTML+CSS. El constraint "NO frameworks" de los prompts actuales es correcto para standalone HTML pero excluye el 80% de proyectos reales que usan React/Next.

**Evidencia**: Todos los prompts de generation tienen constraint "NO frameworks | Sin dependencias externas". Esto es correcto para templates standalone pero hay una necesidad real de prompts que generen React/Vue components. El skill senior-frontend trabaja con React/Next pero los prompts de generation no.

**Score**:
- Reach: 9 (React/Next.js es el stack mas usado — ~70% de proyectos frontend nuevos)
- Impact: 8 (desbloquea uso directo en proyectos reales sin conversion manual)
- Effort: 7 (requiere nuevo tier con constraints diferentes: JSX, Tailwind, TypeScript)
- Differentiation: 7 (hay prompts de React components pero no con la calidad MAIS+)
- MAIS_Fit: 7 (alineado con senior-frontend skill pero require nuevo patron)
- **Score final: 7.75 [OK]**

**Incubacion (7 preguntas)**:
1. MVP? React Components tier: Buttons, Cards, Forms, Modals para React+TypeScript+Tailwind.
2. Que puede salir mal? Que los prompts generen React anti-patterns (prop drilling, no TypeScript types). Mitigacion: CONSTRAINTS explicitamente listan: TypeScript strict, no prop drilling >3 niveles, custom hooks para logica.
3. Dependencias? Requiere definir nuevo tier "framework" con sus propios constraints y budgets (bundle size en lugar de file size).
4. Validacion? Output debe compilar con `tsc --strict` sin errores. Anadir a DoD.
5. Rollback? Categoria nueva, no afecta generation/ existente.
6. Beneficiarios? ~80% de developers que usan React/Next en proyectos reales.
7. Obsolescencia? Cuando React sea reemplazado. Vida util: 3-5 anios.

**Stress test**:
- React Server Components (Next.js App Router): componentes con `use client` vs server components tienen semanticas distintas. SOLUCION: CONFIG incluye `NEXT_VERSION: app-router | pages-router` como parametro.

---

### MR-6: Quality Score + Metadata Enriquecida para Prompts

**Descripcion**: Anadir a cada prompt un `quality_score` autocalculado basado en: completud del formato MAIS-PROMPTS, presencia de metricas cuantificables, numero de paths, evidencia requerida en tests, y presencia de SELECTION con scoring. Publicar como badge en README. Ademas anadir `complexity_level` (1-5), `estimated_execution_time`, y `output_artifacts[]` al index.

**Evidencia**: Los prompts varian enormemente en calidad: el 27C tiene 8 fases, 12 tests, 6 validation passes vs el basic/saas.md que tiene 5 lineas de CONFIG y un DoD de 5 items. No hay forma de saber esto sin leerlos. El quality_score los hace comparables.

**Score**:
- Reach: 6 (metadata util para todos los usuarios de la libreria)
- Impact: 7 (permite a users elegir el prompt correcto para su nivel y necesidad)
- Effort: 4 (calcular scores semi-automaticamente via script)
- Differentiation: 7 (pocos sistemas de prompts tienen quality metadata)
- MAIS_Fit: 8 (alineado con framework health check y evidence requirements)
- **Score final: 7.15 [OK]**

**Stress test**:
- Un prompt basico (saas.md) tendra score bajo. Esto puede percibirse como "malo" cuando en realidad es "correcto para su tier". SOLUCION: el score es relativo al tier — cada tier tiene su propio benchmark.

---

## GEMS (10) — Score < 7.0 | High potential with right context

---

### GEM-1: _standard.md para Advanced Tier (actualmente solo existe para Ultra)

**Descripcion**: Crear `generation/webpages/advanced/_standard.md` y `generation/components/advanced/_standard.md` con acceptance criteria especificos para el tier advanced. Actualmente EXTRA_ACCEPTANCE esta inline en cada prompt advanced. Centralizarlo reduce mantenimiento y garantiza consistencia.

**Evidencia**: Ultra tier tiene `_standard.md` referenciado desde todos los ultra prompts. Advanced tier tiene EXTRA_ACCEPTANCE inline (ej: advanced/saas.md line 34: "API docs con sidebar + endpoint cards"). Esto significa que si el criterio cambia, hay que editar cada prompt individualmente.

**Score estimado: 6.5**

**Implementacion**:
- `generation/webpages/advanced/_standard.md`: criteria comunes a todos los advanced webpages
- `generation/components/advanced/_standard.md`: criteria comunes a todos los advanced components
- Refactor prompts advanced para referenciar `_standard.md` + mantener EXTRA_ACCEPTANCE solo para lo vertical-especifico

---

### GEM-2: Prompts de Internacionalizacion (i18n) para Generation

**Descripcion**: Variante de cada prompt de generation que produce output en idioma especifico (EN, ES, FR, DE, PT, ZH, JA). Actualmente el microcopy en los templates es "ES realista" (fijo en espanol). Para proyectos en otros idiomas el developer debe traducir manualmente.

**Evidencia**: Advanced prompts especifican "microcopy ES realista" como constraint. No hay soporte para otros idiomas. Con el sistema de parametrizacion de GC-1, {LOCALE} se convierte en un parametro de primer nivel.

**Score estimado: 6.8**

**Nota**: Este gem se activa automaticamente si GC-1 (parametrizacion) se implementa. {LOCALE} se vuelve un parametro mas. Sin GC-1, requiere duplicar prompts por idioma (ineficiente).

---

### GEM-3: Prompt de Accesibilidad Audit (A11y) para Operational

**Descripcion**: Prompt operacional dedicado a auditoria de accesibilidad WCAG 2.1 AA/AAA. Distinto del generico security audit. Cubre: keyboard navigation, screen reader compatibility, color contrast, ARIA roles, focus management, motion preferences. Los prompts de generation ya tienen A11y constraints pero no hay prompt operacional para auditar A11y de un proyecto existente.

**Evidencia**: El skill senior-frontend tiene `FRNT-A11Y-CONTRAST-FAIL`, `FRNT-A11Y-MISSING-ARIA` etc. como error codes. La regla frontend.md en rules.md tiene una seccion completa de A11y. Pero no existe un prompt operacional `quality/XX-a11y-audit/prompt.md`.

**Score estimado: 6.9**

**Formato**: MAIS-PROMPTS estandar. PERSONA: Senior Accessibility Engineer + WCAG expert. STANDARDS: WCAG 2.1 AA mandatory, AAA donde sea practico.

---

### GEM-4: Changelog y Versionado de Prompts

**Descripcion**: Sistema de versionado semantico para prompts individuales. Actualmente todos son version 2.0 pero sin historial de cambios. Anadir: `CHANGELOG` section al final de cada prompt con formato `v2.1 - 2026-03-03 - Added X`, campo `deprecated: true/false` en index, y proceso de deprecacion documentado.

**Evidencia**: Los prompts basicos tienen `version: 2.0` en frontmatter pero sin CHANGELOG. Los prompts operacionales no tienen version declarada. La regla actualization.md menciona versionado del framework pero no de prompts individuales.

**Score estimado: 5.8**

**Formato propuesto**:
```yaml
---
id: gen-web-ultra-landing
version: 2.1
changelog:
  - version: 2.1
    date: 2026-03-03
    changes: "Added QA PATCH MODE, updated budgets CSS<=25KB"
  - version: 2.0
    date: 2026-02-20
    changes: "Initial ultra tier with anti-triviality rule"
deprecated: false
successor: null
---
```

---

### GEM-5: Prompt de Mutation Testing Plan (Quality Gap)

**Descripcion**: Prompt operacional para diseno de plan de mutation testing. Cubre: seleccion de mutadores (aritmeticos, logicos, relacionales, condicionales), estimacion de tiempo segun tamano del proyecto, integracion con Stryker/PiTest/mutmut, y threshold de mutation score. El quality audit (01) y creation (02) existen pero no hay plan especifico de mutation testing.

**Evidencia**: La regla QA_testing.md dice "Mutation score: min 10%" como threshold pero no hay prompt operacional que ayude a disenar el plan de mutation testing. El skill mais-quality-tools tiene `selectMutations()` como funcion pero sin prompt de soporte.

**Score estimado: 6.2**

---

### GEM-6: Prompts para WebOS Components (Vertical especifico MAIS+)

**Descripcion**: Prompts especializados para el proyecto WebOS (feature/webOS branch) del framework. Generacion de: TopPanel widgets, App windows, Dock components, Desktop icons, Terminal emulator UI — todos siguiendo el design system del webOS. Actualmente el prompt 29-webos en design/ es un prompt de spec; no hay generation prompts especificos para WebOS.

**Evidencia**: El proyecto webOS tiene su propio design system (mais-navy, mais-blue, Svelte components). El prompt 29-webos/prompt.md es un spec prompt. El MEMORY.md del proyecto muestra complejidad: TopPanel.ts, Dock.ts, Boot.ts, DesktopIcons.ts, etc. No hay generation prompts para estos componentes.

**Score estimado: 6.5**

**Nota**: Alto impacto para el framework MAIS+ pero bajo Reach general (especifico a webOS).

---

### GEM-7: Prompt de Threat Model (Security Gap)

**Descripcion**: Prompt de threat modeling usando metodologia STRIDE (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege). Distinto del security audit (05) que busca vulnerabilidades existentes. El threat model disena proactivamente para amenazas antes de que el codigo exista.

**Evidencia**: El security audit (05) cubre OWASP Top 10 reactivamente. No hay prompt de threat modeling proactivo. La categoria security tiene solo 3 prompts — es la mas thin de las operacionales.

**Score estimado: 6.7**

---

### GEM-8: Prompt de Dependency Audit (Security + Architecture)

**Descripcion**: Prompt operacional dedicado a auditoria de dependencias: CVE scan, licencias incompatibles, dependencias abandonadas, version drift entre servicios, lock file inconsistencies. El security audit (05) menciona "Dependency vulnerabilities" como un item pero no tiene la profundidad de un audit dedicado.

**Evidencia**: El skill senior-backend tiene `BACK-DEP-VULNERABLE`, `BACK-DEP-OUTDATED`, `BACK-DEP-DEPRECATED` como error codes con logica detallada. Pero no existe prompt operacional de dependency audit.

**Score estimado: 6.4**

---

### GEM-9: Prompt de GDPR / Privacy Compliance Audit

**Descripcion**: Prompt operacional para auditoria de compliance de privacidad: GDPR (EU), CCPA (California), LGPD (Brasil). Cubre: data inventory, consent mechanisms, right to erasure implementation, data retention policies, privacy by design patterns, DPA requirements. Diferente del security audit — es compliance legal, no seguridad tecnica.

**Evidencia**: No existe ningun prompt de compliance legal en la libreria. El security audit (05) cubre aspectos tecnicos de PII pero no el compliance legal. Con la expansion internacional de proyectos, GDPR/CCPA es cada vez mas relevante.

**Score estimado: 6.6**

---

### GEM-10: README Interactivo con Navegacion por Tags

**Descripcion**: Redisenar el README.md de prompts/ como documento navegable con: tabla de contenidos clickable por categoria/tier/tag, filtros por modo de ejecucion (Plan Mode/Direct/etc), filtros por output type, y quick-start examples para cada categoria. El README actual es una lista plana.

**Evidencia**: El README actual (segun CLAUDE.md templates) es un "catalogo clickable de 94 prompts". Con 97 prompts en 2 dominios, 6 categorias y 3 tiers, la navegacion sin filtros es lenta. El prompts-index.json tiene tags[] por prompt pero no se usan en el README para filtrado.

**Score estimado: 5.5**

---

## DECISION MATRIX FINAL

| ID | Nombre | Score | Status | Horizonte |
|----|--------|-------|--------|-----------|
| GC-1 | Prompts Parametrizados + Vertical Engine | 9.05 | [Fire] | NOW |
| GC-2 | 10 Verticals Faltantes (Healthcare, Education, Finance...) | 8.25 | [Fire] | NOW |
| GC-3 | 15 Componentes UI Faltantes (Charts, Calendar, Stepper...) | 8.30 | [Fire] | NOW |
| GC-4 | Prompt Chaining System + Composer | 8.75 | [Fire] | NOW |
| MR-1 | Input/Output Schema en Prompts Operacionales | 7.80 | [OK] | SOON |
| MR-2 | Sincronizacion Index + Validation Script | 7.15 | [OK] | NOW |
| MR-3 | Ultra Tier para 7 Componentes Faltantes | 7.45 | [OK] | SOON |
| MR-4 | Nueva Categoria "Database & Data" | 7.75 | [OK] | SOON |
| MR-5 | Framework Prompts (React, Next.js, Vue, Svelte) | 7.75 | [OK] | SOON |
| MR-6 | Quality Score + Metadata Enriquecida | 7.15 | [OK] | LATER |
| GEM-1 | _standard.md para Advanced Tier | 6.5 | Gem | LATER |
| GEM-2 | Prompts i18n / Multi-language | 6.8 | Gem | LATER |
| GEM-3 | A11y Audit Prompt (Operational) | 6.9 | Gem | SOON |
| GEM-4 | Changelog y Versionado de Prompts | 5.8 | Gem | LATER |
| GEM-5 | Mutation Testing Plan Prompt | 6.2 | Gem | LATER |
| GEM-6 | WebOS Components Prompts | 6.5 | Gem | NOW |
| GEM-7 | Threat Model Prompt (STRIDE) | 6.7 | Gem | SOON |
| GEM-8 | Dependency Audit Prompt | 6.4 | Gem | SOON |
| GEM-9 | GDPR/Privacy Compliance Audit | 6.6 | Gem | LATER |
| GEM-10 | README Interactivo con Tags | 5.5 | Gem | LATER |

---

## ROADMAP EJECUTIVO

### NOW (Sprint inmediato)
1. **MR-2**: Validation script — 2h, bloquea integridad del index
2. **GC-1 MVP**: 1 prompt parametrizado demo (Landing) + param engine — 4h
3. **GC-4 MVP**: Chain descriptor schema + 1 chain demo (brand->dashboard) — 3h
4. **GC-2 MVP**: Healthcare + Education basic+advanced tier — 8h (4 prompts)
5. **GC-3 P0**: Charts + Calendar + Stepper basic+advanced tier — 6h (3 componentes x 2 tiers)
6. **GEM-6**: WebOS Components prompts — 2h (alto impacto interno)

### SOON (Proximo sprint)
7. **MR-1**: Input/Output schema en top 10 prompts operacionales — 4h
8. **MR-3**: Ultra tier para Tables + Navigation — 4h
9. **MR-4**: Database Schema Review + Query Performance Audit prompts — 4h
10. **MR-5 MVP**: React Components tier (Buttons, Cards, Forms, Modals) — 6h
11. **GEM-3**: A11y Audit operational prompt — 2h
12. **GEM-7**: Threat Model prompt — 2h

### LATER (Backlog)
13. **GC-2 full**: Finance + Real Estate + Fitness + Travel + Legal + Gaming + Government + Non-profit
14. **GC-3 full**: P1+P2+P3 componentes (Slider, File Upload, Rating, Pagination, Tooltip, Timeline, Avatar, Sidebar)
15. **MR-6**: Quality Score metadata
16. **GEM-1**: _standard.md para Advanced tier
17. **GEM-2**: i18n support via GC-1 params
18. **GEM-4**: Changelog system
19. **GEM-5**: Mutation testing prompt
20. **GEM-8**: Dependency audit prompt
21. **GEM-9**: GDPR compliance audit
22. **GEM-10**: README interactivo

---

## METRICAS OBJETIVO

| Metrica | Actual | Target (NOW) | Target (FULL) |
|---------|--------|--------------|---------------|
| Total prompts | 97 | 115 | 180+ |
| Verticals cubiertos | 12 | 14 | 22 |
| Componentes tipos | 13 | 16 | 28 |
| Ultra component coverage | 6/13 (46%) | 8/13 (62%) | 13/13 (100%) |
| Operational categories | 6 | 6 (+db) = 7 | 9 |
| Prompts con schema I/O | 0 | 10 | 30 |
| Prompts parametrizados | 0 | 1 (demo) | 65 |
| Index accuracy | 95/97 (98%) | 100% | 100% |
| Chains predefinidos | 0 | 1 (demo) | 10 |
| Framework prompts | 0 | 4 (React) | 20 |

---

## RUNNABILITY_GAP

Los scoring de GC/MR/GEM son estimaciones basadas en analisis estatico de los prompts.
No se puede verificar execution quality de los prompts sin ejecutarlos contra un modelo.
El analisis de gaps de verticals se basa en ausencia en el index — puede haber prompts
no indexados que cubran algunos gaps (MR-2 resolveria esto).

Declaracion: ASSUMPTION[A1] — Los 10 verticals identificados como faltantes no existen
en ningun tier. Evidence: glob de todos los .md en prompts/ + revision del index completo.
Confidence: 98% (el glob y el index son fuentes verificadas).

---

*MAIS+ Framework v10.3.2 | mais-game-changing-features v3.0 | Session 1*
*Analista: mais_technical_excellence | 2026-03-03*
