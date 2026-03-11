## AMENDMENT-01 — COUNCIL-20260305154443 | Corrección Arquitectural Crítica

> **Motivo**: El comentario anterior asumió incorrectamente que usar un LLM en el GA engine introduciría dependencias externas. Esta asunción es falsa: Claude (el modelo que ejecuta el framework) YA ESTÁ disponible via `@anthropic-ai/claude-agent-sdk` (`sdk-bridge.js`). Este amendment corrige las evaluaciones de LAOS y DGM y actualiza la arquitectura definitiva.

---

### Corrección 1: Hallazgo 3 (LAOS) — VEREDICTO INVERTIDO

**Evaluacion anterior (INCORRECTA)**:
> "No hibridable directamente por la restriccion LLM"

**Evaluacion corregida**:

LAOS es **HIBRIDABLE DIRECTO** al framework MAIS+. El LLM requerido por LAOS no es una dependencia externa — es Claude mismo, ya ejecutándose en la sesión activa y accesible via `sdk-bridge.js`:

```
.claude/core/scripts/notifications/sdk-bridge.js
  → executeQuery(prompt, sessionId)
  → @anthropic-ai/claude-agent-sdk query()
  → Claude (modelo activo de la sesión)
```

El `@anthropic-ai/claude-agent-sdk` ya está en el `package.json` del framework. No se añade ninguna dependencia nueva.

**Implicación arquitectural**: Claude actúa como el meta-optimizador del GA. En cada ciclo de evolución (setImmediate), Claude recibe el estado de la población + historial de fitness + breakdown M1-M5 y devuelve recomendaciones de operadores en JSON estructurado:

```json
{
  "operator_weights": {
    "selection_pressure": 0.7,
    "crossover_rate": 0.65,
    "mutation_rate": 0.12
  },
  "gene_focus": ["npm_healing", "memory_healing"],
  "strategic_note": "M4 recurrence alta en npm_healing — priorizar exploración de retry_count"
}
```

El GA aplica esas recomendaciones al siguiente ciclo. Si `sdk-bridge.js` no está disponible (sesión inactiva), el GA estándar vanilla ejecuta sin degradación.

---

### Corrección 2: Hallazgo 1 (DGM) — EVALUACIÓN PARCIALMENTE ACTUALIZADA

**Evaluacion anterior (PARCIALMENTE CORRECTA)**:
> "DGM muta código Python — demasiado agresivo para framework de infraestructura"

**Evaluacion corregida**:

La conclusión sigue siendo correcta: no mutamos código. Pero el DGM introduce un concepto aplicable que la evaluación anterior descartó prematuramente: **validación empírica guiada por el modelo**.

En DGM, el LLM decide si una mutación de código tiene sentido antes de aplicarla. En MAIS+, Claude puede hacer lo equivalente **sobre parámetros de genoma**:

> Claude revisa si el genoma evolucionado por el GA tiene coherencia estratégica antes de adoptarlo como `bestGenome`.

Esto añade una capa de razonamiento que el GA puro no puede hacer: detectar que un genoma con `memory_healing.priority_weight = 0.1` (muy bajo) es estratégicamente incoherente dado el historial de incidencias.

**Resultado**: Claude = validador empírico del GA. No muta código, valida parámetros. Safe + poderoso.

---

### Corrección 3: Tabla de Evaluación de Soluciones Externas (actualizada)

| Sistema | Aplicabilidad | Veredicto CORREGIDO |
|---|---|---|
| Darwin Godel Machine | CONCEPTUAL | Validador empírico via Claude — **PARCIALMENTE HIBRIDABLE** (validación de genoma, no mutación de código) |
| Bio-inspired SDNs | PARCIAL | Valida GA layer — no hibridable directamente |
| **LAOS (LLM+AOS)** | **ALTA** | **HIBRIDABLE DIRECTO — Claude es el LLM via sdk-bridge.js** |
| Kubernetes AI Operators | CONCEPTUAL | Valida ciclo detect→heal→learn, no tecnicamente aplicable |
| Quantum-Inspired DNA | INSPIRACIONAL | Valida diseño de persistencia, no hibridable |

**Conclusión corregida**: LAOS es la única solución directamente hibridable. La implementación usa Claude como meta-optimizador del GA mediante infraestructura ya existente en el framework.

---

### Arquitectura Definitiva: Claude-Augmented Evolutionary Healer

```
MAIS+ Evolutionary Healer — Arquitectura Final (con Claude como LLM)

Layer 0 (Determinista - SIEMPRE):
  healIssues()  ← sin cambios, siempre ejecuta

Layer 1 (Recording - síncrono):
  genome.recordExecution({ healthBefore, healthAfter, healed })
  → audit.jsonl + agentMemory.json (MB-GENOME-XXXXXX)

Layer 2 (Evolution - async via setImmediate):
  ┌─────────────────────────────────────────────────────┐
  │  if sdk-bridge.js available (session active):        │
  │    Claude-Guided GA (LAOS-style):                    │
  │      1. Serialize population stats + fitness history │
  │      2. sdk-bridge.executeQuery(gaPrompt, sessionId) │
  │      3. Claude returns operator_weights JSON         │
  │      4. GAEngine applies Claude's recommendations    │
  │      5. Claude validates new bestGenome (DGM-style)  │
  │                                                      │
  │  else (no active session / SDK unavailable):         │
  │    Vanilla GA (standard selection/crossover/mutation)│
  │    → zero degradation, same fitness function         │
  └─────────────────────────────────────────────────────┘
  → populations/gen-NNN.json updated
  → genome.json updated (new bestGenome if improved)

Layer 3 (Adaptive Healing - cuando genome.isReady()):
  healIssuesAdaptive(bestGenome)
  try { adaptive } catch { healIssues() }  ← fallback garantizado
```

**Módulo nuevo**: `mais-start-ga-bridge.js` (~80 LOC)

```javascript
// mais-start-ga-bridge.js
const { executeQuery } = require('../notifications/sdk-bridge');

class GABridge {
  isAvailable() {
    try { require('../notifications/sdk-bridge'); return true; }
    catch { return false; }
  }

  async consultClaude(population, fitnessHistory, sessionId) {
    const prompt = this._buildGAPrompt(population, fitnessHistory);
    const result = await executeQuery(prompt, sessionId);
    return this._parseOperatorWeights(result);
  }

  _buildGAPrompt(population, history) {
    return `[MAIS+ GA Meta-Optimizer]
Analiza esta poblacion de genomas y el historial de fitness.
Retorna EXCLUSIVAMENTE JSON con operator_weights, gene_focus, strategic_note.

Population stats: ${JSON.stringify(population.stats)}
Fitness history (last 5 gen): ${JSON.stringify(history.slice(-5))}
M1-M5 breakdown: ${JSON.stringify(history.at(-1)?.metrics)}`;
  }

  _parseOperatorWeights(claudeOutput) {
    try {
      const match = claudeOutput.match(/\{[\s\S]*\}/);
      if (match) return JSON.parse(match[0]);
    } catch { /* fall through */ }
    return null; // null = use vanilla GA defaults
  }
}
```

Si `_parseOperatorWeights` retorna null (Claude no disponible o respuesta no parseable), el GA usa parámetros estándar. **Zero dependencia dura.**

---

### Módulos Actualizados (vs comentario anterior)

```
.claude/core/scripts/setup/
  mais-start.js           ~150 LOC  (sin cambio)
  mais-start-core.js      ~500 LOC  (sin cambio)
  mais-start-genome.js    ~150 LOC  (sin cambio)
  mais-start-fitness.js   ~120 LOC  (sin cambio)
  mais-start-ga.js        ~180 LOC  (sin cambio)
  mais-start-ga-bridge.js  ~80 LOC  ← NUEVO (Claude-LAOS bridge)
```

Total nuevo: ~530 LOC adicionales (vs ~450 del plan original). +80 LOC por el bridge. Todos los módulos siguen dentro del gate 650 LOC.

---

### Por qué Claude como meta-optimizador supera a un GA puro

Un GA puro optimiza métricamente — encuentra el máximo de la fitness function definida. Claude añade:

1. **Razonamiento contextual**: "este entorno es un CI/CD server — npm_healing es más crítico que memory_healing en este contexto específico". El GA puro no puede inferir el tipo de entorno.

2. **Detección de anomalías semánticas**: Un genoma con `retry_count: 5` para npm_healing podría tener fitness alta en el corto plazo pero indica un problema estructural. Claude puede identificarlo; el GA no.

3. **Transferencia entre entornos**: Si el framework detecta que el `genome.json` viene de un entorno distinto (CI vs local), Claude puede recalibrar los pesos iniciales antes del primer ciclo GA.

4. **Explicabilidad**: Cada decisión del GA tiene el `strategic_note` de Claude en `audit.jsonl`. El healing es trazable en lenguaje natural.

---

*AMENDMENT-01 | COUNCIL-20260305154443 | 2026-03-05*
*Trigger: sdk-bridge.js confirmado en framework. Claude = LLM nativo del GA engine.*
