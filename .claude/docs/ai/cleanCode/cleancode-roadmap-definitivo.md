# CleanCode Roadmap — Definitivo
**MAIS+ Framework | Feature Consolidation & Adaptation**
Document: v1.0 | Date: 2026-03-06 | Sessions: 1, 2, 3, 4, 5, 7, 8, 16

---

## Resumen ejecutivo

Este documento consolida ~45 features propuestas en 8 sesiones de analisis en
22 features definitivas, eliminando duplicidades, hibridando features compatibles
y adaptando cada una a la arquitectura real del framework (34 agentes, hooks,
sistema de healing, memoria three-tier, WebOS dashboard).

**Features eliminadas por duplicidad total**: 12 (absorbidas en merges).
**Features mergeadas/hibridadas**: 23 originales -> 8 consolidadas.
**Features nuevas sin duplicidad**: 14 conservadas directamente.

---

## Indice de Decisiones de Merge

| Fuentes originales (sesion/ID) | Decision | Feature resultante |
|-------------------------------|----------|--------------------|
| S1-GC1 + S5-GC1 + S8-GC1 | MERGE | ENFORCE-01 |
| S1-GC2 + S5-GC2 + S8-GC2 + S8-GC3-Living | MERGE | EVOLVE-01 |
| S1-GC4-ESLint + S16-MR3-YAML-ESLint | MERGE | ENFORCE-03 |
| S1-MR1-Dashboard + S5-MR6-TUI-tab + S8-GC4-Observatory + S5-MR2-CrossSession | MERGE | DASH-01 |
| S1-MR2-Aggregator + S8-MR3-Trend + S5-MR2-CrossSession | MERGE | AUDIT-01 |
| S1-MR3-Svelte/Next/Nuxt + S7-MR4-LLM/Kotlin/Ruby | MERGE | PROFILE-01 |
| S1-MR4-InterProfile + S1-MR3-CompletAudit | MERGE | AUDIT-02 |
| S1-MR6-Autofix + S3-MR6-Codemod + S5-GC4-SelfHealing | MERGE | EVOLVE-02 |
| S1-Gem1-Path + S5-MR1-PathBug + S7-Gem1-PathBug-CRIT + S5-Gem1-base_dir | MERGE | INFRA-01 |
| S1-Gem4-summary + S1-Gem8-validate | MERGE | AUDIT-03 |
| S5-MR4-StackAutoDetect + S3-Gem1-MaisLint + S8-GC4-UniversalCLI | MERGE | ENFORCE-02 |
| S7-GC3-AutoUpgrade + S7-MR6-v1Patch | MERGE | PROFILE-03 |
| S8-GC4-QualityAPI | EVALUADO: valor unico como capa externa | EXT-01 |
| S7-MR5-AgentCompliance | CONSERVADO: metrica clave WebOS | AUDIT-04 |

---

## Catalogo de Features Definitivas

---

### INFRA-01. Universal Path Fix
**Estado**: FIX CRITICO
**Prioridad**: P0 | **Implementabilidad**: ALTA | **Horizon**: NOW
**Fuentes**: S1-Gem1, S5-MR1, S5-Gem1, S7-Gem1 (CRITICAL P0), S8-MR6
**Dependencias**: ninguna (prerequisito de todo lo demas)

#### Que es

Correccion batch de todos los errores de ruta que afectan silenciosamente
la carga de perfiles por agentes y scripts. Hay al menos tres variantes del
mismo problema que se repiten en multiples sesiones de analisis, lo que
confirma su severidad sistematica.

Errores identificados [VERIFIED]:
- `index.yaml base_dir`: apunta a `.claude/CORE/cleanCodeRules/cleanCode`
  (ruta inexistente). Ruta correcta: `.claude/core/cleanCode`.
- `agent_binding.read_index`: case mismatch en nombre de campo (camelCase
  vs snake_case inconsistente entre perfiles).
- Comentarios en cabecera de perfiles (typescript.yaml, react.yaml, python.yaml)
  referenciando ruta antigua `.claude/code/{stack}.yaml`.

#### Approach

Script batch unico (`fix-paths.js`) que:
1. Corrige `base_dir` en `index.yaml`.
2. Normaliza `agent_binding.read_index` en los 26 perfiles via `js-yaml`.
3. Actualiza comentarios de cabecera con ruta canonica.
4. Genera report de cambios con diff por archivo.

Execution: one-shot. Tiempo estimado: 30 min.

#### Nota de adaptacion MAIS+

Esta feature se repite literalmente 4 veces en las sesiones de analisis.
El pattern repetido es EXACTAMENTE el que MAIS+ detecta como `K-XXXXXX`
de error critico sistematico. Debe ejecutarse ANTES de cualquier otra
feature de esta lista. Prerequisito P0 absoluto.

---

### INFRA-02. Proper YAML Parser Integration
**Estado**: FIX
**Prioridad**: P1 | **Implementabilidad**: ALTA | **Horizon**: NOW
**Fuentes**: S8-MR4, S8-MR6
**Dependencias**: INFRA-01

#### Que es

Reemplazar el parsing ad-hoc de YAML (regex sobre strings) que usa
`cleancode-gate.js` por `js-yaml` en todos los scripts que leen perfiles.
El parsing actual falla silenciosamente en definiciones de umbral complejas
y multi-linea.

#### Approach

Auditoria de todos los scripts en `.claude/core/scripts/rules/` y
`.claude/core/scripts/` que hacen `require('fs').readFileSync` sobre archivos
`.yaml`. Sustituir por `require('js-yaml').load(...)`. Validar que todos los
26 perfiles parsean correctamente con test de validacion post-cambio:

```bash
node -e "const y=require('js-yaml'),fs=require('fs'),p=require('path');
const d='.claude/core/cleanCode';
fs.readdirSync(d).filter(x=>x.endsWith('.yaml')).forEach(x=>{
  try{y.load(fs.readFileSync(p.join(d,x),'utf8'));console.log('OK',x)}
  catch(e){console.log('FAIL',x,e.message)}
})"
```

---

### INFRA-03. Fix CCN Inconsistency — typescript.yaml
**Estado**: FIX
**Prioridad**: P1 | **Implementabilidad**: ALTA | **Horizon**: NOW
**Fuentes**: S1-Gem3
**Dependencias**: INFRA-02

#### Que es

`typescript.yaml` tiene un comentario de gate que referencia `CCN<=10`,
mientras que `general.yaml` (base profile, heredado por todos) define
`CCN<=15`. Senial contradictoria para agentes y desarrolladores.

#### Approach

Decision: alinear typescript.yaml al gate de `general.yaml` (`CCN<=15`) o
documentar explicitamente que TypeScript tiene un gate mas estricto (`CCN<=10`)
y actualizar `general.yaml` para registrar la excepcion.

Recomendacion [INFERRED]: si TypeScript exige CCN<=10, documentarlo como
`gate_override: true` con justificacion en el YAML. No eliminar la diferencia
sino hacerla explicita.

---

### INFRA-04. Deduplicate Cross-Profile Anti-Pattern IDs
**Estado**: FIX
**Prioridad**: P2 | **Implementabilidad**: ALTA | **Horizon**: SOON
**Fuentes**: S7-Gem7, S8-Gem5
**Dependencias**: INFRA-02

#### Que es

`innerHTML` aparece como `TS-DOMXSS-001` en `typescript.yaml` y como
`RCT-DOMXSS-001` en `react.yaml` con el mismo patron de deteccion
(`innerHTML\s*=`). En proyectos React+TypeScript genera doble conteo.
Problema sistematico en los ~90+ IDs actuales.

#### Approach

Script de auditoria de IDs (`audit-ids.js`):
1. Lee todos los `anti_patterns[].id` de los 26 perfiles.
2. Agrupa por patron de deteccion (normalize regex).
3. Genera reporte de IDs semanticamente duplicados.
4. Propone: registrar ID canonico en `index.yaml` + alias por perfil.

---

### INFRA-05. Profile Count Reconciliation + README Accuracy
**Estado**: FIX
**Prioridad**: P3 | **Implementabilidad**: ALTA | **Horizon**: LATER
**Fuentes**: S5-MR2, S8-Gem7
**Dependencias**: PROFILE-01

#### Que es

README declara "26 stacks" pero el directorio contiene 25 YAMLs (o 26 con
discrepancias). La discrepancia exacta depende del estado post-PROFILE-01.
Actualizar despues de anadir los perfiles faltantes.

#### Approach

Post PROFILE-01: contar archivos reales, actualizar README y tabla de index.

---

### ENRICH-01. Add `last_verified` Field — All 26 Profiles
**Estado**: NUEVO (enriquecimiento de metadatos)
**Prioridad**: P1 | **Implementabilidad**: ALTA | **Horizon**: NOW
**Fuentes**: S1-Gem1 (Gem distinto al de paths)
**Dependencias**: INFRA-01, INFRA-02

#### Que es

Anadir campo `last_verified: "YYYY-MM-DD"` a los metadatos de cada perfil.
Usado por `framework-health.js` para detectar perfiles sin revision reciente
(>90 dias = DRAFT, regla ya existente en `playbooks.md`).

#### Approach

Script one-shot: leer cada perfil, inyectar `last_verified: "2026-03-06"`,
escribir de vuelta. Tiempo: 2 horas.

Integracion MAIS+: `framework-health.js` ya tiene logica de staleness.
Extenderlo para que incluya el check de `last_verified` en el reporte de
`cleancode` que ya emite.

---

### ENRICH-02. Add `confidence_score` to Anti-Patterns
**Estado**: NUEVO
**Prioridad**: P2 | **Implementabilidad**: MEDIA | **Horizon**: SOON
**Fuentes**: S3-Gem5
**Dependencias**: INFRA-02, INFRA-04

#### Que es

Anadir campo `confidence_score` (0.0-1.0) a cada `anti_pattern` indicando
la fiabilidad del patron de deteccion. Patrones basados en regex simple
tendran confidence bajo (0.5-0.7); patrones con AST tendran confidence alto
(0.9-1.0).

Integracion con sistema MAIS+ existente: el sistema de confianza
[VERIFIED]/[INFERRED]/[ASSUMED] del framework ya opera con este modelo.
`confidence_score` extiende ese sistema a nivel de regla individual.

---

### ENRICH-03. Add `related_rules` Cross-Reference to Anti-Patterns
**Estado**: NUEVO
**Prioridad**: P2 | **Implementabilidad**: ALTA | **Horizon**: SOON
**Fuentes**: S1-Gem6
**Dependencias**: INFRA-04

#### Que es

Anadir campo `related_rules: [GEN-COMPLEXITY-001, rules.md#frontend]` a
anti-patterns criticos, enlazando con las reglas de `.claude/rules/` que los
codifican. Elimina el gap entre perfil YAML y reglas .md del framework.

---

### ENRICH-04. Add `false_positive_guidance` to Critical Anti-Patterns
**Estado**: NUEVO
**Prioridad**: P2 | **Implementabilidad**: ALTA | **Horizon**: SOON
**Fuentes**: S1-Gem7
**Dependencias**: ENRICH-02

#### Que es

Anadir campo `false_positive_guidance` a los anti-patterns de severidad
CRITICAL/HIGH con texto conciso explicando cuando el patron es un falso
positivo legitimo. Reduce fricciones en el flujo de code review.

Ejemplo en `react.yaml`:
```yaml
- id: RCT-DOMXSS-001
  false_positive_guidance: |
    Legitimo si innerHTML se usa con salida de DOMPurify.sanitize().
    Verificar import de DOMPurify en el mismo archivo antes de reportar.
```

---

### ENRICH-05. Add `security_critical_rules` Shortlist per Profile
**Estado**: NUEVO
**Prioridad**: P2 | **Implementabilidad**: ALTA | **Horizon**: SOON
**Fuentes**: S5-Gem6, S1-Gem (session 5)
**Dependencias**: ENRICH-03

#### Que es

Anadir seccion `security_critical_rules: [TS-DOMXSS-001, TS-UNSAFE-001]`
a cada perfil (top 2-3 reglas de seguridad). Permite a ENFORCE-01 ejecutar
un modo `--security-only` en <10 segundos sin escaneo completo. Cambia el
flujo de pre-commit de 15 min a 10 sec.

---

### ENRICH-06. Quick-Check Shortlist per Profile — Pareto Rules
**Estado**: NUEVO
**Prioridad**: P2 | **Implementabilidad**: ALTA | **Horizon**: SOON
**Fuentes**: S5-MR5
**Dependencias**: AUDIT-01 (datos reales de violaciones)

#### Que es

Anadir seccion `quick_check: [lista de 3 reglas]` a cada perfil con las
reglas que capturan el 80% de violaciones reales (regla de Pareto). Habilita
flag `--quick` en ENFORCE-01 para analisis rapido de 30 segundos.

Nota: los datos para calcular el Pareto real requieren AUDIT-01 operativo
primero. Se puede hacer una primera version con seleccion manual experta y
refinar cuando AUDIT-01 genere datos.

---

### PROFILE-01. Missing Stack Profiles
**Estado**: NUEVO
**Prioridad**: P1 | **Implementabilidad**: MEDIA | **Horizon**: SOON
**Fuentes**: S1-MR3 (Svelte, Next.js, Nuxt), S7-MR4 (LLM, Kotlin, Ruby)
**Dependencias**: INFRA-01, INFRA-02

#### Que es

Creacion de perfiles faltantes para stacks ya en uso o de alta relevancia.
Sin estos perfiles, `stack-to-cleancode.js` hace fallback a `general.yaml`
perdiendo todas las reglas especificas del stack.

Perfiles a crear por batch:

**Batch A — Frontend moderno** (mayor impacto, MAIS+ usa Svelte en WebOS):
- `svelte.yaml`: load_order [general, javascript, typescript, styles, html5]
  Anti-patterns: reactive declaration incorrecta, store sin unsubscribe,
  logica de negocio en componente, bind sin validacion.
- `nextjs.yaml`: load_order [general, javascript, typescript, react]
  Anti-patterns: useState/useEffect en Server Component (RSC-001), async
  en Client Component sin Suspense (RSC-002), `getServerSideProps` vs
  App Router mixing.
- `nuxt.yaml`: load_order [general, javascript, typescript, vue]

**Batch B — Emergentes y enterprise**:
- `llm.yaml`: reglas para codigo que interactua con LLMs (prompt injection,
  token limits, hallucination guards, context window management).
- `kotlin.yaml`: load_order [general, kotlin]. CCN, coroutines, null safety.
- `ruby.yaml`: load_order [general, ruby]. Convenciones Rails si aplica.

---

### PROFILE-02. testing.yaml Mutation Tool Integration
**Estado**: NUEVO
**Prioridad**: P2 | **Implementabilidad**: MEDIA | **Horizon**: SOON
**Fuentes**: S7-MR3
**Dependencias**: INFRA-02, ENFORCE-01

#### Que es

`testing.yaml` tiene `metric_detectors` con pseudocode como
`"run_mutation_tool_and_parse(score)"`. Convertir al menos uno de estos
detectores en comandos ejecutables reales usando Stryker (JS/TS) o mutmut
(Python), integrando el score en la matriz de validacion.

Gate propuesto en QA_testing.md: mutation score >= 10%. La integracion
wiring el dato real con ese gate.

---

### PROFILE-03. Profile Auto-Upgrade Pipeline v1 -> v4+
**Estado**: NUEVO
**Prioridad**: P2 | **Implementabilidad**: MEDIA | **Horizon**: SOON
**Fuentes**: S1-GC3-AutoUpgrade, S7-MR6-v1Patch
**Dependencias**: INFRA-02, AUDIT-02

#### Que es

11 perfiles estan en version v1 (contenido minimo). Carecen de:
`autofix_guidance`, `false_positive_guidance`, `security_critical_rules`,
`quick_check`, `last_verified`.

**Es un one-shot por perfil**: script `upgrade-profile.js` que:
1. Lee el perfil v1.
2. Diff contra schema v4/v5 (general.yaml como referencia).
3. Inserta campos faltantes con valores razonables (template + stack context).
4. Genera PR de upgrade por perfil o batch commit.

No es una pipeline continua: es una operacion de migracion puntual.
Post-migracion, EVOLVE-01 se encarga del mantenimiento continuo.

---

### ENFORCE-01. CleanCode Runtime Enforcement Engine
**Estado**: MERGE (S1-GC1 + S5-GC1 + S8-GC1)
**Prioridad**: P1 | **Implementabilidad**: MEDIA | **Horizon**: SOON
**Fuentes**: S1-GC1, S5-GC1-LiveEnforcement, S8-GC1-UniversalAnalyzer
**Dependencias**: INFRA-01, INFRA-02, DETECT-01 (ENFORCE-02)

#### Que es

El gap mas critico del sistema actual [VERIFIED session-1]: los 26 perfiles
son DECLARATIVOS. No existe un runner que los ejecute contra codigo real.
Solo `cleancode-gate.js` hace enforcement, y solo para JS (4% de cobertura).

Esta feature transforma perfiles de documentacion en gates ejecutables.

**Merges aplicados**:
- S5-GC1 aporta el modelo de Tier 1 (regex puro, zero-deps, 30s) -> Tier 3
  (AST multi-lenguaje).
- S8-GC1 aporta la arquitectura multi-adapter (JS/TS via @typescript-eslint,
  Python via ruff+radon, CSS via stylelint).
- S1-GC1 aporta el modelo de integracion con hooks y especificaciones de
  agentes.

#### Approach — Tres fases, no una

**Fase 1 — Regex Enforcement** (1 semana):
Extiende `cleancode-gate.js` para:
- Leer anti-patterns[].detect.patterns de cualquier perfil YAML.
- Ejecutar regex contra archivos del stack detectado.
- Emitir `validation_matrix` en formato JSON estandar.
- Flag `--quick` usa `security_critical_rules` (ENRICH-05).

**Fase 2 — Metric Enforcement** (2-3 semanas):
- CCN real via `escomplex` (ya en el try/catch de gate.js, solo instalar dep).
- LOC, nesting depth por funcion.
- Soporte `.ts` ademas de `.js`.

**Fase 3 — Multi-language** (paralelo, optional):
- Adapter Python: `ruff --output-format json` + `radon cc`.
- Adapter CSS: `stylelint --formatter json`.

#### Integracion con agentes y hooks — Chain of thought

El sistema de agentes lee perfiles manualmente hoy. La integracion debe ser
quirurgica y en dos capas:

**Capa 1 — Por especificacion de agente**:
Los agentes con `domain: tech_excell` o `domain: qa` incluyen en su
`background` una referencia al perfil del stack. El runner se invoca en el
paso de validacion de cada subphase del executor (E-07 Validate).

**Capa 2 — Por hook**:
Hook `PostToolUse` (cuando Edit/Write modifica archivos de codigo):
```json
{ "matcher": "Edit|Write", "hooks": [
  { "type": "command",
    "command": "node .claude/core/scripts/rules/cleancode-gate.js --file $TOOL_INPUT_FILE --profile auto" }
] }
```
Resultado: enforcement automatico en cada escritura de codigo.
Riesgo: latencia. Mitigacion: modo `--quick` por defecto en hook, full scan
solo en TaskCompleted.

---

### ENFORCE-02. Stack Auto-Detection & Universal CLI
**Estado**: MERGE
**Prioridad**: P1 | **Implementabilidad**: MEDIA | **Horizon**: SOON
**Fuentes**: S1-MR4-StackAutoDetect, S3-Gem1-MaisLint, S8-GC4-UniversalCLI
**Dependencias**: INFRA-01, INFRA-02

#### Que es

Zero-configuration enforcement: detectar automaticamente el stack del proyecto
desde archivos existentes (`package.json`, `pyproject.toml`, `Cargo.toml`,
`build.gradle`, `composer.json`, `Gemfile`) y cargar el perfil correcto sin
intervencion humana.

`stack-to-cleancode.js` ya existe (280 LOC) pero requiere input manual.
Esta feature lo convierte en auto-detection completo.

#### Approach

Extender `stack-to-cleancode.js`:
1. Scan de archivos de manifiesto en proyecto (depth 2).
2. Inferencia de stack (puede ser multi-stack: react + fastapi).
3. Carga de load_order compuesto si multi-stack.
4. Cache del resultado en `.claude/Framework/temp/stack-detection.json`.

CLI resultante: `node mais-lint.js` sin argumentos -> detecta, carga, escanea.
Full auto, zero config.

---

### ENFORCE-03. ESLint / Ruff / Biome Config Generator
**Estado**: MERGE (S1-GC4 + S16-MR3)
**Prioridad**: P1 | **Implementabilidad**: MEDIA | **Horizon**: SOON
**Fuentes**: S1-GC4-ESLint/Ruff/Biome, S16-MR3-YAML-to-ESLint
**Dependencias**: INFRA-02, ENFORCE-02

#### Que es

Cierra el gap spec-to-tool: los perfiles YAML definen reglas ESLint/ruff/biome
pero no generan los archivos de configuracion de esas herramientas. Un
desarrollador que sigue el perfil `typescript.yaml` tiene que trasladar
manualmente las reglas a `.eslintrc`.

#### Approach

Script `generate-tool-configs.js`:
- Input: perfil YAML (o auto-detectado).
- Output: `.eslintrc.json` / `ruff.toml` / `biome.json` segun stack.
- Mapeo: `anti_patterns[].detect.tool` -> regla de config de la herramienta.
- Override seguro: no sobreescribe config existente sin `--force`.

Los perfiles ya tienen el campo `checks[].tool` con el nombre de la
herramienta. El mapeo es directo para ~60% de las reglas.

---

### AUDIT-01. Violation Aggregator & Learning Pipeline
**Estado**: MERGE
**Prioridad**: P1 | **Implementabilidad**: MEDIA | **Horizon**: SOON
**Fuentes**: S1-MR2-Aggregator, S8-MR3-Trend, S5-MR2-CrossSession
**Dependencias**: ENFORCE-01, INFRA-02

#### Que es

Minar `.claude/Framework/logs/` (formato JSONL) para extraer violaciones
de CleanCode a traves de sesiones. Agregar por regla, stack, agente y
tendencia temporal.

**Resultado critico de esta feature**: los datos agregados deben alimentar:
1. `frameworkMemory.json` — patrones de violacion recurrentes (K-XXXXXX).
2. `development_basics.md` o `.claude/rules/` — si una regla acumula >10
   violaciones en prod, elevarla a regla de rules.md con evidencia.
3. `quick_check` de cada perfil (ENRICH-06) — top 3 violaciones reales.
4. DASH-01 — tendencias cross-session.

**Decision de output**: la mejor opcion es una pipeline de tres salidas:
JSONL agregado -> `frameworkMemory` (K-entries) + `rules/` candidatos
(propuesta humana-aprobada) + dashboard data.
No auto-modificar rules.md: proponer, no aplicar sin supervision.

#### Approach

Script `violation-aggregator.js`:
```bash
node .claude/core/scripts/rules/violation-aggregator.js \
  --input .claude/Framework/logs/ \
  --output .claude/Framework/reports/cleancode/violations-aggregate.json \
  --memory-write true
```

Cross-session trending: comparar timestamps de JSONL para detectar si una
regla mejora, se estanca o empeora.

---

### AUDIT-02. Profile Completeness Audit + Inter-Profile Consistency Validator
**Estado**: MERGE (S1-MR4-InterProfile + S1-MR3-CompletAudit)
**Prioridad**: P1 | **Implementabilidad**: MEDIA | **Horizon**: SOON
**Fuentes**: S1-MR4, S1-MR3-CompletAudit, S8-MR4-Composition
**Dependencias**: INFRA-02, INFRA-04

#### Que es

Dos concerns que se complementan y comparten el mismo script base:

**Completeness Audit**: puntua cada perfil (0-100) segun campos presentes
(`anti_patterns`, `checks`, `metric_detectors`, `autofix_guidance`,
`last_verified`, `security_critical_rules`, `quick_check`).

**Inter-Profile Consistency**: valida que los `load_order` no introduzcan
conflictos de umbral (hijo sobreescribe seguridad de padre), que las
severidades sean coherentes entre perfiles que comparten reglas y que no
haya thresholds contradictorios (CCN inconsistency detectado en INFRA-03).

#### Approach — Full auto, trigger decision

Trigger: hook `TaskCompleted` cuando el task modifica archivos en
`.claude/core/cleanCode/`. Tambien ejecutable manualmente como skill.

```bash
node .claude/core/scripts/rules/profile-validator.js --check all
```

Salida: `profile-completeness-report.json` en
`.claude/Framework/reports/cleancode/`.

Integracion con `framework-health.js`: anadir `cleancode-profiles` como
nuevo check en el reporte de health.

---

### AUDIT-03. profiles-summary.json Generator + Validator
**Estado**: MERGE (S1-Gem4 + S1-Gem8)
**Prioridad**: P2 | **Implementabilidad**: ALTA | **Horizon**: SOON
**Fuentes**: S1-Gem4, S1-Gem8
**Dependencias**: INFRA-02, AUDIT-02

#### Que es

Artefacto JSON generado automaticamente que consolida metadatos de los 26
perfiles en un unico archivo indexable por agentes y herramientas. Full auto.

Contenido de `profiles-summary.json`:
```json
{
  "generated": "2026-03-06",
  "profiles": [{
    "id": "react",
    "version": "5.0",
    "tier": "v5",
    "completeness_score": 87,
    "anti_patterns_count": 7,
    "last_verified": "2026-03-06",
    "load_order": ["general","javascript","typescript","react"],
    "security_critical_rules": ["RCT-DOMXSS-001"]
  }]
}
```

Validador: compara gates de cada perfil contra `develop_basics.md`
(CCN<=15, fn<=125, module<=650, nesting<=5). Detecta si algun perfil
define un gate mas permisivo que el baseline de rules.

Regeneracion: hook `PostToolUse` cuando se edita cualquier perfil YAML.

---

### AUDIT-04. Agent Compliance Scorer
**Estado**: NUEVO
**Prioridad**: P2 | **Implementabilidad**: COMPLEJA | **Horizon**: SOON
**Fuentes**: S7-MR5
**Dependencias**: ENFORCE-01, AUDIT-01

#### Que es

Metrica que puntua cada agente (0-100) segun que tan bien el codigo que
genera cumple los perfiles CleanCode de su dominio. Score calculado a
partir de AUDIT-01 agregando violaciones por agente generador.

El score es un dato EXCELENTE para DASH-01 (WebOS panel).

Score = (1 - violations_per_100_lines) * 100, ajustado por severidad.

Integracion MAIS+: `agentMemory.json` ya tiene entradas `MB-XXXXXX` por
agente. Anadir campo `cleancode_compliance_score` actualizado por sesion.

---

### EVOLVE-01. Self-Improving Profile & Evolution Engine
**Estado**: MERGE con INVESTIGACION OBLIGATORIA PREVIA
**Prioridad**: P2 | **Implementabilidad**: COMPLEJA | **Horizon**: LATER
**Fuentes**: S1-GC2, S5-GC2, S8-GC2, S8-GC3-Living, S1-GC2-ViolationLearning
**Dependencias**: AUDIT-01, ENFORCE-01, AUDIT-02

#### Investigacion de overlap — PRIORITARIA

[INFERRED] Esta feature puede colisionar con sistemas ya existentes en MAIS+:

| Sistema existente | Funcion similar | Riesgo de duplicidad |
|-------------------|----------------|----------------------|
| `mais-learn` skill | Extrae learnings de sesiones | ALTO: aprende de violaciones |
| `session-heuristics.js` | 50+ patrones de deteccion | MEDIO: podria cubrir cleancode |
| `memory-sync.js` | Sync learnings -> executor_memory | MEDIO: mismo flujo |
| `mais_analyst_debug` | Detecta code smells, CCN | ALTO: overlap directo con enforcement |
| `mais_fixer` | Auto-fix de findings | MUY ALTO: overlap con EVOLVE-02 |

**Accion**: Crear issue en GitLab para investigar el overlap antes de implementar.
Ver seccion "Issues GitLab Propuestos" al final de este documento.

#### Que es (una vez resuelta la investigacion)

Sistema que aprende de violaciones reales (AUDIT-01 data) para:
1. Actualizar prioridades de reglas en perfiles (reglas con 0 hits = bajar,
   reglas con muchos hits = subir).
2. Proponer nuevos anti-patterns basados en patrones recurrentes no cubiertos.
3. Detectar cuando un perfil esta desactualizado respecto a cambios de
   lenguaje (TypeScript 5.5 depreca `importsNotUsedAsValues`).
4. Generar propuesta de actualizacion (PR draft, no auto-apply).

**No es un sistema completamente autonomo**: propone cambios, humano aprueba.
Constraints de usuario: AI-first, breve, eficaz, NO mas de ~50-80 LOC por
regla generada, respeta el limite LOC de las rules.

#### Approach (post-investigacion)

Si el overlap con `mais-learn` es grande: extender `mais-learn` con un
modulo `cleancode-learner.js` en lugar de crear sistema nuevo.
Si el overlap es bajo: implementar como skill independiente `mais-cleancode-evolve`.

---

### EVOLVE-02. Anti-Pattern Auto-Fixer & Self-Healing Engine
**Estado**: MERGE con INVESTIGACION
**Prioridad**: P2 | **Implementabilidad**: COMPLEJA | **Horizon**: LATER
**Fuentes**: S1-MR6-Autofix, S3-MR6-Codemod, S5-GC4-SelfHealing
**Dependencias**: ENFORCE-01, EVOLVE-01

#### Investigacion previa

`mais_fixer` ya existe y hace fixes automaticos de findings del analyst.
`E11 Self-Healing` en el executor ya parchea errores conocidos.

El overlap es significativo. Esta feature aporta valor NUEVO solo si:
- Opera a nivel de anti-pattern especifico de perfil YAML (codemod guiado
  por spec declarativa), no a nivel de finding generico.
- Tiene `autofix_guidance` como contrato de input (campo YAML especifico).
- Es idempotente y verificable con re-ejecucion de ENFORCE-01.

#### Que es

Para anti-patterns con `autofix_guidance` definido en el perfil, aplicar
la transformacion automaticamente (codemod) y verificar con ENFORCE-01.

Ejemplo `typescript.yaml`:
```yaml
- id: TS-ANY-001
  autofix_guidance: "Reemplazar 'any' por 'unknown' y anadir type guard"
  autofix_codemod: "ts-morph replace any->unknown in {file}:{line}"
```

El engine: lee `autofix_guidance`, selecciona estrategia (regex simple,
ts-morph, AI-mediated), aplica, re-ejecuta gate, confirma PASS.

Integracion con healing MAIS+: alimentar `executor_memory.json`
`failure_patterns` con los fixes exitosos para que E11 los reutilice.

#### Approach

Fase 1: Enrichment — rellenar `autofix_guidance` en los 9 perfiles v1 que
carecen de el (parte del PROFILE-03 upgrade).
Fase 2: Engine — `autofix-engine.js` que procesa guidance simple (rename,
extract function, remove console.log) con regex/AST.
Fase 3: AI-mediated — para guidance compleja, invocar agente con contexto
limitado. Full auto con validacion de re-gate.

---

### DASH-01. WebOS CleanCode Intelligence Panel
**Estado**: MERGE
**Prioridad**: P1 | **Implementabilidad**: COMPLEJA | **Horizon**: SOON
**Fuentes**: S1-MR1-Dashboard, S5-MR6-TUI, S8-GC4-Observatory, S5-MR2-CrossSession
**Dependencias**: AUDIT-01, AUDIT-02, AUDIT-04, ENFORCE-01

#### Nota del usuario

NO en TUI. Exclusivamente en WebOS dashboard. Auto-actualizable.
El usuario requiere pensar muy bien la escala de puntuacion.

#### Que es

Nueva seccion del WebOS dashboard con inteligencia CleanCode en tiempo real.
Sustituye y mejora la propuesta de TUI tab (que queda descartada).

#### Escala de puntuacion — Health Score (0-100)

Cuatro dimensiones con peso igual (25 pts cada una):

**D1 — Cobertura de perfiles** (0-25):
- 25: todos los stacks activos tienen perfil dedicado v4+
- 15-24: <20% de stacks con perfil general fallback
- 0-14: >20% usando fallback

**D2 — Consistencia** (0-25):
- 25: 0 inconsistencias (paths, CCN, IDs duplicados)
- 15-24: inconsistencias de bajo impacto (documentacion)
- 0-14: inconsistencias que afectan enforcement

**D3 — Cobertura de enforcement** (0-25):
- Porcentaje de anti-patterns con deteccion ejecutable (no pseudocode).
- 25 pts = 100% ejecutables; escala lineal.

**D4 — Tendencia de violaciones** (0-25):
- 25: tendencia mejorando (violations/session decreciendo)
- 15-24: estable
- 0-14: empeorando

**Rangos de salud**:
- 90-100: Elite (CleanCode totalmente automatizado y en mejora continua)
- 75-89: Fuerte (buena cobertura, enforcement activo)
- 50-74: Desarrollo (enforcement parcial, gaps conocidos)
- 25-49: Critico (perfiles existentes pero no ejecutados)
- 0-24: Alerta (enforcement inexistente o roto)

#### Secciones del panel

1. **Health Score ring** — numero 0-100 + rango + tendencia 7 dias.
2. **Profile Coverage** — tabla de stacks activos vs perfiles disponibles.
3. **Top Violations** — top 5 anti-patterns por frecuencia (cross-session).
4. **Agent Compliance** — tabla de agentes con su score (AUDIT-04).
5. **Violation Trend** — sparkline de violations/session (7 sesiones).

#### Approach

WebOS app nueva: `cleancode-monitor`. Consume:
- `profiles-summary.json` (AUDIT-03) para coverage.
- `violations-aggregate.json` (AUDIT-01) para trends.
- `agentMemory.json` para compliance scores.
- Poll cada 30s o SSE desde el backend WebOS existente.

---

### QA-01. Violation Delta in Commit Messages — Quality Accounting
**Estado**: NUEVO
**Prioridad**: P2 | **Implementabilidad**: ALTA | **Horizon**: SOON
**Fuentes**: S3-Gem7
**Dependencias**: ENFORCE-01

#### Que es

En cada commit, ejecutar ENFORCE-01 en modo diff (solo archivos modificados
en el stage) y anadir al cuerpo del mensaje de commit la delta de violaciones:

```
feat(dashboard): add CleanCode panel

CleanCode delta: -3 violations (TS-ANY-001 x2, RCT-HOOK-001 x1)
Coverage: 87% -> 89%
```

Full auto. Se integra en el hook `pre-commit` o en el script de
`mais-git-sync` skill.

Integracion MAIS+: `mais-git-sync` ya gestiona los commits del framework.
Extender su flujo con un paso de delta CleanCode antes del `git commit`.

---

### EXT-01. CleanCode Quality Intelligence API
**Estado**: NUEVO (valor unico como capa de consumo externo)
**Prioridad**: P3 | **Implementabilidad**: COMPLEJA | **Horizon**: LATER
**Fuentes**: S1-GC4-QualityAPI
**Dependencias**: AUDIT-01, AUDIT-03, DASH-01

#### Que es

Capa REST que expone las metricas de CleanCode para consumo externo:
CI/CD pipelines, herramientas externas, dashboards de terceros.
El valor unico respecto a DASH-01 es la interfaz programatica, no visual.

```
GET /api/cleancode/health          -> score global + por dimension
GET /api/cleancode/violations      -> lista paginada con filtros
GET /api/cleancode/profiles/:stack -> metadatos del perfil
GET /api/cleancode/trend           -> datos historicos
```

Depende de que DASH-01 y AUDIT-01 esten operativos primero.
Prioridad P3 porque el valor es para consumo externo, no interno.

---

## Roadmap de Implementacion

### NOW — Wins inmediatos (P0/P1, alta implementabilidad)

1. INFRA-01 (Path Fix) — 30 min. Prerequisito de todo.
2. INFRA-02 (YAML Parser) — 2-3 dias.
3. INFRA-03 (CCN Fix) — 15 min.
4. ENRICH-01 (last_verified) — 2 horas, script one-shot.
5. AUDIT-03 (profiles-summary.json) — 1 dia, habilita downstream.

### SOON — Features estrategicas (P1/P2, implementabilidad media)

6. ENFORCE-02 (Stack Auto-Detection) — 3-5 dias.
7. ENFORCE-01-Fase1 (Regex Enforcement) — 1 semana.
8. ENFORCE-03 (ESLint/Ruff/Biome Generator) — 1 semana.
9. PROFILE-01-BatchA (Svelte, Next.js, Nuxt) — 1 semana.
10. AUDIT-02 (Profile Completeness + Validator) — 3-5 dias.
11. AUDIT-01 (Violation Aggregator) — 1 semana. Habilita ENRICH-06.
12. ENRICH-02 a ENRICH-06 (enrichment batch) — 1 semana paralela.
13. AUDIT-04 (Agent Compliance Scorer) — 3-5 dias post AUDIT-01.
14. QA-01 (Violation Delta en commits) — 2-3 dias post ENFORCE-01.
15. DASH-01 (WebOS Panel) — 2-3 semanas, depende de AUDIT-01 y AUDIT-04.

### LATER — Features complejas (P2/P3, investigacion previa)

16. Investigacion GitLab issue overlap EVOLVE-01 (ver abajo).
17. PROFILE-03 (Auto-Upgrade Pipeline) — post investigacion EVOLVE-01.
18. EVOLVE-01 (Self-Improving Engine) — post investigacion.
19. EVOLVE-02 (Auto-Fixer Engine) — post EVOLVE-01.
20. INFRA-04 (Dedup IDs) + INFRA-05 (README) — post PROFILE-01.
21. ENFORCE-01-Fase2 (Metric) y Fase3 (Multi-lang) — post Fase1 estable.
22. EXT-01 (Quality API) — post DASH-01.

---

## Issues GitLab Propuestos

### ISSUE-CC-01. Investigacion: Overlap EVOLVE-01 con sistemas healing/learning
**Tipo**: Research | **Prioridad**: P1 (bloquea EVOLVE-01)

**Descripcion**: Antes de implementar el Self-Improving Profile Engine,
investigar el overlap real con:
- `mais-learn` skill + `session-heuristics.js` (extraccion de learnings).
- `mais_analyst_debug` + `mais_fixer` (deteccion y fix de code smells).
- `E11 Self-Healing` del executor.
- `memory-sync.js` + `executor_memory.json`.

**Criterio de exito**: documento de decision con una de tres opciones:
A) Extender `mais-learn` con modulo CleanCode (si overlap es >60%).
B) Crear sistema independiente con integracion explicita (si overlap <40%).
C) Rerouting: EVOLVE-01 = solo data pipeline, fixes delegan a mais_fixer.

**Asignar a**: mais_tech_excell (quality authority) + mais_researcher.

---

## Preguntas abiertas

1. **ENFORCE-01 hook**: latencia del PostToolUse hook en archivos grandes.
   Decidir: `--quick` siempre en hook, full scan solo en TaskCompleted.

2. **AUDIT-01 output -> rules/**: propuesta de regla para rules.md requiere
   aprobacion humana. Definir umbral de violaciones (>10 en prod?) y
   proceso de aprobacion.

3. **EVOLVE-01**: ver ISSUE-CC-01.

4. **DASH-01 scoring**: la escala propuesta (4 dimensiones x 25 pts) esta
   sujeta a revision del usuario antes de implementacion.

5. **PROFILE-01 Batch B (LLM)**: el perfil de LLM no tiene plantilla previa
   en el ecosystem. Requiere investigacion de patrones anti-pattern para
   codigo que interactua con modelos de lenguaje.

---

## Resumen de features por estado

| ID | Nombre | Estado | Prioridad | Horizon |
|----|--------|--------|-----------|---------|
| INFRA-01 | Universal Path Fix | FIX CRITICO | P0 | NOW |
| INFRA-02 | YAML Parser | FIX | P1 | NOW |
| INFRA-03 | CCN Inconsistency | FIX | P1 | NOW |
| INFRA-04 | Dedup Anti-Pattern IDs | FIX | P2 | LATER |
| INFRA-05 | README Accuracy | FIX | P3 | LATER |
| ENRICH-01 | last_verified Field | ENRICH | P1 | NOW |
| ENRICH-02 | confidence_score | ENRICH | P2 | SOON |
| ENRICH-03 | related_rules XRef | ENRICH | P2 | SOON |
| ENRICH-04 | false_positive_guidance | ENRICH | P2 | SOON |
| ENRICH-05 | security_critical_rules | ENRICH | P2 | SOON |
| ENRICH-06 | quick_check Pareto | ENRICH | P2 | SOON |
| PROFILE-01 | Missing Stack Profiles | NUEVO | P1 | SOON |
| PROFILE-02 | testing.yaml Mutation | NUEVO | P2 | SOON |
| PROFILE-03 | Auto-Upgrade Pipeline v1+ | NUEVO | P2 | SOON |
| ENFORCE-01 | Runtime Enforcement Engine | MERGE | P1 | SOON |
| ENFORCE-02 | Stack Auto-Detection CLI | MERGE | P1 | SOON |
| ENFORCE-03 | ESLint/Ruff/Biome Generator | MERGE | P1 | SOON |
| AUDIT-01 | Violation Aggregator | MERGE | P1 | SOON |
| AUDIT-02 | Completeness + Consistency | MERGE | P1 | SOON |
| AUDIT-03 | profiles-summary.json | MERGE | P2 | NOW |
| AUDIT-04 | Agent Compliance Scorer | NUEVO | P2 | SOON |
| EVOLVE-01 | Self-Improving Engine | MERGE+INVEST | P2 | LATER |
| EVOLVE-02 | Auto-Fixer & Self-Healing | MERGE+INVEST | P2 | LATER |
| DASH-01 | WebOS CleanCode Panel | MERGE | P1 | SOON |
| QA-01 | Violation Delta in Commits | NUEVO | P2 | SOON |
| EXT-01 | Quality Intelligence API | NUEVO | P3 | LATER |

---
*MAIS+ Framework v10.3.2 | CleanCode Roadmap Definitivo | 2026-03-06*
