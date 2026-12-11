---
name: mais-skill-creator
description: "Crea, mejora o audita skills de este repo segun las convenciones MAIS+ (frontmatter valido, descripcion breve, contrato de entradas/salidas, evals de disparo). Usar al crear una skill o cuando una no se dispara bien."
argument-hint: "[create|improve|audit] <nombre-de-skill>"
---

# mais-skill-creator

Convenciones MAIS+ para skills de `.claude/skills/`. Tres modos: `create`, `improve`, `audit`.
`audit` solo informa; no modifica ficheros.

## Contrato

| Aspecto | Valor |
|---------|-------|
| Entradas | modo + nombre en kebab-case (`/^[a-z][a-z0-9-]+$/`); en `create`, ademas que hace la skill y cuando se usa |
| Salidas | `.claude/skills/<nombre>/SKILL.md`, `evals/trigger-eval.json` y `.claude/core/index/skills.json` regenerado |
| OK | `claude plugin validate .claude/skills` pasa, la skill aparece en `skills.json` y el checklist de abajo no tiene fallos |
| FAIL | el directorio ya existe en `create`, el nombre no cumple el patron, o la validacion falla: parar y decir cual |

## Antes de crear

1. Buscar si ya existe algo que lo cubra: `ls .claude/skills/` y `grep -ril "<tema>" .claude/skills/*/SKILL.md`.
   Si existe, mejorar esa skill. No crear variantes (`-v2`, `-new`).
2. Decidir si hace falta una skill. Una regla corta que aplica siempre va en `.claude/rules/`.
   Una skill es para un procedimiento o conocimiento que solo se necesita a veces.

## Frontmatter

Solo estos campos tienen efecto en Claude Code; un campo desconocido se ignora sin avisar.

| Campo | Uso |
|-------|-----|
| `name` | Igual que el directorio. |
| `description` | Que hace y cuando usarla. Es lo unico que el modelo ve para decidir. |
| `when_to_use` | Frases gatillo adicionales. Solo si un eval demuestra que hacen falta. |
| `argument-hint` | Pista de argumentos en el menu `/`. En el cuerpo: `$ARGUMENTS`, `$1`, `$2`. |
| `disable-model-invocation: true` | La skill solo se lanza a mano con `/nombre`. Para skills con efectos externos que nadie debe disparar por inferencia. |
| `user-invocable: false` | Conocimiento de fondo que no tiene sentido como comando. |
| `allowed-tools` | Herramientas preaprobadas mientras la skill esta activa. |
| `context: fork` + `agent` | Ejecuta la skill en un subagente sin el historial de la conversacion. El subagente no puede preguntar al usuario. |
| `model`, `effort`, `paths`, `hooks` | Solo cuando haya un motivo concreto. |

Reglas de la descripcion:

- 300 caracteres como maximo. `description` + `when_to_use` se cortan a 1.536, y todas las
  descripciones comparten un presupuesto del 1 % de la ventana de contexto: una descripcion larga
  expulsa a las demas.
- El caso de uso principal va primero. Decir tambien para que NO sirve si hay una skill vecina.
- Describir lo que la skill hace hoy. Sin "MANDATORY", "ALWAYS", "NEVER skip" ni afirmar que el
  modelo no puede hacer la tarea sin ella.
- Sin listas de palabras clave en dos idiomas. El modelo entiende la peticion en cualquier idioma.
- ASCII 7-bit, en una linea, entre comillas dobles.

## Cuerpo

- Lo importante arriba: tras compactar la conversacion solo se conservan los primeros 5.000 tokens
  de cada skill.
- Contrato: entradas, salidas y criterio OK/FAIL. No inventar codigos de error que ningun script emite.
- Pasos ejecutables: cada comando en un bloque de codigo, con ruta real y comprobado antes de
  escribirlo. Si un paso depende de un script, el script tiene que existir en el repo.
- No repetir lo que ya dicen `.claude/rules/` o un `CLAUDE.md`; enlazarlo.
- No incluir conocimiento generico que el modelo ya tiene (que es un JWT, como funciona flexbox).
  Solo lo propio de este repo: rutas, convenciones, decisiones, trampas.
- Tamano orientativo: 150 lineas. El detalle que solo se usa a veces va a `references/<tema>.md`
  y se enlaza desde el cuerpo; las operaciones deterministas van a `scripts/`.

## Modo create

1. Validar el nombre y que `.claude/skills/<nombre>/` no existe.
2. Escribir `SKILL.md` siguiendo Frontmatter y Cuerpo.
3. Escribir `evals/trigger-eval.json`: al menos 4 peticiones que deben disparar la skill y 4
   parecidas que no (las que corresponden a una skill vecina son las mas utiles).

```json
[
  { "query": "peticion realista de un usuario", "should_trigger": true },
  { "query": "peticion parecida que es de otra skill", "should_trigger": false }
]
```

4. Verificar:

```bash
claude plugin validate .claude/skills
node .claude/core/scripts/build/skills-indexer.js
node .claude/core/test/runner.js --suite=skillsIndexer
```

5. Medir el disparo (lanza `claude -p` por cada peticion: consume cuota y necesita sesion iniciada):

```bash
node .claude/core/scripts/skills/trigger-eval.js --skill <nombre> --eval-file .claude/skills/<nombre>/evals/trigger-eval.json --json
```

Si no se puede ejecutar en el entorno actual, declarar `RUNNABILITY_GAP`; no dar el disparo por bueno.

6. Actualizar el recuento de skills en `.claude/skills/CLAUDE.md` y `.claude/CLAUDE.md`.

El indexador asigna la categoria por palabras clave. Solo si la asigna mal, anadir una linea en
`MANUAL_OVERRIDES` de `.claude/core/scripts/build/skills-indexer.js`.

## Modo improve

1. Leer el `SKILL.md` completo y pasar el checklist.
2. Comprobar cada comando y cada ruta que cita: `ls` de la ruta, `node --check` del script.
   Lo que no exista se corrige o se quita; no se deja como aspiracion.
3. Reescribir en el mismo fichero (una sola linea de evolucion, sin copias).
4. Repetir los pasos 4 y 5 de create. Si cambia la descripcion, comparar el resultado del eval
   de disparo antes y despues.

## Checklist (audit)

Informar OK/FAIL por linea, con `fichero:linea` en cada fallo.

- [ ] `claude plugin validate .claude/skills` pasa; solo campos de la tabla de Frontmatter.
- [ ] Descripcion de 300 caracteres o menos, cierta hoy, sin imperativos en mayusculas.
- [ ] Todos los scripts y rutas citados existen.
- [ ] Ningun paso es pseudocodigo presentado como herramienta.
- [ ] Contrato con entradas, salidas y criterio OK/FAIL.
- [ ] Sin contenido duplicado de `.claude/rules/` ni conocimiento generico.
- [ ] `evals/trigger-eval.json` existe y cubre casos positivos y negativos.
- [ ] Si tiene efectos externos (push, despliegue, mensajes), esta decidido quien puede lanzarla.

Referencia de campos y limites: https://code.claude.com/docs/en/skills
