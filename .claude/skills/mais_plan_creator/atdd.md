# Modo ATDD

Se lee solo con `--mode=atdd`. Todo lo de `SKILL.md` sigue valiendo; esto es lo que cambia. El resultado sigue siendo un plan: los tests se escriben y pasan a verde al ejecutarlo, no aqui.

## Formato

Esquema `.claude/templates/schemas/plans/implementation_plan_atdd.json`. `metadata.methodology` = `"ATDD"`. Claves que se anaden al plan tradicional: `acceptance_criteria`, `test_inventory`, `acceptance_matrix`, y `dependency_graph.test_dependencies`.

## Criterios de aceptacion primero

Antes de definir subfases, escribe un criterio por comportamiento observable de cada caso de uso CORE:

- `id`: `AC-001`, `AC-002`... `feature`, `given`, `when`, `then`, `priority` (P0 a P3), `status: "pending"`.
- Un solo comportamiento por criterio, con datos concretos en `given` y un resultado comprobable en `then`.

## Inventario de tests

Por cada criterio, al menos un test en `test_inventory`: `id` (`AT-001`...), `acceptance_criterion` (el `AC-NNN` que cubre), `type` (`acceptance`, `integration` o `unit`), `initial_state: "RED"`, `current_state: "RED"`. Todos empiezan en RED: ninguno existe todavia.

`acceptance_matrix.mappings` relaciona cada criterio con sus tests y con las subfases que lo implementan. Un criterio sin test o sin subfase es un hueco del plan: resuelvelo antes de escribir.

## Fases

Dentro de cada funcionalidad, las subfases van en ciclos de tres pasos, en este orden y con dependencia entre ellos:

1. RED: escribir el test de aceptacion y comprobar que falla por el motivo esperado. `dod`: el test existe y falla.
2. GREEN: el codigo minimo que lo hace pasar. `dod`: ese test pasa y los anteriores siguen pasando.
3. REFACTOR: limpiar sin cambiar comportamiento. `dod`: toda la bateria pasa.

`dependency_graph.test_dependencies` recoge que tests necesitan que otros esten ya en verde. Los `checkpoints` llevan `type` (`red`, `green` o `refactor`).

## Seguimiento

Al terminar de escribir el plan, inicia el contador que usara el ejecutor:

```bash
node .claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js --init --project-id <project_id> --tests <numero de tests>
```

En el cierre, anade el numero de criterios y de tests, y la cobertura de criterios CORE (debe ser total).
