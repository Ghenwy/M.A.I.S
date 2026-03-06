# Debate Tecnico: Estrategia de Cache para Metricas del Sistema

## Contexto

- **Que se cachea**: CPU%, RAM (usado/total/libre), disk (usado/total), loadAvg, uptime, cpuCores, cpuModel
- **Frecuencia de polling**: 3 segundos (setInterval en MetricsService singleton)
- **Consumidores actuales**: TopPanel (mini ring CPU), VitalsBar (dashboard pills CPU+RAM)
- **Runtime del servidor**: Node.js + Vite plugin server
- **Stack cliente**: Svelte 5 + TypeScript (browser)
- **Patron actual**: `MetricsServiceClass.lastMetrics` — Map implicito en memoria de proceso Node.js

---

## Opcion A: In-Memory Map (estado actual, con refinamiento)

### Como funciona ahora
`MetricsService` es un singleton en el proceso Node.js. El campo `lastMetrics` almacena el ultimo snapshot. El cliente hace fetch a `/api/system/metrics`, el server obtiene las metricas del SO y responde. No hay cache real; cada peticion ejecuta la lectura del SO (cpu, mem, disk via `os` module).

### Propuesta refinada
Introducir un cache TTL en el server-side: una variable de modulo que guarda `{ data, expiresAt }`. Si la peticion llega antes de que expire el TTL (ej. 2.5s), se devuelve el valor cacheado sin volver a leer el SO.

### Ventajas
- Zero dependencias externas. El proyecto ya no usa Redis ni ninguna dependencia de infraestructura.
- Latencia minima: acceso O(1) en memoria del mismo proceso.
- Sin coste operativo: no hay daemon que gestionar, sin puertos abiertos, sin autenticacion.
- Adecuado para el volumen: los datos son ~200 bytes por snapshot, 3s de TTL.
- Alineado con el patron actual: `MetricsServiceClass` ya actua como cache de lectura en el cliente.
- Restart recovery: las metricas son efimeras por naturaleza; perder el cache en restart no es un problema.

### Desventajas
- No compartible entre multiples procesos Node.js (irrelevante hoy, pero si el servidor escala horizontalmente, cada instancia tiene su propio estado).
- Sin persistencia: si el proceso muere, el ultimo snapshot se pierde (aceptable para metricas en vivo).
- Sin herramientas de inspeccion de cache en produccion.

### Metricas clave
- Memoria usada: ~1-2 KB (1 snapshot JSON)
- Latencia de hit: <0.1ms
- Latencia de miss: tiempo de lectura SO (~5-20ms)
- Overhead de implementacion: bajo (20-30 lineas)

---

## Opcion B: Redis

### Como funcionaria
El server Node.js escribe en Redis cada vez que refresca las metricas (cada 3s via cron/setInterval). Los endpoints de `/api/system/metrics` leen de Redis en lugar del SO. TTL configurado en 3-5s para auto-expirar.

### Ventajas
- Cache compartida entre multiples instancias Node.js (relevante en arquitecturas con load balancer).
- Herramientas de inspeccion nativas: `redis-cli KEYS *`, `MONITOR`, etc.
- Pub/Sub disponible: posibilidad de push a clientes via WebSocket sin polling.
- Persistencia opcional (RDB/AOF) si se necesita historial de metricas.
- TTL atomico garantizado por el servidor Redis.

### Desventajas
- Dependencia de infraestructura externa: requiere Redis instalado y corriendo (daemon + puerto 6379).
- Latencia de red adicional: ~0.1-1ms para conectar al socket local (minima pero real).
- Complejidad operativa: health check de Redis, reconexion en caida, configuracion de memoria, eviction policy.
- Overhead de dependencias en package.json: `ioredis` o `redis` npm (~100KB+ bundle impact en server).
- Overkill para el caso de uso: el payload son ~200 bytes a 3s de intervalo. Redis es una herramienta diseñada para throughput de decenas de miles de ops/segundo.
- El proyecto (webos/package.json) no tiene Redis en dependencias. Añadirlo es un cambio de arquitectura no trivial.
- Single point of failure adicional: si Redis cae, el servidor de metricas tambien falla (salvo implementar fallback).

### Cuando tiene sentido Redis
- Multiples instancias del servidor MAIS+ WebOS corriendo en paralelo.
- Necesidad de historial de metricas (time-series) mas alla del ultimo valor.
- Subscriptores en tiempo real via Pub/Sub sin polling HTTP.
- Metricas de agentes adicionales que justifiquen un store persistente.

---

## Opcion C: localStorage (browser)

### Como funcionaria
El cliente (Svelte/browser) guarda en `localStorage` el ultimo snapshot de metricas recibido. En recargas de pagina, muestra el valor cacheado mientras espera el primer poll del MetricsService.

### Ventajas
- Persistencia entre recargas de pestana: el usuario ve el ultimo valor conocido inmediatamente.
- Sin dependencia de servidor para la lectura inicial.
- Implementacion trivial: `localStorage.setItem('mais-metrics', JSON.stringify(data))`.

### Desventajas criticas
- **No resuelve el problema de caching de metricas en el servidor**: el polling al SO se sigue ejecutando en cada tick.
- **Datos obsoletos peligrosos**: si el usuario abre el dashboard 10 minutos despues, vera metricas viejas presentadas como actuales hasta que llega el primer poll (3s).
- **Sincronizacion entre pestanas**: multiple instancias del dashboard en distintas pestanas del mismo navegador pueden sobreescribirse la cache mutuamente.
- **Cuota limitada**: localStorage tiene un limite de ~5MB por origen. No es un problema para metricas pequeñas, pero es un constraint a considerar.
- **Contexto equivocado**: localStorage es un mecanismo de persistencia de estado de UI, no un cache de datos del servidor.
- **Seguridad**: localStorage es accesible desde cualquier script JS en el origen. Metricas del sistema (CPU, memoria del host) expuestas a XSS.
- **SSR incompatible**: si el dashboard se renderiza en servidor, `localStorage` no existe.

### Cuando tiene sentido localStorage
- Guardar preferencias de UI derivadas de metricas (umbrales de alerta, colores de threshold personalizados).
- Persistir el `sessionId` (ya implementado en VitalsBar via `sessionStorage`, que es correcto).
- Cache de valores de configuracion no criticos.

---

## Tabla Comparativa

| Criterio                  | In-Memory Map | Redis       | localStorage   |
|---------------------------|---------------|-------------|----------------|
| Complejidad de setup      | Baja          | Alta        | Baja           |
| Latencia de hit           | <0.1ms        | 0.1-1ms     | <0.1ms         |
| Dependencias nuevas       | Ninguna       | redis daemon + npm pkg | Ninguna |
| Compartible multi-proceso | No            | Si          | No (browser)   |
| Persistencia              | No            | Opcional    | Si (browser)   |
| Datos obsoletos en UI     | No            | No          | Si (riesgo)    |
| Apropiado para el caso    | Si            | Excesivo    | No             |
| Coste operativo           | Cero          | Medio       | Cero           |
| Implementacion estimada   | 30 min        | 3-4h        | 20 min         |
| Riesgo de regresion       | Bajo          | Medio       | Bajo-Medio     |

---

## Analisis de Patrones Actuales

El `MetricsService` del cliente ya implementa correctamente el patron publish-subscribe con cache en memoria:
- `lastMetrics` almacena el snapshot mas reciente.
- `subscribe()` notifica de inmediato con el valor cacheado si existe.
- El singleton evita multiples polls paralelos desde TopPanel y VitalsBar.

El gap real esta en el **lado del servidor**: cada llamada a `/api/system/metrics` ejecuta lecturas del SO (via `os.cpus()`, `os.freemem()`, etc.) sin cache. Bajo polling de 3s con dos suscriptores, eso son potencialmente 2 lecturas de SO por ciclo (si el fetch del cliente no se deduplica a nivel de request). El MetricsService ya resuelve la deduplicacion en el cliente (un solo poll compartido), pero el servidor podria beneficiarse de un TTL de cache propio.
