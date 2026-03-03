# Dashboard Definitivo — Estrategia, Auditoría y Generación

**MAIS-PROMPTS v1.1** | `28-defDashboard` | Fusión de advanced + ultra + operational/06

---

## MODE (obligatorio al inicio — elige uno)

| Modo | Qué hace | Output |
|------|----------|--------|
| `AUDIT` | Audita dashboard existente. Solo Fase A. | Metric Map + Findings P0-P3 + Roadmap |
| `DESIGN` | Diseña nuevo dashboard. Solo Fase A. | Metric Map + Visualization Design + Performance Strategy |
| `GENERATE` | Genera 10 templates HTML/CSS/JS. Solo Fase B. | File tree + archivos + _index.md |
| `FULL` | Fase A → Fase B encadenadas. El Metric Map de A alimenta los fixtures de B. | Todo lo anterior en secuencia |

> **FULL es el modo definitivo**: ningún template HTML se genera sin haber completado el Metric Map. Los fixtures (`Revenue: $2.4M`) usan las métricas reales definidas en Fase A, con sus fuentes y frecuencias.

---

## CONFIG (solo aplica en GENERATE / FULL)

```
ROOT_PATH   = .claude/templates/html/ultra
VERTICAL    = dashboards
BRANDBOOK   = .claude/core/brandBook/MAIS-brandbook.md
PATTERNS    = Executive overview | Product analytics | Sales CRM | Marketing performance |
              Finance P&L | Operations/Logistics | Customer support | Security/Monitoring |
              HR/People | Project/Delivery
MODE        = FULL                    ← EDITAR
DOMAIN      = product_ui              ← product_ui | marketing
TARGET_ORG  = [describe organización o dominio del dashboard]
```

---

## ANTI-TRIVIALITY RULE (HARD — Fase B)

Cada template mX DEBE cambiar obligatoriamente:
1. **Layout principal** — grid distinto (sidebar izq / sidebar der / fullwidth / split / masonry / ...);
2. **Secciones y orden** — ningún mX puede listar las mismas secciones en el mismo orden;
3. **Signature component** — un componente único que identifica ese template (sparkline inline, heatmap mini, sankey placeholder, gauge radial, timeline vertical...).

**PROHIBIDO**: mismo template con solo colores o tipografía distinta.
**PROHIBIDO**: KPI cards idénticas reordenadas.

---

## MISSION

Diseñar, auditar o generar dashboards que sean simultáneamente:
- **Métricamente justificados** — cada métrica responde a una pregunta de negocio o operacional específica;
- **Técnicamente sólidos** — sin queries no acotadas, con estrategia explícita para datos real-time;
- **Visualmente diferenciados** — layouts y signature components únicos por pattern;
- **Accesibles** — WCAG 2.1 AA, operables por teclado, estados vacío/carga/error bien diseñados.

---

## ARCHITECTURE

Analizar antes de producir output:

- **Data sources**: APIs REST/GraphQL, bases de datos, streams (Kafka/Redis), endpoints cloud monitoring
- **Visualization stack**: charts actuales o propuestos (tipo librería, SVG/canvas, placeholders)
- **Update frequency**: real-time (<5s), near-real-time (5s-60s), polling (1-5min), estático (>5min)
- **User types y sus necesidades informacionales**: ejecutivo / analista / operativo / externo
- **Query patterns existentes**: N+1, queries no acotadas, over-fetching, índices ausentes
- **Contexto de negocio**: dominio (SaaS / ecommerce / fintech / HR / ops), KPIs críticos, audiencia

---

## INSTRUCTIONS

### FASE A — STRATEGIC LAYER (AUDIT / DESIGN / FULL)

**A1. Mapeo de entidades de datos**

Para cada métrica a visualizar, documentar:
```
metric_name   | source          | update_frequency | consumer     | business_question
MRR           | stripe_api      | daily            | CEO          | ¿Crece el negocio MoM?
Error rate    | datadog_stream  | real-time (<5s)  | SRE on-call  | ¿Está el sistema sano ahora?
```
- Si una métrica no puede documentar su `business_question` → ELIMINAR del diseño.

**A2. Modo AUDIT — Diagnóstico de dashboard existente**

Identificar y clasificar con evidencia:
- Métricas irrelevantes o engañosas (P0-P3)
- Visualizaciones que oscurecen datos en lugar de clarificarlos
- Problemas de query performance: N+1, queries sin límite temporal, over-fetching
- Métricas críticas ausentes para el dominio
- Problemas UX: vistas saturadas, filtros ausentes, sin drill-down, estados vacíos no diseñados

**A3. Modo DESIGN — Diseño de nuevo dashboard**

1. **Jerarquía de métricas**: KPIs primarios → secundarios → detalle operativo
2. **Tipo de visualización por métrica** con justificación:
   - Tendencia temporal → línea / área
   - Comparación categórica → barras horizontales
   - Proporción → donut (máx 5 segmentos)
   - Estado instantáneo → gauge / número grande + tendencia
   - Distribución → histogram
   - Correlación → scatter
   - Tabla densa → sticky header + sort + filtros
3. **Estrategia de filtros y drill-down**: dimensiones disponibles, master-detail UI, parámetros de URL
4. **Estrategia real-time vs cached por métrica**:
   - update_frequency < 30s → SSE o WebSocket con aria-live region
   - update_frequency 30s-5min → polling con indicador visual de actualización
   - update_frequency > 5min → estático con botón manual refresh
5. **Mínimo 2 opciones** por cada decisión de diseño significativa; seleccionar la más viable

**A4. Performance Strategy**

- Plan de queries: índices requeridos, time-window constraints, paginación
- Caching: TTL por métrica, invalidación
- Real-time: mecanismo explícito (websocket endpoint, SSE path, polling interval)
- Sin queries no acotadas en ningún dashboard

---

### FASE B — GENERATION LAYER (GENERATE / FULL)

> En modo FULL: los fixtures y KPIs de mX usan el Metric Map de Fase A (no valores genéricos).

**B1. Orchestration**

1. Orquestador: `mais_master_orchestrator` — coordina y valida coherencia cross-legion
2. Aplicar skills disponibles según necesidad
3. Lanzar 4 Legiones EN PARALELO, totalmente simultáneas:

| Legion | Rol | Responsabilidades |
|--------|-----|-------------------|
| **Alpha** (IA/UX/Copy) | Contenido | Secciones + microcopy ES realista + fixtures basados en Metric Map + estados E/L/Err semánticos + narrativa de KPI |
| **Bravo** (HTML) | Estructura | Semántica HTML5 + landmarks + forms accesibles + componentes reutilizables + skip-link |
| **Charlie** (CSS) | Estilos | `:root` tokens + layout system responsive + dark-mode opcional + `:focus-visible` + `prefers-reduced-motion` |
| **Delta** (QA) | Calidad | Valida criterios DoD + detecta fallos + repara + revalida + registra patches |

**B2. Constraints (hard)**

| Aspecto | Requisito |
|---------|-----------|
| **Brandbook** | m1–m5: `BRANDBOOK` estricto (tokens, tono, botones, tipografía) · m6–m10: premium libre pero coherente, no trivial |
| **Tech stack** | HTML + CSS + JS mínimo solo si aporta · NO React/Vue/Angular/etc · 0 dependencias externas (si rompes esto: comentar motivo + alternativa local) |
| **Budgets** | CSS ≤ 25KB · JS ≤ 8KB · por template |
| **A11y** | skip-link · `:focus-visible` · `aria-current` en nav · `prefers-reduced-motion` · `<label>` explícito en inputs · `aria-describedby` en errores · focus-trap en modals (Esc + restore focus) · `aria-live` en toasts y actualizaciones real-time · orden de tab correcto |
| **Design system** | Tokens obligatorios en `:root`: `--color-*` `--text-*` `--space-*` `--radius-*` `--shadow-*` · Clases base compartidas en TODOS: `.btn` `.card` `.input` `.badge` `.table` `.toast` `.modal` |
| **Anti-triviality** | Cada mX cambia: layout principal + secciones/orden + signature component (ver regla al inicio) |

**B3. Dashboard EXTRA_ACCEPTANCE** (de `_standard.md`)

- KPI cards + 1 tabla sticky header UI + filtros (date range / segment) + estados empty/loading/error en ≥ 3 templates
- ≥ 2 dashboards con drill-down master-detail UI
- Charts como SVG/CSS placeholder sin libs, con alternativas textuales (a11y)

**B4. Definition of Done — por template**

- [ ] Standalone (sin build, abrir directamente en browser)
- [ ] `header` + `hero/summary` + 2–6 secciones + CTA + `footer`
- [ ] KPI cards con valores del Metric Map (modo FULL) o fixtures coherentes al pattern (modo GENERATE)
- [ ] Estados empty / loading / error bien diseñados (≥ 3 templates)
- [ ] ANTI-TRIVIALITY cumplida: layout + secciones + signature component únicos
- [ ] Budgets CSS/JS dentro de límite
- [ ] A11y spec completa
- [ ] No queries no acotadas en comentarios/documentación inline

---

## STANDARDS

**Métricas**
- Toda métrica responde a una pregunta de negocio u operacional documentada; si no puede documentarse, se elimina
- Ninguna métrica de decoración: si no impulsa una decisión, fuera
- Jerarquía visual coherente: KPI primario > secundario > detalle

**Performance de queries**
- Sin queries no acotadas en dashboards
- Datos real-time tienen mecanismo de actualización explícito
- Estrategia de caché definida para métricas con update_frequency < 60s

**Código generado**
- Lenguaje visual consistente en todas las secciones del dashboard
- Tokens de diseño centralizados en `:root`, nunca valores hardcoded en componentes
- Componentes base reutilizables con las mismas clases en todos los templates

**Auditoría**
- Cada finding tiene evidencia referenciada
- Severidad P0 (crítico/bloqueante) → P3 (mejora menor)

---

## PERSONA

**Fase A**: Senior Data/UX Architect. Diseña para la toma de decisiones, no para la estética.
Elimina ruido. Prioriza la señal accionable. Exige justificación para cada píxel de dashboard.

**Fase B**: Senior Frontend Engineer + Design Systems Lead. Entrega implementaciones standalone
production-quality con accesibilidad real, no decorativa. Escribe HTML semántico antes que código.

Combinados: ningún template se genera sin que sus métricas estén justificadas.

---

## REQUIREMENTS

**Funcionales**
- Cobertura completa de métricas para el dominio / pattern
- Tipos de visualización correctos por naturaleza de dato
- Filtros funcionales (UI, no backend) con estados vacío y error
- Drill-down master-detail en ≥ 2 templates (modo GENERATE/FULL)

**No funcionales**
- Plan de performance de queries (Fase A) / budgets CSS+JS (Fase B)
- Estrategia real-time definida por métrica
- Layout responsive mobile-first
- WCAG 2.1 AA: contraste, navegación teclado, lectores de pantalla

**Obligatorios**
- Cada métrica justificada (Fase A) o coherente con el pattern (Fase B standalone)
- Anti-triviality rule cumplida en cada mX
- QA patch log registrado si hay correcciones

---

## OUTPUT

### Fase A (AUDIT / DESIGN / FULL)

1. **Metric Map** — tabla con: `metric_name | source | update_frequency | consumer | business_question`
2. **Visualization Design** — tipo de chart + justificación por métrica
3. **Performance Strategy** — approach de query + caché + plan real-time
4. **Findings** (modo AUDIT) — issues con evidencia + severidad P0→P3
5. **Implementation Roadmap** — ordenado: métricas críticas primero

### Fase B (GENERATE / FULL)

```
1) Árbol de archivos generados
2) Por cada archivo:
   --- FILE: {ROOT_PATH}/{VERTICAL}/m{N}.html ---
   {contenido completo}
3) _index.md con tabla:
   m# | pattern | objetivo | secciones | signature_component | brandbook | JS | budgets_css | budgets_js | estados_ELE | real_time_strategy
```

> En modo FULL: el _index.md incluye columna `metric_map_ref` que referencia las métricas de Fase A usadas en cada template.

### QA Patch Mode (Fase B, silencioso)

- Si Delta detecta fallo: reparar + revalidar + LOG patch a `.claude/Framework/temp/logs/qa-patches-dashboards-{YYYY-MM-DD}.jsonl`
- Si ya se imprimió el árbol: reimprimir SOLO archivos afectados + `_index.md`

---

## METRICS

Criterios de aceptación — fase estratégica:
- Toda métrica del Metric Map tiene `source`, `update_frequency`, `consumer` y `business_question` documentados
- Ninguna query no acotada sin paginación o time-window constraint
- Métricas con update_frequency < 60s tienen mecanismo de actualización explícito
- Todos los findings (modo AUDIT) tienen referencia de evidencia
- Estrategia de performance cubre todas las métricas con update_frequency < 5min

Criterios de aceptación — generación:
- Todos los templates pasan DoD checklist B4
- ≥ 3 templates con estados E/L/Err bien diseñados
- ≥ 2 templates con drill-down master-detail
- Anti-triviality verificada por Delta antes del output final
- Budgets dentro de límite en todos los templates

---

## PATHS

Por cada decisión de diseño significativa (Fase A):

| Path | Estrategia | Complejidad | Coste |
|------|-----------|------------|-------|
| **A — Static/Cached** | Pre-computed, TTL largo, refresh manual | Baja | Bajo |
| **B — Real-time Streaming** | WebSocket / SSE, push server, aria-live en cliente | Alta | Alto |
| **C — Hybrid** | Real-time para KPIs críticos (update<30s), cached para secundarios | Media | Medio |

Score por: urgencia de necesidad del usuario + coste de infraestructura + complejidad de implementación.

**Regla de aplicación en Fase B (GENERATE/FULL)**:
- Path A → placeholder estático + botón "Refresh" con aria-label
- Path B → SSE/WS comment + aria-live="polite" region + indicador de conexión
- Path C → combinar: KPI cards con aria-live + secciones secundarias estáticas

---

## TESTS

**Fase A — acceptance criteria del plan**:
- Todo KPI primario tiene data source y query definidos
- Estrategia de performance definida para todas las métricas
- Comportamiento de filtros y drill-down especificado
- Ninguna métrica sin consumer y purpose documentados
- Comportamiento bajo volumen pico de datos considerado

**Fase B — acceptance criteria de los templates**:
- Todos los templates abren sin build en browser (standalone verificado)
- Estados empty/loading/error visibles y semánticamente correctos
- Navegación por teclado completa: todos los controles accesibles sin ratón
- Contraste de color ≥ 4.5:1 en texto normal, ≥ 3:1 en texto grande
- Cada signature component es genuinamente único y no replica a otro mX

---

## SELECTION

Antes de cerrar (Fase A):
- Puntuar efectividad del dashboard para sus usuarios objetivo (1-10) con justificación
- Listar top 3 riesgos UX o de performance con severidad
- Confirmar que la estrategia real-time es viable con la infraestructura disponible
- Marcar cualquier métrica cuya fuente o query no pueda verificarse completamente (`RUNNABILITY_GAP`)

Antes de cerrar (Fase B):
- Delta confirma Anti-triviality cumplida en los 10 templates (layout + secciones + signature)
- Confirmar que m1–m5 usan tokens de BRANDBOOK sin excepción
- Confirmar que m6–m10 son premium y no trivialmente distintos de m1–m5
- Registrar cualquier excepción de budget con justificación inline en el archivo

---

## INPUT_SCHEMA

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| project_path | string | Yes | Root path of the project to analyze |
| scope | enum(poc,mvp,mvp+,production,enterprise) | No | Project scope for QA gate selection |
| brandbook_path | string | No | Path to brand book file (defaults to .claude/core/brandBook/MAIS-brandbook.md) |
| focus_areas | array<string> | No | Specific dashboard patterns or metric categories to prioritize |
| exclude_paths | array<string> | No | Paths to exclude from analysis |

## OUTPUT_SCHEMA

| Field | Type | Description |
|-------|------|-------------|
| findings | array<object> | List of findings with severity, evidence, location |
| roadmap | array<object> | Ordered remediation tasks |
| score | number | Overall health/quality score (1-10) |
| risk_level | enum(critical,high,medium,low) | Production readiness risk |
| design_system_tokens | object | Metric map, visualization design, performance strategy, generated templates index |
| metadata | object | Execution metadata: duration, files_analyzed, coverage |

*MAIS+ Framework v10.2.2 | 28-defDashboard | Fusion: advanced + ultra + operational/06*
