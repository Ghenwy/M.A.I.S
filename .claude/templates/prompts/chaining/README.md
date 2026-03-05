# MAIS+ Prompt Chaining System

Sistema de encadenamiento de prompts MAIS-PROMPTS para ejecucion secuencial y paralela.

## Concepto

Un **chain** (cadena) conecta multiples prompts operacionales en un pipeline donde la salida de un paso alimenta la entrada del siguiente. Los campos `input_mapping` y `output_mapping` definen el flujo de datos entre pasos.

## Schema

Definicion formal: [chain-schema.json](chain-schema.json)

Campos principales:
- `chain_id`: Identificador unico (patron: `chain-{nombre}`)
- `steps[]`: Secuencia de prompts con mappings de entrada/salida
- `transitions[]`: Conexiones entre pasos (secuenciales o paralelas)

## Pipelines Predefinidos

| Pipeline | Pasos | Uso |
|----------|-------|-----|
| [full-audit](pipelines/full-audit.json) | Security -> Code Review -> Test Audit -> Dependency Audit | Auditoria completa de proyecto |
| [new-feature](pipelines/new-feature.json) | Feature Plan -> Execution -> Test Creation -> Code Review | Desarrollo end-to-end |
| [onboarding](pipelines/onboarding.json) | Project Audit -> Context Tree -> Onboarding -> Dev Guide | Incorporacion nuevo developer |
| [security-hardening](pipelines/security-hardening.json) | Security -> Dependencies -> CI/CD -> Cost | Hardening completo |
| [database-lifecycle](pipelines/database-lifecycle.json) | Schema Audit -> Migration Plan -> Pipeline Audit | Ciclo de vida DB |

## Ejecucion

Los chains se ejecutan via `op-arch-22` (Universal Plan Execution) o manualmente paso a paso. Cada paso produce un output que el siguiente paso consume via `input_mapping`.

Transiciones con `condition: "parallel with step-N"` indican pasos que pueden ejecutarse simultaneamente.

## Crear un Chain Nuevo

1. Copiar un pipeline existente como plantilla
2. Verificar que todos los `prompt_id` existen en `prompts-index.json`
3. Definir `input_mapping` y `output_mapping` usando campos del `OUTPUT_SCHEMA` de cada prompt
4. Validar con `node validate-prompts.js`

---

*MAIS+ Framework v10.3.2 | Prompt Chaining System*
