---
name: mais_prd_gen
description: "Convierte un requisito en lenguaje natural en una especificacion (PRD) JSON con alcance, stack, casos de uso, arquitectura, contratos, puertas de QA y riesgos, lista para /mais_plan_creator. Usar cuando pidan un PRD, una spec o definir que construir antes de planificar."
argument-hint: "<que hay que construir> [--scope PoC|MVP|MVP+|produccion|enterprise]"
---

# PRD generator

Escribe una especificacion de implementacion a partir de lo que el usuario pide. Se ejecuta en la conversacion principal: usa lo ya hablado como requisito y pregunta lo que falte antes de escribir.

## Contrato

| | |
|---|---|
| Entrada | El requisito (`$ARGUMENTS` y el contexto de la conversacion). Opcional `--scope` |
| Salida | `.claude/Framework/commands/mais_prd_gen/<project_id>.json` (solo JSON, solo en esa carpeta) |
| Formato | `.claude/templates/schemas/specs/spec_plan.json`. Plantilla de partida para una web SaaS con panel: `.claude/templates/schemas/specs/curated_templates/web-saas-dashboard.json` (le falta el `metadata` del proyecto) |
| No hace | Planificar fases ni escribir codigo: eso es `/mais_plan_creator` y `/mais_executor` |

Los scripts se lanzan desde la raiz del proyecto e imprimen JSON. Si uno falla, muestra el error y para; no inventes su salida.

## 1. Entender el requisito

Extrae del requisito: que se construye y para quien, alcance, stack, funcionalidades, restricciones.

- Lo que el usuario dijo explicitamente no se cambia ni se "mejora".
- Si falta algo que cambia el resultado (alcance, stack cuando no hay codigo previo que lo fije, una funcionalidad ambigua), pregunta con AskUserQuestion, en una sola tanda de como mucho cuatro preguntas. Sin respuesta posible, sigue con un supuesto y anotalo.
- Cada supuesto va a `metadata.assumptions` con su motivo. `metadata.confidence_score` (0 a 1) baja con cada supuesto sobre alcance, stack o flujo principal; no lo subas por rellenar campos.
- Si ni con preguntas queda claro que construir: `PRD-NO-CONFIDENCE` y no escribas el fichero.

## 2. Alcance, stack y QA

```bash
node .claude/core/scripts/script_prd_gen/stack-compatibility.js --stack "<tec1,tec2>" --output json
node .claude/core/scripts/scope/scope-calculator.js --scope <scope> --output json
node .claude/core/scripts/script_prd_gen/qa-gates-mapper.js --scope <scope> --stack <stack_principal> --project <carpeta del proyecto> --output json
```

- `stack-compatibility`: con `valid: false`, ensena los `errors` y pide al usuario que elija (`PRD-STACK-CONFLICT`). Los `warnings` y `suggestions` se anotan en `constraints.stack_validation`; no anadas tecnologias sugeridas por tu cuenta.
- `scope-calculator`: `duration_hours` va a `constraints.time_ia_max`, `base_hours_human` a `constraints.time_human_max`, `qa_minimal` a `constraints.qa_min`. Si las funcionalidades pedidas no caben en ese alcance, dilo y propone que pasa a NICE o STRETCH; no recortes en silencio.
- `qa-gates-mapper`: `gates` y `success_criteria` se copian tal cual a `qa.gates` y `qa.success_criteria`. Con `--project` los comandos salen de los scripts de su `package.json` y de su gestor de paquetes; una puerta sin script llega como `NOT_AVAILABLE`: anotala en `metadata.assumptions` como `RUNNABILITY_GAP` o, si el proyecto aun no existe, pon el comando que tendra y dilo. Sin `package.json` (otro stack) omite `--project` y sustituye los comandos genericos por los de `.claude/templates/shared/stack-commands.md`.
- Reglas de codigo: lee el perfil de `.claude/core/cleanCode/` que corresponda al stack (tabla en `.claude/templates/shared/stack-commands.md`) y resume en `cleanCode` solo los limites y prohibiciones que apliquen.

## 3. Escribir la spec

```bash
node .claude/core/scripts/script_prd_gen/id-generator.js --stack "<stack>" --feature "<funcionalidad principal>" --output json
```

`project_id` es el que devuelve el script. Rellena todas las claves obligatorias del esquema:

- `metadata`: `plan_id`, `project_id`, `scope`, `stack`, `confidence_score`, `generated`, `user_prompt_original` (el requisito literal), `summary_card` (un parrafo), `assumptions`.
- `objective`: `what`, `why`, `in_scope`, `out_scope`, `deliverables`.
- `useCases`: `CORE` (sin ellos no hay producto), `NICE`, `STRETCH`. Cada caso con actor, flujo y criterio de aceptacion comprobable.
- `architecture`: `pattern` (hexagonal por defecto, segun `.claude/rules/develop_basics.md`) y `modules` con su responsabilidad.
- `contracts`: API, datos y estado que los modulos comparten. No inventes endpoints de sistemas existentes: leelos del codigo.
- `qa`, `constraints`, `cleanCode`: lo obtenido en el paso 2.
- `risks`: los que de verdad amenazan esta entrega, cada uno con mitigacion; los tres mas graves primero.
- `checkpoints`: puntos en los que se puede comprobar el avance.
- `diagrams` (opcional): Mermaid de arquitectura y modelo de datos cuando ayuden.

Sin marcadores sin rellenar (`TODO`, `{...}`, `TBD`). Si usas la plantilla curada como punto de partida, dilo en `metadata.template_source`.

## 4. Validar

```bash
node .claude/core/scripts/shared/constraint-validator.js --spec <salida> --output json
node .claude/core/scripts/shared/compatibility-bridge.js --source prd --target plan --path <salida> --output json
```

- `constraint-validator` con `valid: false`: `PRD-CONSTRAINT-CONFLICT`. Ensena cada entrada de `conflicts` y resuelvelo con el usuario antes de dar la spec por buena.
- `compatibility-bridge` debe devolver `compatible: true` (puntuacion 80 o mas sobre 100). Si no, corrige lo que liste en `errors` y repite. Si no lo consigues: `PRD-OUTPUT-CORRUPT`, y dilo; no dejes el fichero como si fuera valido.

## Cierre

Devuelve: `project_id`, alcance, stack, horas estimadas, el `summary_card`, los tres riesgos principales, los supuestos hechos (o "ninguno") y la ruta del fichero. Siguiente paso: `/mais_plan_creator <ruta>`.

## Errores

| Codigo | Cuando |
|---|---|
| PRD-NO-CONFIDENCE | No se sabe que construir ni preguntando |
| PRD-STACK-CONFLICT | `stack-compatibility` da `valid: false` |
| PRD-CONSTRAINT-CONFLICT | `constraint-validator` detecta restricciones excluyentes |
| PRD-OUTPUT-CORRUPT | La spec no pasa `compatibility-bridge` |
