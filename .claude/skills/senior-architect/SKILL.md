---
name: senior-architect
description: "Revision de arquitectura de un modulo o PR (capas, dependencias circulares, tamano de modulos frente a los limites del repo) y redaccion de ADR en docs/adr. Usar al evaluar una decision de diseno o registrar un ADR."
argument-hint: "review <ruta> | adr <titulo>"
---

# Senior Architect

Dos usos: revisar la arquitectura de un modulo con comprobaciones ejecutables, o escribir un ADR. Se ejecuta en la conversacion principal. No genera diagramas ni estimaciones: lo que no sale de un comando o de leer el codigo no va al informe.

## Contrato

| | |
|---|---|
| Entrada | `review <ruta>` o `adr <titulo>` |
| Salida de `review` | Lista de hallazgos en el chat: `fichero:linea`, regla incumplida, evidencia, prioridad (P0-P3) |
| Salida de `adr` | `docs/adr/ADR-NNN-<slug>.md` (siguiente numero libre) |
| No hace | Cambios en el codigo, horas de refactor estimadas, puntuaciones de deuda |

## review

Los criterios son los de `.claude/rules/develop_basics.md`. Para cada punto, ejecuta o lee, y anota la evidencia.

1. Dependencias circulares:

   ```bash
   pnpm dlx madge --circular --extensions js,ts <ruta>
   ```

   Codigo de salida 0 = sin ciclos; 1 = hay ciclos y los lista. Necesita red la primera vez; si no hay, anota `NOT_RUN`.

2. Tamano y complejidad (modulo <= 650 LOC, funcion <= 125 LOC, CCN <= 15, anidamiento <= 5): `/mais-cleancode-enforcement` sobre la ruta. Da las cifras; no las cuentes a ojo.

3. Direccion de las dependencias (puertos y adaptadores): el dominio no importa infraestructura. Busca los imports que cruzan la frontera en sentido contrario, por ejemplo:

   ```bash
   git grep -nE "from '.*/(infra|adapters|server)/" -- '<ruta>/domain'
   ```

   Ajusta las carpetas a las del modulo; si el modulo no separa dominio e infraestructura, ese es el hallazgo.

4. Estado global mutable y singletons: lee los modulos que exportan instancias (`export const x = new ...`) y comprueba quien las muta.

5. Contratos: toda frontera publica (API, CLI, cola) tiene esquema o tipos explicitos y version. Un cambio que rompe un contrato sin ruta de migracion es P1.

Hexagonal es el punto de partida. Clean Architecture solo si se cumple algun disparador de `develop_basics.md` (5 o mas casos de uso orquestados, capa de adaptadores transversal, 10 o mas entidades con reglas complejas, raiz de composicion).

## adr

Mira los existentes (`ls docs/adr`) para el numero. Sigue su formato, en ingles como ellos:

```markdown
# ADR-NNN - <Title>

## Status

Proposed | Accepted | Superseded by ADR-MMM - YYYY-MM-DD

## Context

The problem and the constraints that shape it. Verifiable facts only.

## Decision

What will be done, in one or two sentences, and which modules it affects.

## Consequences

What improves, what gets worse, what stays open and how to revert.

## Alternatives Considered

Each one with the concrete reason it was rejected.
```

Un ADR recoge una decision ya tomada con quien decide. Si la decision esta abierta, presenta las alternativas y pregunta antes de escribirlo como aceptado.
