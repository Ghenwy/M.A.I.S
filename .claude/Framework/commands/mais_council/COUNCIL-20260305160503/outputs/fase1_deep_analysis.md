## Council Analysis — COUNCIL-20260305160503 | Fase 1: Deep Framework Analysis + Brainstorm Avanzado

> **Council**: COUNCIL-20260305160503 | **Parent**: COUNCIL-20260305154443
> **Agentes**: mais_cto / mais_tech_excell / mais_back_master / mais_ops_master / mais_qa_master
> **Metodologia**: Deep framework audit (todos los scripts relevantes) + analisis expandido
> **Fecha**: 2026-03-05

---

## Restriccion Global (Confirmada y Ampliada)

Toda la arquitectura es nativa al framework. La solucion se adapta a MAIS+, no al reves.

**Nuevo constraint identificado en esta ronda**: el `sdk-bridge.js` (v2.0.0) tiene una firma diferente a la asumida en el Amendment-01. Corrección critica detallada al final de este comentario.

---

## Audit Completo de Scripts de Integracion

Esta ronda audito TODOS los scripts relevantes, no solo los previamente identificados:

### Scripts de Integracion Confirmados

| Script | Path | LOC | Rol en Evolutionary Healer | Estado |
|---|---|---|---|---|
| `file-utils.js` | `shared/` | ~80 | `readJson()` + `writeJson(atomic=true)` — persistencia de genoma | DISPONIBLE |
| `memory-bank-writer.js` | `operativa/` | ~200 | MB-GENOME-XXXXXX entries en agentMemory.json | DISPONIBLE |
| `sdk-bridge.js` | `notifications/` | ~520 | Claude meta-optimizer del GA via `query()` (ver corrección abajo) | DISPONIBLE (firma corregida) |
| `framework-health.js` | `hardening/` | ~150+ | Extensible con `--check genome` | EXTENSIBLE |
| `sequence-manager.js` | `shared/` | ~80 | Generacion de IDs de sesion (reutilizable para run IDs) | DISPONIBLE |
| `notification-hook.js` | `notifications/` | ~? | Hook de ciclo de vida — GA completion podria emitir evento | DISPONIBLE |
| `notification-config.js` | `notifications/` | ~? | `isConfigured()` — usado por `_notifyTelegram()` | DISPONIBLE |
| `progress-indicator.js` | `shared/` | ~? | Barra de progreso durante evolucion | DISPONIBLE |
| `settings-loader.js` | `shared/` | ~? | Acceso a `settings.local.json` para config de GA | DISPONIBLE |

### Scripts NUEVOS identificados (no en consejo anterior)

| Script | Path | Oportunidad |
|---|---|---|
| `sequence-manager.js` | `shared/` | Genera run IDs unicos para correlacion de ejecuciones M4 |
| `progress-indicator.js` | `shared/` | Muestra progreso GA en terminal durante evolve() |
| `hardening-utils.js` | `hardening/` | `nowIso()`, `writeReport()` — utiles para genome status reports |
| `preflight-protocol.js` | `shared/` | Validacion previa al run — podria verificar genome integrity |

---

## CRITICA — Correccion Arquitectural sdk-bridge.js v2.0

### ERROR en Amendment-01

El Amendment-01 asumio:
```javascript
// INCORRECTO (Amendment-01):
const { executeQuery } = require('../notifications/sdk-bridge');
await executeQuery(gaPrompt, sessionId);  // ERROR: 2do param NO es sessionId
```

### Firma REAL de executeQuery (sdk-bridge.js v2.0):

```javascript
async function executeQuery(text, channel, typingTarget)
// channel = 'telegram' | 'http' (NO sessionId)
// Returns: { result: string, sessionId, cost, turns }
// Sessions: gestionadas GLOBALMENTE via gateway-session.json
// QueryMutex: FIFO — serializa acceso. Puede bloquear si CLI esta activo.
```

### Solucion Arquitectural Correcta para GABridge

El `GABridge` NO debe usar `executeQuery()` del sdk-bridge porque:
1. `executeQuery()` tiene `maxTurns: 30` y `allowedTools: ['Read','Write','Edit','Bash','Glob','Grep']` hardcodeados — innecesario para GA meta-optimizer
2. El QueryMutex del gateway puede bloquear el GA si Telegram esta activo
3. El GA solo necesita `maxTurns: 1` y `allowedTools: []`

**Solucion**: El `GABridge` usa `@anthropic-ai/claude-agent-sdk` `query()` DIRECTAMENTE:

```javascript
// mais-start-ga-bridge.js (CORREGIDO)
const path = require('path');
const PROJECT_ROOT = path.resolve(__dirname, '../../../../');

class GABridge {
  isAvailable() {
    try { require('@anthropic-ai/claude-agent-sdk'); return true; }
    catch { return false; }
  }

  async consultClaude(population, fitnessHistory) {
    const { query } = require('@anthropic-ai/claude-agent-sdk');
    const prompt = this._buildGAPrompt(population, fitnessHistory);

    const options = {
      cwd: PROJECT_ROOT,
      model: 'sonnet',
      systemPrompt: '[MAIS+ GA Meta-Optimizer] Respond ONLY with valid JSON. No explanation.',
      maxTurns: 1,            // Una sola respuesta — sin tool calls
      allowedTools: [],        // Zero tools — respuesta directa JSON
      permissionMode: 'bypassPermissions',
    };

    // Intentar heredar sesion gateway para contexto (opcional, no critico)
    try {
      const { loadGatewaySession } = require('../notifications/sdk-bridge');
      const session = loadGatewaySession();
      if (session && session.session_id) options.resume = session.session_id;
    } catch { /* silent — sesion heredada es opcional */ }

    let resultText = '';
    try {
      delete process.env.CLAUDECODE; // evitar nesting error
      for await (const message of query({ prompt, options })) {
        if (message.type === 'result') resultText = message.result || '';
      }
    } catch { return null; } // fallback garantizado

    return this._parseOperatorWeights(resultText);
  }

  _buildGAPrompt(population, history) {
    return `[MAIS+ GA Meta-Optimizer]
Analiza esta poblacion de genomas y el historial de fitness.
Retorna EXCLUSIVAMENTE JSON con: operator_weights, gene_focus, strategic_note.

Population stats: ${JSON.stringify(population.stats)}
Fitness history (last 5 gen): ${JSON.stringify(history.slice(-5))}
M1-M5 breakdown: ${JSON.stringify(history.at(-1)?.metrics)}`;
  }

  _parseOperatorWeights(claudeOutput) {
    if (!claudeOutput) return null;
    try {
      const match = claudeOutput.match(/\{[\s\S]*\}/);
      if (match) return JSON.parse(match[0]);
    } catch { /* fall through */ }
    return null; // null = usar vanilla GA defaults
  }
}
```

**Por que es mejor que sdk-bridge.executeQuery()**:
- `maxTurns: 1` — respuesta directa, sin tool calls innecesarios
- `allowedTools: []` — Claude no puede ejecutar comandos desde el GA
- Sin QueryMutex — el GA no bloquea ni es bloqueado por Telegram
- Herencia de sesion opcional (enriquece contexto si disponible, no falla si no)

---

## Nuevos Puntos de Integracion Descubiertos (No en Council Anterior)

### 1. Correlacion de Runs via sequence-manager.js
Para M4 (recurrence_rate), el problema era identificar "mismo tipo de issue en runs consecutivos". Solucion: usar `sequence-manager.js` para generar un `run_id` unico por ejecucion. Los issues se correlacionan por `run_id_prev` en audit.jsonl.

### 2. Progress Indicator durante evolve()
`progress-indicator.js` de `shared/` puede mostrar progreso del GA en terminal:
```
[GA] Generation 3/5... population diversity: 0.34 | best fitness: 0.72
```
Zero dependencias nuevas — reusa herramienta existente.

### 3. notification-hook.js — Evento GA_EVOLUTION_COMPLETE
Al completar la evolucion (Layer 2), emitir evento `ga-evolution-complete` via notification-hook.js:
```javascript
// Tras genome.evolve() completar (async)
require('../notifications/notification-hook.js').emit('ga-evolution-complete', {
  generation: genome.generation,
  fitness: genome.fitness,
  bestGene: genome.bestGenome
});
```
Telegram recibira notificacion cuando el GA mejore el genoma. Zero nuevas dependencias.

### 4. framework-health.js — Genome Check Nativo
El script ya tiene la estructura para nuevos checks. El `--check genome` se añade con 15-20 LOC:

```javascript
// En framework-health.js (adicion minimal):
function evaluateGenome(genomeDir) {
  const genomePath = path.join(genomeDir, 'genome.json');
  if (!fs.existsSync(genomePath)) return [{ severity: 'LOW', code: 'GENOME-COLD-START', message: 'Genome not yet initialized' }];
  const genome = JSON.parse(fs.readFileSync(genomePath, 'utf8'));
  const findings = [];
  if (genome.fitness < 0.5) findings.push({ severity: 'MEDIUM', code: 'GENOME-LOW-FITNESS', message: `Fitness ${genome.fitness} below 0.5 threshold` });
  if (genome.generation === 0) findings.push({ severity: 'LOW', code: 'GENOME-GENERATION-ZERO', message: 'No GA evolution yet' });
  return findings;
}
```

### 5. settings-loader.js — Configuracion GA Centralizada
Los parametros del GA (population size, mutation rate, cold start threshold) pueden vivir en `settings.local.json` bajo `ga_config:`:
```json
{
  "ga_config": {
    "population_size": 20,
    "cold_start_threshold": 10,
    "mutation_rate_min": 0.05,
    "mutation_rate_max": 0.15,
    "claude_guidance_enabled": true
  }
}
```
Cargados via `settings-loader.js` en mais-start-ga.js. Si no existe, defaults hardcodeados.

---

## Evolucion de la Arquitectura de Capas (v2)

```
MAIS+ Evolutionary Healer — Arquitectura v2 (con todos los scripts del framework)

Layer 0 (Determinista - SIEMPRE ejecuta):
  healIssues() [existente, sin modificaciones]

Layer 1 (Recording - sincrono):
  run_id = sequence-manager.generateId()
  genome.recordExecution({ run_id, healthBefore, healthAfter, healed, ts })
  → audit.jsonl (append-only + SHA256)
  → agentMemory.json via memory-bank-writer.js (MB-GENOME-XXXXXX)

Layer 2 (Evolution - async via setImmediate):
  ┌─ if GABridge.isAvailable() AND genome.isReadyToEvolve() ─┐
  │  MAB selecciona estrategia: vanilla | BO-guided | Claude  │
  │                                                           │
  │  if Claude-guided:                                        │
  │    weights = GABridge.consultClaude(population, history)  │
  │    GAEngine.evolveWithWeights(weights)                    │
  │  else:                                                    │
  │    GAEngine.evolveVanilla()                               │
  │                                                           │
  │  → populations/gen-NNN.json                               │
  │  → genome.json (atomic via file-utils.writeJson)          │
  │  → notification-hook.emit('ga-evolution-complete')        │
  └───────────────────────────────────────────────────────────┘

Layer 3 (Adaptive Healing - cuando genome.fitness > 0.6):
  healIssuesAdaptive(bestGenome)
  try { adaptive } catch { healIssues() }  // fallback L0 garantizado
```

---

## Analisis Multi-Agente — Decisiones Refinadas

### mais_cto (Challenger)
Aprueba arquitectura v2 con estas decisiones estrategicas:
- **DECISION-01**: GABridge usa `@anthropic-ai/claude-agent-sdk` directamente (NO via sdk-bridge.executeQuery)
- **DECISION-02**: MAB (Multi-Armed Bandit) como selector de estrategia GA — aprendizaje online de cual enfoque funciona mejor por entorno
- **DECISION-03**: MAP-Elites archive para contextos multiples (CI/CD vs local vs production)
- **DECISION-04**: BayGA para cold start (< 10 runs): BO guia la evolucion inicial con datos escasos

### mais_tech_excell (Master)
Refinamientos arquitecturales:
- `sequence-manager.js` para run IDs es correcto pero NO requiere nuevo modulo — añadir `generateRunId()` a mais-start-genome.js directamente
- Population persistence: `populations/` directory con max 50 generaciones (rotation automatica)
- genome.json versionado: incluir `schema_version: "1.0"` para forward compatibility

### mais_back_master (Master)
Integracion de backend:
- `file-utils.writeJson(genomePath, data, true)` con atomic=true para genoma — correcto
- `memory-bank-writer.js` CLI invocado via `spawn()` (no require) para isolation — ya establecido en plan anterior
- audit.jsonl: implementar rotation at 10MB como [WARN] señalado en Legion Review anterior

### mais_ops_master (Master)
Operaciones y resiliencia:
- Cold start threshold = 10 confirmado, pero con nuevo insight: el threshold se puede configurar en `settings.local.json` bajo `ga_config.cold_start_threshold`
- `framework-health.js --check genome` debe retornar FITNESS_STABLE|FITNESS_LEARNING|FITNESS_COLD|FITNESS_DEGRADED
- stagnation_limit = 5 generaciones → reset + diversidad via seed desde audit.jsonl historical

### mais_qa_master (Master)
QA y testing:
- Test de GABridge: mock `@anthropic-ai/claude-agent-sdk` con respuesta JSON predefinida
- Property-based test: genoma post-evolucion NUNCA puede tener `backup_before_heal = false` ni `gitignore_guard = false`
- Integration test: simular 10 ejecuciones → verificar que evolve() se activa exactamente en run 11
- SDK unavailable test: desactivar `@anthropic-ai/claude-agent-sdk` → verificar vanilla GA ejecuta sin error

---

## Estructura de Modulos v2 (con modulo adicional de MAB)

```
.claude/core/scripts/setup/
  mais-start.js            ~150 LOC  entry point (sin cambio de contrato)
  mais-start-core.js       ~500 LOC  MaisInitializer class extraida
  mais-start-genome.js     ~160 LOC  Genome + run ID generation
  mais-start-fitness.js    ~120 LOC  FitnessEngine M1-M5
  mais-start-ga.js         ~180 LOC  GAEngine vanilla + island support
  mais-start-ga-bridge.js   ~80 LOC  GABridge (Claude direct SDK query)
  mais-start-ga-mab.js      ~60 LOC  MAB selector (vanilla|BO|Claude)

Total: ~1250 LOC (7 modulos, todos <= 500 LOC, CleanCode gate respetado)

.claude/Framework/genome/
  genome.json              Best current genome
  genome.lock              Lock file (previene evolve() concurrente)
  audit.jsonl              Append-only, SHA256 per line, rotate at 10MB
  audit.jsonl.1            Rotated log (last rotation)
  populations/             gen-001.json ... gen-050.json (max 50, circular)
  map-elites/              ci.json | local.json | production.json
```

---

*Council COUNCIL-20260305160503 | Fase 1 (Deep Analysis) | 2026-03-05*
*Correcciones vs COUNCIL-20260305154443:*
*- sdk-bridge.executeQuery() firma corregida → GABridge usa SDK directo*
*- MAB selector añadido como modulo dedicado*
*- MAP-Elites archive para contextos multiples*
*- 4 nuevos scripts de integracion descubiertos (sequence-manager, progress-indicator, hardening-utils, notification-hook)*
