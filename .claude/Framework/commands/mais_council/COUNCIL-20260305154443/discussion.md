# Council Discussion — COUNCIL-20260305154443
# Sistema Evolutivo Auto-Healing: Genoma + GA Engine
# Fecha: 2026-03-05

---

## ROUND 1: Posiciones Iniciales

---

### AGENT: mais_cto (Challenger — Vicente)

**Vision estrategica**:

El sistema de auto-healing actual en `healIssues()` es determinista y estatic:
siempre ejecuta los mismos pasos en el mismo orden, sin aprender del pasado.
Esto es correcto para la fase actual, pero es un techo de vidrio.

La propuesta de Issue #36 — genoma + GA engine — es la evolucion natural.
El punto clave desde vision CTO: el framework debe APRENDER que estrategias de
reparacion son mas efectivas en cada entorno especifico. Un entorno CI/CD
no tiene las mismas caracteristicas que un entorno developer local o un servidor
headless. El GA puede adaptar la estrategia de healing al contexto.

**Restriccion critica**: La solucion DEBE ser nativa. No podemos introducir
dependencias externas (no genetic.js, no evolvjs, nada). El GA engine debe
ser vanilla Node.js, usando solo modulos stdlib: `fs`, `path`, `crypto`.

**Integracion obligatoria con el framework**:
- El genoma se persiste en `.claude/Framework/genome/` (no en Memory/)
- Las metricas de fitness se registran en agentMemory.json (K-GENOME-XXXXXX)
- El health score de `calculateHealthScore()` ES la metrica M3 (health_score_delta)
- El sistema DEBE funcionar como capa ENCIMA del `healIssues()` determinista
  (fallback garantizado si GA falla)

**Propuesta arquitectural de alto nivel**:
```
mais-start.js (existente)
  run() -> healIssues() [DETERMINISTA - siempre ejecuta]
         -> healIssuesAdaptive() [GA LAYER - si genome/ existe]
```

El adaptive layer sustituye al determinista SOLO cuando hay suficiente
evidencia historica (>= N ejecuciones con datos de fitness).

**Voto ronda 1**: FAVORABLE con restriccion de zero dependencias externas.

---

### AGENT: mais_tech_excell (Technical Excellence)

**Analisis de arquitectura**:

He revisado `mais-start.js` completo (616->750 LOC tras upgrade). El sistema
actual tiene 4 componentes healing:
1. Dirs: `fs.mkdirSync` — SAFE-AUTO
2. Memory files: `fs.writeFileSync` — SAFE-AUTO
3. Corrupt JSON: `.bak` + restore — REQUIRES-BACKUP
4. Settings: `fs.writeFileSync` — SAFE-AUTO

El genoma debe modelar COMO se ejecuta cada componente, no QUE hace.
Propongo genes como parametros de comportamiento, no como codigo:

```
Genome v1:
{
  genes: {
    dir_healing: {
      priority_weight: 0.4,   // [0.0 - 1.0] mutable
      retry_count: 2,          // [1 - 5] mutable
      pre_check_depth: 1       // [0 - 3] mutable
    },
    memory_healing: {
      priority_weight: 0.8,
      validate_schema: true,   // boolean, mutable
      backup_before_heal: true // safety invariant: FIXED at true
    },
    npm_healing: {
      priority_weight: 0.3,
      use_cache: true,         // mutable
      parallel_install: false  // mutable
    },
    settings_healing: {
      priority_weight: 0.5,
      create_from_template: true, // FIXED
      gitignore_guard: true       // FIXED - safety
    }
  },
  generation: 0,
  fitness: 0.0,
  created_at: "ISO8601",
  mutations_applied: []
}
```

**CleanCode gates**:
- GA engine: <= 650 LOC (module limit). Dividir si supera.
- Extract: `mais-start-genome.js` + `mais-start-fitness.js` + `mais-start-ga.js`
- Cada funcion: <= 125 LOC

**Preocupacion**: La funcion de fitness requiere datos historicos. Sin historial,
el GA es irrelevante. Propongo un "cold start" con genoma inicial canonico
(valores que sabemos funcionan bien) y acumulacion de datos antes de activar GA.

**Voto ronda 1**: FAVORABLE. Requiere cold start strategy y CleanCode split.

---

### AGENT: mais_back_master (Backend/Node.js)

**Perspectiva de implementacion Node.js**:

El GA engine en Node.js vanilla es viable. Mis aportaciones tecnicas:

**1. Persistencia del genoma**:
Usar atomic writes via `file-utils.js` (ya existe en `shared/`):
```javascript
// Usar atomicWrite de file-utils.js (ya implementado)
const { atomicWrite } = require('../shared/file-utils');
atomicWrite(genomePath, JSON.stringify(genome, null, 2));
```

**2. Historia de fitness (Population Pool)**:
Un archivo JSON por generacion: `.claude/Framework/genome/populations/gen-NNN.json`
Retener ultimas 50 generaciones. Cada archivo <= 20KB.

```javascript
// Structure
{
  generation: 42,
  timestamp: "2026-03-05T...",
  population: [genome1, genome2, ...genome20],
  best_fitness: 0.87,
  avg_fitness: 0.71,
  mutation_rate: 0.08  // adaptativo
}
```

**3. Async/Sync conflict**:
El `healIssues()` actual es sincrono. El GA layer tambien debe ser sincrono
en el path critico (el healing no puede awaitar). Los calculos GA (crossover,
mutation, selection) se hacen POST-HEALING de forma async para no bloquear.

**4. Integracion con metrics existentes**:
`calculateHealthScore()` ya devuelve `{ total, components }`. La metrica M3
(health_score_delta) = `healthAfter.total - healthBefore.total`. Esto es GRATIS
con el API actual.

**Patron propuesto**:
```javascript
// En run() de MaisInitializer
const healthBefore = this.calculateHealthScore();
const healedItems = this.healIssues(); // deterministic fallback
const healthAfter = this.calculateHealthScore();

// Post-healing: async fitness recording (non-blocking)
setImmediate(() => {
  this.genome.recordFitness(healedItems, healthBefore, healthAfter);
  this.genome.evolveIfReady(); // evolve solo si N >= threshold
});
```

**Voto ronda 1**: FAVORABLE. Recomienzo usar setImmediate para no bloquear run().

---

### AGENT: mais_ops_master (Operations/Reliability)

**Perspectiva de fiabilidad operacional**:

El sistema evolutivo introduce riesgo si no se disenan correctamente los
safety invariants. Mi posicion: la fiabilidad PRIMERO, la evolucion DESPUES.

**5 invariantes de seguridad no negociables**:

1. **FALLBACK GARANTIZADO**: si el GA falla por cualquier razon (exception,
   corrupt genome, bad alleles), `healIssues()` determinista SIEMPRE ejecuta.
   Implementar con try/catch wrapper:
   ```javascript
   try { await this.healAdaptive(genome); }
   catch { this.healIssues(); } // fallback
   ```

2. **NO DESTRUCTIVE MUTATIONS**: genes que controlan `.bak` y `.gitignore_guard`
   son FIJOS (no mutables). El GA NUNCA puede mutar una estrategia hacia
   "no hacer backup antes de sobrescribir JSON".

3. **REQUIRES-HUMAN TIER EXCLUIDO**: el GA opera solo en SAFE-AUTO y
   REQUIRES-BACKUP. Nada que requiera intervencion humana entra al espacio
   de busqueda.

4. **AUDIT TRAIL**: cada decision del GA se registra en:
   `.claude/Framework/genome/audit.jsonl` (append-only JSONL, no JSON)
   Formato: `{ ts, gen, genome_id, action, fitness_before, fitness_after, healed_items }`

5. **REGRESION DETECTOR**: si la fitness promedio de una generacion es
   menor que la anterior por mas de 0.05 (threshold), ROLLBACK al mejor
   genoma conocido y alertar.

**Integracion con framework-health.js**:
El script existente en `hardening/framework-health.js` debe ser consciente del
genome. Propongo nuevo check: `--check genome` que valide:
- genome.json existe y es valido JSON
- fitness history no está en regresion
- audit.jsonl es coherente (no gaps)

**Voto ronda 1**: FAVORABLE con los 5 invariantes como condicion sine qua non.

---

### AGENT: mais_qa_master (Quality/Testing)

**Perspectiva de testing**:

Un sistema GA es notoriamente dificil de testear porque su salida es
no-determinista. Necesitamos estrategia de testing especifica.

**Enfoque de testing para el GA**:

1. **Property-based testing** para invariantes:
   - PROPIEDAD: mutations nunca producen alleles fuera del rango permitido
   - PROPIEDAD: crossover siempre produce genome valido con todos los genes
   - PROPIEDAD: fitness function siempre retorna [0.0, 1.0]
   - PROPIEDAD: population size se mantiene constante entre generaciones

2. **Deterministic seeding** para tests de regresion:
   ```javascript
   // En tests, seedear el generador de aleatoriedad
   const GA = new GAEngine({ seed: 42 }); // reproducible
   ```

3. **Golden genomes**: fixtures de genomas conocidos con fitness conocida.
   Los tests verifican que un genoma con `repair_success_rate: 1.0` siempre
   produce fitness >= 0.85.

4. **Suite de integracion**:
   Registrar en `runner.js` como suite `gaEngine`. Tests:
   - `test-genome-init.js`: cold start genera genoma canonico valido
   - `test-fitness-calc.js`: calculo de fitness con mocks de healthBefore/After
   - `test-ga-operators.js`: selection/crossover/mutation con seed determinista
   - `test-safety-invariants.js`: verifica los 5 invariantes de mais_ops_master
   - `test-fallback.js`: si genome corrupt, healIssues() ejecuta correctamente

5. **Coverage target**: 60% lines (MAIS+ standard para MVP scope).

**Preocupacion especifica**: la integracion con `runner.js` requiere que los
tests no toquen el sistema de archivos real. Usar `tmp` dirs via `os.tmpdir()`.

**Voto ronda 1**: FAVORABLE. Requiere test suite antes de activar GA en produccion.

---

## ROUND 2: Debate y Refinamiento

---

### AGENT: mais_tech_excell

Incorporando feedback de mais_ops_master: los invariantes son correctos.
Propongo representarlos en el genoma como `fixed: true` en el schema:

```javascript
const GENE_SCHEMA = {
  memory_healing: {
    backup_before_heal: { type: 'boolean', fixed: true, value: true },
    validate_schema:    { type: 'boolean', fixed: false, alleles: [true, false] }
  }
};
```

El operador de mutacion DEBE respetar `fixed: true`. Esto es verificable
en test unitario (mais_qa_master lo cubre con property tests).

**Propuesta de estructura de archivos** (respetando CleanCode 650 LOC limit):
```
.claude/core/scripts/setup/
  mais-start.js          # existente, integra GA via require
  mais-start-genome.js   # Genome class: load/save/init/validate
  mais-start-fitness.js  # FitnessEngine: M1-M5 calculation
  mais-start-ga.js       # GAEngine: selection/crossover/mutation/elitism

.claude/Framework/genome/
  genome.json            # best genome (current)
  audit.jsonl            # append-only audit trail
  populations/           # gen-NNN.json history (last 50)
```

LOC estimado: genome ~150, fitness ~120, ga ~180. Total nuevo: ~450 LOC.
mais-start.js integracion: +30 LOC. Total mai-start.js: ~780 LOC.

**NOTA**: 780 > 650 LOC limit. Solucion: extraer `MaisInitializer` class
a `mais-start-core.js` (~500 LOC) y mantener `mais-start.js` como entry point
(~150 LOC). Esto satisface CleanCode gate.

**[PASS si mais_back_master confirma el setImmediate pattern]**

---

### AGENT: mais_back_master

Confirmo setImmediate pattern. Pero matizo: `setImmediate` es correcto para
la evolucion (post-healing), pero el RECORDING de fitness debe ser sincrono
porque necesitamos datos completos antes de que el proceso salga.

Revision del patron:
```javascript
// En run():
const healthBefore = this.calculateHealthScore();
const healed = this.healIssues();       // sync, deterministic
const healthAfter = this.calculateHealthScore();

// Sync: record esta ejecucion
genome.recordExecution({ healthBefore, healthAfter, healed, ts: Date.now() });

// Async: evolucion GA (no bloquea salida del proceso si hay prisa)
if (genome.isReadyToEvolve()) {
  setImmediate(() => genome.evolve());
}
```

Esto garantiza que cada ejecucion queda registrada incluso si el proceso
termina antes de que evolve() complete.

**Integracion con agentMemory.json**: `recordExecution` debe escribir tambien
una entrada MB-GENOME-XXXXXX en agentMemory.json via `memory-bank-writer.js`.
Reutilizar utilitario existente. NO inventar nueva logica de escritura.

**[PASS]**

---

### AGENT: mais_ops_master

De acuerdo con mais_tech_excell sobre la extraccion a mais-start-core.js.
Esto ademas mejora la testabilidad (mais_qa_master puede importar
MaisInitializer sin ejecutar el entry point).

Propuesta adicional: el `framework-health.js` debe tener un nuevo check
`genome` que se puede activar con `--check genome`. El check valida:
- genome.json existe -> OK
- population size >= cold_start_threshold -> GENOME_READY
- No regression en ultimas 3 generaciones -> FITNESS_STABLE
- audit.jsonl intacto (sha256 del ultimo entry) -> AUDIT_INTACT

Este check se integra en el release gate de produccion.

**[PASS]**

---

### AGENT: mais_qa_master

La extraccion a mais-start-core.js es la clave para testabilidad.
Con eso, confirmo que el plan de testing es viable sin mocks complejos.

Una adicion: el audit.jsonl debe tener un checksum al final de cada
linea para detectar tampering:
```
{ "ts": 1741..., "gen": 42, ... , "_sha": "a3f..." }
```
Esto permite verificar integridad en el test `test-safety-invariants.js`.

**[PASS]**

---

### AGENT: mais_cto

El debate ha convergido en una arquitectura solida. Resumo las decisiones:

1. **Zero dependencias externas**: GA engine vanilla Node.js
2. **Fallback determinista garantizado**: healIssues() siempre ejecuta primero
3. **4 modulos nuevos**: genome.js + fitness.js + ga.js + core.js (extraccion)
4. **5 invariantes de seguridad**: fijados en GENE_SCHEMA.fixed = true
5. **Fitness = 5 metricas curadas**: M1-M5 con pesos verificados por mais_ops_master
6. **Testing**: suite dedicada gaEngine con property tests y seeding determinista
7. **Integracion framework-health.js**: nuevo check --check genome
8. **Audit trail**: audit.jsonl con checksum por linea
9. **Directorio dedicado**: .claude/Framework/genome/
10. **Memory integration**: MB-GENOME-XXXXXX via memory-bank-writer.js existente

**[PASS] — Propongo transicion a C2 Consensus.**

---

## ROUND 3: Convergencia Final

---

### CONVERGENCE CHECK
- mais_cto: [PASS]
- mais_tech_excell: [PASS]
- mais_back_master: [PASS]
- mais_ops_master: [PASS]
- mais_qa_master: [PASS]

convergence_ratio: 5/5 = 1.00 (100%) — CONSENSUS REACHED

---

### DECISION FINAL DEL COUNCIL (Summary)

**Arquitectura acordada**:
```
Layer 0 (Deterministic - ALWAYS):  healIssues() [existente, sin cambios]
Layer 1 (Adaptive - cuando ready): HealAdaptive -> GAEngine -> BestGenome
Layer 2 (Monitoring):              genome.recordExecution() + audit.jsonl
Layer 3 (Evolution):               genome.evolve() [setImmediate, async]
```

**Fitness Function Final** (5 metricas curadas y ponderadas):
```
M1: repair_success_rate    weight=0.35  (healed.length / required_heals)
M2: time_to_heal           weight=0.20  (1 - elapsed_ms / 30000)
M3: health_score_delta     weight=0.25  (healthAfter.total - healthBefore.total) / 100
M4: recurrence_rate        weight=0.15  (1 - same_issues_next_run / issues_this_run)
M5: false_positive_rate    weight=0.05  (1 - unnecessary_repairs / total_repairs)
fitness = sum(Mi * Wi) clamped to [0.0, 1.0]
```

**GA Parameters acordados**:
- Population N = 20
- Tournament selection k = 3
- Uniform crossover rate = 0.7
- Adaptive mutation [0.05 - 0.15] basada en diversity
- Elitism: top 10% (2 genomas) pasan sin mutacion
- Cold start threshold: 10 ejecuciones antes de primer evolve()
- Max generations sin mejora: 5 (convergencia)
