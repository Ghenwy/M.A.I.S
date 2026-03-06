# council-error-handling-20260306-eval2 — Plan de Implementacion

**Agent**: mais_cto (Vicente) | Challenger Validation + Plan Phase
**Council ID**: council-error-handling-20260306-eval2
**Source**: discussion.md [DECISION] — Arquitectura Hibrida en Capas
**Date**: 2026-03-06

---

## Stress-Test del [DECISION] (Challenger Validation)

### SQ-1: Que falla primero si la decision es incorrecta?

Si la interfaz `ErrorReporter` no se inyecta como prop sino como singleton importado directamente, los tests de componentes dependerian del singleton real. Esto rompe el aislamiento de tests. **Mitigacion**: el contrato de implementacion exige que los componentes reciban `errorReporter` como prop con default al singleton. Tests sobreescriben la prop con mock.

### SQ-2: Hay dependencias ocultas entre tareas de agentes?

Si. La tarea de `mais_front_one` (implementar ErrorReporter + actualizar componentes) depende del contrato de tipos definido en `webos/src/services/ErrorReporter.ts`. Esta tarea DEBE completarse antes de que los componentes puedan importar el tipo `AppError`. **Orden**: tipos primero, implementacion del reporter segundo, actualizacion de componentes tercero.

La tarea del servidor (`mais_back_one`) es independiente de la capa frontend — puede ejecutarse en paralelo con la creacion del ErrorReporter, pero el tipo `APIErrorResponse` debe residir en `webos/src/server/types.ts` y ser independiente del tipo `AppError` del cliente.

### SQ-3: Que debe secuenciarse vs paralelizarse?

```
SECUENCIAL (dependencias):
  STEP-1: Tipos base (AppError, ErrorReporter interface, APIErrorResponse)
  STEP-2: ErrorReporterImpl + OSEvents extension (depende de STEP-1)
  STEP-3: Actualizacion de componentes (depende de STEP-2)

PARALELO (independientes):
  STEP-2 frontend  ||  STEP-2 servidor (ErrorMiddleware)
  STEP-3 componentes  ||  Tests unitarios del reporter
```

---

## Decisiones Tecnicas

### DT-01: ErrorReporter como interfaz inyectable (NO singleton puro)

**Decision**: `ErrorReporter` es una interfaz TypeScript inyectada como prop en componentes Svelte, con un singleton `defaultErrorReporter` creado en `Boot.ts` y pasado como contexto Svelte.

**Razon**: Permite mockear en tests sin module mocking. El singleton existe pero los componentes no lo importan directamente — lo reciben por contexto o prop.

**Implementacion**:
```typescript
// Contexto Svelte en Boot.ts
import { setContext } from 'svelte';
setContext('errorReporter', new ErrorReporterImpl(bus));

// En cada componente app
import { getContext } from 'svelte';
const errorReporter = getContext<ErrorReporter>('errorReporter');
```

**Alternativa rechazada**: Import directo del singleton. Razon: acoplamiento, no testeable.

### DT-02: Evento 'error:app' agregado a OSEvents con tipo AppError

**Decision**: Se extiende `OSEvents` en `webos/src/ipc/types.ts` con la entrada `'error:app': AppError`.

**Razon**: Consistencia con el patron existente del bus. Todos los eventos del OS son tipados en `OSEvents`. El error de aplicacion es un evento de OS — es correcto que resida ahi.

**Contrato**:
```typescript
// Adicion a OSEvents (webos/src/ipc/types.ts)
'error:app': AppError;
```

**Consecuencia**: `NotificationService` debe suscribirse a `'error:app'` para mostrar toast. `Window.svelte` puede suscribirse para mostrar badge de error en titlebar.

### DT-03: ErrorMiddleware en servidor como ultimo middleware Vite

**Decision**: Un middleware de Express/Vite registrado DESPUES de todos los route handlers. Intercepta cualquier error que llegue via `next(err)` o excepcion no capturada en route handlers.

**Razon**: Garantiza que todos los errores del servidor retornen `APIErrorResponse` sin repetir logica en cada handler.

**Implementacion** (en `vite-fs-plugin.ts` o nuevo `vite-error-plugin.ts`):
```typescript
// Error middleware (4 parametros = identificado por Express como error handler)
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const requestId = req.headers['x-request-id'] as string || crypto.randomUUID();
  const isRetryable = isTransientError(err);
  res.status(getHttpStatus(err)).json({
    error: {
      code: getErrorCode(err),
      message: getPublicMessage(err),
      requestId,
      retryable: isRetryable
    }
  } satisfies APIErrorResponse);
  logStructured('error', { requestId, err, path: req.path });
});
```

### DT-04: Retry logic en ServiceAdapter y SystemMetrics, NO en ErrorReporter

**Decision**: Los servicios que hacen llamadas HTTP (`SystemMetrics.ts`, `ServerAdapter.ts`) implementan retry interno con exponential backoff. El flag `retryable` del servidor es una pista — el servicio decide si actua sobre ella.

**Razon**: SRP. El ErrorReporter no tiene estado de red. El servicio de datos si.

**Patron**:
```typescript
// En SystemMetrics.ts (existente, se modifica)
async fetchMetrics(): Promise<SystemMetricsData> {
  return withRetry(() => fetch('/api/system/metrics'), {
    maxAttempts: 3,
    backoff: 'exponential',
    retryIf: (err) => err.retryable === true
  });
}
```

---

## Arquitectura

```
+----------------------------------------------------------+
|                    WEBOS SVELTE+TS                        |
|                                                          |
|  +------------------+    +------------------+           |
|  | Terminal.svelte  |    | FileExplorer.svelte |         |
|  | try/catch local  |    | try/catch local  |           |
|  | {#if error} UI   |    | {#if error} UI   |           |
|  | errorReporter    |    | errorReporter    |           |
|  +--------+---------+    +--------+---------+           |
|           |                       |                      |
|           +----------+------------+                      |
|                      |                                   |
|           +----------v-----------+                       |
|           | ErrorReporterImpl    |                       |
|           | (via Svelte context) |                       |
|           | report(AppError)     |                       |
|           +----------+-----------+                       |
|                      |                                   |
|           +----------v-----------+                       |
|           | EventBusImpl         |                       |
|           | emit('error:app',    |                       |
|           |      AppError)       |                       |
|           +----+--------+-------+                        |
|                |        |                                |
|    +-----------v-+  +---v-----------+                   |
|    |Notification |  | Window.svelte |                   |
|    |Service      |  | (badge UI)    |                   |
|    |(toast UI)   |  +---------------+                   |
|    +-------------+                                      |
|                                                         |
+----------------------------------------------------------+
          |                    |
   HTTP Request          WebSocket
          |                    |
+----------------------------------------------------------+
|              VITE SERVER (Node.js)                        |
|                                                          |
|  vite-fs-plugin.ts   vite-pty-plugin.ts                  |
|  vite-github-plugin  /api/system/metrics                 |
|           |                                              |
|  +--------v---------+                                   |
|  | Error Middleware  |                                   |
|  | (last handler)    |                                   |
|  | -> APIErrorResponse|                                  |
|  | -> logStructured  |                                   |
|  +------------------+                                   |
|                                                         |
|  ServiceAdapters (SystemMetrics, ServerAdapter):         |
|  - retry con backoff exponencial                         |
|  - circuit breaker por dependencia externa               |
+----------------------------------------------------------+

Flujo de error tipico:
1. Terminal.svelte: try { await pty.write(cmd) } catch(e) { error = toAppError(e); errorReporter.report(error); }
2. ErrorReporterImpl: bus.emit('error:app', error)
3. NotificationService: muestra toast "Terminal error: PTY_CRASH"
4. Window.svelte: muestra badge rojo en titlebar
5. Usuario ve: aplicacion con fallback UI + notificacion del sistema
```

---

## Asignacion de Agentes

### Agente: mais_front_one

**Archivos a crear/modificar**:
- `webos/src/services/ErrorReporter.ts` (CREAR) — interfaz `ErrorReporter`, clase `ErrorReporterImpl`, tipo `AppError`, funcion `toAppError(unknown): AppError`
- `webos/src/ipc/types.ts` (MODIFICAR) — agregar `'error:app': AppError` a `OSEvents`
- `webos/src/shell/Boot.ts` (MODIFICAR) — `setContext('errorReporter', new ErrorReporterImpl(bus))`
- `webos/src/services/NotificationService.ts` (MODIFICAR) — suscribir a `'error:app'` y mostrar notificacion
- `webos/src/components/Window.svelte` (MODIFICAR) — suscribir a `'error:app'` para badge de error en titlebar (opcional, fase 2)
- `webos/src/apps/terminal/Terminal.svelte` (MODIFICAR) — implementar manejo local + usar errorReporter via contexto
- `webos/src/apps/file-explorer/FileExplorer.svelte` (MODIFICAR) — idem

**Tareas**:
1. Definir tipos `AppError`, `ErrorReporter`, `ErrorReporterImpl`
2. Agregar `'error:app': AppError` a `OSEvents`
3. Inicializar `ErrorReporterImpl` en `Boot.ts` via `setContext`
4. Actualizar `NotificationService` para escuchar `'error:app'`
5. Implementar manejo local en `Terminal.svelte` y `FileExplorer.svelte` como ejemplo de patron
6. Tests unitarios de `ErrorReporterImpl`

**DoD Observable**:
- `ErrorReporter.ts` existe con interfaz, clase y tipo exportados
- `OSEvents` incluye `'error:app': AppError`
- `ErrorReporterImpl` tiene <= 125 LOC y 0 funciones con CCN > 15
- Tests de `ErrorReporterImpl` pasan: report() llama bus.emit con el payload correcto, report() no lanza si bus.emit falla
- `Terminal.svelte` maneja errores de PTY con fallback UI visible
- `NotificationService` muestra toast al recibir `'error:app'`
- 0 `any` en los tipos nuevos

### Agente: mais_back_one

**Archivos a crear/modificar**:
- `webos/src/server/types.ts` (CREAR o MODIFICAR) — interfaz `APIErrorResponse`, enum `ErrorCode`, funcion `isTransientError`, funcion `getHttpStatus`
- `webos/src/server/vite-error-plugin.ts` (CREAR) — error middleware Express para Vite dev server
- `webos/src/server/vite-fs-plugin.ts` (MODIFICAR) — usar `next(err)` en lugar de res.status(500).send() ad-hoc
- `webos/src/server/vite-pty-plugin.ts` (MODIFICAR) — WebSocket error handler emite `{type:'error', code:'PTY_CRASH'}` antes de cerrar
- `webos/src/services/SystemMetrics.ts` (MODIFICAR) — agregar retry con exponential backoff y flag `retryable`

**Tareas**:
1. Definir `APIErrorResponse` y helpers en `server/types.ts`
2. Implementar `vite-error-plugin.ts` con error middleware
3. Actualizar `vite-fs-plugin.ts` y `vite-pty-plugin.ts` para usar `next(err)`
4. Agregar retry logic en `SystemMetrics.ts` (max 3 intentos, backoff exponencial)
5. Tests: error middleware retorna JSON correcto para cada tipo de error, WebSocket PTY cierra con codigo correcto

**DoD Observable**:
- `vite-error-plugin.ts` existe con middleware de 4 parametros
- GET /api/system/metrics retorna `APIErrorResponse` cuando falla (no HTML, no 500 sin cuerpo)
- PTY WebSocket cierra con mensaje `{type:'error', code:'PTY_CRASH'}` ante crash
- `SystemMetrics.ts` reintenta 3 veces con backoff exponencial antes de lanzar
- Tests pasan: middleware retorna `{error: {code, message, requestId, retryable}}`
- 0 respuestas HTML en endpoints JSON

### Agente: mais_qa_one

**Archivos a crear**:
- `webos/src/services/__tests__/ErrorReporter.test.ts` (CREAR)
- `webos/src/server/__tests__/vite-error-plugin.test.ts` (CREAR)
- `webos/src/apps/terminal/__tests__/Terminal.error.test.ts` (CREAR)

**Tareas**:
1. Tests unitarios de `ErrorReporterImpl`: report() -> bus.emit, fallos silenciosos, severidades
2. Tests del error middleware del servidor: cada tipo de error -> HTTP status correcto + JSON
3. Tests de integracion: Terminal.svelte lanza error -> notificacion aparece (via bus mock)
4. Test de contrato: `AppError` y `APIErrorResponse` no tienen campos `any`

**DoD Observable**:
- Cobertura de `ErrorReporter.ts` >= 80% (lineas)
- Cobertura de `vite-error-plugin.ts` >= 70% (lineas)
- 0 tests flaky (no dependencias de tiempo real, mocks explicitamente controlados)
- Test de regresion: si `OSEvents` pierde `'error:app'`, el test de contrato falla inmediatamente

---

## Riesgos

### R-01: Svelte Context no disponible en workers o servicios puros

**Descripcion**: `getContext('errorReporter')` solo funciona durante la inicializacion del componente Svelte. Si un servicio singleton (como `AudioService`) necesita reportar errores, no puede usar el contexto.

**Probabilidad**: Media. `AudioService` y `KeyboardShortcuts` son servicios puros, no componentes.

**Mitigacion**: Los servicios puros importan el singleton `defaultErrorReporter` directamente (exportado de `ErrorReporter.ts`). Solo los componentes Svelte usan `getContext`. Documentar la distincion en comentarios del archivo.

**Trigger condition**: Si un servicio puro llama `getContext` fuera de un componente -> error de runtime Svelte.

### R-02: Flood de notificaciones si un error se repite en loop

**Descripcion**: Si `SystemMetrics.ts` falla en cada poll (cada 3s), se emitiran ~20 notificaciones por minuto.

**Probabilidad**: Alta (escenario real si el servidor se cae).

**Mitigacion**: `ErrorReporterImpl` implementa deduplicacion por codigo de error: mismo codigo en < 10s -> no emite evento adicional, solo actualiza timestamp. Configurable.

**Trigger condition**: >3 errores identicos en 10s desde el mismo appId.

### R-03: ErrorMiddleware no registrado como ultimo middleware en Vite

**Descripcion**: Si el plugin de error no se registra DESPUES de los plugins de FS/PTY/GitHub, los errores de esos plugins no pasan por el middleware.

**Probabilidad**: Media (depende del orden de registro en `vite.config.ts`).

**Mitigacion**: El `vite-error-plugin.ts` verifica en su hook `configureServer` que es el ultimo middleware registrado, o se auto-registra via `server.middlewares.use` al final del hook stack.

**Trigger condition**: Un endpoint retorna HTML con status 500 en lugar de `APIErrorResponse`.

### R-04: Breaking change en OSEvents si se cambia la firma de AppError

**Descripcion**: `OSEvents['error:app']` es un contrato publico del bus. Si `AppError` cambia (e.g., se agrega un campo obligatorio), todos los emisores y receptores deben actualizarse.

**Probabilidad**: Baja a medio plazo, alta a largo plazo conforme crece WebOS.

**Mitigacion**: Campos opcionales con `?` para extensiones futuras. Campos obligatorios minimos (`code`, `message`, `severity`, `timestamp`). Cambios breaking -> ADR obligatorio.

**Trigger condition**: tsc reporta error en cualquier `bus.emit('error:app', ...)` tras cambio de tipo.

---

*council-error-handling-20260306-eval2 | plan.md | 2026-03-06 | MAIS+ Framework v10.3.2*
