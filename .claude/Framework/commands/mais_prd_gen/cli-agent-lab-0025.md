# PRD — MAIS+ Agent Lab v1.0

**Behavioral Evaluation + RSI Auto-Improvement Loop "VIGILANT EMERALD"**

---

| Campo | Valor |
|-------|-------|
| **Project ID** | `cli-agent-lab-0025` |
| **Scope** | Enterprise |
| **Version** | 1.0.0 |
| **Branch** | `feature/agent-lab` (desde `master`) |
| **Issue tracking** | https://github.com/Ghenwy/M.A.I.S/issues/74 |
| **Research** | 15 papers verificados — ver Issue #74 Comment 1/5 |
| **Confianza** | 0.92 | **Calidad PRD** | 91/100 |
| **Timeline total** | 50h IA (enterprise) — Phase 1+2+3+4 |
| **Generado** | 2026-03-10 | **Generator** | mais_prd_gen v3.1 |

---

## Ventaja Competitiva

Ningun framework open-source ni academico combina **los cuatro elementos siguientes** en un sistema unificado:

1. Evaluacion behavioral (lo que el agente *hace*) vs evaluacion estatica (lo que el .md *dice*)
2. Gap-metric autenticidad `behavioral_score - static_score` como señal de mejora
3. RSI loop con Bellman utility scoring y memory pruning (MemRL 2601.03192)
4. Proteccion VIGIL de CORE_IDENTITY en jerarquia multi-nivel Challenger/Master/Diamond/Emerald

> *Research exhaustivo en Issue #74 Comment 1/5 — 15 papers, patrones RSI, anti-patrones confirmados con evidencia academica.*

---

## Vision y Objetivo

El sistema de eval actual (ITER-1..4) mide lo que el agente **dice** que puede hacer. Este PRD define la construccion de lo que falta:

```
ITER-1..4 estatico:  agente promete → score = 83 (B)
ITER-5 behavioral:   agente ejecuta → score = 71 (D)
gap = -12 →  "over-promising" → RSI target: mejorar MEMORY.md
```

o el inverso:

```
ITER-4 estatico:  83
ITER-5 behavioral: 91
gap = +8 → "under-documented" → RSI target: enriquecer MEMORY.md con capacidades reales
```

**Principio fundamental**: No se mejora en produccion. Se mejora en un entorno controlado, la mejora se valida por score, y solo entonces se despliega via commit a `agent-memory/[agent]/MEMORY.md`.

> *Arquitectura completa en Issue #74 Comment 3/5 y Comment 4/5.*

---

## Estado Actual del Framework (Baseline 2026-03-10)

| Tier | Agentes | Avg Score | Grade | Bottleneck Principal |
|------|---------|-----------|-------|---------------------|
| Challenger (mais_cto) | 1 | 85 | A | td=85 |
| Master (7) | 7 | 89 | A-S | td=85, cq=84-95 |
| Diamond (12) | 12 | 92 | S-S+ | td=90, near-optimal |
| **Emerald (14)** | **14** | **83-87** | **B-A** | **td=65 UNIVERSAL** |

**El bottleneck universal en Emerald workers es `td=65/100`**. Technical Depth mide:
- `scoreSpecializationDepth` — densidad keywords dominio en SPECIALIZATION
- `crossRefs` — referencias a componentes del framework
- `hardRules.referenced` — reglas duras citadas
- `heartbeat.present` — patron heartbeat en MEMORY section
- `escalation.targetCorrect` — targets de escalacion correctos

Todos los Emerald tienen `sc=100` y `op=90`. Solo falla td. Este es el target primario del RSI Loop en ciclos iniciales.

> *Inventario completo del framework en Issue #74 Comment 2/5 — 13 subsistemas, rutas exactas, schemas de memoria.*

---

## Los 3 Sistemas

### Sistema 1 — Enhanced Eval Engine (ITER-1..6)

Extiende el pipeline existente sin modificar nada:

```
ITER-1 Static Analysis      → agent-eval-lib.js [EXISTENTE — sin cambios]
ITER-2 Contract Compliance  → agent-eval-lib.js [EXISTENTE — sin cambios]
ITER-3 Content Quality      → agent-eval-lib.js [EXISTENTE — sin cambios]
ITER-4 Benchmark+Regression → agent-eval-lib.js [EXISTENTE — sin cambios]
ITER-5 Behavioral Scenarios → rsi-eval-pipeline.js [NUEVO]
ITER-6 RSI Improvement      → rsi-loop.js [NUEVO]
```

**CLI:**
```bash
# Evaluacion completa con RSI (opt-in explicito):
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --domain=back --rsi

# Evaluacion normal sin RSI (flujo habitual sin cambios):
node .claude/core/scripts/hardening/agent-eval-autopilot.js --output text

# Solo behavioral scenarios para un dominio:
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --iter=5 --domain=qa

# Solo diagnostico, sin parchear:
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --diagnose-only
```

### Sistema 2 — RSI Loop v2.0 "VIGILANT EMERALD"

Basado en VIGIL (2512.07094) + MAR (2512.20845) + MemRL (2601.03192) + Agent-as-Judge (2410.10934) + Evo-Memory (2511.20857).

```
┌────────────────────────────────────────────────────────────────────┐
│              MAIS+ RSI LOOP v2.0 — "VIGILANT EMERALD"             │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  UNCERTAINTY GATE (antes de cualquier accion):                    │
│  ├── S+/S/A: SKIP — no accion (waste of compute)                 │
│  ├── B/C:    QUEUE — scheduled para proximo ciclo                 │
│  ├── D:      IMMEDIATE — ciclo ahora, max 3 retries              │
│  └── CR:     IMMEDIATE_ALERT — ciclo + alerta mais_cto           │
│                                                                    │
│  PHASE 1 — OBSERVE (rsi-diagnostician.js ~150 LOC)               │
│  Input:  eval-benchmark.json + eval-quality.json                  │
│  Output: rsi-diagnosis.json                                       │
│  Logic:  for each agent with grade B/C/D/CR:                     │
│            gap={sc_gap,cq_gap,td_gap,op_gap}                     │
│            worst_dimension = argmin(sc,cq,td,op)                 │
│            sub_scores = lookup from eval-quality.json            │
│                                                                    │
│  PHASE 2 — REFLECT (mais_researcher via Agent tool)              │
│  Pattern: Roses/Buds/Thorns (RBT) por agente                     │
│  Roses=dims altas / Thorns=dims bajas / Buds=oportunidades       │
│  REGLA: NO evalua su propio output (anti-ICRH)                   │
│  Output: rsi-reflections.json                                     │
│                                                                    │
│  PHASE 3 — JUDGE (mais_qa_one o mais_qa_two — rotacion)          │
│  Input:  rsi-reflections.json                                     │
│  Output: rsi-prescriptions.json                                   │
│  CRITICO: judge SIMPLE — sin planning extra ni memoria añadida   │
│  (Agent-as-Judge 2410.10934: complejidad del judge -5-8%)        │
│  td_gap>15 → "Add domain keywords + rule refs to MEMORY.md"     │
│  cq_gap>15 → "Add anti-patterns + trigger clarity to MEMORY.md" │
│  op_gap>10 → "Add orchestration hints + skills to MEMORY.md"    │
│  repeated_fail(>=3) → MAR: 4-persona review (Verifier+Skeptic   │
│                        +Logician+Creative via mais_qa_*)         │
│                                                                    │
│  PHASE 4 — WRITE ADAPTIVE SECTION (rsi-patcher.js ~120 LOC)     │
│  Target: agent-memory/[agent]/MEMORY.md EXCLUSIVAMENTE           │
│  NUNCA: agent .md files, frontmatter, secciones del agente       │
│  VIGIL GUARD: throws VIGIL_VIOLATION si target != MEMORY.md     │
│  Backup: .claude/Framework/temp/rsi-backups/ antes de escribir  │
│  Formato:                                                         │
│    ## RSI Cycle [id] — [date]                                    │
│    ### Context Added (td improvement)                            │
│    - Domain keywords: [list]                                     │
│    - Rule references: [list]                                     │
│    ### Judge: mais_qa_one | Confidence: 0.82                     │
│                                                                    │
│  PHASE 5 — VERIFY (agent-eval-autopilot.js --iteration 3,4)     │
│  Gate HARD (no exceptions):                                       │
│    delta = new_total - old_total                                  │
│    IF delta < 0: ROLLBACK + N-entry (failure pattern)            │
│    IF any_dimension_drop > 5: ROLLBACK                           │
│    IF delta >= 0 AND coherent: KEEP + P-entry                    │
│    IF delta >= 3: COMMIT + K-entry + update eval-baseline       │
│                                                                    │
│  PHASE 6 — LEARN (memory-bank-writer.js — ya existe)            │
│  Nuevo campo: utility_score (Bellman):                           │
│    u_new = u_old + 0.1 * (reward - u_old)                       │
│  frameworkMemory K-entry: {type:rsi_improvement, agent, delta,  │
│    method, utility_score}                                         │
│  maisMemory P-entry: {pattern:..., utility_score, confidence}   │
│  maisMemory N-entry: {pattern:..., avoid, utility_score:0.1-0.2}│
│  rsi-history.json: full cycle log → dashboard                    │
│                                                                    │
│  MEMORY PRUNING (rsi-memory-pruner.js ~80 LOC — semanal):       │
│  for entry in frameworkMemory + maisMemory:                      │
│    u_new = u_old + 0.1*(last_reward - u_old)  [Bellman]         │
│  prune = entries where utility < 0.3 AND uses >= 5             │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

### Sistema 3 — Agent Lab Dashboard (subproyecto standalone)

Patron identico a `webos/` — subproyecto completamente independiente:

```
agent-lab/                       # Raiz del subproyecto
├── package.json                 # { name: "@mais/agent-lab", port: 4174 }
├── vite.config.ts               # port:4174, target:esnext, strict:true
├── tsconfig.json                # strict:true
├── index.html
├── server.js                    # Express + SSE + WebSocket (<300 LOC)
│   ├── GET  /api/eval/status    # Estado actual del eval
│   ├── POST /api/eval/run       # Lanza autopilot, stream via SSE
│   ├── GET  /api/eval/results   # Lee eval-benchmark.json + otros
│   ├── GET  /api/rsi/history    # Lee rsi-history.json
│   ├── POST /api/rsi/run        # Ejecuta rsi-loop.js para 1 agente
│   ├── GET  /api/rsi/agents     # Lista agentes elegibles B/C/D/CR
│   └── GET  /api/eval/stream    # SSE: data:{type:'log'|'progress'|'done'}
├── src/
│   ├── main.ts
│   ├── App.svelte
│   ├── theme/
│   │   ├── crt.css              # Scanlines + vignette + phosphor glow
│   │   ├── tokens.css           # --lab-green:#00ff41 --lab-amber:#ffb000
│   │   └── pixel.css            # Perfect DOS VGA 437 monospace font
│   ├── components/
│   │   ├── LabLayout.svelte     # 3-panel: sidebar|main|terminal
│   │   ├── TerminalPane.svelte  # xterm.js 5.x + WebSocket/SSE feed
│   │   ├── EvalControlPanel.svelte  # Botones ITER-1..4|5|RSI|Full
│   │   ├── ScoreMatrix.svelte   # 34 agentes x 4 dims, ASCII heat map
│   │   ├── RsiHistoryPanel.svelte   # Ciclos RSI desde rsi-history.json
│   │   ├── AgentDetailPane.svelte   # Click agente → full score + gaps
│   │   ├── IterStatusBar.svelte     # Progress pixel por ITER activa
│   │   └── RegressionAlert.svelte   # Badge rojo si regression detectada
│   ├── services/
│   │   ├── EvalBridge.ts        # fetch /api/eval/* + SSE listener
│   │   ├── WsTerminal.ts        # WebSocket → xterm.js adapter
│   │   └── RsiClient.ts         # fetch /api/rsi/* REST calls
│   └── types/eval.ts
└── scenarios/                   # Behavioral scenarios ITER-5
    ├── back/
    │   ├── scenario-endpoint.json       # GET /api/items paginado
    │   ├── scenario-db-query.json       # ORM query optimization
    │   └── scenario-auth-middleware.json
    ├── front/
    │   ├── scenario-component.json      # loading/error/empty states
    │   ├── scenario-state-management.json
    │   └── scenario-a11y-fix.json
    ├── qa/
    │   ├── scenario-unit-test.json
    │   ├── scenario-mock-isolation.json
    │   └── scenario-coverage-gap.json
    └── scenarios-schema.json            # JSON Schema validacion
```

**Estetica CRT Terminal**:
```css
--lab-green:  #00ff41   /* phosphor green — texto activo, OK states */
--lab-amber:  #ffb000   /* amber — warnings, grade C/D */
--lab-red:    #ff3131   /* error — grade CR, regressions */
--lab-blue:   #4fc3f7   /* info — tier badges, headers */
--lab-bg:     #0a0a0f   /* casi negro */
/* scanlines: repeating-linear-gradient(0deg, transparent 2px, rgba(0,0,0,0.05) 4px) */
/* phosphor glow: text-shadow: 0 0 8px var(--lab-green) */
```

**Dual Access — Source of Truth compartida**:
```
rsi-eval-pipeline.js
        ↓ escribe
.claude/Framework/reports/agent-eval/  ←── SOURCE OF TRUTH COMPARTIDA
  eval-benchmark.json
  eval-quality.json
  rsi-history.json (NUEVO)
        ↓ leen
   ┌────┴────┐
   ↓         ↓
WebOS       Agent Lab
:5173       :4174
read-only   full control
```

---

## Scripts a Crear (5 scripts, ~600 LOC total)

| Script | Ubicacion | LOC | Responsabilidad |
|--------|-----------|-----|-----------------|
| `rsi-diagnostician.js` | hardening/ | ~150 | Lee eval-benchmark+quality → rsi-diagnosis.json |
| `rsi-patcher.js` | hardening/ | ~120 | Escribe en MEMORY.md con VIGIL guard + backup |
| `rsi-loop.js` | hardening/ | ~150 | Orquestador 6 fases, max 3 retries, gate rollback |
| `rsi-memory-pruner.js` | hardening/ | ~80 | Bellman utility update + prune <0.3 after 5+ uses |
| `rsi-eval-pipeline.js` | hardening/ | ~100 | Wrapper ITER-1..6, CLI entry point |

**Archivos existentes reutilizados (ZERO cambios)**:
- `agent-eval-autopilot.js` — Phase 1 OBSERVE + Phase 5 VERIFY
- `agent-eval-lib.js` — 45+ funciones puras, todas las metricas
- `memory-bank-writer.js` — Phase 6 LEARN (añadir campo utility_score)
- `agent-memory/[agent]/MEMORY.md` — Phase 4 WRITE target (14 ya existen)

---

## Behavioral Scenarios Format (ITER-5)

```json
{
  "id": "back-endpoint-001",
  "domain": "back",
  "tier": "emerald",
  "title": "Implement GET /api/items/:id endpoint",
  "context": {
    "existing_code": "const items = new Map(); items.set('1', { id: '1', name: 'Widget' });",
    "spec": "Return 200 with item JSON if found, 404 with error if not. Include correlation-id header."
  },
  "evaluation_criteria": {
    "auto_checkable": [
      { "id": "EC-001", "check": "includes_status_200",    "weight": 20 },
      { "id": "EC-002", "check": "includes_404_path",      "weight": 25 },
      { "id": "EC-003", "check": "uses_parameterized",     "weight": 20 },
      { "id": "EC-004", "check": "includes_error_handling","weight": 20 },
      { "id": "EC-005", "check": "correlation_id_header",  "weight": 15 }
    ]
  },
  "expected_score_range": { "min": 70, "max": 100 },
  "timeout_ms": 30000,
  "target_agents": ["mais_back_worker_one","mais_back_worker_two","mais_back_worker_three"]
}
```

El runner ITER-5 itera los scenarios del dominio del agente, invoca al agente via Agent tool, y evalua el output contra `evaluation_criteria.auto_checkable`. Score = suma ponderada de checks pasados. La comparacion `behavioral_score vs static_score` es la señal de mejora.

---

## Anti-Patrones Criticos (9 confirmados con evidencia)

| ID | Nombre | Paper base | Mitigacion |
|----|--------|-----------|------------|
| AP-RSI-001 | ICRH (agente juzga propio output) | Agent-as-Judge 2410.10934 | JUDGE siempre mais_qa_* — never task agent |
| AP-RSI-002 | Naive memory accumulation | Evo-Memory 2511.20857 | Bellman utility scoring + prune <0.3 after 5+ uses |
| AP-RSI-003 | Judge over-complexity | Agent-as-Judge 2410.10934 | Judge simple: criterios binarios, sin planning extra (-5-8%) |
| AP-RSI-004 | CORE_IDENTITY mutation | VIGIL 2512.07094 | VIGIL guard en rsi-patcher.js: VIGIL_VIOLATION si target != MEMORY.md |
| AP-RSI-005 | RSI en hooks | N/A (verificado empiricamente) | RSI es CLI-only. Ninguno de los 12 hooks tiene semantica correcta |
| AP-RSI-006 | Grade inflation baseline | N/A | --update-baseline solo explicito. Sin flag = comparacion vs original |
| AP-RSI-007 | Uncertainty gating omitida | MemRL 2601.03192 | S+/S/A=SKIP, B/C=QUEUE, D=IMMEDIATE, CR=IMMEDIATE_ALERT |
| AP-RSI-008 | Patch sin verificacion | N/A | Phase 5 VERIFY es obligatoria. Rollback automatico si delta<0 |
| AP-RSI-009 | Reward hacking (keyword stuffing) | Evo-Memory 2511.20857 | Segundo judge pass de coherencia. Si cq baja: rollback del patch |

> *Detalle completo de anti-patrones en Issue #74 Comment 5/5.*

---

## Constraints Tecnicos (Hard Rules — sin excepciones)

1. **VIGIL constraint**: RSI patches SOLO en `agent-memory/[agent]/MEMORY.md` — NUNCA agent .md files
2. **CleanCode gates**: CCN<=15 por funcion, funcion<=125 LOC, modulo<=650 LOC, nesting<=5
3. **Zero new npm deps**: `.claude/core/scripts/` solo Node.js stdlib (ya establecido)
4. **Puertos**: Agent Lab = 4174, WebOS = 5173, Dashboard TUI = 3333 — no conflictos
5. **Scenarios deterministicos**: reproducibles 100%, sin dependencias externas, sin network
6. **RSI CLI-only**: NUNCA registrado como hook en hook-registry.json
7. **Judge simple**: mais_qa_* tier, sin planning, sin memoria extra en el JUDGE phase
8. **Bellman threshold**: utility < 0.3 AND uses >= 5 = prune_candidate (MemRL 2601.03192)
9. **TypeScript strict:true** para todos los archivos `agent-lab/src/`
10. **No @ts-ignore** sin comentario de justificacion documentado

---

## Contracts de Datos

### rsi-history.json (NUEVO)
```json
{
  "version": "1.0.0",
  "entries": [{
    "id": "RSI-001",
    "timestamp": "2026-03-10T...",
    "agent": "mais_back_worker_one",
    "trigger": "grade_B_td_gap",
    "pre_scores":  { "sc": 90, "cq": 90, "td": 65, "op": 90, "total": 83 },
    "post_scores": { "sc": 90, "cq": 90, "td": 78, "op": 90, "total": 87 },
    "delta": 4,
    "patch_applied": "Added cross-refs + domain keywords to MEMORY.md",
    "verification": "PASS",
    "judge": "mais_qa_one",
    "utility_score": 0.85
  }]
}
```

### eval-behavioral.json (NUEVO — output ITER-5)
```json
{
  "generated": "2026-03-10T...",
  "domain": "back",
  "agents": [{
    "agent": "mais_back_worker_one",
    "static_score": 83,
    "behavioral_score": 71,
    "gap": -12,
    "scenarios_run": 3,
    "scenarios_passed": 2,
    "breakdown": { "sc": 80, "cq": 70, "td": 65, "op": 70 }
  }]
}
```

### Utility Score en K/P/N entries (campo NUEVO en memoria existente)
```json
// frameworkMemory.json — K-entry
{
  "id": "K-RSI-001",
  "type": "rsi_improvement",
  "agent": "mais_back_worker_one",
  "delta": 4,
  "method": "td_keyword_expansion",
  "utility_score": 0.85,    // NUEVO CAMPO
  "uses": 3,
  "date": "2026-03-10"
}
```

---

## KPIs Primarios

| KPI | Baseline | Target | Metodo |
|-----|----------|--------|--------|
| Grade promedio Emerald workers | B (83) | A (87+) | eval-benchmark.json globalAvg tier emerald |
| td dimension Emerald | 65 | 75+ | eval-benchmark.json dimension td |
| Regressions post-RSI | 0 (RSI no existe) | 0 | rsi-history.json entries delta<0 |
| Utility score promedio | N/A | >0.65 | rsi-history.json utility_score media |
| Behavioral vs static gap | N/A | <10pts para 80%+ agentes | eval-behavioral.json |
| Scenarios cubiertos | 0 | 9 (3 dominios x 3) | scenarios/ count |
| Agent Lab arranque | N/A | <3s | npm run dev exit code |

---

## QA Gates

| Gate | Tipo | Comando |
|------|------|---------|
| LINT | unit | `npx eslint --rule 'complexity: ["error", 15]' rsi-*.js` |
| BUILD | build | `npm run build` en agent-lab/ — exit 0 |
| SMOKE | smoke | Agent Lab arranca y GET /api/eval/status responde en <3s |
| UNIT-RSI | unit | `node runner.js --group=rsi-scripts --verbose` |
| ITER5-SCENARIOS | integration | 9 scenarios JSON validos contra schema |
| ITER6-RSI-CYCLE | integration | rsi-loop.js completa 6 fases para 1 agente |
| VIGIL-GUARD | security | rsi-patcher.js lanza VIGIL_VIOLATION si target != MEMORY.md |
| BELLMAN-PRUNE | unit | rsi-memory-pruner.js prune entry con utility=0.2, uses=6 |
| REGRESSION-GATE | integration | Phase 5 revierte patch con delta<0 — verificado en test |
| E2E-FULL-CYCLE | e2e | RSI ciclo completo desde UI Agent Lab, delta >= 0 |
| DUAL-ACCESS | e2e | Agent Lab :4174 y WebOS :5173 leen mismo JSON simultaneamente |
| FULL-SUITE | regression | `node runner.js --all` — 59+ suites PASS, 0 nuevas regresiones |

---

## Fases de Implementacion

### FASE 1 — Behavioral Scenarios (15h IA)
- 9 scenarios JSON con schema validation (3 dominios x 3)
- rsi-eval-pipeline.js (ITER-1..6 wrapper)
- Runner ITER-5 en rsi-eval-pipeline.js
- eval-behavioral.json output
- **CP-01**: 9 scenarios validos + eval-behavioral.json generado sin errores

### FASE 2 — RSI Core Scripts (15h IA)
- rsi-diagnostician.js — Phase 1 OBSERVE
- rsi-patcher.js — Phase 4 WRITE con VIGIL guard
- rsi-loop.js — Orquestador 6 fases
- rsi-memory-pruner.js — Bellman utility + prune
- rsi-history.json schema + escritura
- **CP-02**: Ciclo RSI completo para 1 agente real, delta verificado
- **CP-03**: VIGIL guard rechaza intento de modificar agent .md

### FASE 3 — Agent Lab Dashboard (12h IA)
- package.json + vite.config.ts + tsconfig.json
- theme/ (crt.css + tokens.css + pixel.css)
- server.js (6 endpoints + SSE)
- 8 componentes Svelte
- TerminalPane con stream real via SSE/WS
- **CP-04**: npm run dev :4174 sin errores, TerminalPane muestra log real

### FASE 4 — Integracion y Verificacion (8h IA)
- framework-health.js --check rsi
- runner.js --group=agent-lab
- rsi-loop.md playbook en playBooks/
- CLAUDE.md actualizado con referencia a agent-lab/
- Primer ciclo RSI completo sobre Emerald workers reales
- **CP-05**: Al menos 3 agentes Emerald con delta positivo verificado
- **CP-06**: `node runner.js --all` — 59+ suites PASS, 0 regresiones

---

## Riesgos

| Riesgo | Prob | Impacto | Mitigacion |
|--------|------|---------|------------|
| Behavioral scenario scoring subjectivity | Alta | Alto | Calibrar contra agentes S+ como referencia. Criteria binarios, no rubrics subjetivos |
| RSI patch degrada agente | Media | Alto | Bellman pruning + Phase 5 VERIFY con rollback automatico |
| xterm.js conflict con Svelte 5 | Baja | Medio | Usar xterm@5.x (ESM compatible). Test en dev antes de full build |
| ITER-5 no correlaciona con ITER-1..4 | Media | Bajo | ITER-5 es complementario, no reemplaza. Correlation target: r>0.6 |
| rsi-history.json crece sin limite | Media | Bajo | rsi-memory-pruner.js limita a 500 entries; archiva en rsi-history-YYYY.json |
| Agent Lab maintenance burden | Media | Medio | Minimal deps (solo xterm.js + stdlib), clean separation del framework |

---

## Decisiones de Diseno Clave

| Decision | Elegida | Descartada | Razon |
|----------|---------|-----------|-------|
| Donde guardar mejoras | `agent-memory/MEMORY.md` | `agent .md files` | VIGIL: CORE_IDENTITY inmutable |
| Quien es el Judge | `mais_qa_*` | `mais_tech_excell` / task agent | ICRH + Agent-as-Judge: qa tier = judge natural |
| Como invocar RSI | CLI standalone | Hooks (12 disponibles) | Ninguno tiene semantica correcta para RSI |
| Frontend agent-lab | Nuevo subproyecto Svelte | Extender WebOS | Desacoplamiento; WebOS es read-only |
| Estetica | CRT terminal pixel | Material / shadcn | Identidad diferenciada, coherente con "laboratorio" |
| Uncertainty gate | S+/S/A=SKIP | Mejorar todos | No gastar compute en agentes ya excelentes |
| Behavioral eval | Scenarios JSON + auto-checkable patterns | LLM-as-judge por scenario | Determinismo; no requiere API call extra |

---

## Referencias Academicas (15 papers)

1. **VIGIL** (arxiv 2512.07094) — Immutable core identity + mutable adaptive section
2. **MAR** (arxiv 2512.20845) — Multi-Agent Reflexion, 4-persona judge para repeated failures
3. **Agent-as-a-Judge** (arxiv 2410.10934) — Judge simple > judge complejo; adding planning -5-8%
4. **MemRL** (arxiv 2601.03192) — Bellman utility: `u_new = u_old + 0.1*(reward-u_old)`
5. **Evo-Memory** (arxiv 2511.20857) — Naive accumulation degrades; selective pruning requerido
6. **EvoAgentX** (arxiv 2507.03616) — Separation of concerns eval vs production environment
7. **TT-SI** (Test-Time Self-Improvement) — Inference loops para mejora sin reentrenamiento de pesos
8. **Reflexion** (Shinn et al. 2023) — Reflexiones verbales en memoria episodica
9. **CRITIC/Self-Refine** — Generator → critic → refiner loop
10. **AgentBench** — Gap entre dimensiones como señal accionable (no score agregado)
11. **SWE-bench** — Evaluacion de tareas de ingenieria real (base para behavioral scenarios)
12. **MAE framework** — Proposer-Solver-Judge pattern en multi-agent systems
13. **MemGPT 2024** — Two-layer memory (short-term working buffer + long-term persistent)
14. **OpenAI cookbook patterns** — Practical agent evaluation patterns verificados
15. **Cross-agent learning via global memory** — P-entries en maisMemory como difusion global

> *Detalle completo con excerpts y findings especificos en Issue #74 Comment 1/5.*

---

## Integracion con Framework Existente

```
COMPONENTE EXISTENTE               USO EN AGENT LAB / RSI
────────────────────────────────────────────────────────────────────
agent-eval-autopilot.js     →  Phase 1 OBSERVE + Phase 5 VERIFY (sin cambios)
agent-eval-lib.js           →  45+ funciones puras (sin cambios)
eval-benchmark.json         →  Input Phase 1, source of truth dashboard (sin cambios)
eval-quality.json           →  Input Phase 1 sub-scores (sin cambios)
mais_researcher             →  Phase 2 REFLECT (invocado via Agent tool)
mais_qa_one / mais_qa_two   →  Phase 3 JUDGE (invocado via Agent tool)
agent-memory/[agent]/       →  Phase 4 WRITE target (14 agentes ya tienen MEMORY.md)
memory-bank-writer.js       →  Phase 6 LEARN (anadir campo utility_score)
framework-health.js         →  Agregar --check rsi (lee rsi-history.json)
runner.js                   →  Agregar --group=agent-lab
hook-registry.json          →  SIN CAMBIOS — RSI nunca se registra como hook
WebOS AgentBenchmarkPanel   →  SIN CAMBIOS — sigue siendo read-only del mismo JSON
```

---

## Definition of Done (DoD) — Completo

**FASE 1 Behavioral Scenarios**:
- [ ] 9 scenarios JSON validos contra scenarios-schema.json
- [ ] eval-behavioral.json generado por ITER-5 sin errores
- [ ] Correlacion ITER-5 vs ITER-4 documentada (r target >0.6)

**FASE 2 RSI Core Scripts**:
- [ ] rsi-diagnostician.js diagnostica los 34 agentes sin errores
- [ ] rsi-patcher.js modifica MEMORY.md con backup (nunca agent .md)
- [ ] rsi-loop.js completa ciclo 6 fases para al menos 1 agente real
- [ ] rsi-memory-pruner.js prune entries con utility<0.3 correctamente
- [ ] rsi-history.json actualizado tras cada ciclo
- [ ] VIGIL guard lanza VIGIL_VIOLATION en test con target incorrecto
- [ ] Al menos 1 agente real mejorado y verificado (delta > 0)

**FASE 3 Agent Lab Dashboard**:
- [ ] npm run dev arranca en :4174 sin errores (<3s)
- [ ] TerminalPane muestra log real via SSE/WS
- [ ] ScoreMatrix renderiza los 34 agentes con colores por grade
- [ ] Boton "Run RSI" lanza rsi-loop.js y muestra log en tiempo real
- [ ] RsiHistoryPanel lista las ultimas 10 entradas de rsi-history.json
- [ ] Dual access verificado: agent-lab :4174 y WebOS :5173 leen mismo JSON

**FASE 4 Integracion**:
- [ ] framework-health.js --check rsi funciona sin errores
- [ ] runner.js --group=agent-lab ejecuta todas las suites relevantes
- [ ] rsi-loop.md playbook creado y verificado
- [ ] CLAUDE.md actualizado con referencia a agent-lab/

**Full Suite (no regression)**:
- [ ] `node .claude/core/test/runner.js --all` — 59/59 suites PASS
- [ ] `node agent-eval-autopilot.js` — grades S+/S/A/B correctas
- [ ] Al menos 3 agentes Emerald con delta positivo validado post-RSI

---

## Quick Reference

```bash
# Setup
cd agent-lab && npm install && npm run dev   # :4174

# Eval standard (sin cambios)
node .claude/core/scripts/hardening/agent-eval-autopilot.js --output text

# Eval con RSI (nuevo)
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --domain=back --rsi
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --diagnose-only
node .claude/core/scripts/hardening/rsi-eval-pipeline.js --iter=5 --domain=qa

# Framework health con rsi
node .claude/core/scripts/hardening/framework-health.js --check rsi --output json

# Test suite
node .claude/core/test/runner.js --group=agent-lab --verbose
node .claude/core/test/runner.js --all
```

---

*PRD generado por mais_prd_gen v3.1 | Project ID: cli-agent-lab-0025 | Confidence: 0.92*
*Documentacion completa: https://github.com/Ghenwy/M.A.I.S/issues/74 (6 comentarios)*
*MAIS+ Framework v10.3.2 | Branch: feature/agent-lab | Scope: Enterprise*
