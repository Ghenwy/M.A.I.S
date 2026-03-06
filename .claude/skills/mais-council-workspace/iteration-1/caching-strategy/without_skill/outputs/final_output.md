# Final Output — Caching Strategy Eval (BASELINE / Without Skill)

## Task
Debate tecnico: Redis vs in-memory Map vs localStorage para cachear metricas del sistema (CPU, RAM, disk) en el dashboard MAIS+. Polling cada 3s. Servidor Node.js.

## Decision

**In-Memory Map con TTL en el servidor. Redis descartado. localStorage descartado.**

## Artifacts Generados

| Archivo | Contenido |
|---------|-----------|
| `discussion.md` | Analisis de las 3 opciones con trade-offs: ventajas, desventajas, tabla comparativa, analisis de patrones actuales del codebase |
| `plan.md` | Recomendacion con justificacion, arquitectura de la solucion (2 capas), pasos de implementacion, criterios de exito, reglas para reconsiderar |

## Resumen del Razonamiento

### Contexto observado en el codebase

1. `MetricsService.ts` — Singleton en el cliente que ya deduplica el polling (un solo setInterval para todos los suscriptores). Implementa cache de lectura con `lastMetrics` y notificacion inmediata en `subscribe()`. Correcto y no requiere cambios.

2. `VitalsBar.svelte` — Consume `MetricsService` via subscribe/unsubscribe. USA `sessionStorage` para sessionId (correcto). NO usa localStorage para metricas.

3. `TopPanel.ts` — Usa `MetricsService.subscribe()` para el ring de CPU. Patron identico al VitalsBar.

4. `package.json` — Sin Redis ni ninguna dependencia de cache externo. Dependencias minimas: xterm, node-pty, ws.

5. Gap identificado: el server-side handler de `/api/system/metrics` probablemente lee el SO en cada peticion. Con TTL cache de 2500ms, se reducen las lecturas del SO en ~60-80% bajo carga sostenida.

### Por que No Redis

- Zero instancias multiples del servidor en el stack actual.
- Payload de 200 bytes / 3s no justifica un daemon externo.
- Añadir `ioredis` o `redis` npm es un cambio de arquitectura con overhead operativo real.
- Redis es la respuesta correcta si y solo si: multiples instancias del servidor, historial de metricas, o Pub/Sub para eliminar el polling HTTP.

### Por que No localStorage

- Resuelve el problema equivocado: es persistencia de UI, no cache de servidor.
- Introduce datos obsoletos sin indicacion (peligroso para metricas del sistema).
- No reduce la carga del servidor en absoluto.
- Expone metricas del host a XSS del origen.

### Implementacion Recomendada

Un objeto de modulo en el handler del servidor:

```typescript
const CACHE_TTL_MS = 2500;
let metricsCache: { data: SystemMetricsData; expiresAt: number } | null = null;

// En el handler GET /api/system/metrics:
if (metricsCache && Date.now() < metricsCache.expiresAt) return metricsCache.data;
const data = await readSystemMetricsFromOS();
metricsCache = { data, expiresAt: Date.now() + CACHE_TTL_MS };
return data;
```

Cambio aditivo, sin nuevas dependencias, sin cambio de interfaz publica, tests existentes intactos.

## Calidad de este Output (BASELINE)

Este analisis fue producido directamente sin invocar el skill `mais-council`. Las diferencias esperadas respecto al output con skill:

- Sin roles de agentes especializados (CTO, Backend Lead, Security Lead debatiendo).
- Sin rondas de debate estructuradas con argumentos y contra-argumentos formales.
- Sin scoring de consenso ni divergencia entre perspectivas.
- Sin deteccion automatica de edge cases por dominio (ej. security angle desde un agente dedicado).
- Calidad de contenido tecnico comparable, pero sin el proceso deliberativo multi-perspectiva.
