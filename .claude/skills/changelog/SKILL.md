---
name: changelog
description: "Anade a mano la entrada de CHANGELOG.md bajo [Unreleased] (Keep a Changelog) y genera el informe de actividad de git, notas de version o valida mensajes de commit con los scripts de .claude/core/scripts/changelog/. Usar al cerrar un cambio visible o preparar una release."
argument-hint: "[entry | report | notes <version> | validate <fichero>]"
---

# changelog

`CHANGELOG.md` (raiz del repo) se escribe a mano y nunca se sobrescribe con salida generada. Los
scripts de `.claude/core/scripts/changelog/` sacan un informe de actividad aparte y validan mensajes
de commit.

## Contrato

| Modo | Que hace | Salida |
|------|----------|--------|
| `entry` (por defecto) | Escribe la entrada del cambio en curso bajo `## [Unreleased]` | `CHANGELOG.md` modificado |
| `report` | Informe de actividad desde `git log` | `.claude/Framework/reports/changelog/activity-report.md` (no versionado) |
| `notes <version>` | Notas de una version: su seccion de `CHANGELOG.md` | texto en stdout |
| `validate <fichero>` | Valida un mensaje de commit (Conventional Commits) | exit 0 valido, distinto de 0 invalido |

Resultado: `OK`, `FAIL` (con el motivo) o `NOT_RUN` (cambio interno que no necesita entrada).

## entry

1. Mira que cambia: `git diff --stat` y, si ya hay commits en la rama, `git log --oneline master..HEAD`.
2. Decide si necesita entrada. Si: lo nota quien usa el framework (funcion nueva, cambio de
   comportamiento, arreglo, algo retirado, seguridad). No: tests, CI, refactor sin efecto visible.
3. Escribe bajo `## [Unreleased]`, en la seccion que toque (`Added`, `Changed`, `Fixed`, `Removed`,
   `Security`), en ingles como el resto del fichero. Cada entrada dice que cambia y por que le
   importa a quien lo usa; si retira o rompe algo, como migrar.
4. No toques las secciones de versiones ya publicadas ni reordenes entradas ajenas.

Hecho cuando `git diff -- CHANGELOG.md` muestra solo lineas anadidas bajo `[Unreleased]`.

## report

```bash
node .claude/core/scripts/changelog/generate.js
node .claude/core/scripts/changelog/generate.js --compact --since=<AAAA-MM-DD> --limit=<n>
```

Filtros: `--scope=<tipo>`, `--author=<nombre>`, `--component=<nombre>`, `--since`, `--until`,
`--limit`. `--output=<fichero>` cambia el destino: nunca `CHANGELOG.md`.

## notes

```bash
awk -v v="<version>" '$0 ~ "^## \\[" v "\\]" {f=1; print; next} /^## \[/ {f=0} f' CHANGELOG.md
```

Con `Unreleased` como version saca lo pendiente de publicar. Salida vacia: esa version no tiene
seccion; dilo, no la inventes a partir de los commits.

## validate

```bash
node .claude/core/scripts/changelog/commit-quality-gate.js <fichero-con-el-mensaje>
```

Acepta `type(scope): subject` o `type: subject` con los tipos feat, fix, refactor, docs, style, test,
chore, perf, build, ci, revert. El hacer el commit en si es de `/mais-git-sync`.
