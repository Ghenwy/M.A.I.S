---
name: mais_fixer
description: "Corrige los hallazgos de un informe de /mais_analyst_debug, de mas a menos grave, verificando cada arreglo con lint, tipos y tests, y deja fix_report.json con lo arreglado y lo pendiente. Modifica codigo: exige arbol git limpio. Usar tras un analisis o cuando pidan arreglar sus hallazgos."
argument-hint: "[ruta analysis_report.json] [--priority=P0..P3] [--target=FIND-NNNN] [--dry-run] [--reentry]"
---

# Fixer

Aplica arreglos a los hallazgos de un `analysis_report.json` y deja constancia de cada uno. Se ejecuta en la conversacion principal, asi que los cambios quedan dentro de los checkpoints de la sesion y puedes delegar con la herramienta Agent.

## Contrato

| | |
|---|---|
| Entrada | Ruta a un `analysis_report.json`; sin ruta, el mas reciente de `.claude/Framework/commands/mais_analyst_debug/` |
| `--priority=Pn` | Prioridad minima a arreglar. P0 solo critical, P1 anade high (por defecto), P2 anade medium, P3 anade low |
| `--target=FIND-NNNN` | Solo ese hallazgo |
| `--dry-run` | No toca codigo: escribe el informe con los cambios previstos |
| `--reentry` | Retoma el ultimo `fix_report.json` del mismo analisis: reintenta `reentry_data.failed_fixes` y sigue con `pending_fixes` |
| Salida | `.claude/Framework/commands/mais_fixer/<FIX_ID>/fix_report.json`, con el formato de `fix_report.schema.json` (en esta carpeta) |
| No toca | `node_modules/`, `vendor/`, `.git/`, `dist/`, ficheros generados |

Los scripts se lanzan desde la raiz del proyecto e imprimen JSON. Si uno falla, muestra su error y para.

## F0. Cargar y proteger

```bash
node .claude/core/scripts/script_fixer/analysis-resolver.js --detect --output json
node .claude/core/scripts/script_fixer/analysis-resolver.js --validate --path <informe> --output json
node .claude/core/scripts/script_fixer/findings-filter.js --process --path <informe> --priority <P1> --output json
node .claude/core/scripts/script_fixer/fix-id-generator.js --generate --project-path <raiz> --analysis-id <analysis_id> --output json
git status --porcelain
```

- `--detect` solo si no te dieron ruta. Sin informe: `FIXER-NO-ANALYSIS` (ejecutar antes `/mais_analyst_debug`).
- `valid` false en `--validate`: `FIXER-INVALID-INPUT`, con la lista `errors` del script.
- `findings-filter` devuelve los hallazgos de esa prioridad o mas graves, ya ordenados. Esa es la cola de trabajo. Vacia: dilo y termina.
- El arbol git debe estar limpio (`git status --porcelain` sin salida) salvo con `--dry-run`. Si no lo esta, para con `FIXER-DIRTY-TREE` y pide al usuario que haga commit o stash: git es la copia de seguridad, no hay carpeta `backup/`.

## F1. Arreglar, de uno en uno

Para cada hallazgo de la cola:

1. Abre `location.file` en `location.line` y comprueba que el problema sigue ahi. Si el codigo ya no coincide con `evidence`, anotalo en `fixes_remaining` con `reason: "blocked"` y sigue.
2. Aplica el cambio mas pequeno que lo resuelve, siguiendo `.claude/rules/develop_basics.md` y, segun el caso, `security.md`, `frontend.md` o `backend.md`. No refactorices alrededor.
3. Verifica (F2) antes de pasar al siguiente.
4. Si el arreglo exige una decision de diseno, cambia un contrato publico o no lo ves claro, no lo fuerces: `fixes_remaining` con `reason: "requires_human"` o `"risky"` y una `suggestion` concreta. Para un hallazgo de seguridad, frontend o backend que supere el arreglo puntual puedes delegarlo con la herramienta Agent en `mais_sec_one`, `mais_front_one` o `mais_back_one`, pasandole el hallazgo completo y el fichero.

Diez fallos seguidos: para y pasa a F3 con lo que haya.

## F2. Verificar cada arreglo

Ejecuta lo que el proyecto tenga, en este orden, y limita el alcance al fichero o paquete tocado cuando la herramienta lo permita: linter, comprobador de tipos, tests del modulo.

- Todo pasa: `status: "verified"`, con el comando y su resultado en `verification`, y `git add <ficheros tocados>`. Ese stage es el punto de retorno del siguiente arreglo; no es un commit.
- Falla por tu cambio: `git checkout -- <fichero>` devuelve el fichero a lo ultimo que esta en stage, es decir, deshace solo este arreglo y conserva los anteriores ya verificados del mismo fichero (por eso cada arreglo verificado se anade al stage antes de empezar el siguiente). Intenta una alternativa una vez y, si vuelve a fallar, `fixes_remaining` con `reason: "failed"`.
- No hay forma de verificar (sin tests ni linter): `status: "applied"` y dilo en el cierre. No lo llames verificado. Anadelo tambien al stage.

## F3. Medir y escribir el informe

```bash
node .claude/core/scripts/script_fixer/fix-metrics.js --calculate --severity-counts '{"critical":N,"high":N,"medium":N,"low":N}' --fixes-applied '{"critical":N,"high":N,"medium":N,"low":N}'
node .claude/core/scripts/script_fixer/fix-metrics.js --check-gates --rates '<rates del comando anterior>'
```

- `severity-counts` son los del informe de entrada; `fixes-applied`, los que quedaron `verified` o `applied`.
- Puertas que comprueba el script: critical 100 %, high 90 %, global 60 %. Si `passed` es false, dilo en el cierre con las puertas que fallan; no repitas el ciclo por tu cuenta mas de una vez.
- Escribe `fix_report.json`: `metadata` (`fix_id`, `timestamp`, `fixer_version`, `target_analysis_id`), `input_analysis`, `fixes_applied`, `fixes_remaining`, `metrics.fix_rate` con los `rates`, `summary` y `reentry_data` (`pending_fixes`, `failed_fixes`).
- No hagas commit: lo decide el usuario (`/mais-git-sync`). Los arreglos quedan en stage.

## Cierre

Devuelve: `fix_id`, informe de origen, arreglados/total por severidad, puertas que pasan o fallan, ficheros modificados, lo que queda pendiente con su motivo y la ruta de `fix_report.json`. Si quedan `critical` o `high` sin arreglar, dilo en la primera linea.

## Errores

| Codigo | Cuando |
|---|---|
| FIXER-NO-ANALYSIS | No hay informe de analisis |
| FIXER-INVALID-INPUT | El informe no pasa `analysis-resolver.js --validate` |
| FIXER-DIRTY-TREE | Hay cambios sin confirmar en git |
| FIXER-VERIFICATION-FAIL | Un arreglo no pasa la verificacion y se revierte |
