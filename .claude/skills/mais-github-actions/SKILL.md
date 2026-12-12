---
name: mais-github-actions
description: "Operaciones de la API de GitHub con el CLI del repo (github-actions.js): ver ejecuciones y logs de CI, relanzar workflows, listar, crear y comentar issues, crear y fusionar PR, salud del repo. No hace commit ni push (eso es mais-git-sync)."
argument-hint: "<comando> [argumentos]"
---

# mais-github-actions

CLI del repo para la API de GitHub. Un comando por operacion; el repositorio se deduce del remoto
`origin`.

```bash
node .claude/core/scripts/github/github-actions.js <comando> [argumentos]
node .claude/core/scripts/github/github-actions.js --help
```

## Antes de empezar

- Dependencias instaladas (`pnpm install --frozen-lockfile` en la raiz); sin ellas el CLI no arranca.
- Token: variable `GITHUB_TOKEN`, o `secrets.github_token.value` en `.claude/settings.local.json`
  (ignorado por git; nunca se versiona). Mejor un token fine-grained limitado a este repositorio
  (Issues, Pull requests, Actions) que uno clasico con `repo` completo.
- Comprobar: `... github-actions.js token` responde `[OK]` o `[FAIL]` y `... health` anade limite de
  peticiones y acceso al repo. El valor del token no se imprime nunca (SEC-TOKEN-001).

## Comandos

| Comando | Argumentos | Efecto |
|---------|------------|--------|
| `runs` | `[n]` | Lee: ultimas ejecuciones de CI |
| `view` | `<run-id>` | Lee: detalle de una ejecucion |
| `logs` | `<run-id> [--full]` | Lee: log del primer job (recortado sin `--full`) |
| `issues` | `[n] [state]` | Lee: issues (20 abiertas por defecto) |
| `prs` | `[n] [state]` | Lee: PR (20 abiertos por defecto) |
| `rerun` | `<run-id>` | Escribe: relanza la ejecucion |
| `cancel` | `<run-id>` | Escribe: cancela una ejecucion en curso |
| `issue create` | `"Titulo" "Cuerpo" [etiquetas]` | Escribe: crea una issue |
| `issue comment` | `<n> "Texto"` | Escribe: comenta en una issue |
| `issue close` | `<n>` | Escribe: cierra una issue |
| `pr create` | `"Titulo" <rama> [base] ["Cuerpo"]` | Escribe: abre un PR (base por defecto: la rama por defecto del repo, `master`) |
| `pr merge` | `<n>` | Escribe: fusiona con squash |

## Reglas para lo que escribe

- Todo lo de "Escribe" es publico y lo ve quien siga el repo. Hazlo cuando el usuario lo haya pedido;
  si no lo ha pedido, propon el texto y espera.
- `pr merge` no pregunta ni mira los checks. Antes de fusionar: `prs` para confirmar el numero y
  `runs` para ver que la ultima ejecucion de esa rama esta en verde. Fusionar no se deshace.
- `issue close` solo con el motivo comentado antes en la propia issue.
- Titulo de PR en Conventional Commits (`type(scope): description`): es el asunto del squash.
- Un 401, 403 o 404 casi siempre es el token (caducado, o sin permiso para esa operacion): comprueba
  con `token` y `health` antes de reintentar.

## Informe

Di que comando se ejecuto, su resultado (`[OK]` o `[FAIL]` con el mensaje) y, en lo que escribe, la
URL o el numero creado. Si el CLI no arranca o no hay token: `NOT_RUN` con el motivo.

## Mas

- `references/advanced-commands.md`: salud del repo, comparar ramas, triage de issues, etiquetas.
- `references/api-reference.md`: uso de los modulos desde otros scripts.
- `references/operational-guide.md`: depurar un fallo de CI paso a paso.
- `.claude/core/playBooks/github.md`: guia completa de operaciones.
