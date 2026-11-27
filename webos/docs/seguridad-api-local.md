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
  Se lee del entorno del proceso de `vite dev`; si no está definido o no es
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

  Expórtala **en la misma shell** en la que arrancas `vite dev` y en la del
  cliente. No la escribas en ficheros versionados, en `.env` del repositorio,
  en logs ni en capturas. No la pases en la URL. Los procesos hijo de la
  terminal (PTY) no la heredan.
- **Arranque recomendado en local** (sin PTY y solo en loopback):

  ```sh
  cd webos
  export WEBOS_API_KEY="$(openssl rand -hex 32)"
  MAIS_DISABLE_PTY=1 pnpm exec vite dev --host 127.0.0.1 --strictPort
  ```

## Clientes que necesitan ahora `X-API-Key` (AM-54)

Sin `Origin` y sin token reciben **401**. Estado de cada cliente:

| Cliente | Estado |
|---|---|
| `curl` manual contra `/api/*` | Añadir `-H "X-API-Key: $WEBOS_API_KEY"`. |
| `src/api/verify-token-api.sh` | **Adaptado:** lee `$WEBOS_API_KEY` y manda la cabecera; si falta, sale con error sin imprimir nada del valor. |
| Playwright (`playwright.config.ts`): specs con la fixture `request`/`page.request` (`e2e/github-api.spec.ts`, `e2e/maistack-api.spec.ts`, `e2e/server-backend.spec.ts`, `e2e/audit-full.spec.ts`, `e2e/maistack-git.spec.ts`) | **Adaptado:** la configuración genera un token aleatorio en cada ejecución (`crypto.randomBytes(32)` en hex), lo pasa al `webServer` como `WEBOS_API_KEY` y lo manda en `use.extraHTTPHeaders` como `X-API-Key`. Si ya hay un `WEBOS_API_KEY` válido en el entorno (para `reuseExistingServer` en local), usa ese. No se escribe en ningún fichero ni log. |
| CI, job `e2e-tests` (`.github/workflows/test-strategy.yml`) | **Adaptado:** usa la configuración de Playwright anterior y arranca con `MAIS_DISABLE_PTY=1`. |
| `verify-deep.cjs`, `test-dashboard.js`, `dashboard-audit*.cjs` | Sin cambios: van por el navegador y no llaman a `/api/` directamente. |
| La UI de webos en el navegador | Sin cambios: manda `Origin` exacto o `Sec-Fetch-Site: same-origin`. |

## Rutas no canónicas (M1): 400

El connect de Vite enruta los middlewares montados en `/api/…` sobre la URL
**cruda** y **sin distinguir mayúsculas**. Para que ninguna variante se salte
la guardia, `vite-fs-plugin` decide si una petición es de `/api` sobre la URL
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
