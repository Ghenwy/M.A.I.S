# Modo ATDD

Se lee solo con `--mode=atdd`. Todo lo de `SKILL.md` sigue valiendo; esto es lo que cambia. El resultado sigue siendo un plan: los tests se escriben y pasan a verde al ejecutarlo, no aqui.

## Formato

Esquema `.claude/templates/schemas/plans/implementation_plan_atdd.json`. `metadata.methodology` = `"ATDD"` y `metadata.plan_id` con formato `IMPL-ATDD-<AAAAMMDDHHMMSS>`. Claves que se anaden al plan tradicional: `acceptance_criteria`, `test_inventory`, `acceptance_matrix`, y `dependency_graph.test_dependencies`.

## Criterios de aceptacion primero

Antes de definir subfases, escribe un criterio por comportamiento observable de cada caso de uso CORE:

- `id`: `AC-CORE-001`, `AC-CORE-002`... (`AC-NICE-`, `AC-STRETCH-` segun el caso de uso), `feature`, `given`, `when`, `then` (lista de resultados esperados), `priority` (P0 a P3), `status: "PENDING"`, y `use_case_ref` con el id del caso de uso.
- Un solo comportamiento por criterio, con datos concretos en `given` y un resultado comprobable en `then`.

## Inventario de tests

Por cada criterio, al menos un test en `test_inventory`: `id` (`AT-CORE-001`...), `acceptance_criterion` (el `AC-...` que cubre), `type` (`E2E`, `INTEGRATION` o `UNIT`), `implementation_subphase` (la subfase que lo pone en verde), `initial_state: "RED"`, `current_state: "RED"`. Todos empiezan en RED: ninguno existe todavia.

`acceptance_matrix.mappings` tiene una entrada por pareja: `acceptance_criterion_id`, `test_id` e `implementation_subphase`. Un criterio sin test o sin subfase es un hueco del plan: resuelvelo antes de escribir.

## Fases

Dentro de cada funcionalidad, las subfases van en ciclos de tres pasos, en este orden y con dependencia entre ellos:

1. RED: escribir el test de aceptacion y comprobar que falla por el motivo esperado. `dod`: el test existe y falla.
2. GREEN: el codigo minimo que lo hace pasar. `dod`: ese test pasa y los anteriores siguen pasando.
3. REFACTOR: limpiar sin cambiar comportamiento. `dod`: toda la bateria pasa.

Cada subfase lleva ademas `acceptance_criteria_refs` y `test_refs` (listas de ids; vacias si no aplica) y cada fase puede llevar `atdd_phase` (`ACCEPTANCE`, `RED`, `GREEN`, `REFACTOR`, `ENHANCEMENT` o `VALIDATION`).

`dependency_graph.test_dependencies` es una lista de `{ "test_id": ..., "depends_on": [...] }` con los tests que necesitan que otros esten ya en verde. Los `checkpoints` usan `id` `CHK-ATDD-01`... y llevan `type`: `ALL_CRITERIA_DEFINED`, `ALL_TESTS_RED`, `ALL_TESTS_GREEN`, `REFACTOR_COMPLETE` o `ACCEPTANCE_VALIDATED`.

## Seguimiento

Al terminar de escribir el plan, inicia el contador que usara el ejecutor:

```bash
node .claude/core/scripts/script_plan_creator_atdd/atdd-cycle-tracker.js --init --project-id <project_id> --tests <numero de tests>
```

En el cierre, anade el numero de criterios y de tests, y la cobertura de criterios CORE (debe ser total).
