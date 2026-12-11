---
name: mais_analyst_debug
description: "Analiza un fichero, carpeta o repo en busca de bugs, vulnerabilidades, problemas de rendimiento, deuda y smells, y deja un informe JSON con cada hallazgo localizado (fichero y linea) que /mais_fixer consume. Solo lectura. Usar cuando pidan diagnosticar o auditar codigo."
argument-hint: "[ruta|auto] [--quick] [--phase=P1..P8] [--reentry]"
agent: mais_tech_excell
context: fork
background: false
---

# Analyst debug

Analiza el objetivo y escribe un informe de hallazgos. No modifica codigo: lo unico que escribe es su carpeta de salida.

Se ejecuta en un subagente sin el historial de la conversacion y sin la herramienta Agent: todo lo que necesitas esta en este fichero y en los argumentos (`$ARGUMENTS`). No intentes delegar en otros agentes.

## Contrato

| | |
|---|---|
| Entrada | Ruta de fichero o carpeta, o `auto` / nada para la raiz del proyecto |
| `--quick` | Una sola pasada, sin segunda vuelta sobre los ficheros de mas riesgo |
| `--phase=Pn` | Ejecuta solo esa fase (P1 a P8) y la sintesis |
| `--reentry` | Continua el ultimo analisis del mismo objetivo |
| Salida | `.claude/Framework/commands/mais_analyst_debug/<ANALYSIS_ID>/analysis_report.json` |
| Formato | `analysis_report.example.json` (ejemplo minimo valido) y `analysis_report.schema.json` (detalle de campos), en esta carpeta |
| Excluye | `node_modules/`, `vendor/`, `.git/`, `dist/`, `build/` |

Todos los scripts se lanzan desde la raiz del proyecto e imprimen JSON. Si uno falla, muestra su error tal cual y para con el codigo indicado; no sigas con datos supuestos.

## P0. Preparar

```bash
node .claude/core/scripts/script_analyst/target-resolver.js --resolve --path <ruta> --output json
node .claude/core/scripts/script_analyst/target-resolver.js --validate --path <target_path> --output json
node .claude/core/scripts/script_analyst/analysis-id-generator.js --generate --project-path <raiz_del_proyecto> --output json
```

- Sin ruta o con `auto`, usa `--detect` en lugar de `--resolve`.
- `validation.exists` false: `ANALYST-INVALID-PATH`. `validation.is_readable` false: `ANALYST-NO-ACCESS`.
- Cuenta con Glob los ficheros analizables del objetivo (`.ts .js .svelte .py .java .go .rs .php .cs` y configuracion). Si no hay ninguno: `ANALYST-EMPTY`.
- `analysis_id` sale del generador. Crea la carpeta de salida con ese nombre.
- Con `--reentry`: en vez de generar un ID, abre el `analysis_report.json` mas reciente de `.claude/Framework/commands/mais_analyst_debug/` cuyo `metadata.project_path` coincida, y sigue desde `reentry_data.last_phase_completed` y `reentry_data.deep_dive_targets`. Si no existe, dilo y haz un analisis normal.

## P1 a P8. Analizar

Cada fase tiene una comprobacion que se ejecuta antes de leer codigo a ojo. Si la herramienta no esta en el proyecto, anota la fase como `skipped` con el motivo en `analysis_phases` y revisa a mano solo los ficheros de mas riesgo.

| Fase | Que buscar | Ejecutar primero |
|---|---|---|
| P1 Estructura y dependencias | Puntos de entrada, dependencias sin usar, desactualizadas o vulnerables | Leer los manifiestos; `pnpm audit --json` o `npm audit --json` si hay lockfile |
| P2 Bugs | Nulos sin comprobar, promesas sin await, catch vacios, recursos sin cerrar, condiciones de carrera | El linter y el comprobador de tipos del proyecto (`eslint`, `tsc --noEmit`, `ruff`, `mypy`) |
| P3 Smells | Complejidad, funciones y modulos largos, anidamiento, duplicacion | Skill `mais-cleancode-enforcement` sobre el objetivo; umbrales en `.claude/rules/develop_basics.md` |
| P4 Seguridad | Secretos en el codigo, inyeccion (SQL, comandos, rutas), XSS, autorizacion ausente | Grep de `eval(`, `innerHTML`, `child_process`, `shell: true`, concatenacion en consultas; reglas en `.claude/rules/security.md` |
| P5 Rendimiento | Bucles anidados en rutas calientes, N+1, E/S sincrona en codigo asincrono, bundles sin dividir | Leer las rutas calientes que hayan salido en P1 y P2 |
| P6 Arquitectura | Dependencias circulares, capas saltadas, modulos que lo saben todo | `npx madge --circular <ruta>` si el proyecto es JS/TS y madge esta instalado |
| P7 Documentacion | APIs publicas sin documentar, README o CHANGELOG que contradicen el codigo | Comparar los comandos del README con los `scripts` del manifiesto |
| P8 Configuracion | Valores de entorno fijos en el codigo, CI sin tests, ficheros sensibles sin ignorar | Leer `.gitignore`, la configuracion de CI y los ficheros de entorno de ejemplo |

Reglas para cada hallazgo:

- Lleva `location.file` y `location.line` reales, comprobados abriendo el fichero. Sin localizacion no es un hallazgo.
- `evidence` cita la linea o la salida de la herramienta. `confidence` de 0 a 1; un hallazgo `critical` con menos de 0.7 se vuelve a comprobar o se baja a `high`.
- `severity`: `critical` (explotable o perdida de datos), `high` (fallo en uso normal), `medium` (deuda con coste claro), `low` (estilo, docs), `info`.
- `id` con el formato `FIND-0001`, correlativo. `category` es el grupo de la fase (`security`, `bug`, `smell`, `performance`, `architecture`, `docs`, `config`, `dependency`).
- Nunca copies el valor de un secreto al informe: escribe `[REDACTED]` y la localizacion.

Sin `--quick`, al terminar P8 da una segunda vuelta solo a los ficheros con mas hallazgos o con hallazgos `critical`, para confirmarlos o descartarlos.

## P9. Sintesis

Escribe `analysis_report.json` con `findings` como una unica lista plana (los scripts agrupan por `severity`) y despues:

```bash
node .claude/core/scripts/script_analyst/findings-aggregator.js --dedupe --path <informe> --output json
node .claude/core/scripts/script_analyst/findings-aggregator.js --aggregate --path <informe> --output json
node .claude/core/scripts/script_analyst/health-scorer.js --calculate --severity-counts '<severity_counts>' --output json
node .claude/core/scripts/script_fixer/analysis-resolver.js --validate --path <informe> --output json
```

- Si `--dedupe` da `duplicates_removed` mayor que 0, sustituye `findings` por su lista y repite `--aggregate`.
- `summary.overall_health` es el campo `health` de `health-scorer`; `summary.total_issues`, el `total` del agregador.
- `recommendations`: una por grupo de hallazgos que se arreglan juntos, con prioridad P0 (critical) a P3 (low).
- `reentry_data`: ultima fase completada y los ficheros que merecen otra pasada.
- El ultimo comando debe devolver `valid: true`. Si no, corrige el informe (`ANALYST-SCHEMA-FAIL` si no lo consigues).

## Cierre

Devuelve: `analysis_id`, objetivo, numero de hallazgos por severidad, salud, fases saltadas con su motivo, ruta del informe y los cinco hallazgos mas graves con `fichero:linea`. Siguiente paso habitual: `/mais_fixer <ruta del informe>`.

## Errores

| Codigo | Cuando |
|---|---|
| ANALYST-INVALID-PATH | La ruta no existe |
| ANALYST-NO-ACCESS | No se puede leer |
| ANALYST-EMPTY | No hay ficheros analizables |
| ANALYST-SCHEMA-FAIL | El informe no pasa `analysis-resolver.js --validate` |
