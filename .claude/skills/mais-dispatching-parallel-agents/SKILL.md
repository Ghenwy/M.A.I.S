---
name: mais-dispatching-parallel-agents
description: Use when/Usar cuando you need to split independent failures and consolidate parallel findings.
---
# Despacho de agentes en paralelo v2.1

Investigacion paralela de fallos independientes. Un agente por dominio, velocidad N->1.

**Principio Core:** 1 agente × dominio independiente. Los agentes trabajan simultaneamente sin interferencia.

**Casos de Uso:** 3+ test failures con causas distintas, multiples microservicios caidos, fallos frontend/backend/database simultaneos no relacionados, code review en paralelo de modulos independientes.

## Triggers
- simultaneo
- parallel agents
- dispatch parallel
- multiples fallos
- independent failures

## IA-First Contract
Inputs
- Lista de fallos con identificador y log
- Criterio de independencia (por dominio, archivo, servicio)
- Objetivo de cierre (fix, RCA, mitigacion)

Constraints
- Un agente por dominio independiente
- No duplicar trabajo entre agentes
- Consolidacion obligatoria con conflictos resueltos

Decisions
- Si dependencias cruzadas, fusionar en un solo agente
- Si confianza baja, pedir confirmacion antes de dispatch

## Workflow (F1-F4)
F1 Clasificar fallos y elegir patron de split
F2 Generar briefs por agente con alcance y limites
F3 Ejecutar en paralelo y recolectar resultados
F4 Consolidar, resolver conflictos, cerrar decision

## Outputs
- `dispatch-plan.json`
- `agent-briefs/*.md`
- `consolidation-report.md`

## Quality Gates
- 0 conflictos sin resolver
- Cobertura 100% de fallos listados
- Confianza >= 0.7 en conclusiones

## Error Codes
- `DISPATCH-CONFLICT-UNRESOLVED`: Conflictos sin resolver
- `DISPATCH-OVERLAP`: Agentes con scope duplicado
- `DISPATCH-LOW-CONFIDENCE`: Confianza global < 0.7

---

## QUICK START

```bash
/parallel --pattern=testByFile --scope="src/"
/parallel --failures="test1.ts,test2.ts,test3.ts" --mode=independent
/parallel --mode=auto --confident-only
```

---

## PATRON LIBRARY

Biblioteca de patrones reutilizables para dividir trabajo en agentes paralelos.

### Patrones Pre-Built

| Patron | Confianza | Caso |
|--------|----------|------|
| **testByFile** | Alta | Tests agrupados por archivo |
| **testByDomain** | Media | Tests por dominio funcional (auth, data, ui) |
| **codeByModule** | Alta | Errores por modulo de código |
| **apiByEndpoint** | Alta | Errores por endpoint de API |
| **microservices** | Muy Alta | Errores por microservicio |
| **frontendRoutes** | Media | Errores por ruta de frontend |
| **backendLayers** | Media | Errores por capa (controller, service, repository) |
| **dataByTable** | Alta | Errores por tabla de datos |
| **independentFeatures** | Media | Errores por feature funcional |
| **customSplit** | Variable | Split personalizado |

### Implementacion Base

```javascript
const PARALLEL_PATTERNS = {
  testByFile: { split: f=>groupBy(f,'file'), agent: f=>`Fix ${f} tests`, conf: 'high' },
  testByDomain: { split: f=>groupByDomain(f,['auth','data','ui']), agent: d=>`Fix ${d} failures`, conf: 'med' },
  codeByModule: { split: i=>groupBy(i,'module'), agent: m=>`Fix ${m} issues`, conf: 'high' },
  apiByEndpoint: { split: e=>groupBy(e,'endpoint'), agent: ep=>`Fix ${ep} errors`, conf: 'high' },
  microservices: { split: e=>groupBy(e,'service'), agent: s=>`Fix ${s} errors`, conf: 'v-high' },
  frontendRoutes: { split: e=>groupBy(e,'route'), agent: r=>`Fix /${r} errors`, conf: 'med' },
  backendLayers: { split: e=>groupBy(e,'layer'), agent: l=>`Fix ${l} layer`, conf: 'med' },
  dataByTable: { split: e=>groupBy(e,'table'), agent: t=>`Fix ${t} data issues`, conf: 'high' },
  independentFeatures: { split: e=>groupBy(e,'feature'), agent: f=>`Fix ${f} feature`, conf: 'med' },
  customSplit: { split: (e,fn)=>fn(e), agent: g=>`Fix ${g} issues`, conf: 'var' }
};
```

---

## CONFIDENCE SCORING

Sistema de puntuacion para estimar si el paralelismo sera beneficioso.

### Algoritmo de Calculo

```javascript
function calcConfidence(failures, ctx) {
  let s = 50;
  if (failures.length >= 3) s += 15;
  if (diffFiles(failures).length >= failures.length) s += 20;
  if (diffModules(failures).length >= 2) s += 15;
  if (noSharedState(failures)) s += 15;
  if (diffStackTraces(failures)) s += 10;
  if (hasSharedDeps(failures)) s -= 20;
  if (hasGlobalState(failures)) s -= 25;
  if (relatedErrors(failures)) s -= 15;
  if (overlappingChanges(failures)) s -= 10;
  return Math.max(0, Math.min(100, s));
}

const LEVELS = {
  'very-high': { min: 85, action: 'auto-dispatch' },
  'high': { min: 70, action: 'suggest' },
  'medium': { min: 50, action: 'ask-user' },
  'low': { min: 0, action: 'sequential' }
};
```

### Output de Ejemplo

```
Confidence: 78/100 (HIGH)
Signals (+): 5+ failures/different files (+35), no shared state (+15)
Risks (-): shared deps: lodash,axios (-20)
Recommendation: Suggest parallel dispatch | Expected speedup: 3.2x
```

---

## CONFLICT DETECTION

Escaneo pre-despacho para detectar conflictos: File Overlap (HIGH), Dep Overlap (MEDIUM), State Overlap (HIGH).

### Scanner

```javascript
function detectConflicts(dispatches) {
  const conflicts=[], files=new Map();
  dispatches.forEach(d=>d.files?.forEach(f=>{
    if(files.has(f))conflicts.push({type:'file-overlap',file:f,agents:[files.get(f),d.agent],severity:'high'});
    files.set(f,d.agent);
  }));
  const deps=extractDeps(dispatches), shared=findShared(deps);
  shared.forEach(dep=>conflicts.push({type:'dep-overlap',dep,agents:deps.filter(d=>d.includes(dep)).map(d=>d.agent),severity:'med'}));
  return conflicts;
}
```

### Output de Ejemplo

```
⚠️ 2 conflicts:
1. [HIGH] File overlap: src/utils/helpers.ts | Agents: Fix auth tests, Fix data tests
2. [MEDIUM] Dep overlap: @mais/dashboard | Agents: Fix UI tests, Fix layout tests
Recommendation: Merge into 3 total dispatches
```

---

## CONSOLIDATION ENGINE

Motor automatico para consolidar resultados: Parse → Detect → Categorize → Resolve → Report.

### Algoritmo de Merge

```javascript
async function consolidate(results) {
  const summaries=results.map(r=>parseSummary(r.output));
  const conflicts=detectMergeConflicts(summaries);
  if(!conflicts.length)return autoMerge(summaries);
  const categorized=conflicts.map(c=>({...c,complexity:catConflict(c),autoResolvable:canResolve(c)}));
  const autoRes=categorized.filter(c=>c.autoResolvable), manual=categorized.filter(c=>!c.autoResolvable);
  return {autoMerges:autoRes.length,manualResolutions:manual.length,plan:genMergePlan(summaries,autoRes,manual),eta:calcTime(categorized)};
}
```

### Merge Strategy Matrix

| Complejidad | Auto-Merge | Estrategia |
|-------------|------------|------------|
| None | ✅ Si | Direct merge |
| Simple | ✅ Si | Merge adyacente |
| Medium | ⚠️ Tal | Git merge-file |
| Complex | ❌ No | Human review |

### Output de Ejemplo

```
✓ 2 auto-merged (adjacent lines)
⚠️ 1 conflict: src/agents/executor.ts:42-52 | Strategy: Human review
Merge plan: .claude/parallel/merge-plan-123.md | ETA: 8 min
```

---

## AUTO-DETECT & DISPATCH

Framework detecta independencia automaticamente y despacha agentes sin intervencion.

### Sistema por Niveles

**Tier 1 (High confidence >85%):**
- Auto-dispatch con log notification
- Sin intervencion humana

**Tier 2 (Medium confidence 50-85%):**
- Human confirmation required
- Framework sugiere split con evidencia

**Tier 3 (Low confidence <50%):**
- Manual mode
- No auto-dispatch

### Flujo Completo

1. **Deteccion**: Escaneo de fallos, parse de stack traces, agrupacion
2. **Analisis**: Confidence score, deteccion de conflictos, estimacion
3. **Confirmacion**: Muestra plan, usuario confirma (Y/n)
4. **Ejecucion Paralela**: Despacha N agentes simultaneos
5. **Consolidacion**: Recopila resultados, aplica merge strategy
6. **Validacion**: QA gate, crea history entry

---

## PARALLEL DISPATCH DSL

Sintaxis YAML declarativa para workflows paralelos reutilizables.

### Sintaxis Base

```yaml
name: Multi-test fix
pattern: test-by-file
dispatches:
  - agent: fix-auth-tests
    scope: src/auth/**/*.test.ts
    output: summary+patch
consolidation:
  strategy: auto-merge
  on-conflict: ask-user
```

### Pre-Built Patterns

```bash
parallel:test-failures    # Divide tests by file
parallel:code-domains      # Divide by module
parallel:api-endpoints     # Divide by endpoint
```

### YAML DSL Custom

```yaml
name: Custom parallel workflow
pattern: customSplit
dispatches:
  - agent: maisFrontend
    scope: src/frontend/**/*.test.ts
    filters:
      - exclude: "node_modules"
      - include: "*.test.ts"
  - agent: maisBackend
    scope: src/backend/**/*.test.ts
    constraints:
      max-files: 10
      max-tokens: 50000
consolidation:
  strategy: suggest-then-confirm
  on-conflict: human-review
dashboard:
  enabled: true
  refresh-interval: 5s
```

---

## DASHBOARD + HISTORY

TUI para monitorizar agentes en tiempo real + historial.

### TUI Dashboard

```
┌─────────────────────────────────────────────────────────┐
│  PARALLEL DISPATCH DASHBOARD      [Active: 3 agents]   │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐            │
│  │Agent1 70% │ │Agent2 85% │ │Agent3 35% │  [R]efresh │
│  │test-auth │ │test-data │ │test-ui   │            │
│  └───────────┘ └───────────┘ └───────────┘            │
│  Progress:63% | Time:2:34 | Tokens:45K/100K          │
└─────────────────────────────────────────────────────────┘
```

### State Structure

```javascript
const DASH_STATE = {
  agents: [
    { id: 1, name: 'test-auth.ts', progress: 70, status: 'running', eta: '45s' }
  ],
  overall: { progress: 63, elapsed: '2:34', eta: '1:15', tokens: { total: 45000, budget: 100000 } }
};
```

### History Entry

```javascript
const HISTORY_ENTRY = {
  id: 'dispatch-001',
  ts: '2024-01-15T10:30:00Z',
  pattern: 'test-by-file',
  agents: 3,
  failures: 7,
  conf: 78,
  result: 'success',
  dur: '4:12',
  cost: 45000
};
```

### Comandos de History

```bash
/parallel --history
/parallel --history --pattern=test-by-file
/parallel --history --insights
```

---

## EJEMPLO COMPLETO DE DISPATCH

```bash
$ /parallel --pattern=testByFile --scope="src/"

[PARALLEL DISPATCH PLAN]
===========================================
Confidence: 82/100 (VERY-HIGH)
Pattern: test-by-file
Agents: 4 dispatches

[1] maisFrontend → Fix auth UI tests
    Scope: src/frontend/auth/**/*.test.ts
    Failures: 4 tests
    Estimated: 60s

[2] maisBackend → Fix payment service tests
    Scope: src/backend/payment/**/*.test.ts
    Failures: 3 tests
    Estimated: 45s

Conflicts: 0 detected
Token budget: ~55K total
Expected speedup: 3.8x
Parallel ETA: 3:45 | Sequential ETA: 14:15
```

---

## AGENTS MAIS+ POR DOMINIO

| Dominio | Agente MAIS+ |
|---------|--------------|
| Frontend | `maisFrontend` |
| Backend | `maisBackend` |
| Database | `maisDBAndMigrations` |
| API Contracts | `maisAPIContractGuardian` |
| Performance | `maisPerformanceEngineer` |
| Security | `maisseecRedTeamLite` |
| QA | `maisQA` |

```bash
/parallel --pattern=testByFile --agents=maisFrontend,maisBackend,maisQA
```

---

## QUICK REFERENCE

### Feature Status

| Feature | Status | Command |
|---------|--------|---------|
| Pattern Library | ✅ Ready | `--pattern=<name>` |
| One-Command | ✅ Ready | `/parallel` |
| Confidence Scoring | ✅ Ready | `--confident-only` |
| Conflict Detection | ✅ Ready | Built-in |
| Consolidation Engine | ✅ Ready | Auto-merge |
| TUI Dashboard | ✅ Ready | `--dashboard` |
| Dispatch History | ✅ Ready | `--history` |
| Auto-Detect | 🚧 Planned | v3.0 |
| DSL | ✅ Ready | YAML config |

### Pre-Dispatch Checklist

- [ ] Independence confirmed - Revisar confidence score
- [ ] Conflicts scanned - Ejecutar deteccion de conflictos
- [ ] Token budget OK - Usar `--dry-run` para preview
- [ ] Consolidation strategy defined - Elegir auto-merge vs manual

### Post-Dispatch Checklist

- [ ] Summaries reviewed - Validar output de cada agente
- [ ] Conflicts resolved - Ejecutar plan de merge
- [ ] Tests passed - Ejecutar QA gate
- [ ] History entry created - Loggear lecciones aprendidas

---

*Dispatching Parallel Agents v2.1 - Production-Ready Parallelism*

**Version:** 2.1 | **Status:** Production Ready | **Last Updated:** 2026-02-04

## Examples
**Example 1**
- Input: Three independent test failures.
- Output: Parallel briefs and consolidated report.

**Example 2**
- Input: Frontend and backend issues in one run.
- Output: Separate agent outputs and merged conclusion.
