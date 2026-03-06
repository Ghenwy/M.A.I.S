# council-caching-20260306-eval3 — Discussion

**Topic**: Redis vs in-memory Map vs localStorage para cachear metricas del sistema (CPU, RAM, disk) en el dashboard de MAIS+. Polling cada 3s. Server: Node.js.

**Council ID**: council-caching-20260306-eval3
**Date**: 2026-03-06

---

## Frontend Position

**Agent**: mais_front_master
**Domain**: Frontend / UX / State management

### Step-by-step reasoning

**1. Core problem from a frontend/UX perspective**

El dashboard de MAIS+ consume metricas en tiempo cuasi-real (CPU, RAM, disk) con polling cada 3s. El frontend necesita:
- Renderizado reactivo sin lag perceptible (threshold UX: <100ms entre dato disponible y render).
- Gestion de estado local que no genere re-renders innecesarios.
- Comportamiento predecible en tabs multiples, recargas de pagina y desconexiones de red.

El cache no es solo un detalle de servidor — afecta directamente la arquitectura del componente que consume los datos.

**2. Constraints de componente, estado y performance**

- El componente CpuRing.svelte (existente) ya tiene su propio polling a `GET /api/system/metrics`. Cualquier cache server-side debe ser transparente a este contrato.
- localStorage tiene limite de ~5MB y es sincrono en escritura — bloqueante en el hilo principal si se usa para datos frecuentes.
- localStorage NO esta disponible en Web Workers ni en contextos SSR. Si algun modulo del dashboard corre en worker, esto es un bloqueante directo.
- In-memory Map en el servidor elimina latencia de red hacia Redis, lo que reduce el tiempo de respuesta de `GET /api/system/metrics` significativamente (Redis: ~0.5-2ms RTT; local Map: ~0.01ms).

**3. Propuesta desde frontend**

**Recomendacion: In-memory Map en el servidor Node.js**, con TTL de 2.5s (menor que el intervalo de polling de 3s para evitar servir datos expirados).

Razon: el frontend ya tiene un contrato establecido con `GET /api/system/metrics`. Un cache transparente en el servidor que sirva el dato mas reciente sin hit adicional a OS/sistema es la solucion de menor friccion. El frontend no necesita saber nada del cache.

**4. Top 3 riesgos frontend y mitigaciones**

| Riesgo | Descripcion | Mitigacion |
|--------|-------------|------------|
| Dato stale visible | Si el cache tiene TTL > intervalo polling, el usuario ve datos desactualizados | TTL cache = 2.5s < 3s polling; o TTL = 0 (cache solo para burst de requests simultaneos) |
| localStorage bloqueante | Escrituras sync en hilo principal generan jank visible en animaciones del ring | NO usar localStorage para datos de metricas. Reservarlo para preferencias de usuario (tema, layout) |
| Multiple tabs compitiendo | Cada tab abre su propio polling al servidor, multiplicando carga | Cache server-side absorbe rafagas de multiples clientes sin cambios en frontend |

**5. Tension con backend o arquitectura**

- Redis introduce una dependencia de infraestructura externa que el equipo de backend debe gestionar. Desde frontend, el contrato es identico — pero si Redis cae, `GET /api/system/metrics` puede fallar o degradarse si no hay fallback.
- localStorage como cache de metricas crea estado de sesion fragmentado: cada browser tab tiene su propio "cache" desincronizado. No escala con multiples monitores abiertos.
- La decision de cache no deberia cambiar el contrato HTTP de la API — es un detalle de implementacion interna del servidor.

**Posicion final**: In-memory Map, TTL corto (2.5s), transparente al cliente. Rechazar localStorage para metricas de sistema.

---

## Backend Position

**Agent**: mais_back_master
**Domain**: API / Data / Performance / Contracts

### Step-by-step reasoning

**1. Core problem desde perspectiva API/datos**

Las metricas del sistema (CPU, RAM, disk) se obtienen invocando llamadas al OS mediante APIs nativas de Node.js (`os` module) o herramientas de sistema (`/proc`, `systeminformation`, etc.). Estas llamadas tienen un costo:
- CPU usage: requiere dos muestras separadas por ~100ms para calcular porcentaje real.
- Disk I/O: syscalls que pueden bloquear brevemente.
- RAM: barata, basicamente `os.freemem()` / `os.totalmem()`.

Con polling de 3s desde el cliente, si hay N clientes conectados, se ejecutan N llamadas OS por segundo. Sin cache, esto escala linealmente con usuarios concurrentes.

**2. Constraints de modelo de datos, performance y contratos**

- El dato es efimero: las metricas del sistema de hace 2-3s son suficientemente precisas para un dashboard de monitoreo. No hay necesidad de persistencia.
- El dato es compartido: todos los clientes del dashboard ven las mismas metricas del mismo servidor. No hay personalizacion por usuario.
- El contrato actual es `GET /api/system/metrics` -> JSON con campos `cpu`, `cpuCores`, `memoryTotal`, `memoryUsed`, `diskTotal`, `diskUsed`, `uptime`. Este contrato NO debe cambiar.
- El servidor es un proceso Node.js single-process (por lo que se puede inferir del codebase). No hay cluster multi-proceso que requiera estado compartido entre workers.

**3. Propuesta desde backend**

**Recomendacion: In-memory Map en el servidor Node.js**, con patron de cache con revalidacion en background.

Implementacion concreta:
```
const metricsCache = new Map();
const CACHE_TTL_MS = 2500;

// Background collector — no bloquea requests
setInterval(async () => {
  const metrics = await collectSystemMetrics();
  metricsCache.set('latest', { data: metrics, ts: Date.now() });
}, 3000);

// Handler API — sirve desde cache, O(1)
GET /api/system/metrics:
  const cached = metricsCache.get('latest');
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data; // hit
  }
  // cold start: collect on-demand, update cache
  const fresh = await collectSystemMetrics();
  metricsCache.set('latest', { data: fresh, ts: Date.now() });
  return fresh;
```

Este patron desacopla la recoleccion del serving: el polling del cliente siempre recibe respuesta inmediata, y la carga OS es constante independientemente del numero de clientes.

**4. Top 3 riesgos backend y mitigaciones**

| Riesgo | Descripcion | Mitigacion |
|--------|-------------|------------|
| Cache frio en arranque | Primeros N requests antes del primer interval hit llaman OS directamente | Inicializar cache en startup con primera coleccion sincrona |
| Memoria sin bound | Map crece si se añaden multiples keys sin limpiar | Solo almacenar key `'latest'` — tamano constante O(1) |
| Multi-proceso (cluster) | Si se escala a cluster Node, cada worker tiene su propio Map — inconsistencia entre workers | Para este caso de uso (dashboard single-server), no aplica. Documentar como ASSUMPTION |

**Por que NO Redis**:
- Redis requiere proceso externo, conexion de red (localhost pero aun RTT), gestion de reconexion, serialization/deserialization de JSON.
- Para un dato que se actualiza cada 3s y pesa <1KB, Redis añade complejidad sin beneficio medible.
- El unico caso donde Redis escala mejor es multi-servidor (N instancias de la app). El codebase actual es single-instance.

**Por que NO localStorage**:
- localStorage es del cliente, no del servidor. No reduce carga de OS en el servidor.
- Crea inconsistencia: cada cliente cachea su propia version del dato. Si se usan para reducir requests, el servidor pierde visibilidad del estado real.
- Propension a datos stale en tabs que no se han refrescado.

**5. Tension con frontend o arquitectura**

- Si el frontend implementa un cache client-side agresivo (localStorage o in-memory en el bundle), el servidor no puede garantizar frescura de datos. El cache correcto esta en el servidor.
- Si en el futuro se añaden WebSockets (push en lugar de polling), el cache server-side sigue siendo valido: el background collector puede emitir eventos en lugar de esperar requests.

**Posicion final**: In-memory Map con background collector en Node.js. Redis solo si se escala a multi-instancia (no es el caso actual).

---

## Tech Excellence Position

**Agent**: mais_tech_excell
**Domain**: Architecture / Tech debt / Testability / Maintainability

### Step-by-step reasoning

**1. Core problem desde calidad tecnica**

La decision de caching para metricas de sistema parece simple, pero establece un patron arquitectonico que se replicara. Si se elige mal:
- Redis se convierte en dependencia de infraestructura para un caso de uso que no lo justifica.
- localStorage crea acoplamiento entre logica de presentacion y logica de datos en el cliente.
- In-memory Map bien implementado es la solucion de menor superficie de error.

La pregunta real es: ¿cual es el modelo de ciclo de vida de este dato? Efimero, compartido, de alta frecuencia, baja precision requerida. Eso define la estrategia.

**2. Riesgos de arquitectura y tech debt**

**Redis como over-engineering**:
- Introduce un nuevo punto de fallo: si Redis no esta disponible en desarrollo, el servidor falla o degrada.
- Require gestion de configuracion adicional (host, port, auth, reconnect strategy).
- La abstraccion de cache correcta para este caso NO necesita persistencia ni pub/sub ni TTL gestionado externamente.
- Si se elige Redis ahora por "escalabilidad futura", se esta pagando complejidad por un problema hipotetico.

**localStorage como category error**:
- localStorage es storage de cliente para datos de sesion de usuario. Usarlo para metricas de sistema es un error categorico de diseno.
- No aporta nada al servidor (no reduce carga OS).
- Crea un segundo "source of truth" fragmentado: servidor tiene metricas, cada cliente tiene su version cacheada.
- Imposible testear con unit tests de servidor — la logica de cache queda en el browser, fuera del alcance de la suite de tests de Node.

**In-memory Map como decision correcta**:
- Cero dependencias externas. El test suite de Node.js puede verificar el comportamiento de cache con mocks puros.
- Patron explicitamente documentado en Node.js para caching de datos de corta vida.
- El refactor a Redis (si llega a necesitarse) es un cambio de una sola funcion: el Map se reemplaza por un cliente Redis con la misma interfaz.
- El TTL puede gestionarse con Date.now() — no se necesita una libreria externa.

**3. Propuesta desde tech excellence**

**Recomendacion: In-memory Map con interfaz CachePort (hexagonal)**.

La clave arquitectonica: definir una interfaz `CachePort` con metodos `get(key)` / `set(key, value, ttl)`. La implementacion concreta es `InMemoryCache`. Si en el futuro se necesita Redis, se implementa `RedisCache` con la misma interfaz sin cambiar los consumidores.

```typescript
interface CachePort {
  get<T>(key: string): T | null;
  set<T>(key: string, value: T, ttlMs: number): void;
  invalidate(key: string): void;
}

class InMemoryCache implements CachePort {
  private store = new Map<string, { value: unknown; expiresAt: number }>();
  get<T>(key: string): T | null { ... }
  set<T>(key: string, value: T, ttlMs: number): void { ... }
  invalidate(key: string): void { ... }
}
```

Esto garantiza:
- Testabilidad: mock trivial de CachePort en tests unitarios.
- Reemplazabilidad: swap a Redis sin tocar los consumidores.
- Cero over-engineering: hoy se entrega `InMemoryCache`, manana se puede entregar `RedisCache`.

**4. Top 3 riesgos de maintainability, scalability, testability**

| Riesgo | Descripcion | Impacto | Mitigacion |
|--------|-------------|---------|------------|
| Sin interfaz: acoplamiento directo | Codigo que usa `Map.get/set` directamente no se puede mockear ni swapear | HIGH | Definir CachePort antes de cualquier implementacion |
| TTL incorrecto: datos stale | Si TTL > polling interval, usuarios ven datos desactualizados en periodos de carga alta | MEDIUM | TTL = 2500ms (conservador respecto a 3000ms de polling) |
| Memory leak si crece el keyspace | Si otros modulos empiezan a usar el mismo Map para otros datos sin TTL | LOW | CachePort encapsula el store; politica de limpieza en el setter |

**5. Tension entre dominios**

- Backend quiere la solucion mas simple posible (Map raw). Tech Excellence añade la interfaz CachePort para reemplazabilidad futura. Esta tension es sana: la interfaz tiene costo zero en implementacion pero da flexibilidad real.
- Frontend quiere transparencia total (que el cache no cambie el contrato HTTP). Eso esta garantizado con cualquiera de las tres opciones — pero In-memory Map es el que tiene menos riesgo de introducir latencia o errores en el contrato.
- La tension principal es: ¿implementamos la abstraccion ahora (CachePort) o esperamos? La posicion de Tech Excellence es clara: la abstraccion cuesta 20 lineas de TypeScript y previene refactors dolorosos.

**Posicion final**: In-memory Map implementado como `InMemoryCache` que satisface una interfaz `CachePort`. Rechazar Redis (over-engineering) y localStorage (category error).

---

## [CONSENSO]

**Agent**: mais_cto (Challenger)

**Hechos compartidos y no-negociables identificados por los tres Masters**:

1. **Dato efimero y compartido**: Las tres posiciones coinciden en que las metricas del sistema son datos de corta vida (<3s relevancia), identicos para todos los clientes del mismo servidor. No hay personalizacion por usuario ni necesidad de persistencia.

2. **localStorage es un error categorico**: Unanimidad total. localStorage es storage de cliente para preferencias de usuario. Usarlo para metricas de sistema crea un second source of truth fragmentado, no reduce carga OS en el servidor, es imposible de testear en el lado servidor, y crea inconsistencia entre tabs. RECHAZADO por los tres agentes.

3. **Redis es over-engineering para el caso actual**: Los tres agentes convergen en que Redis introduce complejidad de infraestructura (proceso externo, configuracion, reconexion, serialization) que no esta justificada para un servidor Node.js single-instance con datos de <1KB que cambian cada 3s. El unico caso valido de Redis seria multi-instancia, que no es el escenario actual.

4. **El contrato HTTP existente no debe cambiar**: `GET /api/system/metrics` sigue siendo el mismo endpoint. El cache es un detalle interno del servidor invisible al cliente.

5. **TTL del cache debe ser menor que el intervalo de polling**: Para que el cliente nunca reciba datos mas antiguos que el intervalo de polling (3s), el TTL del cache debe ser <= 2500ms.

6. **Carga OS debe desacoplarse del numero de clientes**: El patron de background collector (setInterval en el servidor) desacopla la frecuencia de coleccion de metricas del numero de clientes concurrentes. Esto es no-negociable para cualquier volumen de usuarios.

---

## [DIVERGENCIA]

**Punto de divergencia 1: Abstraccion vs implementacion directa**

| Agente | Posicion | Razon |
|--------|----------|-------|
| mais_back_master | Map directo, sin interfaz adicional | Minima complejidad, maxima legibilidad inmediata |
| mais_tech_excell | CachePort interfaz + InMemoryCache class | Reemplazabilidad futura, testabilidad por mockeo |
| mais_front_master | Indiferente a la implementacion interna | Solo importa que el contrato HTTP no cambie |

**Analisis del conflicto**: Esta es la divergencia real y relevante. Backend prioriza simplicidad presente. Tech Excellence prioriza flexibilidad futura. La diferencia en LOC es minima (~20 lineas de interfaz). El costo de NO tener la interfaz es: cuando se decida migrar a Redis (o cualquier otro backend de cache), todos los consumidores del Map deben reescribirse. Con CachePort, solo cambia la implementacion concreta.

**Evaluacion contra principios MAIS+**: Clean Architecture + hexagonal exige ports y adapters para dependencias de infraestructura. Un cache de datos es una dependencia de infraestructura. La interfaz CachePort es la decision alineada con el framework.

**Punto de divergencia 2: Inicializacion del cache**

| Agente | Posicion |
|--------|----------|
| mais_back_master | Background collector con init en startup |
| mais_tech_excell | Init en startup + coleccion on-demand como fallback |
| mais_front_master | No opina (detalle de servidor) |

**Analisis**: La diferencia es menor. Ambas posiciones convergen en que el cache debe estar caliente en el primer request. La implementacion de mais_back_master (setInterval + cold-start fallback) es suficiente.

---

## [DECISION]

**Agent**: mais_cto (Challenger — Vicente)

### Decision: In-memory Map implementado como InMemoryCache con interfaz CachePort

**Opcion elegida**: In-memory Map en Node.js, encapsulado en una clase `InMemoryCache` que implementa la interfaz `CachePort`.

**Razon de la eleccion**:

1. **Redis RECHAZADO**: Over-engineering para single-instance. Introduce proceso externo, latencia de red (aunque sea loopback), gestion de reconexion, serialization de JSON, y un punto de fallo adicional. El beneficio (cache compartido entre instancias) no aplica al caso actual. Costo de oportunidad: tiempo de setup y mantenimiento que no entrega valor.

2. **localStorage RECHAZADO**: Error categorico de diseno. Es storage de cliente para estado de sesion de usuario, no para metricas de sistema. No reduce carga en el servidor. Crea inconsistencia entre tabs. Imposible de testear en el lado servidor. Rechazado unanimemente.

3. **In-memory Map ELEGIDO** porque:
   - Cero dependencias externas. Funciona en cualquier entorno Node.js sin setup adicional.
   - Latencia de acceso O(1), ~0.01ms — sin overhead de red ni serialization.
   - El background collector `setInterval(collectMetrics, 3000)` mantiene el cache caliente.
   - La interfaz CachePort garantiza reemplazabilidad futura: si en 6 meses se necesita Redis (escala multi-instancia), se implementa `RedisCache extends CachePort` sin cambiar los consumidores.
   - Testeable: `InMemoryCache` puede mockearse trivialmente en tests unitarios.
   - Alineado con principios MAIS+: Clean Architecture / Hexagonal (ports + adapters).

**Alternativas rechazadas documentadas**:
- Redis: viable si se escala a multi-instancia, pero ese problema no existe hoy. Decision: DEFER.
- localStorage: rechazado permanentemente para este caso de uso.
- Map raw sin interfaz: rechazado porque viola el principio de ports/adapters del framework MAIS+.

**Condicion de revision**: Si en el futuro el servidor MAIS+ corre en modo cluster (>1 proceso Node.js), se implementa RedisCache con la misma interfaz CachePort sin modificar los consumidores.

**Riesgos aceptados**:
- En modo cluster futuro, cada proceso tendra su propio InMemoryCache con metricas ligeramente diferentes (cada proceso mide su propia carga). Esto es aceptable para un dashboard de monitoreo — se documenta como ASSUMPTION[CLUSTER-01].
- El cache se pierde en cada restart del proceso. Dado el TTL corto (2500ms), el impacto es exactamente 1 ciclo de polling sin datos cacheados. Aceptable.

**DECISION FINAL: In-memory Map (InMemoryCache + CachePort) en Node.js.**
