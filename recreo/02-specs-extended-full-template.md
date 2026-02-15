# 02-SPECS-EXTENDED-FULL.MD TEMPLATE (FULL)
# Applies to: PLANIFICADOR_FULL
# ASCII 7-bit only, no BOM, no invisible chars.
# GOLDEN RULE: SpecsExtended output MUST be fully expanded.

---

## INDICE DEL DOCUMENTO

### 1. [Header (Metadatos del proyecto)](#header-metadatos-del-proyecto)
- plan_id, project_slug, initiative_type, product_level, planner_profile
- stack_final, cleanCode_profiles, frontend_mode, cleanCode_constraints
- ENUMS usados (valores reales)
### 2. [Formato de secciones](#formato-de-secciones)
- [PRIORIDADES (P0-P3)](#prioridades-cerrado)
- [TIPOS DE ACTOR](#tipos-de-actor)
- [CATEGORIAS DE CASOS DE USO](#categorias-de-casos-de-uso)
- [MODULOS (codigos)](#modulos-codigos)
- [GATES usados (GATES_USED)](#gates-usados-gates_used)
- [MAPEO QA (compacto)](#mapeo-qa-compacto)
- [RELACION SPECS - PLAN - GATES](#relacion-specs---plan---gates)
### 3. [Objetivo y alcance](#objetivo-y-alcance)
- [Objetivo principal](#objetivo-principal)
- [Alcance product_level](#alcance-productlevel)
  - INCLUIDO (IN-SCOPE)
  - EXCLUIDO (OUT-OF-SCOPE)
  - RAZON DE EXCLUSION
- [Entregables finales](#entregables-finales)
### 4. [Casos de uso](#casos-de-uso)
- [CORE (1-5)](#core-1-5)
- [NICE (6-8)](#nice-6-8)
- [STRETCH (9-10)](#stretch-9-10)
### 5. [Arquitectura y modulos](#arquitectura-y-modulos)
- [Arquitectura general](#arquitectura-general)
- [Catalogo de modulos](#catalogo-de-modulos)
- [Rutas HTTP (API REST)](#rutas-http-api-rest)
- [Variables de configuracion](#variables-de-configuracion)
### 6. [Contratos y datos/estado](#contratos-y-datosestado)
- [Modelo de datos](#modelo-de-datos)
- [Contratos API](#contratos-api)
- [Estado global (gestor_estado)](#estado-global-gestor-estado)
- [Persistencia](#persistencia)
### 7. [QA y testing](#qa-y-testing)
- [Estrategia de testing](#estrategia-de-testing)
- [QA Hibrido (canonico)](#qa-hibrido-canonico)
- [QA por fase (requerido)](#qa-por-fase-requerido)
### 8. [Mapeo de fases y outputs](#mapeo-de-fases-y-outputs)
- [Phase index](#phase-index)
- [Outputs por fase (phase_outputs)](#outputs-por-fase-phase_outputs)
### 9. [Trade-offs y decisiones tecnicas](#trade-offs-y-decisiones-tecnicas)
- [Decisiones de arquitectura](#decisiones-de-arquitectura)
- [Decisiones de tecnologias](#decisiones-de-tecnologias)
- [Decisiones de dominio](#decisiones-de-dominio)
- [Riesgos y mitigaciones](#riesgos-y-mitigaciones)
### 10. [Conversion a plan de implementacion ejecutable](#conversion-a-plan-de-implementacion-ejecutable)
- [Dependencias criticas](#dependencias-criticas)
- [Checkpoints de validacion](#checkpoints-de-validacion)
### 11. [Referencias](#referencias)

---

## Header (Metadatos del proyecto)

plan_id: <plan_id>
project_slug: <project_slug>
initiative_type: <initiative_type>
product_level: <product_level>
planner_profile: FULL
stack_final: <stack_final>
cleanCode_profiles: <cleanCode_profiles>
frontend_mode: <frontend_mode>
cleanCode_constraints: <cleanCode_constraints>

### ENUMS usados (valores reales)
- `initiative_type` = <initiative_type>
- `product_level` = <product_level>
- `planner_profile` = FULL
- `frontend_mode` = <frontend_mode>
- `stack_final` = [<tech1>, <tech2>, <tech3>, ...]
- `cleanCode_profiles` = [<profile1>, <profile2>, ...]
- `cleanCode_constraints` = [<constraint1>, <constraint2>, ...]

**NOTA:** Los valores de `product_level` deben coincidir con scope-matrix.md: PoC, MVP, MVP+, produccion, enterprise.

**SCOPE-MATRIX USO (reglas):**
- scope-matrix define limites globales: product_level, QA minima y regla de cierre.
- SpecsExtended.md es la fuente de verdad de requisitos y QA; scope-matrix impone minimos.
- Tabla-3 (alcance funcional) aplica solo si initiative_type es proyecto nuevo.
- QA_HIBRIDO = union(qa_definida_en_specs, qa_minima_scope, reglas_cleanCode).

---

## Formato de secciones

**REGLA DE EXPANSION (obligatoria):**
- El SpecsExtended final NO puede contener "igual que arriba" ni placeholders.
- Secciones con TEMPLATE + INDEX deben expandirse completamente en el documento final.

**PRIORIDADES (cerrado):**
- `P0` = Critico - bloqueante para MVP
- `P1` = Alto - importante para MVP
- `P2` = Medio - nice to have
- `P3` = Bajo - stretch goal

**TIPOS DE ACTOR:**
- `usuario` = Usuario final de la aplicacion
- `admin` = Administrador del sistema
- `sistema` = Procesos automaticos/background
- `externo` = Sistemas o APIs de terceros

**CATEGORIAS DE CASOS DE USO:**
- `CORE` = Funcionalidad esencial, bloqueante para MVP
- `NICE` = Funcionalidad importante pero no bloqueante
- `STRETCH` = Funcionalidad opcional, futuro

**MODULOS (codigos):**
- Prefijo `MOD-` seguido de nombre corto (ej: MOD-CHART, MOD-DATA)
- Nomenclatura: MAYUSCULAS, guion medio, sin espacios

### GATES USADOS (GATES_USED)
- GATES_USED = union canonica de gates requeridos por QA_HIBRIDO + PHASE_QA_INDEX + tareas.
- Formato: [GATE_INIT, GATE_BUILD, GATE_TEST, GATE_EXTRA(type=perf), ...]
- Catalogo completo: @.claude/CORE/cleanCodeRules/scopeMatrix/scope-matrix.md#Tabla-2
- Prohibido listar gates no usados. Usar GATE_EXTRA(type=...).

### MAPEO QA (compacto)
- UNIT/FUNC -> GATE_TEST con test_type=unit|func
- SMOKE -> GATE_BUILD o GATE_TEST con level=smoke
- VISUAL/A11Y/PERF/OBS/LOG -> GATE_EXTRA(type=visual|a11y|perf|observability|logging)

### RELACION SPECS -> PLAN -> GATES
1. Este documento (SpecsExtended.md) DEFINE el proyecto y sus requisitos de calidad
2. El plan (DevImpPlan.md) descompone el proyecto en tareas con SUCCESS_CRITERIA
3. Cada SUCCESS_CRITERIA especifica comandos, umbrales y artefactos para validar gates
4. La ejecucion valida SUCCESS_CRITERIA antes de marcar COMPLETADO
5. phase_outputs en SpecsExtended alimenta fases/tareas en DevImpPlan

---

## Objetivo y alcance

### Objetivo principal

<descripcion_objetivo_proyecto>

Detalles:
- <detalle_relevante_1>
- <detalle_relevante_2>
- <detalle_relevante_3>

### Alcance <product_level>

**INCLUIDO (IN-SCOPE):**
- <item_incluido_1>
- <item_incluido_2>
- <item_incluido_3>

**EXCLUIDO (OUT-OF-SCOPE):**
- <item_excluido_1>
- <item_excluido_2>
- <item_excluido_3>

**RAZON DE EXCLUSION:**
- <razon_para_exclusion_1>
- <razon_para_exclusion_2>

### Entregables finales

1. <entregable_1>
2. <entregable_2>
3. <entregable_3>
4. <entregable_4>
5. <entregable_5>

---

## Casos de uso

**USE_CASE_TEMPLATE (aplica a CORE/NICE/STRETCH):**
- Actor: <tipo_actor>
- Precondicion: <precondicion>
- Flujo principal: [<paso_1>, <paso_2>, <paso_3>, <paso_4>]
- Postcondicion: <postcondicion>
- Prioridad: <P0|P1|P2|P3>

### CORE (1-5)
apply_template: USE_CASE_TEMPLATE
use_case_index:
  - id: UC-CORE-001
    nombre: <nombre_caso_core_1>
    prioridad: <P0|P1|P2|P3>
  - id: UC-CORE-002
    nombre: <nombre_caso_core_2>
    prioridad: <P0|P1|P2|P3>
  - id: UC-CORE-003
    nombre: <nombre_caso_core_3>
    prioridad: <P0|P1|P2|P3>
  - id: UC-CORE-004
    nombre: <nombre_caso_core_4>
    prioridad: <P0|P1|P2|P3>
  - id: UC-CORE-005
    nombre: <nombre_caso_core_5>
    prioridad: <P0|P1|P2|P3>

### NICE (6-8)
apply_template: USE_CASE_TEMPLATE
use_case_index:
  - id: UC-NICE-006
    nombre: <nombre_caso_nice_1>
    prioridad: <P0|P1|P2|P3>
  - id: UC-NICE-007
    nombre: <nombre_caso_nice_2>
    prioridad: <P0|P1|P2|P3>
  - id: UC-NICE-008
    nombre: <nombre_caso_nice_3>
    prioridad: <P0|P1|P2|P3>

### STRETCH (9-10)
apply_template: USE_CASE_TEMPLATE
use_case_index:
  - id: UC-STRETCH-009
    nombre: <nombre_caso_stretch_1>
    prioridad: <P0|P1|P2|P3>
  - id: UC-STRETCH-010
    nombre: <nombre_caso_stretch_2>
    prioridad: <P0|P1|P2|P3>

---

## Arquitectura y modulos

### Arquitectura general

**Patron:**
- Frontend: <patron_frontend>
- Backend: <patron_backend>
- Comunicacion: <tipo_comunicacion>
- Estado: <gestion_estado>
- Persistencia: <estrategia_persistencia>

**Separacion de responsabilidades:**
- Frontend: <responsabilidades_frontend>
- Backend: <responsabilidades_backend>
- Compartido: <elementos_compartidos>

### Catalogo de modulos

**MODULE_TEMPLATE (expandir en SpecsExtended final):**
- Responsabilidad: <descripcion_responsabilidad>
- Rutas_frontend: <rutas_frontend|[]>
- Rutas_backend: <rutas_backend|[]>
- Componentes: <lista_componentes>
- DTOs: <lista_dtos>
- Dependencias: <lista_dependencias>
- Config: <configuracion_clave>
- Algoritmos: <algoritmos_relevantes|[]>

**MODULE_INDEX:**
- id: MOD-<MODULO_1>
  nombre: <nombre_modulo_1>
  tipo: <frontend|backend|shared>
- id: MOD-<MODULO_2>
  nombre: <nombre_modulo_2>
  tipo: <frontend|backend|shared>
- id: MOD-<MODULO_3>
  nombre: <nombre_modulo_3>
  tipo: <frontend|backend|shared>
- id: MOD-<MODULO_4>
  nombre: <nombre_modulo_4>
  tipo: <frontend|backend|shared>
- id: MOD-<MODULO_5>
  nombre: <nombre_modulo_5>
  tipo: <frontend|backend|shared>
- id: MOD-<MODULO_6>
  nombre: <nombre_modulo_6>
  tipo: <frontend|backend|shared>
- id: MOD-<MODULO_7>
  nombre: <nombre_modulo_7>
  tipo: <frontend|backend|shared>
- id: MOD-<MODULO_8>
  nombre: <nombre_modulo_8>
  tipo: <frontend|backend|shared>

### Rutas HTTP (API REST)

**<categoria_endpoints_1>:** <metodo> <ruta>, <metodo> <ruta>
**<categoria_endpoints_2>:** <metodo> <ruta>, <metodo> <ruta>
**<categoria_endpoints_3>:** <metodo> <ruta>, <metodo> <ruta>
**<categoria_endpoints_4>:** <metodo> <ruta>, <metodo> <ruta>
**<categoria_endpoints_5>:** <metodo> <ruta>, <metodo> <ruta>

### Variables de configuracion

**Frontend (<framework_frontend>):** <VAR_1>, <VAR_2>, <VAR_3>, <VAR_4>, <VAR_5>
**Backend (<framework_backend>):** <VAR_1>, <VAR_2>, <VAR_3>, <VAR_4>, <VAR_5>

---

## Contratos y datos/estado

### Modelo de datos

**ENTITY_TEMPLATE (expandir en SpecsExtended final):**
- nombre: <Entidad>
  fields: { <campo_1>: <tipo>, <campo_2>: <tipo>, <campo_3>: <tipo> }

**ENTITY_INDEX:**
- <Entidad_1>
- <Entidad_2>
- <Entidad_3>
- <Entidad_4>
- <Entidad_5>
- <Entidad_6>

### Contratos API

**API_CONTRACT_TEMPLATE (expandir en SpecsExtended final):**
- method: <METODO>
  route: <ruta_endpoint>
  request: { <campo_request_1>: <tipo>, <campo_request_2>: <tipo> }
  response: { <campo_response_1>: <tipo>, <campo_response_2>: <tipo> }
  error: { success: false, error: { code, message } }

**API_ENDPOINT_INDEX:**
- <METODO> <ruta_endpoint_1>
- <METODO> <ruta_endpoint_2>
- <METODO> <ruta_endpoint_3>

### Estado global (<gestor_estado>)

**<NombreEstado>:** <campo_1>, <campo_2>, <campo_3>, <campo_4>, <campo_5>, <campo_6>
**Acciones:** <accion_1>, <accion_2>, <accion_3>, <accion_4>, <accion_5>

### Persistencia

**<tipo_persistencia> keys:** <key_1>, <key_2>, <key_3>, <key_4>
**Estrategia:** <descripcion_estrategia_persistencia>

---

## QA y testing

### Estrategia de testing

**Niveles:** Unit (<descripcion_unit>), Integration (<descripcion_integration>), E2E (<descripcion_e2e>), Visual (<descripcion_visual>)
**Cobertura objetivo:** Unit >= <porcentaje>%, Integration >= <porcentaje>%, E2E CORE <porcentaje>%, NICE <porcentaje>%

### QA Hibrido (canonico)

**VALIDACION QA (compacto):**
- Las metricas de calidad definidas aqui se transforman en SUCCESS_CRITERIA usando GATES_USED.
- Usar MAPEO QA (compacto) definido en "Formato de secciones". No repetir listas.

**QA_HIBRIDO CONTRACT (obligatorio):**
- Fuente: SpecsExtended.md + scope-matrix (Tabla-2) + cleanCodeRules/cleanCode.
- Formato: QA_Fn_X: entrada=[..] salida=[..] metricas=[..] pruebas=[..] gates=[..].
- gates = union de GATE_* requeridos por pruebas/metricas + CleanCode profiles.
- Para dominios usar GATE_EXTRA(type=...).
- Un solo bloque canonico; prohibido duplicar mapeos o explicaciones identicas.

### QA por fase (requerido)

**PHASE_QA_TEMPLATE (expandir en SpecsExtended final):**
- id: QA_F{N}_<L1|FULL>
  phase_id: F{N}
  entrada: [<entrada_1>, <entrada_2>]
  salida: [<salida_1>, <salida_2>]
  metricas: [<metrica_1>, <metrica_2>]
  pruebas: [<prueba_1>, <prueba_2>]
  gates: [<GATE_1>, <GATE_2>]

**PHASE_QA_INDEX:**
- id: QA_F1_L1
  phase_id: F1
- id: QA_F1_FULL
  phase_id: F1
- id: QA_F2_L1
  phase_id: F2
- id: QA_F2_FULL
  phase_id: F2
- id: QA_F3_L1
  phase_id: F3
- id: QA_F3_FULL
  phase_id: F3
- id: QA_F4_L1
  phase_id: F4
- id: QA_F4_FULL
  phase_id: F4
- id: QA_F5_L1
  phase_id: F5
- id: QA_F5_FULL
  phase_id: F5
- id: QA_F6_L1
  phase_id: F6
- id: QA_F6_FULL
  phase_id: F6
- id: QA_F7_L1
  phase_id: F7
- id: QA_F7_FULL
  phase_id: F7

**REGLA:** Usar SOLO las fases presentes en phase_index segun planner_profile. No inventar fases.

---

## Mapeo de fases y outputs

### Phase index

**PHASE_INDEX (obligatorio):**
- planner_profile=FULL -> F1,F2,F3,F4,F5,F6,F7

phase_index:
  - id: F1
    name: Skeleton
  - id: F2
    name: Core
  - id: F3
    name: Nice To Have
  - id: F4
    name: QA
  - id: F5
    name: Pre-Release
  - id: F6
    name: Hardening
  - id: F7
    name: Validation

### Outputs por fase (phase_outputs)

**PHASE_OUTPUT_TEMPLATE (expandir en SpecsExtended final):**
- fase_id: F{N}
  outputs: [<phase_outputs_F{N}>]

phase_outputs:
  - fase_id: F1
    outputs: [<phase_outputs_F1>]
  - fase_id: F2
    outputs: [<phase_outputs_F2>]
  - fase_id: F3
    outputs: [<phase_outputs_F3>]
  - fase_id: F4
    outputs: [<phase_outputs_F4>]
  - fase_id: F5
    outputs: [<phase_outputs_F5>]
  - fase_id: F6
    outputs: [<phase_outputs_F6>]
  - fase_id: F7
    outputs: [<phase_outputs_F7>]

---

## Trade-offs y decisiones tecnicas

### Decisiones de arquitectura

**DECISION_TEMPLATE (expandir en SpecsExtended final):**
- id: <ID_DECISION>
  decision: <decision>
  opcion_elegida: <opcion_elegida>
  razon_principal: <razon_principal>
  trade_off: <trade_off>
  mitigacion: <mitigacion>

**DECISION_INDEX:**
- id: ARCH-01
  decision: <Decision_arquitectura_1>
- id: ARCH-02
  decision: <Decision_arquitectura_2>
- id: ARCH-03
  decision: <Decision_arquitectura_3>
- id: ARCH-04
  decision: <Decision_arquitectura_4>
- id: ARCH-05
  decision: <Decision_arquitectura_5>

### Decisiones de tecnologias

**DECISION_TEMPLATE (expandir en SpecsExtended final):**
- id: <ID_DECISION>
  decision: <decision>
  opcion_elegida: <opcion_elegida>
  razon_principal: <razon_principal>
  trade_off: <trade_off>
  mitigacion: <mitigacion>

**DECISION_INDEX:**
- id: TECH-01
  decision: <Decision_tech_1>
- id: TECH-02
  decision: <Decision_tech_2>
- id: TECH-03
  decision: <Decision_tech_3>
- id: TECH-04
  decision: <Decision_tech_4>

### Decisiones de dominio

**DECISION_TEMPLATE (expandir en SpecsExtended final):**
- id: <ID_DECISION>
  decision: <decision>
  opcion_elegida: <opcion_elegida>
  razon_principal: <razon_principal>
  trade_off: <trade_off>
  mitigacion: <mitigacion>

**DECISION_INDEX:**
- id: DOM-01
  decision: <Decision_dominio_1>
- id: DOM-02
  decision: <Decision_dominio_2>
- id: DOM-03
  decision: <Decision_dominio_3>

### Riesgos y mitigaciones

**RISK_TEMPLATE (expandir en SpecsExtended final):**
- id: <RID>
  descripcion: <descripcion_riesgo>
  impacto: <Alto|Medio|Bajo>
  prob: <Alta|Media|Baja>
  mitigacion: <mitigacion_riesgo>

**RISK_INDEX:**
- id: R1
  descripcion: <descripcion_riesgo_1>
- id: R2
  descripcion: <descripcion_riesgo_2>
- id: R3
  descripcion: <descripcion_riesgo_3>
- id: R4
  descripcion: <descripcion_riesgo_4>
- id: R5
  descripcion: <descripcion_riesgo_5>

---

## Conversion a plan de implementacion ejecutable

### Dependencias criticas

**Bloqueantes:** <MOD_A> -> <MOD_B> -> <MOD_C>, <MOD_X> -> <MOD_Y> -> <MOD_Z>
**Paralelizables:** <MOD_P> y <MOD_Q> (post-<MOD_X>), <MOD_R> y <MOD_S>

### Checkpoints de validacion

checkpoints_validacion:
  - id: CP1
    nombre: <nombre_checkpoint_1>
    criterios: [<criterio_1>, <criterio_2>, <criterio_3>]
    validador: <AgenteValidador>
  - id: CP2
    nombre: <nombre_checkpoint_2>
    criterios: [<criterio_1>, <criterio_2>, <criterio_3>]
    validador: <AgenteValidador>
  - id: CP3
    nombre: <nombre_checkpoint_3>
    criterios: [<criterio_1>, <criterio_2>, <criterio_3>]
    validador: <AgenteValidador>
  - id: CP4
    nombre: <nombre_checkpoint_4>
    criterios: [<criterio_1>, <criterio_2>, <criterio_3>]
    validador: <AgenteValidador>
  - id: CP5
    nombre: <nombre_checkpoint_5>
    criterios: [<criterio_1>, <criterio_2>, <criterio_3>]
    validador: <AgenteValidador>

---

## Referencias

- Stack: <stack_tecnologias_completo>
- CleanCode: <perfiles_cleanCode_completos>
- Riesgos: <lista_riesgos_completa>
- Documentacion: <referencias_docs_externas>
