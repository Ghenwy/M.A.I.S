---
name: mais-playwright
description: "Convenciones para pruebas de navegador en este repo: cuando usar el MCP de Playwright, cuando la suite E2E del proyecto y como guardar la evidencia (viewports, nombres de captura, ruta). Usar al escribir o ejecutar pruebas E2E, smoke o capturas."
argument-hint: "[url o ruta de la suite]"
---

# Playwright

Elige la via segun lo que se pide. No hay ejecutor propio de esta skill: se usa el MCP o el `playwright test` del proyecto.

## Que via usar

| Necesidad | Via |
|---|---|
| Smoke, captura de evidencia, arbol de accesibilidad, errores de consola de una pagina | MCP de Playwright (`mcp__playwright__browser_navigate`, `browser_take_screenshot`, `browser_snapshot`, `browser_console_messages`), segun `.claude/rules/mcp-rules.md` |
| Ejecutar o ampliar la suite E2E | El `playwright test` del subproyecto (abajo) |
| Un flujo puntual que el MCP no cubre | Un script suelto en `.claude/Framework/temp/scripts/`, nunca en la raiz ni en `/tmp` |

Si el MCP no esta conectado, dilo y sigue `rules.md` (MCP Availability Check). No lo sustituyas por descripciones sin evidencia.

## Suites del repo

```bash
pnpm --filter ./webos exec playwright test                 # webos/e2e, levanta Vite en 127.0.0.1:5173
pnpm --filter ./webos exec playwright test e2e/<fichero>   # un fichero
pnpm --filter ./agent-lab run test:e2e                     # agent-lab/e2e, API en localhost:4175
```

Las dos configuraciones (`playwright.config.ts`) arrancan su servidor, usan Chromium y `headless: true`. No cambies a modo con ventana salvo para depurar en local (`--headed` o `--debug`).

## Convenciones

- Selectores: `data-testid` primero; despues rol y nombre accesible (`getByRole`). Nada de selectores por clase CSS ni por posicion.
- Esperas: las de Playwright (`expect(...).toBeVisible()`, `waitForResponse`). `waitForTimeout` esta prohibido: es la primera causa de tests inestables.
- Cada flujo critico cubre tambien un camino de error (respuesta 500, timeout o validacion), no solo el feliz.
- Viewports cuando se pide responsive: 1920x1080 (desktop), 768x1024 (tablet), 375x667 (movil).
- Un test que falla de forma intermitente se arregla o se abre como defecto. No se sube `retries` para taparlo ni se marca `skip`.

## Evidencia

- Ruta: `.claude/Framework/reports/e2e/` (ignorada por git).
- Nombre de captura: `<flujo>-<viewport>-<YYYYMMDD-HHmm>.png`.
- En el informe: comando, directorio, codigo de salida y el resumen que imprime Playwright (pasados, fallados, saltados). Sin esa salida no hay `OK`.
- Las capturas no deben mostrar tokens ni datos personales (SEC-TOKEN-001).
