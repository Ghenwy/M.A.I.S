# Pendiente para W.1.1

Lo que queda abierto tras W.1.0a (traza sin secretos y clave fuera de
`webServer.env`), fusionado en `master` en `e92b8ae5` y `be8d6781`. Nada de
esto bloquea W.1.0a; se decidió dejarlo para W.1.1. Los informes de QA y de
Seguridad que lo detallan son internos y están fuera del repo.

## Seguridad (revisión de `aa6c7f19`/`bd827fd8`)

- **H4.** El escáner de artefactos (`scripts/scan-token-artifacts.sh`) no ve
  el token dentro del zip en base64 que lleva `playwright-report/index.html`.
  Va junto con el residual de base64 de más abajo.
- **H5.** El cliente de la API de los e2e (`e2e/helpers/api-request.ts`) manda
  la clave a cualquier puerto de loopback, no solo al del `baseURL`.
- **H6.** Ese cliente ignora en silencio las opciones que no soporta (`form`,
  `multipart`, `maxRedirects`, `failOnStatusCode`…), aunque su cabecera dice
  que falla en cerrado. Debería rechazarlas o la cabecera debe decir la verdad.
- **H8.** Si el escaneo de la CI falla, no se muestran stdout ni stderr de
  Playwright. Es correcto, pero hay que documentar cómo ver el fallo sin
  exponer la clave.

## QA (revisión de `bd827fd8..16f843c0`)

- **O1.** En `w1-0a-clave-fuera-config.test.ts`, el test que lanza
  `--list --reporter=json --reporter=blob` en un solo comando solo aplica el
  último reporter (blob), así que su parte json no prueba nada. Separarlo en
  dos ejecuciones, una por reporter.
- **O4.** La prohibición de `PW_TEST_REPORTER` cubre todo el YAML del
  workflow, comentarios incluidos, y el nombre del test no lo dice. Renombrar
  el test o sacar esa aserción a uno propio.
- **O5.** Las mutaciones M2/M4 de `w1-0a-traza-api-sin-token.test.ts`
  reescriben el helper con expresiones regulares sobre su texto exacto. Si se
  refactoriza `api-request.ts`, fallarán por el reemplazo y no por la guardia.

## Notas diferidas durante W.1.0a

- El comentario de cabecera de `webos/src/server/vite-pty-plugin.ts` está
  desactualizado.
- El test del orden de los plugins (`w1-0a-m1-rutas-canonicas.test.ts`) copia
  el orden en vez de importar `vite.config.ts`.
- Residual bajo: un `PS4` que expanda `WEBOS_API_KEY` saca el valor con
  `bash -x`.
- El escáner no detecta un token que esté solo en base64 (ver H4).
- El escáner no limita el tamaño descomprimido de los zip.
- Los mensajes de los commits de M2-b dicen que el escaneo de `test-results/`
  va en el «commit siguiente», pero hay otro commit en medio. No se cambian
  (no se hace amend); queda anotado aquí.

## Ya cerrado (para no repetirlo)

- QA O2/O3 y Seguridad O1/O2 de `16f843c0`: cerrados en `fffdc071`.
