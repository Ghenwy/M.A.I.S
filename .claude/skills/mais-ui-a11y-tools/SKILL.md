---
name: mais-ui-a11y-tools
description: "Mide accesibilidad con un script: ratio de contraste WCAG de un par de colores, propiedades CSS fisicas que rompen RTL y outline eliminado sin :focus-visible. Usar para medir, no para revisar diseno (eso es mais-design-system-intelligence)."
argument-hint: "contrast --fg <color> --bg <color> [--level AA|AAA] [--large] | rtl <dir> | focus <dir>"
---

# UI A11y Tools

Tres comprobaciones medibles sobre `scripts/a11y.js`. El script no infiere nada: los colores son los que le pasas y los escaneos devuelven fichero y linea.

## Contrato

| | |
|---|---|
| Entrada | Un subcomando y sus argumentos (ver abajo) |
| Salida | Un documento JSON por stdout con `pass` y, en los escaneos, `findings[]` con `file`, `line`, `rule` y `snippet` |
| Codigo de salida | 0 = pasa, 1 = hay hallazgos o no llega al umbral, 2 = argumentos invalidos (mensaje por stderr) |
| No hace | Auditoria completa WCAG, lectores de pantalla, teclado. Para eso: `browser_snapshot` del MCP de Playwright y revision manual |

## Contraste

```bash
node .claude/skills/mais-ui-a11y-tools/scripts/a11y.js contrast --fg '#767676' --bg '#ffffff'
node .claude/skills/mais-ui-a11y-tools/scripts/a11y.js contrast --fg 'rgb(119, 119, 119)' --bg '#fff' --level AAA --large
```

Umbrales WCAG 2.x: AA 4.5 (texto normal) y 3 (texto grande, 18 pt o 14 pt negrita); AAA 7 y 4.5. El ratio se trunca a dos decimales, nunca se redondea hacia arriba. Acepta `#rgb`, `#rrggbb` y `rgb(r, g, b)`. Rechaza colores con alfa: sin el fondo real no se puede medir; compone antes el color resultante.

Los pares de color los eliges tu leyendo los tokens del proyecto (texto sobre su fondo real). No pruebes todas las combinaciones posibles: la mayoria no existen en la interfaz.

## RTL

```bash
node .claude/skills/mais-ui-a11y-tools/scripts/a11y.js rtl webos/src
```

Recorre `.css`, `.scss`, `.svelte` y `.vue` (sin `node_modules`, `dist`, `build`, `coverage`) y lista declaraciones fisicas: `margin-left/right`, `padding-left/right`, `border-left/right`, `left:`/`right:`, `float` y `text-align` a izquierda o derecha. Cada hallazgo trae la propiedad logica equivalente en `use`.

Solo importa si el producto tiene que funcionar en idiomas RTL. Si no es requisito, dilo y no lo presentes como defecto.

## Foco

```bash
node .claude/skills/mais-ui-a11y-tools/scripts/a11y.js focus webos/src
```

Lista las lineas que quitan el contorno (`outline: none` o `0`) en ficheros que no definen ningun `:focus-visible`. Es un candidato, no un veredicto: el foco puede estar resuelto con `box-shadow` en `:focus` o en una hoja global. Abre cada linea antes de darla por mala.

## Informe

Resume en el chat: comando, codigo de salida, totales y los hallazgos confirmados con `fichero:linea`. Tests del script: `node .claude/core/test/runner.js --suite=a11yTools`.
