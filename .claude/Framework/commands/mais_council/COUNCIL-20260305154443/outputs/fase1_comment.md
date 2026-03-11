## Council Analysis — COUNCIL-20260305154443 | Fase 1: Brainstorming Framework-Native

> **Agentes participantes**: mais_cto / mais_tech_excell / mais_back_master / mais_ops_master / mais_qa_master
> **Rounds**: 3 | **Convergence**: 5/5 (100%) | **Fecha**: 2026-03-05

---

### Restriccion Global Aplicada

Toda la arquitectura propuesta es **nativa al framework**. Cero dependencias externas para el GA engine. La solucion se adapta al framework, no al reves.

---

### Puntos de Integracion Identificados (Obligatorios)

| Punto de Integracion | Recurso Existente | Rol en el Sistema GA |
|---|---|---|
| `healIssues()` | `mais-start.js:530-563` | **Layer 0 determinista** — fallback garantizado, siempre ejecuta |
| `calculateHealthScore()` | `mais-start.js:440-474` | **Metrica M3 gratis** — `healthAfter.total - healthBefore.total` |
| `file-utils.js atomicWrite` | `core/scripts/shared/` | Persistencia atomic del genoma |
| `memory-bank-writer.js` | `core/scripts/operativa/` | MB-GENOME-XXXXXX en agentMemory.json |
| `framework-health.js` | `core/scripts/hardening/` | Nuevo check `--check genome` |
| `.claude/Framework/genome/` | (nuevo directorio) | Directorio dedicado para genoma, poblaciones, audit |

---

### Arquitectura de Capas Propuesta

```
MAIS+ Evolutionary Healer — Arquitectura de 4 Capas

Layer 0 (Determinista - SIEMPRE ejecuta):
  healIssues() [existente, sin modificaciones]
  ↓ resultado: healed[] + healthBefore/After

Layer 1 (Recording - sincrono):
  genome.recordExecution({ healthBefore, healthAfter, healed, ts })
  → audit.jsonl (append-only JSONL + SHA256 por linea)
  → agentMemory.json via memory-bank-writer.js

Layer 2 (Evolution - async, no bloqueante):
  if genome.isReadyToEvolve():
    setImmediate(() => genome.evolve())  // NO bloquea process exit
  GAEngine: selection → crossover → mutation → elitism
  FitnessEngine: M1-M5 → fitness [0.0, 1.0]

Layer 3 (Adaptive Healing - activado cuando genome.isReady()):
  healIssuesAdaptive(bestGenome)  // orden/prioridad desde genoma
  // SIEMPRE con fallback: try { adaptive } catch { healIssues() }
```

---

### Modelo de Genoma (Genome v1)

```json
{
  "genes": {
    "dir_healing": {
      "priority_weight": 0.4,
      "retry_count": 2,
      "pre_check_depth": 1
    },
    "memory_healing": {
      "priority_weight": 0.8,
      "validate_schema": true,
      "backup_before_heal": true
    },
    "npm_healing": {
      "priority_weight": 0.3,
      "use_cache": true,
      "parallel_install": false
    },
    "settings_healing": {
      "priority_weight": 0.5,
      "create_from_template": true,
      "gitignore_guard": true
    }
  },
  "generation": 0,
  "fitness": 0.0,
  "created_at": "ISO8601",
  "mutations_applied": []
}
```

Los campos marcados como safety invariants (`backup_before_heal`, `gitignore_guard`, `create_from_template`) son **FIJOS** en el GENE_SCHEMA (`fixed: true`). El operador de mutacion NO puede tocarlos.

---

### Fitness Function Final (5 Metricas Curadas)

| ID | Metrica | Peso | Formula |
|---|---|---|---|
| M1 | repair_success_rate | **0.35** | `healed.length / required_heals` |
| M2 | time_to_heal | **0.20** | `1 - elapsed_ms / 30000` (normalizado) |
| M3 | health_score_delta | **0.25** | `(healthAfter - healthBefore) / 100` |
| M4 | recurrence_rate | **0.15** | `1 - same_issues_next_run / issues_this_run` |
| M5 | false_positive_rate | **0.05** | `1 - unnecessary_repairs / total_repairs` |

`fitness = clamp(sum(Mi * Wi), 0.0, 1.0)`

Justificacion de pesos: M1 y M3 dominan (60% combinado) porque son los indicadores mas directos de salud. M4 captura el aprendizaje real (no reparar lo mismo dos veces). M2 y M5 son indicadores secundarios de eficiencia.

---

### Parametros GA Acordados

| Parametro | Valor | Razon |
|---|---|---|
| Population N | 20 | Diversidad suficiente sin overhead de memoria |
| Tournament selection | k=3 | Balance entre presion selectiva y diversidad |
| Crossover rate | 0.7 (uniform) | Estandar para espacios de parametros continuos |
| Mutation rate | 0.05-0.15 adaptativa | Aumenta si diversity < 0.2 (evitar minimo local) |
| Elitism | top 10% (2 genomas) | Sin regresiion garantizada entre generaciones |
| Cold start threshold | 10 ejecuciones | Minimo de datos historicos antes de primer evolve() |
| Stagnation limit | 5 generaciones sin mejora | Convergencia → reset con diversidad |

---

### 5 Invariantes de Seguridad (No Negociables)

1. **FALLBACK GARANTIZADO**: `healIssues()` determinista siempre ejecuta, independientemente del estado del GA.
2. **NO DESTRUCTIVE MUTATIONS**: genes `fixed: true` son inmutables. El GA NUNCA puede evolucionar hacia "no backup".
3. **REQUIRES-HUMAN EXCLUIDO**: el espacio de busqueda GA cubre solo SAFE-AUTO y REQUIRES-BACKUP.
4. **AUDIT TRAIL INMUTABLE**: `audit.jsonl` append-only con SHA256 por linea. Cada decision del GA trazable.
5. **REGRESION DETECTOR**: si fitness promedio cae >0.05 vs generacion anterior, rollback al mejor genoma conocido.

---

### Estructura de Modulos (Respetando CleanCode 650 LOC Gate)

```
.claude/core/scripts/setup/
  mais-start.js         ~150 LOC  entry point + CLI parsing (REDUCIDO)
  mais-start-core.js    ~500 LOC  MaisInitializer class (extraido)
  mais-start-genome.js  ~150 LOC  Genome class: load/save/init/validate/record
  mais-start-fitness.js ~120 LOC  FitnessEngine: M1-M5 calculation
  mais-start-ga.js      ~180 LOC  GAEngine: selection/crossover/mutation/elitism

.claude/Framework/genome/
  genome.json           Best current genome (updated each evolution)
  audit.jsonl           Append-only audit trail (SHA256 per line)
  populations/          gen-001.json ... gen-NNN.json (last 50 generations)
```

---

### 6 Fases de Implementacion Propuestas

| Fase | Nombre | Agent | Output |
|---|---|---|---|
| F1 | Instrumentacion + Data Collection | mais_back_master | mais-start-core.js extraccion + recordExecution() |
| F2 | Genome Module | mais_tech_excell | mais-start-genome.js + `.claude/Framework/genome/` |
| F3 | Fitness Engine | mais_tech_excell | mais-start-fitness.js con M1-M5 |
| F4 | GA Engine | mais_back_master | mais-start-ga.js con GENE_SCHEMA |
| F5 | Framework Integration | mais_ops_master | integration + `--check genome` en framework-health.js |
| F6 | Test Suite | mais_qa_master | `mais-start-ga.test.js` + property tests + seeding determinista |

---

### Ventajas Clave de esta Arquitectura

- **Zero riesgo operacional**: Layer 0 siempre activo. El GA no puede romper el healing.
- **Aprendizaje contextual**: el genoma evolucionado para CI/CD es distinto al de developer local.
- **Trazabilidad total**: audit.jsonl permite saber exactamente por que el GA tomo cada decision.
- **Vanilla Node.js**: zero dependencias externas. Compatible con cualquier entorno donde MAIS+ funcione.
- **Integracion natural**: reutiliza `calculateHealthScore()`, `file-utils.js`, `memory-bank-writer.js` sin modificarlos.

---

*Council COUNCIL-20260305154443 | Fase 1 | mais_cto / mais_tech_excell / mais_back_master / mais_ops_master / mais_qa_master*
