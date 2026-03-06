# council-error-handling-20260306-eval2 — Discussion

**Topic**: Estrategia de manejo de errores en WebOS: React ErrorBoundary global vs manejo local por componente vs ErrorService centralizado con event bus.
**Stack**: Svelte + TypeScript (NOT React — nota critica para la evaluacion de propuestas).
**Council ID**: council-error-handling-20260306-eval2
**Date**: 2026-03-06

---

## Frontend Position

**Agent**: mais_front_master (SupervisorF) | Tier: Master | Domain: Frontend/UI

### Chain-of-Thought Pre-Analysis

**1. Problema central desde perspectiva frontend/UX:**

El stack es Svelte + TypeScript, no React. Esta distincion es fundamental: React ErrorBoundary es una API de clase de React que NO existe en Svelte. Proponer ErrorBoundary global es un error de contrato — introduce una dependencia de framework inexistente o requiere un shim artificial. El problema real es: cuando un componente Svelte lanza una excepcion en su ciclo de vida (onMount, reactivity, event handlers), el fallo puede propagarse silenciosamente o colapsar el window entero sin recovery graceful.

**2. Restricciones de ciclo de vida de componentes y estado:**

Svelte no tiene un mecanismo nativo equivalente a ErrorBoundary. Las opciones reales son:
- `{#if error}` blocks con try/catch en `onMount` / handlers
- Manejo local en cada componente con estado de error propio
- Un servicio centralizado que actue como receptor de errores y coordine UI feedback

Svelte 4 y Svelte 5 (runes mode) tienen diferencias importantes: en Svelte 5, `$effect` reemplaza `onMount/afterUpdate`, y los errores en effects no se propagan al parent por defecto. Cada window/app del WebOS es una instancia Svelte montada en un contenedor DOM por `Boot.ts`. La arquitectura de multi-window del WM implica que un error en `Terminal.svelte` no debe colapsar `FileExplorer.svelte`.

**3. Approach propuesto — Manejo Hibrido con ErrorService:**

La posicion frontend es: **manejo local por componente como linea defensiva primaria + ErrorService como canal de reporte centralizado**. NO un ErrorService que gestione la UI — cada componente sigue siendo dueno de su propio estado de error UI.

Diseno:
```
[Component] --(catch)--> [ErrorService.report(err, context)]
                              |
                              +--> bus.emit('error:app', payload)
                              +--> log structured entry
                              |
                    [NotificationService] <-- bus.on('error:app')
                    [Window.svelte] <-- bus.on('error:app') para badge visual
```

Cada componente de app (`Terminal.svelte`, `FileExplorer.svelte`, etc.) implementa su propio `let errorState: AppError | null = null` y bloque `{#if errorState}` con fallback UI. El `ErrorService` es un canal de reporte, NO un gestor de UI.

**4. Top 3 riesgos frontend y mitigaciones:**

| Riesgo | Impacto | Mitigacion |
|--------|---------|-----------|
| Error silencioso en Svelte effect/reactive | Alto — usuario no ve nada, app congelada | Wrap obligatorio en try/catch en todos los effects de acceso a API/VFS |
| Memory leak si error deja subscriptions activas | Alto — en `onMount` con unsubscribe en `onDestroy` | `onDestroy` SIEMPRE limpia subscriptions incluso en estado de error |
| Error en el ErrorService mismo causa recursion | Medio | ErrorService usa try/catch interno con fallback a console.error raw |

**5. Tension con backend/arquitectura:**

El ErrorService necesita un contrato de tipos compartido (`AppError` interface) que tanto frontend como backend/server deben acordar. Si el server lanza errores HTTP (4xx/5xx), el formato del error que llega al frontend debe mapear a `AppError` sin logica de transformacion esparcida en cada componente. Hay tension con el enfoque de ErrorService centralizado si el backend propone que el service gestione tambien el retry logic — desde frontend, el retry pertenece al componente o a una capa de servicio de datos, no al ErrorService.

### Posicion Final Frontend

**Recomendacion**: Manejo local por componente + ErrorService como canal de reporte unico (NO gestor de UI).

**Razon principal**: Svelte no tiene ErrorBoundary. El aislamiento de fallos por window/app es una propiedad arquitectonica del WM — cada app es un componente Svelte independiente. El manejo local garantiza que un fallo en una app no colapsa el sistema. El ErrorService centraliza logging y notificaciones sin crear acoplamiento de UI.

**Contrato minimo requerido**:
```typescript
interface AppError {
  code: string;         // e.g. "VFS_READ_FAILED"
  message: string;
  severity: 'fatal' | 'error' | 'warning';
  appId?: string;
  windowId?: string;
  context?: Record<string, unknown>;
  timestamp: number;
}
```

**Anti-patron a evitar**: Un ErrorService global que llame metodos en componentes concretos (viola inversion de dependencias, imposible de testear en aislamiento).

---

## Backend Position

**Agent**: mais_back_master (SupervisorB) | Tier: Master | Domain: Backend/API/Data

### Chain-of-Thought Pre-Analysis

**1. Problema central desde perspectiva API/datos:**

En WebOS, el "backend" son los plugins Vite (`vite-fs-plugin.ts`, `vite-pty-plugin.ts`, `vite-github-plugin.ts`) y el servidor Node.js que expone `/api/system/metrics`, `/api/settings`, y el WebSocket PTY. El manejo de errores en el lado servidor no es React ErrorBoundary ni Svelte — es error handling de Express/Vite middleware. El problema real backend es: cuando el servidor lanza errores (timeout de metrics, VFS corruption, PTY crash), el cliente recibe una respuesta no estructurada o el WebSocket se cierra sin reason code. El frontend no sabe como recuperarse.

**2. Restricciones de modelo de datos y contratos:**

El servidor actualmente hace `console.error` y retorna HTTP 500 sin cuerpo estructurado (RUNNABILITY_GAP: no se puede verificar sin ver el codigo del plugin, pero es el patron comun en Vite plugins sin error middleware explicito). El contrato de error entre servidor y cliente esta implicito, no documentado. Esto crea acoplamiento fragil:
- Si `/api/system/metrics` falla, el cliente recibe un 500 HTML en lugar de JSON estructurado
- Si el PTY WebSocket crashea, el cliente no recibe reason code — el `onclose` handler no sabe si fue intencional o fallo

**3. Approach propuesto — ErrorService con contratos HTTP estructurados:**

La posicion backend es: **un ErrorService centralizado en servidor + contratos de error HTTP explicitos**. El servidor debe interceptar todos los errores en un middleware unico y emitir respuestas con shape fijo:

```typescript
// Error response contract (servidor -> cliente)
interface APIErrorResponse {
  error: {
    code: string;       // e.g. "METRICS_TIMEOUT", "VFS_READ_DENIED"
    message: string;    // human-readable, no stack traces en produccion
    requestId: string;  // correlacion para logs
    retryable: boolean; // indica si el cliente debe reintentar
  };
}
```

El `ErrorService` del servidor centraliza:
1. Middleware de error Express/Vite que captura y formatea todas las excepciones
2. Logging estructurado con correlation_id
3. Metricas de error por endpoint (para alertas)
4. Circuit breaker para dependencias externas (metricas del sistema, GitHub API)

**4. Top 3 riesgos backend y mitigaciones:**

| Riesgo | Impacto | Mitigacion |
|--------|---------|-----------|
| PTY crash sin graceful close | Alto — Terminal.svelte no puede recover | WebSocket error handler en servidor emite `{type:'error', code:'PTY_CRASH'}` antes de cerrar |
| Metrics endpoint timeout bloquea event loop | Alto — todo el servidor se degrada | Timeout explicito en `/api/system/metrics` (connect 2s + read 5s), retorna datos del cache si timeout |
| Error en middleware de error (double fault) | Medio — respuesta puede no llegar | Middleware de ultimo recurso que siempre retorna JSON valido, nunca HTML |

**5. Tension con frontend/arquitectura:**

El backend propone que `retryable: boolean` en el contrato de error permita al cliente saber si debe reintentar. Pero esto crea tension: si el frontend implementa retry logic en cada componente basandose en este flag, la logica se duplica. La alternativa es un `ErrorService` frontend que centralice el retry, pero eso contradice la posicion frontend de manejo local. Hay una divergencia real aqui. Ademas, el ErrorService centralizado en servidor puede convertirse en un god object si asume responsabilidades de UI (no debe) — debe mantenerse estrictamente en la capa de servidor.

### Posicion Final Backend

**Recomendacion**: ErrorService centralizado EN EL SERVIDOR (middleware unico de error) + contratos HTTP estructurados. En el cliente, el manejo puede ser local — el backend no dicta la estrategia UI.

**Razon principal**: El servidor necesita un punto unico de transformacion de errores para garantizar que el cliente siempre reciba JSON estructurado y nunca HTML de error. El circuit breaker centralizado evita que dependencias externas (GitHub API, metricas de sistema) derrumben el servidor completo.

**Contrato HTTP minimo requerido**:
```typescript
// Todos los endpoints de error retornan este shape
// HTTP status: 400/404/408/500/503 segun el caso
interface APIErrorResponse {
  error: {
    code: string;
    message: string;
    requestId: string;
    retryable: boolean;
  };
}
```

**Anti-patron a evitar**: Logica de error esparcida en cada route handler sin middleware unificador. Retornar HTML en endpoints JSON. Stack traces en respuestas de produccion.

---

## Tech Excellence Position

**Agent**: mais_tech_excell (SupervisorTech) | Tier: Master | Domain: Technical Quality/Architecture

### Chain-of-Thought Pre-Analysis

**1. Problema central desde perspectiva de calidad tecnica:**

El debate parte de un falso tricromo. Las tres opciones no son mutuamente excluyentes ni equivalentes en scope. "React ErrorBoundary" es inaplicable (stack es Svelte) — cualquier decision que incluya esta opcion introduce deuda tecnica desde el dia cero (dependency erronea o shim artificial con CCN elevado). La pregunta correcta es: cual es la arquitectura de error handling que minimiza CCN, maximiza testabilidad, y es evolutiva conforme WebOS crece?

**2. Riesgos de arquitectura, deuda tecnica y testabilidad:**

Evaluacion por dimension:

| Opcion | CCN estimado | Testabilidad | Deuda tecnica | Evolutividad |
|--------|-------------|--------------|---------------|-------------|
| ErrorBoundary global (shim Svelte) | Alto (shim complex) | Baja (acoplado al DOM lifecycle) | Alta (framework mismatch) | Baja (no evoluciona con Svelte) |
| Manejo local puro por componente | Bajo por componente, alto en total | Alta (cada componente testeable) | Media (duplicacion de logica) | Media (escala mal: 20+ apps) |
| ErrorService centralizado puro | Medio (service testeable) | Alta (service mockeable) | Baja si bien disenado | Alta (unico punto de evolucion) |
| Hibrido: local + ErrorService reporter | Bajo local + Bajo service | Alta en ambas capas | Baja | Alta |

El patron hibrido (manejo local + ErrorService como canal de reporte, no gestor) tiene el mejor perfil de calidad. Pero el diseno del ErrorService es critico: si acumula responsabilidades (UI, retry, logging, circuit breaker, metricas), el CCN supera 15 y se convierte en AP-TECH-001 violation.

**3. Approach propuesto — Arquitectura en capas con responsabilidades separadas:**

```
Capa 1 (Componentes Svelte):
  - try/catch local en onMount/handlers
  - Estado de error local: let error: AppError | null
  - UI de fallback: {#if error} bloque propio
  - Reporta a ErrorReporter (interfaz, no implementacion)

Capa 2 (ErrorReporter — interfaz + implementacion):
  - Interfaz: report(error: AppError): void
  - Implementacion: ErrorReporterImpl
    - bus.emit('error:app', error)  [IPC a NotificationService]
    - Logging estructurado
    - NO retry, NO UI, NO circuit breaker

Capa 3 (ErrorAggregator — opcional, solo si se necesita):
  - Agrega errores repetidos (evita flood de notificaciones)
  - Expone metricas de error por app/window
  - Implementado como servicio separado, no en ErrorReporter

Capa 4 (Servidor — middleware de error):
  - Independiente del ErrorReporter frontend
  - Transforma excepciones en APIErrorResponse
  - Logging con correlation_id
```

**4. Top 3 riesgos de calidad, escalabilidad y testabilidad:**

| Riesgo | Tipo | Mitigacion |
|--------|------|-----------|
| ErrorService con responsabilidades crecientes (god object) | Deuda tecnica P0 | Interfaz `ErrorReporter` con maximo 3 metodos publicos; PR review gate en LOC del service |
| Duplicacion de try/catch en 20+ componentes sin contrato | Deuda tecnica P1 | Utility function `withErrorBoundary(fn, context)` reutilizable, testeada unitariamente |
| Tests de componentes que dependen de ErrorService real | Testabilidad P1 | Inyeccion de dependencia via prop `errorReporter?: ErrorReporter` — mockeable en tests |

**5. Tension entre frontend y backend:**

La mayor tension es la ubicacion del retry logic. Frontend quiere retry local por componente (autonomia). Backend quiere `retryable` flag en el contrato (eficiencia). Tech Excellence resuelve: el retry pertenece a la **capa de servicio de datos** (e.g., `SystemMetrics.ts`, `ServerAdapter.ts`), no al ErrorService ni al componente UI. Esta separacion mantiene CCN bajo en componentes y evita logica duplicada. El ErrorService no tiene retry — delega a quien hace el request.

La segunda tension es el event bus: si `ErrorService.report()` emite a `bus`, y `NotificationService` escucha `bus`, hay acoplamiento temporal. Si el bus falla (teoricamente imposible en implementacion actual, pero si se usa async), las notificaciones se pierden. Mitigacion: el bus es sincrono en la implementacion actual (`EventBusImpl` itera handlers sincronomente) — esto es un contrato que debe documentarse y no cambiarse sin ADR.

### Posicion Final Tech Excellence

**Recomendacion**: Arquitectura en capas — manejo local por componente + `ErrorReporter` interfaz como canal de reporte + middleware de error en servidor. Separacion estricta de responsabilidades. Prohibicion de retry logic en ErrorReporter.

**ADR requerido**: La decision de arquitectura de error handling debe registrarse como ADR en `.claude/Framework/docs/` ya que afecta todos los dominios y es una decision de arquitectura transversal.

**Gate de calidad**: `ErrorReporter` interface <= 3 metodos publicos. `ErrorReporterImpl` <= 125 LOC. CCN de ninguna funcion > 15. Tests unitarios con mock de `ErrorReporter` en todos los componentes que lo usan.

---

## [CONSENSO]

**Agent**: mais_cto (Vicente) | Tier: Challenger | Fase: Sintesis

### Matriz de Acuerdo

Los tres Masters comparten los siguientes puntos sin divergencia:

1. **React ErrorBoundary es inaplicable**: El stack es Svelte + TypeScript. Esta opcion queda eliminada por contrato de stack. No requiere debate adicional.

2. **Aislamiento por app/window es mandatory**: Cada app Svelte (Terminal, FileExplorer, etc.) debe manejar sus propios errores sin propagar al sistema. La arquitectura multi-window del WM lo exige.

3. **El ErrorService NO debe gestionar UI**: Los tres Masters coinciden en que la UI de error pertenece al componente. El ErrorService/Reporter es un canal de reporte, no un gestor de presentacion.

4. **Contratos de error tipados son obligatorios**: La interfaz `AppError` (frontend) y `APIErrorResponse` (servidor) deben estar definidas en TypeScript con tipos estrictos. Sin `any`.

5. **El bus de eventos (`EventBusImpl`) es el canal de IPC de errores**: Ya existe, es sincrono, tiene manejo de excepciones en handlers. Es la infraestructura correcta para propagar eventos de error.

6. **Servidor necesita middleware de error centralizado**: Los tres coinciden en que el servidor debe interceptar errores antes de retornarlos al cliente, garantizando JSON estructurado siempre.

### No-Negociables (restricciones que ninguna decision puede violar)

- No manejo de errores con `any` en TypeScript
- No stack traces en respuestas HTTP de produccion
- No ErrorService con responsabilidades de UI
- No retry logic en el ErrorReporter — pertenece a la capa de servicio de datos
- EventBus es sincrono — no introducir async en el canal de error sin ADR

---

## [DIVERGENCIA]

**Agent**: mais_cto (Vicente) | Tier: Challenger | Fase: Analisis de conflictos

### Divergencia D-01: Granularidad del ErrorService vs Manejo Local Puro

**Conflicto**: Frontend propone manejo local como primario con ErrorService como reporter opcional. Tech Excellence propone una arquitectura de 4 capas con `ErrorReporter` interfaz formal. Backend propone un ErrorService centralizado en servidor que dicta el contrato al cliente.

**Por que cada agente eligio diferente**:
- Frontend: prioriza autonomia de componentes y evita acoplamiento. Experiencia historica con god objects.
- Backend: prioriza consistencia del contrato cliente-servidor y correlation de logs.
- Tech Excellence: prioriza testabilidad y evolutividad — la interfaz formal permite mockear en tests.

**Trade-offs**:

| Opcion | Pros | Contras |
|--------|------|--------|
| Local puro (20+ componentes) | Zero acoplamiento | Duplicacion de logica try/catch, sin metricas agregadas |
| ErrorService centralizado todo | Unico punto de evolucion | Riesgo de god object, acoplamiento fuerte |
| Hibrido capas (local + reporter interfaz) | Balance optimo | Requiere disciplina de equipo para mantener separacion |

**Evaluacion**: La opcion hibrida (capas) resuelve la tension. La interfaz `ErrorReporter` desacopla los componentes de la implementacion concreta. Los componentes no dependen del EventBus directamente — dependen de la interfaz. Esto permite testear con mocks sin instanciar el bus.

### Divergencia D-02: Ubicacion del Retry Logic

**Conflicto**: Backend propone `retryable: boolean` en el contrato HTTP para que el cliente sepa si reintentar. Frontend no especifica donde va el retry. Tech Excellence propone que el retry pertenece a la capa de servicio de datos, no al ErrorReporter.

**Por que divergen**:
- Backend: el servidor sabe si el error es transitorio (timeout) o permanente (404). Esta informacion debe viajar al cliente.
- Tech Excellence: el retry en el componente UI aumenta CCN y rompe SRP.

**Trade-offs**:

| Opcion | Pros | Contras |
|--------|------|--------|
| Retry en componente UI | Simple, explicito | CCN elevado, duplicacion |
| Retry en servicio de datos (SystemMetrics.ts) | SRP correcto, testeable | El componente no sabe si el retry fallo |
| Retry en ErrorReporter | Un lugar | Viola SRP del reporter, aumenta LOC |

**Evaluacion**: El flag `retryable` en el contrato HTTP es valido — es informacion del servidor. Pero quien actua sobre el flag es el **servicio de datos** (`SystemMetrics.ts`, `ServerAdapter.ts`), no el componente UI ni el ErrorReporter. Esta separacion es correcta y satisface ambas posiciones.

### Divergencia D-03: Alcance del ErrorService en Servidor

**Conflicto**: Backend propone que el ErrorService servidor incluya circuit breaker para dependencias externas (GitHub API, metricas). Tech Excellence acepta el circuit breaker pero lo quiere como modulo separado del middleware de error, para mantener CCN bajo.

**Evaluacion**: El circuit breaker es responsabilidad de la capa de cliente HTTP (quien hace la llamada externa), no del middleware de error. El middleware de error recibe la excepcion DESPUES de que el circuit breaker la lanzó. Son capas diferentes. Tech Excellence tiene razon estructural aqui.

---

## [DECISION]

**Agent**: mais_cto (Vicente) | Tier: Challenger | Fase: Decision definitiva

### Decision Principal: Arquitectura Hibrida en Capas

**Path elegido**: Manejo local por componente + `ErrorReporter` interfaz como canal de reporte + middleware de error en servidor. Cuatro capas con responsabilidades estrictamente separadas.

**Razon**:
1. React ErrorBoundary eliminado — no existe en Svelte, punto.
2. Manejo local puro rechazado por escala: con 20+ apps en WebOS, duplicar try/catch sin contrato comun genera deuda tecnica P1 en < 6 meses.
3. ErrorService centralizado puro rechazado por riesgo de god object y acoplamiento.
4. La arquitectura en capas satisface las tres posiciones: autonomia de componentes (Frontend), contratos estructurados (Backend), testabilidad y CCN bajo (Tech Excellence).

### Arquitectura Decidida

```
LAYER 1: Svelte Components (Terminal, FileExplorer, etc.)
  - try/catch local en onMount/effects/handlers
  - let error: AppError | null = null  (estado local)
  - {#if error} fallback UI (local, no delegada)
  - errorReporter.report(error)  [via prop injection]
  - onDestroy: cleanup siempre, incluso en error state

LAYER 2: ErrorReporter (interfaz + implementacion)
  interface ErrorReporter {
    report(error: AppError): void;
    reportWarning(error: AppError): void;
  }
  class ErrorReporterImpl implements ErrorReporter {
    constructor(private bus: EventBus) {}
    report(error: AppError): void {
      try {
        this.bus.emit('error:app', error);
        this.logStructured(error);
      } catch { /* fallback to console.error */ }
    }
  }
  MAX LOC: 125. MAX CCN per function: 15. NO retry, NO UI.

LAYER 3: Event Bus (existing EventBusImpl)
  - 'error:app' event agregado a OSEvents
  - NotificationService escucha 'error:app' -> muestra toast
  - Window.svelte puede escuchar 'error:app' para badge en titlebar

LAYER 4: Server Middleware (Vite plugin)
  - ErrorMiddleware unico intercepta todas las excepciones
  - Retorna APIErrorResponse siempre (nunca HTML)
  - Logging con correlation_id (requestId)
  - retryable: boolean basado en tipo de error
  - Circuit breaker: en ServiceAdapter (quien llama APIs externas), NO en middleware
```

### Contratos Tipados (no-negociables)

```typescript
// Contrato compartido frontend (webos/src/services/ErrorReporter.ts)
export interface AppError {
  code: string;
  message: string;
  severity: 'fatal' | 'error' | 'warning';
  appId?: string;
  windowId?: string;
  context?: Record<string, unknown>;
  timestamp: number;
}

export interface ErrorReporter {
  report(error: AppError): void;
  reportWarning(error: AppError): void;
}

// Contrato HTTP (webos/src/server/types.ts)
export interface APIErrorResponse {
  error: {
    code: string;
    message: string;
    requestId: string;
    retryable: boolean;
  };
}

// OSEvents ampliado (webos/src/ipc/types.ts)
// Agregar: 'error:app': AppError
```

### Decision sobre Divergencias

| Divergencia | Decision | Razon |
|-------------|----------|-------|
| D-01: Granularidad | Hibrido capas (local + reporter interfaz) | Balance optimo entre autonomia y evolucion |
| D-02: Retry logic | En capa de servicio de datos (SystemMetrics.ts, ServerAdapter.ts) | SRP correcto, CCN bajo en UI |
| D-03: Circuit breaker | En ServiceAdapter (capa cliente HTTP), NO en middleware de error | Responsabilidades separadas |

### Alternativas Rechazadas

| Opcion | Razon de rechazo |
|--------|-----------------|
| React ErrorBoundary global | Stack mismatch — Svelte no tiene esta API |
| ErrorService centralizado con UI | Viola SRP, acoplamiento fuerte, god object risk |
| Manejo local puro sin contrato | No escala a 20+ apps, sin metricas, duplicacion P1 |
| Retry en ErrorReporter | Viola SRP del reporter, aumenta CCN |

### ADR Requerido

Registrar en `.claude/Framework/docs/ADR-001-error-handling-strategy.md`:
- Context: WebOS Svelte+TS, multi-window, 20+ apps
- Decision: arquitectura hibrida en 4 capas
- Consequences: interfaz ErrorReporter inyectable en todos los componentes
- Alternatives: React ErrorBoundary (rechazado), ErrorService centralizado (rechazado)

---

*council-error-handling-20260306-eval2 | discussion.md | 2026-03-06 | MAIS+ Framework v10.3.2*
