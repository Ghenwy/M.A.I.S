---
name: mais-prod-ready
description: "Comprobacion previa a publicar: ejecuta en orden las puertas que el proyecto tiene de verdad (lint, tipos, build, clean code, secretos, dependencias, tests, e2e, release gate) y emite un informe con evidencia y veredicto. Usar antes de una release o para un go/no-go."
argument-hint: "[ruta del proyecto o modulo] [--scope=PoC|MVP|MVP+|Production|Enterprise]"
---

# Prod Ready

Ejecuta las puertas de calidad que existen en el proyecto, en orden, y deja un informe con la salida real de cada una. Se ejecuta en la conversacion principal. No arregla nada: si algo falla, lo dice y ofrece `/mais_analyst_debug` y `/mais_fixer`.

## Contrato

| | |
|---|---|
| Entrada | Ruta del proyecto o modulo (por defecto, la raiz) y `--scope` (por defecto `Production`) |
| Salida | `.claude/Framework/reports/quality-pipeline/<YYYYMMDD-HHmm>-PROD-READY-REPORT.md`, con la plantilla de `references/report-template.md` |
| Veredicto | `PROD_READY`, `NOT_READY` o `INCOMPLETE` (ver abajo) |
| No hace | Cambios en el codigo, commits, despliegues |

Reglas:
- Cada fase se ejecuta con un comando y se anota: comando, directorio, codigo de salida y las lineas utiles de la salida. Sin comando ejecutado no hay `PASS`.
- Una fase sin herramienta en el proyecto se anota `NOT_RUN` con el motivo. Nunca se da por buena.
- No inventes cifras (cobertura, tiempos, puntuaciones): solo las que imprima un comando.

## F0. Que puertas tocan

```bash
node .claude/core/scripts/hardening/gate-runner.js --scope <scope> --output json
```

Lista las puertas exigidas para ese alcance (LINT, BUILD, SMOKE, UNIT, E2E, A11Y...). No ejecuta nada. Despues lee el `package.json` del proyecto (y los de sus paquetes si es un monorepo) para saber que scripts existen: `lint`, `check` o `typecheck`, `build`, `test`, `test:coverage`, `e2e`. Usa el gestor de paquetes del proyecto (`pnpm` si hay `pnpm-lock.yaml`).

## Fases

Ejecutalas en este orden. Si una falla, sigue con las demas salvo que el fallo las impida (sin build no hay e2e): el informe debe mostrar todo lo que falla, no solo lo primero.

| Fase | Comando | Pasa si |
|------|---------|---------|
| F1 Lint | El script `lint` del proyecto | Sale con 0 |
| F2 Tipos | El script `check` o `typecheck` (por ejemplo `tsc --noEmit`, `svelte-check`) | Sale con 0 |
| F3 Build | El script `build` | Sale con 0 |
| F4 Clean code | `node .claude/skills/mais-cleancode-enforcement/scripts/invoke-cleancode-runtime.js --mode full --target <carpeta de codigo> --output json`, una vez por carpeta de codigo fuente (`src/`, o la de cada paquete). Nunca sobre la raiz: mete tests, fixtures y carpetas generadas, y el veredicto sale `BLOCK` aunque el codigo este bien | `verdict` es `PASS` o `WARN` en todas |
| F5 Secretos | Ver "Secretos" | 0 hallazgos |
| F6 Dependencias | `pnpm audit --audit-level high` (o `npm audit --audit-level=high`) | Sale con 0 |
| F7 Tests | El script `test` en modo no interactivo (por ejemplo `vitest run`) | Sale con 0 |
| F8 E2E | Si hay `playwright.config.*`: `pnpm exec playwright test` | Sale con 0 |
| F9 Accesibilidad | Solo si el proyecto trae su propia comprobacion (tests con axe, script `a11y`) | Sale con 0 |

Fases marcadas como exigidas por F0 que el proyecto no puede ejecutar (por ejemplo `A11Y` sin ninguna comprobacion, o `E2E` sin Playwright) se anotan `NOT_RUN`.

### Secretos

Si `gitleaks` esta instalado, dos pasadas (`detect` solo mira commits; `--no-git` mira los ficheros del directorio, incluidos los no commiteados). `PASS` solo si las dos salen con codigo 0:

```bash
gitleaks detect --source . --no-banner --redact
gitleaks detect --source . --no-git --no-banner --redact
```

Si no lo esta, busca en todo el historial tres formatos comunes. Es una comprobacion parcial: anotala como `PARTIAL`, no como `PASS`, y di que falta gitleaks.

```bash
git log --all -p -G 'AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|-----BEGIN [A-Z ]*PRIVATE KEY' --format='commit %h %ad' --date=short | grep -cE '^\+.*(AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|-----BEGIN [A-Z ]*PRIVATE KEY)'
```

Imprime el numero de lineas anadidas que casan (0 = sin hallazgos). Si no es 0, localiza fichero y commit sin imprimir el valor: en el informe y en el chat el secreto va siempre como `[REDACTED]`.

## Solo en el repo del framework

Cuando el objetivo es este repositorio (existe `.claude/core/scripts/hardening/`), F4 es la comprobacion `cleancode` de `framework-health` (`cleancode-gate.js` sobre `.claude/core/scripts`, la que corre el workflow `health.yml`) y se anade:

```bash
node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict
node .claude/core/test/runner.js --all
node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict --no-write
```

`framework-health` pasa si sale con 0. El runner pasa si sale con 0 y no imprime ningun `[FAIL]`. `release-gate` pasa si `gate.status` es `PASS`.

## Veredicto

| Veredicto | Cuando |
|-----------|--------|
| `PROD_READY` | Todas las fases exigidas por el alcance se ejecutaron y pasaron |
| `NOT_READY` | Alguna fase ejecutada fallo |
| `INCOMPLETE` | Nada fallo, pero alguna fase exigida quedo `NOT_RUN` o `PARTIAL` |

El informe lista siempre las fases `NOT_RUN` y `PARTIAL` con su motivo. Aceptar ese riesgo es decision de la persona, no de la skill: no conviertas un `INCOMPLETE` en `PROD_READY`.

## Fuera de alcance

No hay herramienta en el repo para: modelo de amenazas, analisis dinamico de seguridad (DAST), escaneo de imagenes de contenedor, SBOM, pruebas de carga, despliegue canario ni metricas DORA. Si el alcance las pide, van al informe como `NOT_RUN`.

## Devuelve

Ruta del informe, veredicto, tabla de fases (comando, salida, resultado) y la lista de lo que falla o no se ejecuto. Para arreglar: `/mais_analyst_debug <ruta>` y `/mais_fixer`.
