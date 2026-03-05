# Plan Tecnico — COUNCIL-20260305154443
# Sistema Evolutivo Auto-Healing: Genoma + GA Engine
# Stack: JavaScript/Node.js | Scope: MVP+ (8.3h IA)
# Generado: 2026-03-05

---

## Decisiones Tecnicas

1. **Zero dependencias externas**: GA engine en vanilla Node.js stdlib (fs, path, crypto).
   Justificacion: framework no puede depender de paquetes externos no controlados.

2. **Arquitectura de capas con fallback garantizado**:
   `healIssues()` determinista SIEMPRE ejecuta. GA opera como capa encima, no sustituto.

3. **Separacion de modulos** para respetar CleanCode 650 LOC gate:
   - `mais-start-genome.js` (~150 LOC): Genome class, persistencia, validacion
   - `mais-start-fitness.js` (~120 LOC): FitnessEngine, calculo M1-M5
   - `mais-start-ga.js` (~180 LOC): GAEngine, selection/crossover/mutation/elitism
   - `mais-start-core.js` (~500 LOC): extraccion de MaisInitializer class (refactor)
   - `mais-start.js` (~150 LOC): entry point, main(), CLI parsing (reducido)

4. **Persistencia en directorio dedicado**: `.claude/Framework/genome/`
   No contaminar Memory/ con datos de entrenamiento GA.

5. **Audit trail append-only JSONL** con SHA256 checksum por linea.
   Inmutable una vez escrito. Permite verificacion de integridad.

---

## Arquitectura (ASCII)

```
MAIS+ Framework — Evolutionary Healer Architecture

  /mais_start
       |
       v
  mais-start.js (entry point, ~150 LOC)
       |
       v
  MaisInitializer (mais-start-core.js, ~500 LOC)
  +----+-------------------------------------------+
  |    |                                           |
  |    v                                           |
  |  run()                                         |
  |    |                                           |
  |    +---> [1] calculateHealthScore() -> hBefore |
  |    |                                           |
  |    +---> [2] healIssues()  <-- DETERMINISTIC   |
  |    |        Layer 0 (ALWAYS runs)              |
  |    |                                           |
  |    +---> [3] calculateHealthScore() -> hAfter  |
  |    |                                           |
  |    +---> [4] genome.recordExecution()          |
  |    |        (sync, atomic write)               |
  |    |                                           |
  |    +---> [5] if genome.isReadyToEvolve():      |
  |               setImmediate(genome.evolve)       |
  |               (async, non-blocking)            |
  +---------------------------------------------------+

  Genome Module (mais-start-genome.js)
  +-----------------------------------+
  | genome.json (best current genome) |
  | populations/gen-NNN.json (history)|
  | audit.jsonl (append-only + sha256)|
  +-----------------------------------+
        |
        v
  GAEngine (mais-start-ga.js)
  +-----------------------------+
  | selection (tournament k=3)  |
  | crossover (uniform r=0.7)   |
  | mutation (adaptive 0.05-0.15|
  | elitism (top 10%)           |
  +-----------------------------+
        |
        v
  FitnessEngine (mais-start-fitness.js)
  +---------------------------------------+
  | M1: repair_success_rate (w=0.35)      |
  | M2: time_to_heal (w=0.20)             |
  | M3: health_score_delta (w=0.25)       |
  | M4: recurrence_rate (w=0.15)          |
  | M5: false_positive_rate (w=0.05)      |
  +---------------------------------------+

  Integration Points (existing framework):
  +------------------------------------------+
  | agentMemory.json  <- MB-GENOME-XXXXXX     |
  | framework-health.js <- --check genome     |
  | memory-bank-writer.js (reused, unmodified)|
  | file-utils.js atomicWrite (reused)        |
  | audit.jsonl (new, .claude/Framework/genome|
  +------------------------------------------+
```

---

## Riesgos

| Risk | Severity | Mitigation |
|------|----------|------------|
| GA converge prematuramente a minimo local | MEDIUM | diversity threshold + restart si diversity < 0.2 |
| Cold start lento (10 runs) | LOW | genoma canonico inicial con fitness=0.5 predefinida |
| Corrupt genome.json bloquea healing | CRITICAL | fallback determinista siempre activo (Layer 0) |
| Audit.jsonl crece indefinidamente | LOW | rotate despues de 10MB, comprimir con gz |
| Performance: fitness calc en cada run | LOW | calculo O(1) con datos pre-calculados |

---

## Tareas por Agente

### TASK-F1: Instrumentacion + Data Collection
**Agent**: mais_back_master | **Files**: mais-start-core.js (extraccion), mais-start.js
**Action**: Extraer MaisInitializer a mais-start-core.js + agregar recordExecution() al run()
**Deps**: Ninguna | **DoD**: [x] extraccion sin regresion de tests existentes, [x] recordExecution() escribe audit.jsonl

### TASK-F2: Genome Module
**Agent**: mais_tech_excell | **Files**: mais-start-genome.js, .claude/Framework/genome/
**Action**: Implementar Genome class con load/save/validate/canonicalInit/isReadyToEvolve/recordExecution
**Deps**: TASK-F1 (estrutura de archivos) | **DoD**: [x] genome.json persiste entre runs, [x] cold start >= 10 runs, [x] audit.jsonl append con sha256

### TASK-F3: Fitness Engine
**Agent**: mais_tech_excell | **Files**: mais-start-fitness.js
**Action**: Implementar FitnessEngine con calculo M1-M5, pesos normalizados, clamp [0.0, 1.0]
**Deps**: TASK-F1 (healthBefore/After disponibles) | **DoD**: [x] fitness entre [0.0, 1.0], [x] property tests pasan

### TASK-F4: GA Engine
**Agent**: mais_back_master | **Files**: mais-start-ga.js
**Action**: Implementar GAEngine con selection/crossover/mutation/elitism. GENE_SCHEMA con fixed fields.
**Deps**: TASK-F3 (fitness calculado) | **DoD**: [x] invariante fixed genes nunca mutan, [x] population size constante, [x] deterministic con seed

### TASK-F5: Framework Integration
**Agent**: mais_ops_master | **Files**: mais-start-core.js, hardening/framework-health.js
**Action**: Integrar genome.evolve() en run() + agregar --check genome a framework-health.js
**Deps**: TASK-F2, TASK-F4 | **DoD**: [x] --check genome retorna GENOME_READY | COLD_START | FITNESS_STABLE

### TASK-F6: Test Suite
**Agent**: mais_qa_master | **Files**: .claude/core/test/setup/mais-start-ga.test.js
**Action**: Suite gaEngine con property tests, deterministic seeding, golden genomes
**Deps**: TASK-F3, TASK-F4 | **DoD**: [x] 5 test files, [x] registrado en runner.js, [x] 60% coverage

---

## Output de este Council (Fase 1 + 2 + 3)

Este plan es el OUTPUT del Council. La implementacion (Fase 3) de este council
es publicar el resultado como comentarios en GitHub Issue #36:
- Comentario 1: Fase 1 (Council brainstorm analysis — este plan)
- Comentario 2: Fase 2 (Deep research) + Fase 3 (Sintesis definitiva)
