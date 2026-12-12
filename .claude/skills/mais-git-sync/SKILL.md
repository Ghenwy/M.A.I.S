---
name: mais-git-sync
description: "Commit y push seguros en este repo: revisa lo que se va a incluir, bloquea secretos, escribe el mensaje en el formato del proyecto y solo hace push si se pide, con fetch y rebase previos. Usar cuando pidan commit, push o subir cambios. No para consultar log o diff ni para crear PR."
argument-hint: "[push] [files <ruta>...] [message \"<texto>\"] [issue <n>]"
---

# mais-git-sync

Commit local de un conjunto de cambios ya verificado y, solo si se pide, push. Siete pasos en orden;
si uno falla, para ahi y di cual.

## Contrato

| | |
|---|---|
| Entradas | `files` (rutas a incluir; por defecto, las del cambio en curso), `message` (asunto; por defecto se redacta a partir del diff), `push` (solo si el usuario pidio push, publicar o subir), `issue <n>` (comentar el avance en esa issue) |
| Salida | hash del commit, rama, ficheros incluidos, estado del push (`not-requested`, `pushed`, `blocked`) y, si se pidio, URL del comentario |
| Resultado | `OK` (commit hecho y, si se pidio, push hecho), `PARTIAL` (commit hecho, push bloqueado), `FAIL` (sin commit), `NOT_RUN` (nada que incluir) |
| No hace | PR, issues y CI (eso es `/mais-github-actions`), tags, releases, ni `git add -A` |

Limites que no se negocian:
- Sin push si no se ha pedido. "He terminado" no es pedir un push.
- Sin `--no-verify`. Si un hook falla, se arregla la causa.
- Sin `git push --force`. Solo `--force-with-lease`, nunca sobre `master`, y solo si el usuario lo pide.
- Nunca se imprime el valor de un secreto: solo el nombre del fichero (SEC-TOKEN-001).

## Paso 1. Estado y rama

```bash
git status --short
git branch --show-current
```

- Sin cambios: termina con `NOT_RUN`.
- Rama vacia (HEAD suelto): para y pregunta en que rama va el trabajo.
- Rama `master`: este repo entra por PR con squash. Crea una rama antes de seguir:
  `git switch -c <tipo>/<tema-corto>`.

## Paso 2. Incluir solo lo que toca

```bash
git add -- <ruta> <ruta>
git diff --cached --stat
```

Rutas con nombre, siempre. Lo que este sin seguimiento y no sea del cambio se queda fuera; si hay
dudas sobre un fichero, pregunta antes de incluirlo.

## Paso 3. Bloqueos antes del commit

Los tres comandos deben salir vacios. Si alguno lista algo: `git restore --staged -- <fichero>`,
corrige y vuelve al paso 2.

```bash
# Ficheros que nunca se versionan
git diff --cached --name-only | grep -E '(^|/)(\.env[^/]*|settings\.local\.json|[^/]*\.pem|[^/]*\.key|id_rsa[^/]*)$'

# Patrones de credencial en lo que se va a incluir (lista ficheros, no valores)
SECRET_PATTERN='AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{22,}|sk-[A-Za-z0-9_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----'
git diff --cached -G "$SECRET_PATTERN" --name-only

# Ficheros de mas de 1 MB (tamano de lo que esta en el indice, no de la copia de trabajo)
git diff --cached --name-only --diff-filter=AM | while IFS= read -r f; do
  size=$(git cat-file -s ":$f")
  if [ "$size" -gt 1048576 ]; then echo "$size $f"; fi
done
```

Un fichero de test que contiene un patron a proposito no se desbloquea solo: ensenale al usuario el
nombre del fichero y que decida. Si `gitleaks` esta instalado, pasa ademas `gitleaks protect --staged`.

## Paso 4. CHANGELOG

`CHANGELOG.md` se escribe a mano. Si el cambio lo nota quien usa el framework (funcion nueva, cambio
de comportamiento, arreglo, retirada, seguridad) y no trae entrada, anadela bajo `## [Unreleased]`
(Added, Changed, Fixed, Removed o Security) y `git add -- CHANGELOG.md`. Cambios internos (tests, CI,
refactor sin efecto visible): sin entrada. Nunca lo generes con `changelog/generate.js`.

## Paso 5. Mensaje

Conventional Commits, como pide `CLAUDE.md`: `type(scope): description`, en ingles, en imperativo.
Tipos: feat, fix, refactor, docs, test, chore, perf, build, ci, style, revert. El asunto dice que
cambia para quien lo lee en el historial, no que ficheros se tocaron. Cuerpo solo si hace falta
explicar el porque; un cambio incompatible lleva `BREAKING CHANGE:` en el pie.

Si el commit lo escribe una IA, el pie lleva `Co-Authored-By:` con el modelo que actua de verdad en
esa sesion, no una cadena fija.

Valida antes de hacer el commit (exit 0 = valido):

```bash
node .claude/core/scripts/changelog/commit-quality-gate.js <fichero-con-el-mensaje>
```

## Paso 6. Commit

```bash
git commit -F <fichero-con-el-mensaje>
git log -1 --format='%h %s'
```

Si un hook rechaza el commit, corrige lo que senala y repite. Sin `push`, termina aqui: informa del
hash y de `push: not-requested`.

## Paso 7. Push (solo si se pidio)

```bash
BRANCH=$(git branch --show-current)
git fetch origin
git rev-list --count "HEAD..origin/$BRANCH"
```

- El `rev-list` falla porque la rama no existe en el remoto: `git push -u origin "$BRANCH"`.
- Devuelve `0`: `git push -u origin "$BRANCH"`.
- Devuelve mas de `0` (alguien empujo antes): `git pull --rebase --autostash origin "$BRANCH"` y despues
  el push. Si el rebase da conflictos, para: `push: blocked`, lista los ficheros en conflicto y no
  los resuelvas a ciegas ni fuerces.
- Un push rechazado nunca se arregla con `--force`.

## Comentario en una issue (solo con `issue <n>`)

```bash
node .claude/core/scripts/github/github-actions.js issue comment <n> "<texto>"
```

Necesita las dependencias instaladas y un token en `settings.local.json` o en `GITHUB_TOKEN`. El texto:
hash, asunto del commit y dos o tres lineas de que cambia. Es un mensaje publico: no se publica por
detectar un numero en el nombre de la rama, solo cuando se pide.

## Informe

```
Resultado: OK | PARTIAL | FAIL | NOT_RUN
Rama: <rama>
Commit: <hash> <asunto>
Ficheros: <n> (<lista corta>)
Push: not-requested | pushed | blocked (<motivo>)
```
