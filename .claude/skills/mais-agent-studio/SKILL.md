---
name: mais-agent-studio
description: "Crea, corrige y evalua agentes de .claude/agents/: frontmatter valido, prompt corto, evaluador estatico y, si hay escenarios, medicion de comportamiento con Agent Lab. Usar al crear un agente, reescribir su prompt o medir su calidad. No sirve para skills."
argument-hint: "create <nombre> | fix <agente> | measure <agente>"
---

# Agent Studio

Tres modos sobre los agentes de `.claude/agents/`. Se ejecuta en la conversacion principal. La nota la ponen comandos: el evaluador estatico y los checks de los escenarios de Agent Lab. No hay notas de opinion.

## Contrato

| | |
|---|---|
| Entrada | `create <nombre>`, `fix <agente>` o `measure <agente>` |
| Salida | El fichero `.claude/agents/<agente>.md` (create, fix), el indice regenerado y la salida del evaluador |
| Hecho cuando | El evaluador sale con codigo 0 en `--strict` para ese agente y el indice esta al dia |
| No hace | Crear skills (`/mais-skill-creator`), tocar `agent-lab/`, medir con modelo real sin permiso |

## Como es un agente aqui

Mira dos de los existentes antes de escribir (`mais_backend.md`, `mais_reviewer.md`): ese es el formato.

- Frontmatter: `name` y `description` obligatorios. Admitidos: los de la referencia de subagentes de Claude Code (`tools`, `disallowedTools`, `model`, `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `effort`, `isolation`, `color`, entre otros; lista completa en `SUPPORTED_FM_FIELDS` de `.claude/core/scripts/hardening/agent-eval-lib-config.js`). Un campo desconocido es un defecto.
- `description`: entre 50 y 400 caracteres. Dice que hace el agente y cuando usarlo, en prosa. Sin "MUST BE USED", "NEVER USE FOR" ni listas de disparadores: esta en el contexto de todas las conversaciones.
- Cuerpo: como maximo unos 1500 tokens (`longitud / 4`); por encima de 2500 el evaluador bloquea. No hay minimo: un prompt corto que dice lo necesario es correcto.
- Herramientas: las minimas. Un agente que dice que no modifica nada no lleva `Edit`, `Write` ni `NotebookEdit` (usa `disallowedTools`).
- Solo se citan rutas, agentes, skills y herramientas MCP que existen. Nada de mecanismos que ningun script implementa.
- Los agentes no despachan a otros agentes. No hay niveles ni jerarquia: un especialista por dominio.

## create

1. Comprueba que hace falta: `ls .claude/agents/` y la tabla de `.claude/agents/CLAUDE.md`. Si un agente existente cubre el dominio, se amplia ese; no se crea otro.
2. Pregunta lo que falte: dominio, si modifica ficheros o solo lee, herramientas, modelo.
3. Escribe `.claude/agents/<nombre>.md` con las reglas de arriba.
4. Evalua y registra (seccion siguiente).
5. Anade el agente a la tabla de `.claude/agents/CLAUDE.md` y a `.claude/agents/README.md`, y una entrada en `CHANGELOG.md`.

## fix

1. Evalua el agente y lee sus hallazgos (`issues`).
2. Corrige cada uno en el fichero. Conserva lo que el agente hace: se arregla el defecto, no se reescribe el encargo. Si un cambio altera para que sirve el agente, preguntalo antes.
3. Vuelve a evaluar hasta que no queden hallazgos criticos.

## Evaluar y registrar

```bash
node .claude/core/scripts/hardening/agent-eval-autopilot.js --agent <agente> --output json --strict
node .claude/core/scripts/build/agent-indexer.js
```

El primero puntua frontmatter, descripcion, tamano del prompt, coherencia de solo lectura y referencias; con `--strict` sale con 1 si hay algun hallazgo critico. El segundo regenera `.claude/core/index/agents.json`. Detalle de las reglas: `.claude/core/playBooks/agent-eval.md`.

## measure

El evaluador estatico mira el fichero, no lo que el agente hace. El comportamiento se mide con los escenarios de Agent Lab: el agente trabaja en una copia desechable y unos checks ejecutables puntuan lo que deja.

```bash
cd agent-lab
node benchmark-runner.js --agent <agente> --samples 3 --output json
```

- Necesita la CLI `claude` con sesion iniciada y consume cuota del usuario: avisa y pide permiso antes de lanzarlo.
- Solo hay escenarios para algunos agentes (`ls agent-lab/scenarios/`). Sin escenario para el agente, el resultado es `NOT MEASURED`; no lo sustituyas por una nota estimada.
- Para comparar una version nueva del prompt sin instalarla: `--agent <agente> --agent-file <ruta al .md candidato>`.
- Da la media y la dispersion de las muestras tal como las imprime el comando.

### Le aporta algo la definicion?

Para saber si el prompt del agente mejora el resultado (y si el banco lo detecta), mide tambien una definicion base con el mismo frontmatter y el cuerpo "Do the task you are given.", y compara las dos ejecuciones:

```bash
cd agent-lab
node baseline-agent.js <agente> /tmp/base-<agente>.md
node benchmark-runner.js --agent <agente> --samples 3 --output json > /tmp/instalado.json
node benchmark-runner.js --agent <agente> --samples 3 --agent-file /tmp/base-<agente>.md --output json > /tmp/base.json
node compare-runs.js --agent-run /tmp/instalado.json --baseline-run /tmp/base.json
```

- Son dos tandas de modelo real: el doble de cuota. Avisa del numero de ejecuciones antes.
- `compare-runs.js` da por escenario las dos notas, la diferencia y la tasa de paso de cada check, y un veredicto (`acceptance`). Los umbrales estan en `agent-lab/benchmark-compare.js`; detalle en `agent-lab/README.md`.
- Si el veredicto no pasa, el banco no distingue esa definicion de una vacia: no saques conclusiones de su nota.
- El sandbox copia las `.claude/rules/*.md` que cite el agente; si cita una que no existe, el runner falla al prepararlo.
