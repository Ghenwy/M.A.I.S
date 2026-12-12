---
name: mais-docs
description: "Genera documentacion de un proyecto o modulo a partir de un unico analisis: contexto base, docs tecnicas (ADR, API, diagramas), docs publicas de usuario y guia de onboarding. Usar cuando pidan documentar el codigo. --docs all|technical|public|onboarding|bootstrap. Salida: docs/mais-docs/."
argument-hint: "[--docs all|technical|public|onboarding|bootstrap] [ruta] [--focus <modulos>] [--exclude <rutas>]"
---

# mais-docs

Un solo analisis del codigo y hasta cuatro documentos que lo reutilizan. Esta skill ordena las
fases y dice que pasa de una a otra; las instrucciones de cada fase estan en su plantilla, que se
lee al empezarla.

## Contrato

| | |
|---|---|
| Entradas | `--docs` (por defecto `all`), ruta del proyecto o modulo (por defecto el directorio actual), `--focus`, `--exclude` |
| Salida | `docs/mais-docs/<AAAA-MM-DD-HHmmss>/`, solo Markdown. Nada fuera de esa carpeta |
| No hace | Tocar codigo fuente, ni sustituir la documentacion que ya existe en `docs/` (ADR, runbooks): la enlaza |
| Resultado | `OK`, `PARTIAL` (entregado con puntos sin verificar, listados en el resumen), `FAIL`, `NOT_RUN` (falta una plantilla o la ruta) |

## Fases

Plantillas en `.claude/templates/prompts/operational/documentation/<carpeta>/prompt.md`.

| Fase | Carpeta de la plantilla | Variante completa | Usa de fases previas | Escribe en |
|------|-------------------------|-------------------|----------------------|------------|
| bootstrap | `12-project-onboarding-bootstrap` | Path B | nada | `00-context-bootstrap/` |
| technical | `20-technical-docs-generation` | Path C | bootstrap | `20-technical-docs/` |
| public | `21-public-docs-generation` | Path C | bootstrap + technical | `21-public-docs/` |
| onboarding | `25-onboarding-developer-guide` | Path B | bootstrap + technical | `25-developer-onboarding/` |

Ojo: "Path C" no significa lo mismo en las cuatro plantillas. La variante completa es la de la tabla.

| `--docs` | Fases que se ejecutan, en orden |
|----------|--------------------------------|
| `bootstrap` | bootstrap |
| `technical` | bootstrap, technical |
| `public` | bootstrap, technical, public |
| `onboarding` | bootstrap, technical, onboarding |
| `all` | bootstrap, technical, public, onboarding |

## Pasos

1. Comprueba que existen la ruta y las plantillas de las fases pedidas (`ls`). Si falta una
   plantilla: `NOT_RUN` para esa fase; no se improvisa su contenido.
2. Mira que documentacion hay ya (`ls docs/ docs/adr docs/runbooks 2>/dev/null`) para enlazarla en
   vez de reescribirla.
3. Crea la carpeta de salida con la fecha y hora de `date +%Y-%m-%d-%H%M%S`.
4. bootstrap: sigue la plantilla entera. Guarda `context-map.md` (todas sus secciones) y
   `context-injection-block.md` (el bloque final, 50 lineas como mucho). Relee los dos antes de
   seguir: las demas fases parten de ahi y no vuelven a escanear lo ya inventariado.
5. technical: parte del inventario de interfaces, modulos y auditoria de docs de bootstrap. Guarda
   `documentation-audit.md`, `adrs/` (uno por decision), `api-reference.md`, `flow-diagrams.md`
   (Mermaid, para flujos de 3 o mas componentes), `module-wikis.md`, `quality-report.md`.
6. public: escribe para quien usa el producto, sin jerga interna, a partir de bootstrap y de la
   referencia de API de technical. Guarda `getting-started.md`, `feature-guides.md`,
   `api-reference-public.md`, `troubleshooting.md`, `faq.md`, `glossary.md`, `quality-report.md`.
   Los nombres de botones, menus y campos se copian de la interfaz real: si hay servidor en marcha
   y herramientas de Playwright en la sesion, navega y capturalos; si no, marca cada referencia de
   UI como `REQUIRES PRODUCT ACCESS VERIFICATION`.
7. onboarding: guia para quien llega hoy al equipo. Reutiliza de bootstrap la cadena de instalacion,
   convenciones, CI, trampas conocidas y restricciones; de technical, arquitectura y flujos. Guarda
   `project-overview.md`, `local-setup.md`, `architecture.md`, `conventions.md`, `workflow.md`,
   `critical-knowledge.md`, `first-day-checklist.md`, `quick-reference.md`.
8. Comprobaciones y `_run-summary.md`.

public y onboarding no dependen entre si: en la sesion principal pueden ir en paralelo.

## Comprobaciones antes de entregar

```bash
OUT=docs/mais-docs/<carpeta>
grep -rnE 'TODO|TBD|YOUR_[A-Z_]+|example\.com|foo\.com|lorem ipsum' "$OUT"
wc -l "$OUT/00-context-bootstrap/context-injection-block.md"
grep -rn 'REQUIRES RUNTIME VERIFICATION\|REQUIRES PRODUCT ACCESS VERIFICATION' "$OUT" | wc -l
```

- El primer `grep` debe salir vacio.
- El bloque de contexto no pasa de 50 lineas.
- Un comando o ejemplo que no se haya ejecutado lleva `REQUIRES RUNTIME VERIFICATION`; no se da por
  probado.
- Los diagramas Mermaid, si no se han renderizado, se declaran `NOT VERIFIED` en el resumen.

## _run-summary.md

```
Resultado: OK | PARTIAL | FAIL
Proyecto: <ruta>
Fases: <ejecutadas> | no ejecutadas: <cuales y por que>
Ficheros: <n>, en <carpeta>
REQUIRES RUNTIME VERIFICATION: <n>
REQUIRES PRODUCT ACCESS VERIFICATION: <n>
Diagramas Mermaid: <n> (renderizados | NOT VERIFIED)
Pendiente: <acciones concretas, o "nada">
```

Sin notas del tipo 8/10: solo recuentos que salen de los comandos de arriba.
