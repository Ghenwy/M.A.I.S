---
name: mais_plan_creator
description: "Convierte un PRD de /mais_prd_gen en un plan de implementacion JSON por fases y subfases, con dependencias, agente por subfase y criterio de hecho, listo para /mais_executor. Con --mode=atdd, plan guiado por tests de aceptacion. Usar cuando pidan planificar la implementacion de una spec."
argument-hint: "[ruta del PRD] [--mode=traditional|atdd]"
---

# Plan creator

Escribe el plan que ejecutara `/mais_executor`. Solo planifica: no crea codigo ni tests. Se ejecuta en la conversacion principal.

## Contrato

| | |
|---|---|
| Entrada | Ruta a un PRD JSON; sin ruta, el mas reciente de `.claude/Framework/commands/mais_prd_gen/` |
| `--mode` | `traditional` (por defecto) o `atdd`. Con `atdd`, lee antes `atdd.md` (en esta carpeta) y aplica lo que anade |
| Salida | `.claude/Framework/commands/mais_plan_creator/<project_id>/implementation_plan.json` (`implementation_plan_atdd.json` en modo atdd, misma carpeta; `/mais_executor` busca los dos nombres) |
| Formato | `.claude/templates/schemas/plans/implementation_plan.json` (`implementation_plan_atdd.json` en modo atdd) |

Los scripts se lanzan desde la raiz del proyecto e imprimen JSON. Si uno falla, muestra el error y para.

## 1. Localizar y validar el PRD

```bash
node .claude/core/scripts/script_plan_creator/prd-detector.js --output json
node .claude/core/scripts/shared/spec-validator.js --spec prd --path <prd> --output json
node .claude/core/scripts/shared/compatibility-bridge.js --source prd --target plan --path <prd> --output json
```

- `prd-detector` solo si no te dieron ruta. `found: false`: `PLAN-NO-SOURCE` (ejecutar antes `/mais_prd_gen`). Di que PRD vas a usar; si en la carpeta hay varios y no esta claro cual quiere el usuario, pregunta.
- `spec-validator` con `valid: false` o `compatibility-bridge` con `compatible: false`: `PLAN-SPEC-INVALID`, con la lista `errors`. No planifiques sobre una spec incompleta.
- Si ya existe un plan para ese `project_id`, dilo y pregunta si se sustituye.

## 2. Medir

```bash
node .claude/core/scripts/planning/complexity-analyzer.js --spec <prd> --output json
node .claude/core/scripts/scope/scope-calculator.js --scope <scope> --output json
node .claude/core/scripts/script_plan_creator/agent-mapper.js --stack "<stack separado por comas>" --output json
```

- `complexity-analyzer`: `complexity.score` y `complexity.level` van a `complexity_assessment`; `phases` da las fases y su peso. Usa esas fases; no anadas otras por costumbre.
- `scope-calculator`: `duration_hours` es el presupuesto total. El tiempo de cada fase es su peso sobre ese total.
- `agent-mapper`: con `multi_domain: true`, `agents_by_domain` dice que agente lleva cada dominio; asigna por subfase segun el dominio de su trabajo. Para QA, seguridad o documentacion: `--task-type qa|security|docs`. No asignes un agente que no exista en `.claude/agents/`.

## 3. Definir fases y subfases

Cada caso de uso CORE del PRD debe quedar cubierto por al menos una subfase; NICE y STRETCH solo si caben en el presupuesto, y si no, van a `notes` como fuera del plan.

Cada subfase lleva:

- `id` con formato `SP-<FASE>-<NN>` (por ejemplo `SP-CORE-01`: letras mayusculas y dos digitos; la fase es `PHASE-CORE`). `plan-marker` y `snapshot-creator` rechazan cualquier otro formato. `name`, `objective` (una frase con el resultado, no la actividad; maximo 300 caracteres).
- `tasks`: pasos concretos, cada uno sobre ficheros o modulos nombrados.
- `agent` y `assigned_agent` (el mismo valor; el ejecutor lee el segundo), `secondary_agent` si lo hay.
- `dependencies`: ids de subfases que deben terminar antes. `parallel` (obligatorio, `true` o `false`): `true` solo si no comparte ficheros con las de su grupo.
- `dod`: lista de textos con comprobaciones ejecutables (comando y resultado esperado), tomadas de `qa.gates` y de los criterios de aceptacion del PRD. "Funciona" no es un criterio.
- `evidence`: que debe adjuntar quien la ejecute. `estimated_time_minutes`.

Minimos que exige `compatibility-bridge` (y por tanto el ejecutor): 4 fases y 5 subfases. `complexity-analyzer` siempre devuelve las 4. Tamano orientativo de subfase: lo que un agente termina y verifica en una sesion (30 a 90 minutos); parte las mayores.

## 4. Dependencias

Escribe un JSON `{ "<id>": ["<id del que depende>", ...] }` con todas las subfases en `.claude/Framework/temp/<project_id>-deps.json` y valida:

```bash
node .claude/core/scripts/script_plan_creator/dag-validator.js --file <deps.json> --output json
```

- `valid: false`: hay un ciclo (`PLAN-DEPENDENCY-CYCLE`); corrige las dependencias y repite.
- `topological_order` va tal cual a `dependency_graph.execution_order`. Cada lista de `parallel_groups` pasa a `dependency_graph.parallel_groups` como objeto `{ "group_id": "PG-01", "subphases": [...], "can_execute_together": true }`.

## 5. Escribir y validar el plan

Rellena las claves obligatorias del esquema: `metadata` (`plan_id` con formato `IMPL-<AAAAMMDDHHMMSS>`, `project_id`, `created`, `framework_version`, totales), `complexity_assessment`, `source_prd` (`path`, `project_id`, `scope`, `stack`), `phases`, `dependency_graph`, `execution` (`timeline`, `agent_assignments`), `checkpoints` (uno por fase: `id` `CHK-01`..., `name`, `criteria` comprobables y `after_subphases`), `risks` (`id` `RISK-01`...). Cada fase: `id` `PHASE-<NOMBRE>` en mayusculas, `name`, `weight` (porcentaje del trabajo) y `subphases`.

```bash
node .claude/core/scripts/shared/compatibility-bridge.js --source plan --target executor --path <plan> --output json
```

Debe devolver `compatible: true`. Si no, corrige lo que diga `errors` y repite (`PLAN-OUTPUT-INVALID` si no lo consigues). Atiende tambien los `warnings` de subfases sin `assigned_agent`.

## Cierre

Devuelve: `project_id`, modo, fases y subfases, horas estimadas, grupos que pueden ir en paralelo, agentes implicados, casos de uso que quedan fuera y la ruta del plan. Siguiente paso: `/mais_executor <ruta>`.

## Errores

| Codigo | Cuando |
|---|---|
| PLAN-NO-SOURCE | No hay PRD |
| PLAN-SPEC-INVALID | El PRD no pasa la validacion |
| PLAN-DEPENDENCY-CYCLE | Las dependencias forman un ciclo |
| PLAN-OUTPUT-INVALID | El plan no pasa `compatibility-bridge` |
