---
name: mais_token_audit
description: "Mide cuanto contexto consume el framework (descripciones siempre listadas, tamano de skills, comandos y agentes, CLAUDE.md, memoria, sesiones acumuladas) y propone recortes con cifras. Solo a peticion: /mais_token_audit [--report-only]."
argument-hint: "[--report-only]"
disable-model-invocation: true
allowed-tools: Bash(node .claude/skills/mais_token_audit/scripts/context-weight.js *), Bash(node .claude/core/scripts/hardening/token-audit.js *), Edit(/.claude/Framework/reports/**)
---

# Token audit

Mide el coste en contexto de este repo y dice donde recortar. No modifica nada sin que el usuario lo elija.

## Contrato

| | |
|---|---|
| Entrada | `--report-only` (opcional): mide, escribe el informe y termina sin preguntar |
| Salida | Tabla en la conversacion + `.claude/Framework/reports/token-audit-<YYYYMMDD-HHMM>.json` |
| No hace | Editar skills, comandos, agentes, CLAUDE.md ni memoria. Solo mueve sesiones antiguas si el usuario lo pide |

Las cifras de tokens son una estimacion (caracteres / 4). Presentalas como estimacion. La cifra real,
con las herramientas del sistema y los MCP incluidos, la da `/context` en una sesion interactiva.

## 1. Medir

Desde la raiz del proyecto, cada orden en su propia llamada (encadenadas con otras piden permiso):

```bash
node .claude/skills/mais_token_audit/scripts/context-weight.js
node .claude/core/scripts/hardening/token-audit.js full
```

- `context-weight.js`: CLAUDE.md y reglas que se cargan enteros al arrancar (`always_in_context.memory_files`), descripciones de skills y comandos que estan siempre en contexto (`always_in_context`), tamano de cada skill, comando y agente si se carga, los mas pesados y los agentes que precargan skills (`preloading_skills`).
- `token-audit.js full`: CLAUDE.md por carpeta (los de subcarpetas solo se cargan al trabajar en ellas), ficheros de memoria y sesiones acumuladas por antiguedad. Ignora sus campos `claudeignore`, `score` y `grade`: Claude Code no lee `.claudeignore`, y la nota no tiene en cuenta el coste de skills, comandos y agentes.

Si un script falla, muestra el error tal cual y para. No rellenes la tabla con cifras que no hayas leido de la salida.

## 2. Presentar

Una tabla, ordenada de mayor a menor coste, con estas filas y la cifra leida:

| Concepto | Campo |
|---|---|
| Descripciones siempre en contexto | `always_in_context.listed_description_tokens` |
| CLAUDE.md y reglas al arrancar | `always_in_context.memory_files.tokens` |
| CLAUDE.md por carpeta (bajo demanda) | `cascade.total_tokens` |
| Memoria | `memory.total_tokens` |
| Skill mas pesada al cargarse | `skills.heaviest[0]` |
| Comando mas pesado al cargarse | `commands.heaviest[0]` |
| Agente mas pesado | `agents.heaviest[0]` |
| Sesiones acumuladas | `sessions.total_count`, y cuantas tienen mas de 30 dias |

Debajo, hasta cinco recortes concretos, cada uno con su cifra y el fichero afectado. Criterios:

- Descripcion de mas de 300 caracteres: proponer acortarla (`skills.longest_descriptions`).
- Skill o comando que escribe codigo, arranca servicios o dura mucho y sigue listado: proponer `disable-model-invocation: true`, que saca su descripcion del contexto.
- Skill o comando de mas de 3.000 tokens: proponer mover el detalle a ficheros de apoyo dentro de su carpeta.
- Regla que solo sirve para unos ficheros: proponer `paths` en su cabecera, para que se cargue solo con ellos (`memory_files.heaviest`).
- Agente en `preloading_skills`: cada skill precargada se suma entera al arranque del agente.
- `issues` de memoria que devuelva `token-audit.js`.

## 3. Informe

Escribe en `.claude/Framework/reports/token-audit-<YYYYMMDD-HHMM>.json` un objeto con las dos salidas completas (`context_weight`, `token_audit`) y la lista de recortes propuestos. Con `--report-only`, da la ruta y termina aqui.

## 4. Preguntar y aplicar

Solo si hay sesiones de mas de 30 dias, pregunta con AskUserQuestion:

- Archivar las sesiones de mas de 30 dias (mover, no borrar)
- No tocar nada

Si elige archivar: crea `.claude/Framework/archive/sessions-<YYYY-MM-DD>/` y mueve alli, con `mv`, cada entrada de `sessions.files` cuyo `age_days` pase de 30 (su `path` es relativo a `.claude/Framework/`). Lista lo movido.

Los demas recortes no se aplican desde aqui: son cambios de contenido que el usuario decide uno a uno. Ofrece hacer el primero de la lista.

## 5. Cierre

Di que se midio, la ruta del informe y que se movio (o que no se toco nada). No des una cifra de "tokens ahorrados" salvo que vuelvas a ejecutar el paso 1 y restes.
