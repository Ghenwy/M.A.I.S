---
name: mais-design-system-intelligence
description: "Construye o revisa UI contra el brandbook MAIS+ (.claude/core/brandBook): dominio y modo, uso de tokens, tipografia, estados y checklist previa a entregar, con hallazgos fichero:linea. Para medir contraste o RTL usa mais-ui-a11y-tools."
argument-hint: "[review|build] <ruta>"
---

# Design System

Aplica el brandbook MAIS+ al crear UI y lo comprueba al revisarla. Los valores no estan en esta skill: se leen siempre de la fuente.

## Fuentes

| Que | Donde |
|---|---|
| Tokens (fuente de verdad) | `.claude/core/brandBook/tokens.json` |
| Reglas de uso y motivos | `.claude/core/brandBook/MAIS-brandbook.md` |
| Tokens como variables CSS (generado) | `.claude/core/brandBook/mais-tokens.css` |
| Tokens de WebOS (`--os-*`) | `webos/src/tokens/tokens.css` |
| Limites de componente, a11y y rendimiento | `.claude/rules/frontend.md` |

No copies valores de color, espaciado o sombra a otro fichero ni los escribas de memoria: abre `tokens.json`. Un cambio de token se hace alli y se regenera con `node .claude/core/scripts/assets/build-tokens.js`.

## Antes de escribir o revisar

1. Dominio: `product_ui` (paneles, WebOS, herramientas internas) o `marketing` (paginas publicas). Brandbook, seccion C.
2. Modo: claro por defecto. Oscuro solo si se pide. En `marketing`, ademas la variante de audiencia (`general`, `developers`, `systems`, `administration`).
3. En `webos/`, los componentes usan las variables `--os-*`, no las `--mais-*` ni hexadecimales sueltos.

## Checklist

Cada punto se comprueba leyendo el codigo o con el comando indicado. Un punto no comprobado se anota `NOT_RUN`.

1. Sin colores fuera de tokens. Candidatos:

   ```bash
   git grep -nE '#[0-9a-fA-F]{3,8}\b|rgba?\(' -- '<ruta>' ':!*.json' ':!*tokens*'
   ```

   Cada linea es un candidato: un hexadecimal dentro de la definicion de un token es correcto.

2. Tipografia: solo las familias aprobadas del brandbook (seccion I). Candidatos a infraccion:

   ```bash
   git grep -nE 'font-family[^;]*(Inter|Roboto|Arial|system-ui)' -- '<ruta>'
   ```

3. Aislamiento de dominios (seccion C): sin verde de marketing en `product_ui` salvo CTA explicito, sin navy como fondo de marketing, cambio de tema con el juego completo de tokens.
4. Contraste de texto AA (4.5:1). Mide los pares reales con `/mais-ui-a11y-tools` (`a11y.js contrast --fg --bg`); no lo estimes a ojo.
5. Estados: cada control tiene hover, foco visible, activo y deshabilitado; cada vista con datos asincronos tiene carga, error y vacio (`rules/frontend.md`).
6. Espaciado, radios y sombras con la escala de tokens, sin valores sueltos en px.
7. Responsive en 375, 768 y 1920 px de ancho. Para evidencia visual, capturas con el MCP de Playwright (`/mais-playwright`).
8. Modo oscuro y claro con paridad: ningun texto o borde que desaparezca al cambiar de tema.

## Salida

En `review`, una lista en el chat:

```
[fichero:linea] CATEGORIA: que incumple -> que token o regla aplica
```

Categorias: `TOKEN`, `TYPO`, `DOMAIN`, `CONTRAST`, `STATE`, `SPACING`, `RESPONSIVE`, `THEME`. Cada hallazgo con prioridad P0-P3. Cierra con los puntos de la checklist que quedaron `NOT_RUN` y por que.

En `build`, entrega el componente y la checklist pasada sobre el.
