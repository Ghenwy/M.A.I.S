# council-caching-20260306-eval3 — Implementation Plan

**Council ID**: council-caching-20260306-eval3
**Decision**: In-memory Map (InMemoryCache + CachePort) en Node.js
**Author**: mais_cto (Challenger — Stress-test + Plan)
**Date**: 2026-03-06

---

## Stress-Test del [DECISION] (Pre-Plan Validation)

Antes de comprometerse al plan, mais_cto responde las tres preguntas criticas:

**1. Que falla primero si esta decision es incorrecta?**

El fallo principal seria en escenario multi-proceso (Node.js cluster). Cada worker tendria su propio `InMemoryCache` con metricas ligeramente distintas. El cliente podria ver fluctuaciones artefactuales al hacer round-robin entre workers. Mitigacion documentada: el plan incluye un comentario explicito `// ASSUMPTION[CLUSTER-01]` en el codigo y la condicion de revision (migrar a RedisCache).

**2. Hay dependencias ocultas entre las tareas de los agentes?**

Si. La interfaz `CachePort` debe existir antes de que cualquier consumidor la use. El orden de entrega es:
1. Primero: definir `CachePort` (interfaz TypeScript).
2. Segundo: implementar `InMemoryCache`.
3. Tercero: integrar en el handler de `GET /api/system/metrics`.
4. Paralelo: tests unitarios de `InMemoryCache` (pueden escribirse contra la interfaz mock).

**3. Que debe secuenciarse vs paralelizarse?**

- Secuencial: interfaz -> implementacion -> integracion (dependencias de tipo).
- Paralelo: tests unitarios y tests de integracion pueden correr concurrentemente tras la implementacion.

---

## Decisiones Tecnicas

### DT-01: CachePort como interfaz TypeScript — no implementacion directa

**Rationale**: Principio hexagonal de MAIS+. El handler de metricas depende de la abstraccion `CachePort`, no de `Map` directamente. Cuando se necesite migrar a Redis (escala multi-instancia), se implementa `RedisCache implements CachePort` sin modificar los consumidores.

**Alternativa rechazada**: `Map` raw directamente en el handler. Rechazada porque viola ports/adapters y hace el test doble trivial imposible sin monkey-patching.

### DT-02: Background collector con setInterval — no cache on-demand puro

**Rationale**: Desacopla la frecuencia de coleccion OS del numero de clientes concurrentes. Con N clientes haciendo polling cada 3s, el servidor hace exactamente 1 llamada OS cada 3s independientemente de N. Sin background collector, cada request de cada cliente dispara una llamada OS.

**Alternativa rechazada**: Cache on-demand puro (colectar solo cuando llega un request y el cache esta expirado). En burst de requests simultaneos, multiples requests podrian llegar antes de que el primer colector termine, resultando en multiples llamadas OS en paralelo (thundering herd). El background collector elimina este riesgo.

### DT-03: TTL de 2500ms — conservador respecto al intervalo de polling de 3000ms

**Rationale**: El TTL del cache (2500ms) es intencionalmente menor que el intervalo de polling del cliente (3000ms). Esto garantiza que cuando el cliente hace su request en t=3000ms, el cache ya fue invalidado y el background collector ya ha actualizado el dato (en t=3000ms). El cliente nunca ve datos mas viejos que un ciclo de polling.

**Formula**: `TTL_cache = polling_interval * 0.83` (factor de seguridad 17%).

**Nota**: Con el background collector activo, el TTL es una red de seguridad adicional, no el mecanismo primario de actualizacion. El dato se actualiza en background cada 3s independientemente del TTL.

---

## Arquitectura

### Diagrama: Caching Layer — InMemoryCache + CachePort

```
 CLIENT BROWSER (N tabs)                NODE.JS SERVER PROCESS
 +---------------------------+          +--------------------------------+
 |                           |          |                                |
 |  [CpuRing.svelte]         |          |  [MetricsRouter]               |
 |  setInterval(poll, 3000)  |  HTTP    |  GET /api/system/metrics       |
 |         |                 +--------->+       |                        |
 |         v                |  <200 ms |       v                        |
 |  GET /api/system/metrics  |<---------+  [MetricsService]              |
 |                           |   JSON   |       |                        |
 |  [Tab 2], [Tab 3], ...    |          |       | depends on (port)      |
 |  (same endpoint, N times) |          |       v                        |
 +---------------------------+          |  <<interface>> CachePort       |
                                        |  + get(key): T | null          |
                                        |  + set(key, value, ttlMs)      |
                                        |  + invalidate(key)             |
                                        |       |                        |
                                        |       | implements             |
                                        |       v                        |
                                        |  [InMemoryCache]               |
                                        |  - store: Map<string,Entry>    |
                                        |  - Entry: {value, expiresAt}   |
                                        |       |                        |
                                        |       | reads from             |
                                        |       v                        |
                                        |  [BackgroundCollector]         |
                                        |  setInterval(3000ms)           |
                                        |       |                        |
                                        |       | writes 'metrics:latest'|
                                        |       v                        |
                                        |  cache.set(                    |
                                        |    'metrics:latest',           |
                                        |    { cpu, ram, disk, uptime }, |
                                        |    2500  // TTL ms             |
                                        |  )                             |
                                        |       |                        |
                                        |       | calls OS APIs          |
                                        |       v                        |
                                        |  [SystemMetricsAdapter]        |
                                        |  os.cpus(), os.freemem(),      |
                                        |  os.totalmem(), diskusage()    |
                                        +--------------------------------+

 DATA FLOW (request path):
 +-----------------------------------------------------------------+
 | t=0ms:  Client GET /api/system/metrics                         |
 | t=0ms:  MetricsService -> CachePort.get('metrics:latest')      |
 | t=0ms:  InMemoryCache: Map lookup O(1) ~0.01ms                 |
 | t=0ms:  HIT -> return cached JSON (if within TTL)             |
 | t=0ms:  MISS (cold start) -> SystemMetricsAdapter.collect()   |
 |         -> cache.set('metrics:latest', data, 2500)             |
 | <1ms:   Response: 200 OK {cpu, ram, disk, uptime}              |
 +-----------------------------------------------------------------+

 BACKGROUND COLLECTOR (independent of request path):
 +-----------------------------------------------------------------+
 | t=0ms:    Startup: collect() -> cache.set() [warm cache]       |
 | t=3000ms: setInterval fires -> collect() -> cache.set()        |
 | t=6000ms: setInterval fires -> collect() -> cache.set()        |
 | t=Nms:    ... (perpetual, 1 OS call per 3s regardless of N     |
 |           concurrent clients)                                   |
 +-----------------------------------------------------------------+

 FUTURE MIGRATION PATH (if multi-instance needed):
 +-----------------------------------------------------------------+
 | [InMemoryCache] --swap--> [RedisCache implements CachePort]    |
 | MetricsService: ZERO changes (depends on CachePort interface)  |
 | BackgroundCollector: ZERO changes                               |
 | MetricsRouter: ZERO changes                                     |
 +-----------------------------------------------------------------+
```

### Estructura de archivos

```
webos/
  server/
    cache/
      CachePort.ts          -- interfaz (port)
      InMemoryCache.ts      -- implementacion (adapter)
    metrics/
      MetricsService.ts     -- consume CachePort
      SystemMetricsAdapter.ts -- llamadas OS
      BackgroundCollector.ts -- setInterval wrapper
    routes/
      metrics.ts            -- GET /api/system/metrics (existente, conectar a MetricsService)
  __tests__/
    cache/
      InMemoryCache.test.ts
    metrics/
      MetricsService.test.ts
      BackgroundCollector.test.ts
```

---

## Asignacion de Agentes

### mais_back_one — Backend Implementation

**Files**:
- `webos/server/cache/CachePort.ts` (nueva — interfaz)
- `webos/server/cache/InMemoryCache.ts` (nueva — implementacion)
- `webos/server/metrics/MetricsService.ts` (nueva — servicio que usa CachePort)
- `webos/server/metrics/SystemMetricsAdapter.ts` (nueva — wrapper OS calls)
- `webos/server/metrics/BackgroundCollector.ts` (nueva — setInterval lifecycle)
- `webos/server/routes/metrics.ts` (modificar — conectar a MetricsService)

**Tasks**:
1. Definir interfaz `CachePort<T>` con metodos `get`, `set`, `invalidate`.
2. Implementar `InMemoryCache` con Map interno, TTL por entrada, y limpieza automatica.
3. Implementar `SystemMetricsAdapter` que envuelve `os.cpus()`, `os.freemem()`, etc.
4. Implementar `BackgroundCollector` con `start(intervalMs)` / `stop()` y manejo de errores.
5. Implementar `MetricsService` que inyecta `CachePort` y `SystemMetricsAdapter`.
6. Conectar `MetricsService` al handler de `GET /api/system/metrics`.
7. Inicializar `BackgroundCollector` en el startup del servidor.

**Observable DoD**:
- `GET /api/system/metrics` responde en <10ms con datos frescos (verificable con `curl -w "%{time_total}" http://localhost:PORT/api/system/metrics`).
- Con 10 requests simultaneos (burst test), el servidor realiza exactamente 1 llamada OS por ciclo de 3s (verificable con log de MetricsService que cuenta `collect()` calls).
- `InMemoryCache.get()` retorna `null` despues de TTL expirado (verificable con test unitario).
- Cero dependencias externas nuevas en `package.json` (verificable con `git diff package.json`).

### mais_qa_one — Test Suite

**Files**:
- `webos/__tests__/cache/InMemoryCache.test.ts` (nueva)
- `webos/__tests__/metrics/MetricsService.test.ts` (nueva)
- `webos/__tests__/metrics/BackgroundCollector.test.ts` (nueva)

**Tasks**:
1. Unit tests de `InMemoryCache`: get hit, get miss, get after TTL expiry, set overwrite, invalidate.
2. Unit tests de `MetricsService`: cache hit retorna sin llamar adapter, cache miss llama adapter y actualiza cache.
3. Unit tests de `BackgroundCollector`: start/stop lifecycle, error en collect no rompe el intervalo.
4. Integration test: `GET /api/system/metrics` retorna estructura correcta de campos.

**Observable DoD**:
- `npm test` pasa con 0 fallos.
- Coverage de `InMemoryCache` >= 80% (lineas).
- Coverage de `MetricsService` >= 70% (lineas).
- Al menos 1 test verifica el path de cache miss (cold start).
- Al menos 1 test verifica que el cache expira correctamente tras TTL.

### mais_front_master — Frontend Validation (review only)

**Files**:
- `webos/src/apps/system-monitor/CpuRing.svelte` (review, no changes expected)
- `webos/src/shell/TopPanel.ts` (review, no changes expected)

**Tasks**:
1. Verificar que `GET /api/system/metrics` sigue retornando los mismos campos que espera `CpuRing.svelte` (`cpu`, `cpuCores`, `memoryTotal`, `memoryUsed`, etc.).
2. Confirmar que no hay cambios en el contrato HTTP que rompan el polling existente.
3. Si se detecta un cambio de contrato: BLOCK y notificar a mais_back_one.

**Observable DoD**:
- `CpuRing.svelte` sigue funcionando sin modificaciones (smoke test: arrancar el servidor, abrir el dashboard, verificar que el ring muestra datos reales).
- No hay changes en `CpuRing.svelte` ni `TopPanel.ts` (verificable con `git diff`).

---

## Riesgos

| ID | Riesgo | Probabilidad | Impacto | Mitigacion | Trigger condition |
|----|--------|-------------|---------|------------|-------------------|
| R-01 | Cache stale si BackgroundCollector lanza excepcion silenciosa | MEDIA | HIGH | Loggear cada error en `collect()`, con nivel ERROR y campo `correlation_id`. El cache sigue sirviendo el ultimo dato valido. | Error rate de BackgroundCollector > 3 fallos consecutivos |
| R-02 | Memory leak si `InMemoryCache` se usa para keys ilimitadas por otros modulos | BAJA | MEDIUM | CachePort encapsula el Map. El unico consumer documentado es MetricsService con key fija `'metrics:latest'`. Documentar en JSDoc que el store es bounded. | `process.memoryUsage().heapUsed` crece mas de 50MB sobre baseline |
| R-03 | Inconsistencia en modo cluster (futuro) | BAJA | MEDIUM | Documentar `ASSUMPTION[CLUSTER-01]` en `InMemoryCache.ts`. La condicion de migracion a `RedisCache` esta definida en el [DECISION]. | Deployment en cluster Node.js (N > 1 workers) |
| R-04 | Cold start en primer request antes del primer tick del BackgroundCollector | ALTA | LOW | `BackgroundCollector.start()` ejecuta una coleccion inicial sincrona en startup antes de iniciar el intervalo. El cache esta caliente desde el primer request. | Primer request llega antes de t=3000ms desde startup (siempre) |
| R-05 | Breaking change en contrato de `GET /api/system/metrics` | BAJA | HIGH | mais_front_master verifica contrato antes de merging. Tests de integracion validan estructura de respuesta. | Cualquier cambio en los campos retornados por MetricsService |

---

## Definition of Done — Council

- [ ] `discussion.md` tiene [CONSENSO], [DIVERGENCIA], [DECISION] con decision especifica (no "it depends").
- [ ] `plan.md` tiene Decisiones Tecnicas (min 3), Arquitectura con diagrama ASCII, Asignacion de Agentes con DoD observable por agente, y tabla de Riesgos.
- [ ] Cada agente asignado tiene: files, tasks, y DoD observable con comando de verificacion.
- [ ] El diagrama ASCII muestra el flujo completo: cliente -> handler -> CachePort -> InMemoryCache -> BackgroundCollector -> OS.
- [ ] La condicion de migracion a Redis esta documentada explicitamente.
- [ ] ASSUMPTION[CLUSTER-01] esta documentada.
- [ ] Cero referencias a "it depends" o decisiones ambiguas en [DECISION].

---

*council-caching-20260306-eval3 | mais_cto | 2026-03-06*
