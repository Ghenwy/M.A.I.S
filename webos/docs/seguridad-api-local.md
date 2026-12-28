# Acceso local a la API de webos (`/api/*`) — W.1.0a

Desde W.1.0a, sin `JWT_SECRET`, las rutas privilegiadas de `/api/*` y los
WebSocket de la terminal (`/api/terminal/ws`) y de audit
(`/api/audit/progress`) solo aceptan:

1. Peticiones del navegador con un `Origin` **exacto** del propio servidor
   (esquema + host + puerto del socket de escucha, más los orígenes de
   `WEBOS_ALLOWED_ORIGINS`), con `Host` y dirección de loopback correctos.
2. **Sin `Origin`**: el token local en la cabecera `X-API-Key`, que debe
   coincidir con `WEBOS_API_KEY` (comparación en tiempo constante).
3. Sin `Origin`, solo en `GET`/`HEAD` HTTP: `Sec-Fetch-Site: same-origin`
   (lo manda el navegador en `<img>` y `fetch` del mismo origen). Nunca vale
   para un upgrade de WebSocket. Ojo: los navegadores solo mandan
   `Sec-Fetch-*` a orígenes potencialmente seguros (localhost, 127.0.0.1,
   [::1] o https); con un origen http de la LAN en `WEBOS_ALLOWED_ORIGINS`
   esos GET fallan en cerrado.

Las rutas públicas (`/api/csrf-token`, `/api/system/health`,
`/api/system/metrics`, `/api/health`, `/api/ready`) no cambian.

## `WEBOS_API_KEY`

- **Qué es:** el token local que autoriza a clientes que no son navegador
  (curl, scripts, la fixture `request` de Playwright) a usar la API sin JWT.
  Se lee del entorno del proceso del servidor de WebOS (`pnpm dev`); si no está definido o no es
  válido, el acceso sin `Origin` queda cerrado (401).
- **Requisitos:** al menos **32 caracteres**, sin espacios, sin marcadores de
  plantilla (`YOUR_`, `CHANGE`, `EXAMPLE`) y no un único carácter repetido.
  Si no los cumple, se ignora (fallo en cerrado).
- **Cómo generarla:**

  ```sh
  export WEBOS_API_KEY="$(openssl rand -hex 32)"
  # o bien
  export WEBOS_API_KEY="$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")"
  ```

  Expórtala **en la misma shell** en la que arrancas `pnpm dev` y en la del
  cliente. No la escribas en ficheros versionados, en `.env` del repositorio,
  en logs ni en capturas. No la pases en la URL. Los procesos hijo de la
  terminal (PTY) no la heredan, pero **otros procesos hijo del servidor sí**:
  `shell-exec` (`src/server/capabilities/shell-exec/service.ts`),
  `shell-stream` (`src/server/capabilities/shell-stream/service.ts`), el daemon
  que lanza `system-info` (`src/server/capabilities/system-info/router.ts`) y el
  `git` de `plans` (`src/server/capabilities/plans/service.ts`) pasan
  `process.env` (como mucho sin `CLAUDECODE`), `WEBOS_API_KEY` incluido.
  Quitarla de todos los hijos está pendiente (R1 de Seguridad, antes de W.1.2).
- **Arranque recomendado en local** (sin PTY y solo en loopback):

  ```sh
  cd webos
  export WEBOS_API_KEY="$(openssl rand -hex 32)"
  MAIS_DISABLE_PTY=1 pnpm dev   # escucha en 127.0.0.1:5173; WEBOS_HOST y WEBOS_PORT lo cambian
  ```

## Clientes que necesitan ahora `X-API-Key` (AM-54)

Sin `Origin` y sin token reciben **401**. Estado de cada cliente:

| Cliente | Estado |
|---|---|
| `curl` manual contra `/api/*` | Añadir `-H "X-API-Key: $WEBOS_API_KEY"`. |
| `src/api/verify-token-api.sh` | **Adaptado:** lee `$WEBOS_API_KEY` y manda la cabecera por un descriptor (no sale en `ps`); si falta o es corta, sale con error sin imprimir nada del valor. Tampoco lo muestra con `bash -x` ni con `set -x` heredado (QA-W10a-01). |
| Playwright (`playwright.config.ts`): specs con la fixture `request` (`e2e/github-api.spec.ts`, `e2e/maistack-api.spec.ts`, `e2e/server-backend.spec.ts`, `e2e/audit-full.spec.ts`, `e2e/maistack-git.spec.ts`) | **Adaptado (M2-b):** la configuración genera un token aleatorio en cada ejecución (`crypto.randomBytes(32)` en hex), o reutiliza un `WEBOS_API_KEY` válido del entorno (por ejemplo, el de un `vite dev` local con `reuseExistingServer`), y lo deja en `process.env` para los workers y para el `webServer` (Playwright lo lanza con `{...process.env, ...webServer.env}`). **No** va en `webServer.env`: los reporters json y blob serializan esa opción. `X-API-Key` **solo** lo manda el cliente de la fixture `request` de `e2e/helpers/api-request.ts`, y solo a `127.0.0.1`, `localhost` o `[::1]` (sin seguir redirecciones); **no** va en `use.extraHTTPHeaders`, así que el navegador no lo envía a ningún origen (tampoco a Google Fonts). Los specs no usan `page.request`. Ese cliente usa `fetch` de Node y **no** es un `APIRequestContext` de Playwright: el runner traza todo `APIRequestContext` creado en un test (la fixture `request` de serie y también `request.newContext()`) y guardaba la cabecera, con el token, en `0-trace.trace` y `0-trace.network` del `trace.zip`. Con `fetch`, ni `trace` en la configuración, ni `--trace on`, ni `PWDEBUG` meten el token en las trazas; las trazas de las páginas siguen como diga la configuración (`w1-0a-traza-api-sin-token.test.ts` lo comprueba con ejecuciones reales). En CI el token es efímero (cambia en cada ejecución) y el job escanea igualmente `test-results/`, `playwright-report/`, `blob-report/` y la salida de Playwright antes de subir nada (ver la fila siguiente). En local, si reutilizas tu `WEBOS_API_KEY`, no compartas esas carpetas sin escanearlas. |
| CI, job `e2e-tests` (`.github/workflows/test.yml`) | **Adaptado:** arranca con `MAIS_DISABLE_PTY=1`. El paso de Playwright genera el token con `openssl rand -hex 32`, lo enmascara (`::add-mask::`) y lo exporta solo en ese paso (la configuración reutiliza un `WEBOS_API_KEY` válido). El stdout y el stderr de Playwright van a ficheros en `$RUNNER_TEMP`. Después, aunque fallen los tests, `scripts/scan-token-artifacts.sh` busca el token en todo `test-results/`, `playwright-report/` y `blob-report/` (informe HTML, adjuntos, vídeos, junit, `error-context`, HAR) abriendo los zip (también `trace.zip` y los anidados), y en esos dos ficheros de salida, que solo se muestran en el log si el escaneo pasa. Si lo encuentra, o si un zip no se puede abrir, el paso falla y no se sube ningún artefacto. |
| La UI de webos en el navegador | Sin cambios: manda `Origin` exacto o `Sec-Fetch-Site: same-origin`. |

## Una sola guardia

Todo lo que decide si una petición entra en `/api` está en
`src/server/api-guard.ts`: ruta canónica, límite de peticiones, `Origin`,
preflight y autenticación. Los módulos de rutas no lo repiten, así que no se
pueden montar sin ella delante (`src/server/request-listener.ts`). Cada módulo
conserva lo suyo: por ejemplo, el token CSRF en los POST de `/api/github`.

Con `JWT_SECRET`, un JWT válido basta en todas las rutas menos en
`/api/github/*`: usan el token de GitHub de la máquina y además piden confianza
local (`LOCAL_ONLY_PREFIX`).

## Rutas no canónicas (M1): 400

El connect de Vite enruta los middlewares montados en `/api/…` sobre la URL
**cruda** y **sin distinguir mayúsculas**. Para que ninguna variante se salte
la guardia (`src/server/api-guard.ts`, que el servidor de WebOS ejecuta delante
de Vite, después de su filtro de `Host`) decide si una petición es de `/api` sobre la URL
cruda en minúsculas (además de la normalizada y la decodificada), y responde
**400 `non_canonical_path`** a toda ruta candidata a `/api` que no esté en
forma canónica (`src/server/capabilities/_shared/api-path.ts`):

- `/API/…`, `/Api/…` o la familia en mayúsculas (`/api/AUDIT/…`);
- segmentos `.` o `..` (también codificados: `%2e`, `%2E`), `//`, `\`;
- cualquier `%` en la ruta (`%2f`, `%61pi`, dobles codificaciones…). Los
  valores (rutas de ficheros, ids) van siempre en la query.

**Por qué 400 y no 404:** la ruta es una petición mal formada respecto al
contrato de la API, no un recurso inexistente. El 400 es determinista (no
depende de si existe una ruta parecida, así que no sirve para enumerar),
se distingue en logs y tests de un 404 de ruta canónica desconocida, y deja
claro al cliente que tiene que corregir la URL. Se responde antes de
cualquier manejador, sin cabeceras CORS y sin llamar a `next()`.
