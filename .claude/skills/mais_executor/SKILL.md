---
name: mais_executor
description: "Ejecuta un plan de /mais_plan_creator subfase a subfase: despacha cada una a su agente, comprueba su criterio de hecho con comandos, registra el avance en el plan y se puede retomar. Modifica codigo. Usar cuando pidan ejecutar o continuar un plan de implementacion."
argument-hint: "[ruta del plan] [--from=SP-FASE-NN] [--only=SP-FASE-NN]"
---

# Executor

Lleva un `implementation_plan.json` a codigo. Se ejecuta en la conversacion principal: tu coordinas, los agentes de cada subfase implementan (herramienta Agent) y tu verificas. Los cambios quedan dentro de los checkpoints de la sesion y puedes preguntar al usuario cuando algo se bloquea.

## Contrato

| | |
|---|---|
| Entrada | Ruta a un plan (`implementation_plan.json` o `implementation_plan_atdd.json`); sin ruta, el mas reciente de `.claude/Framework/commands/mais_plan_creator/` |
| `--from=<id>` | Empieza en esa subfase (las anteriores deben estar `COMPLETED` o `SKIPPED`) |
| `--only=<id>` | Ejecuta solo esa subfase |
| Estado | El plan es la fuente de verdad: cada subfase lleva su `status`. `.claude/Framework/commands/mais_executor/progress_executor.json` lo resume (lo leen `/tui` y `--status`) y `snapshots/<project_id>/<id>.json` guarda la evidencia |
| Fin | Todas las subfases `COMPLETED` o `SKIPPED`, checkpoints pasados |

Los scripts se lanzan desde la raiz del proyecto e imprimen JSON. No edites a mano el plan ni `progress_executor.json`: usa los scripts.

## E0. Resolver el plan

```bash
node .claude/core/scripts/script_executor/plan-resolver.js --resolve [--path <plan>] --output json
node .claude/core/scripts/shared/compatibility-bridge.js --source plan --target executor --path <plan> --output json
```

- `plan-resolver`: `PLAN-NOT-FOUND` es `EXEC-NO-PLAN` (ejecutar antes `/mais_plan_creator`); `valid: false` es `EXEC-INVALID-PLAN` con sus `errors`. Di que plan vas a ejecutar.
- `compatibility-bridge`: con `compatible: false`, para y muestra `errors`. Los `warnings` de subfases sin `assigned_agent` se resuelven antes de empezar: propon agente y confirma.
- Comprueba `git status --porcelain`. Al empezar un plan el arbol debe estar limpio; al retomarlo, lo que ya esta en el indice son las subfases verificadas y es normal, pero no puede haber cambios fuera del indice. Si los hay, pide commit o stash: sin eso no se puede distinguir lo que escribe cada subfase (`EXEC-DIRTY-TREE`).

## E1. Iniciar o retomar

```bash
node .claude/core/scripts/script_executor/progress-init.js --status --output json
node .claude/core/scripts/script_executor/plan-marker.js --stats --plan-path <plan>
node .claude/core/scripts/script_executor/progress-init.js --init --plan-path <plan> --output json
```

- Si `--status` devuelve una ejecucion abierta del mismo `plan_path`, retoma: no reinicies. Las subfases que el plan marca `IN_PROGRESS` o `FAILED` se vuelven a ejecutar; `COMPLETED` y `SKIPPED` no.
- Si la ejecucion abierta es de otro plan, pregunta antes de sustituirla (`--init ... --force`).
- En otro caso, `--init`. Muestra el orden (`dependency_graph.execution_order`), el agente de cada subfase y los grupos en paralelo, y empieza sin pedir mas confirmacion.

## E2. Bucle por subfase

Sigue `dependency_graph.execution_order`. Para cada subfase pendiente:

1. Dependencias: todas en `COMPLETED` o `SKIPPED`. Si no, es `EXEC-DEP-NOT-MET`: va a E4.
2. Marca el inicio:
   ```bash
   node .claude/core/scripts/script_executor/plan-marker.js --mark --plan-path <plan> --subphase-id <id> --status IN_PROGRESS
   ```
3. Despacha con la herramienta Agent al `assigned_agent`. El encargo lleva, copiado del plan: `objective`, `tasks`, `dod`, `evidence`, `cleanCode_applied` si existe, los ficheros que tocaron las subfases de las que depende y esta instruccion: "implementa solo esta subfase, no hagas commit, y devuelve ficheros modificados, comandos ejecutados con su salida y lo que no hayas podido hacer". Las subfases de un mismo grupo de `parallel_groups` con `parallel: true` se despachan en un solo mensaje (maximo 7); el resto, de una en una.
4. Verifica tu mismo: ejecuta cada comprobacion de `dod` y lee el diff (`git status --porcelain`, `git diff`). El informe del agente no cuenta como evidencia. Si una comprobacion no se puede ejecutar en este entorno, anotala como `RUNNABILITY_GAP`; no la des por pasada.
5. Si todo pasa: E3. Si algo falla: devuelve al mismo agente el fallo exacto (comando y salida) una vez; si vuelve a fallar, prueba con `secondary_agent` si existe; al tercer fallo, E4. No arregles tu el codigo salvo errores triviales de una linea.

En modo ATDD la subfase lleva `test_refs`: tras una subfase RED los tests deben fallar por el motivo esperado; tras una GREEN deben pasar junto con los anteriores. Registra cada cambio:

```bash
node .claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js --update --project-id <project_id> --test-id <AT-...> --state GREEN
```

## E3. Registrar la subfase

```bash
node .claude/core/scripts/script_executor/snapshot-creator.js --create --project-id <project_id> --subphase-id <id> --agent <agente> --duration <segundos> --result SUCCESS --dod-verified "<item1,item2>" --files "<f1,f2>" --evidence "<rutas>"
node .claude/core/scripts/script_executor/plan-marker.js --mark --plan-path <plan> --subphase-id <id> --status COMPLETED --completed-by <agente> --actual-time <minutos>
git add -A
```

`git add` separa lo ya verificado de lo que escriba la siguiente subfase (no hagas commit: eso lo decide el usuario o `/mais-git-sync` al final). Si la subfase cierra un `checkpoints[].after_subphases`, ejecuta sus `validation_commands` y comprueba sus `criteria`; un checkpoint que falla detiene la ejecucion (`EXEC-CHECKPOINT-FAILED`) y va a E4.

## E4. Bloqueos

Marca la subfase (`--status FAILED`, o `BLOCKED` si depende de algo externo; `--notes "<motivo>"`), crea su snapshot con `--result FAILED --dod-missing "<items>"` y pregunta al usuario con AskUserQuestion: reintentar con indicaciones, saltarla (`SKIPPED`, con sus dependientes si no pueden avanzar) o parar. No sigas con subfases que dependan de una fallida. Parar deja el plan y el progreso listos para retomar con `/mais_executor <plan>`.

## E5. Cierre

```bash
node .claude/core/scripts/script_executor/plan-marker.js --stats --plan-path <plan>
node .claude/core/scripts/script_executor/progress-init.js --status --output json
```

- Con subfases `pending`, `failed` o `blocked`, la ejecucion no esta terminada (`EXEC-INCOMPLETE`): dilo asi.
- Si las `SKIPPED` dejan las completadas por debajo de `hard_rules.minimum_subphases` (80 % del plan, minimo 5), el resultado es `EXEC-MINIMUM-NOT-MET` aunque no quede nada pendiente.
- En ATDD, `node .claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js --validate --project-id <project_id>` debe devolver `valid: true` (sale con 0 aunque queden tests en RED: mira el campo).
- Lanza la bateria completa del proyecto (build, lint, tests) una vez mas y adjunta la salida.
- Opcional, si hubo fallos corregidos: escribe `.claude/Framework/temp/<executor_id>-session.json` con `session_id`, `status`, `errors_encountered[]` (`type`, `message`, `severity`), `corrections_applied[]` (`error_type`, `success`, `patch_description`), `iterations_count` y `total_time_ms`, y ejecuta `node .claude/hooks/post-execution.js <ese fichero>`. Guarda los patrones de fallo en `executor_memory.json`; si falla, avisa y sigue.

Devuelve: subfases completadas, saltadas y pendientes, checkpoints, comprobaciones con `RUNNABILITY_GAP`, ficheros modificados y la ruta del plan. Siguiente paso: `/mais_analyst_debug` sobre lo generado o `/mais-git-sync` para confirmar.

## Errores

| Codigo | Cuando |
|---|---|
| EXEC-NO-PLAN | No hay plan |
| EXEC-INVALID-PLAN | El plan no pasa `plan-resolver` o `compatibility-bridge` |
| EXEC-DIRTY-TREE | Hay cambios sin confirmar al empezar |
| EXEC-DEP-NOT-MET | Una dependencia no esta cerrada |
| EXEC-AGENT-FAIL | La subfase falla tres veces |
| EXEC-CHECKPOINT-FAILED | Un checkpoint no pasa |
| EXEC-INCOMPLETE | Quedan subfases sin cerrar |
| EXEC-MINIMUM-NOT-MET | Demasiadas subfases saltadas |
