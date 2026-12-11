---
name: mais_dev_team
description: "Lleva un requisito de principio a fin encadenando /mais_prd_gen, /mais_plan_creator, /mais_executor, verificacion real de build y tests, /mais_analyst_debug y /mais_fixer, con reanudacion desde cualquier paso. Modifica codigo. Usar cuando pidan construir una funcionalidad completa de una vez."
argument-hint: "<requisito> [--mode=traditional|atdd] [--from=prd|plan|exec|verify|analyze|fix] [--max-loops=3]"
---

# Dev team

Encadena las skills del flujo de desarrollo y comprueba el resultado de cada una antes de pasar a la siguiente. No tiene logica propia de PRD, plan ni ejecucion: esa vive en cada skill. Se ejecuta en la conversacion principal, que es la unica que puede invocar skills, preguntar al usuario y ver los resultados.

## Contrato

| | |
|---|---|
| Entrada | El requisito en lenguaje natural (`$ARGUMENTS`) y lo ya acordado en la conversacion |
| `--mode` | Se pasa a `/mais_plan_creator`: `traditional` (por defecto) o `atdd` |
| `--from=<paso>` | Empieza en ese paso usando los ficheros que ya existen (ver "Reanudar") |
| `--max-loops` | Vueltas maximas de verificar, analizar y arreglar. Por defecto 3 |
| Estado | No hay fichero de estado propio: cada paso deja el suyo en `.claude/Framework/commands/<skill>/` |
| Fin | Build, lint y tests del proyecto pasan y el ultimo analisis no tiene hallazgos `critical` ni `high` |

Invoca cada skill con la herramienta Skill y espera a que termine. Tras cada paso comprueba que su fichero de salida existe y di su ruta; si no existe, para con el codigo de error indicado. No sigas adelante con un paso fallido ni des por hecho un resultado que no has visto.

## Pasos

| # | Paso | Invoca | Comprueba antes de seguir | Si falla |
|---|---|---|---|---|
| 1 | prd | `/mais_prd_gen <requisito>` | Existe `.claude/Framework/commands/mais_prd_gen/<project_id>.json` | `PIPELINE-PRD-NO-OUTPUT` |
| 2 | plan | `/mais_plan_creator <ruta del PRD> --mode=<modo>` | Existe `.claude/Framework/commands/mais_plan_creator/<project_id>/implementation_plan.json` (`implementation_plan_atdd.json` en atdd) | `PIPELINE-PLAN-NO-OUTPUT` |
| 3 | exec | `/mais_executor <ruta del plan>` | `node .claude/core/scripts/script_executor/plan-marker.js --stats --plan-path <plan>` da `pending`, `failed` y `blocked` a 0 | `PIPELINE-EXEC-FAILED` |
| 4 | verify | Nada: lo ejecutas tu (ver abajo) | Todos los comandos salen con 0 | Sigue al paso 5 con la salida del fallo |
| 5 | analyze | `/mais_analyst_debug <carpeta o ficheros que toco el plan>` | Existe el `analysis_report.json` que devuelve | `PIPELINE-ANALYST-NO-OUTPUT` |
| 6 | fix | `/mais_fixer <ruta del informe> --priority=P1` | Existe su `fix_report.json` | `PIPELINE-FIXER-FAILED` |

El paso 3 puede parar para preguntar (una subfase bloqueada): eso no es un fallo, la decision es del usuario. Si elige parar, este flujo tambien para; se retoma con `--from=exec`.

## Verificacion (paso 4)

Ejecuta de verdad los comandos del proyecto generado, en su carpeta, y guarda comando, codigo de salida y las ultimas lineas de cada uno:

1. Usa las comprobaciones que el PRD declara en `qa.gates` y las `validation_commands` de los checkpoints del plan.
2. Completa con los scripts que existan en el proyecto (`build`, `lint`, `typecheck`, `test` de `package.json`, o los equivalentes de su stack: `.claude/templates/shared/stack-commands.md`).
3. Lo que no se pueda ejecutar en este entorno se declara `RUNNABILITY_GAP` con el motivo. No cuenta como pasado.

Ningun script decide esto por ti: el resultado es el codigo de salida de los comandos.

## Bucle de calidad (pasos 4 a 6)

1. Verifica (4) y analiza (5).
2. Si la verificacion pasa y el informe no tiene hallazgos `critical` ni `high`: fin.
3. Si no, arregla (6) y vuelve a 1. Los fallos de la verificacion se pasan al fixer como contexto junto con el informe.
4. Tras `--max-loops` vueltas, o si una vuelta no reduce ni los fallos de verificacion ni los hallazgos `critical` y `high` respecto de la anterior, para (`PIPELINE-NOT-CONVERGING`) y presenta lo que queda. No lo des por terminado.

## Reanudar

Con `--from=<paso>`, localiza la entrada de ese paso en lugar de regenerarla y di cual usas:

- `plan`: el PRD mas reciente (`node .claude/core/scripts/script_plan_creator/prd-detector.js --output json`).
- `exec`: el plan mas reciente (`node .claude/core/scripts/script_executor/plan-resolver.js --resolve --output json`); el executor retoma las subfases que falten.
- `verify`, `analyze`: el plan mas reciente.
- `fix`: el plan mas reciente y el ultimo `analysis_report.json`, solo si su `metadata.project_path` es la ruta (o contiene los ficheros) que ese plan implementa. Si apunta a otro sitio o no puedes asegurarlo, no lo uses: repite antes el paso 5 sobre el proyecto del plan. El fixer edita los ficheros que cita el informe, sean del plan o no.

Si falta el fichero que el paso necesita, para (`PIPELINE-PRD-MISSING` o `PIPELINE-PLAN-MISSING`) y di que paso anterior hay que ejecutar.

## Cierre

Devuelve: `project_id`, rutas del PRD, del plan, del ultimo informe de analisis y del ultimo `fix_report.json`; subfases completadas y saltadas; resultado de cada comando de verificacion; vueltas del bucle; hallazgos que quedan abiertos y comprobaciones con `RUNNABILITY_GAP`. No hagas commit: ofrece `/mais-git-sync`.

## Errores

| Codigo | Cuando |
|---|---|
| PIPELINE-PRD-NO-OUTPUT | `/mais_prd_gen` no dejo PRD |
| PIPELINE-PRD-MISSING | `--from=plan` sin PRD |
| PIPELINE-PLAN-NO-OUTPUT | `/mais_plan_creator` no dejo plan |
| PIPELINE-PLAN-MISSING | `--from=exec` o posterior sin plan |
| PIPELINE-EXEC-FAILED | Quedan subfases pendientes, fallidas o bloqueadas |
| PIPELINE-ANALYST-NO-OUTPUT | No hay informe de analisis |
| PIPELINE-FIXER-FAILED | El fixer no dejo `fix_report.json` |
| PIPELINE-NOT-CONVERGING | El bucle se agota o deja de mejorar |
