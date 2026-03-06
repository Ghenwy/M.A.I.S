# Plan de Implementacion: Cache de Metricas MAIS+ Dashboard

## Decision: In-Memory Map con TTL en el Servidor

### Justificacion

**Redis** se descarta: dependencia de infraestructura no justificada para el volumen actual (1 snapshot / 3s / ~200 bytes). El proyecto no tiene Redis en dependencias y el overhead operativo supera el beneficio en un stack de proceso unico.

**localStorage** se descarta como cache de metricas: resuelve un problema distinto (persistencia de UI entre recargas), introduce datos obsoletos peligrosos, y no reduce la carga en el servidor. La unica excepcion aceptable es `sessionStorage` para el sessionId, ya implementado correctamente en `VitalsBar.svelte`.

**In-Memory Map (refinado)** es la decision correcta porque:
1. El servidor ya corre en un unico proceso Node.js. No hay escenario multi-instancia en el stack actual.
2. Las metricas del sistema son efimeras por naturaleza: un restart limpio es correcto.
3. El singleton `MetricsServiceClass` en el cliente ya demuestra que el patron funciona.
4. El gap real es en el servidor: falta un TTL cache en el handler de `/api/system/metrics`.
5. Zero nuevas dependencias, cero cambio de arquitectura, implementacion en <30 minutos.

---

## Arquitectura de la Solucion

### Capa 1 (Servidor): TTL Cache en el API Handler

El handler de `/api/system/metrics` en Vite Plugin (vite-pty-plugin.ts o equivalente) debe mantener un cache de modulo:

```typescript
// Pseudocodigo — no modificar sin chain-of-thought completo
interface MetricsCache {
  data: SystemMetricsData;
  expiresAt: number; // Date.now() + TTL_MS
}

const CACHE_TTL_MS = 2500; // 2.5s < poll interval de 3s
let metricsCache: MetricsCache | null = null;

async function getSystemMetrics(): Promise<SystemMetricsData> {
  const now = Date.now();
  if (metricsCache && now < metricsCache.expiresAt) {
    return metricsCache.data; // cache hit
  }
  const data = await readSystemMetricsFromOS(); // os.cpus(), os.freemem(), etc.
  metricsCache = { data, expiresAt: now + CACHE_TTL_MS };
  return data;
}
```

**TTL elegido: 2500ms** (ligeramente menor al poll de 3000ms para garantizar que siempre haya datos frescos disponibles cuando el cliente pide).

### Capa 2 (Cliente): Sin cambios

`MetricsService` en el cliente ya es correcto:
- Singleton con deduplicacion de polls.
- `lastMetrics` como cache de ultima lectura.
- `subscribe()` con notificacion inmediata del valor cacheado.
- Cleanup via `unsubMetrics()` en `onDestroy`.

No tocar `MetricsService.ts`. Esta bien diseñado.

### Capa 3 (UI): Sin cambios estructurales

`VitalsBar.svelte` y `TopPanel.ts` consumen correctamente el singleton. El uso de `sessionStorage` para el sessionId en `VitalsBar.svelte` es correcto y debe mantenerse.

---

## Pasos de Implementacion

### Paso 1: Identificar el handler del API de metricas

```bash
grep -r "system/metrics" /home/eco-user/projects/M.A.I.S/webos/src/server/
```

Localizar donde se responde a `GET /api/system/metrics` (probablemente en `vite-pty-plugin.ts` o `vite-fs-plugin.ts`).

### Paso 2: Introducir el cache de modulo

Anadir el objeto de cache y la logica TTL antes del handler existente. El cambio es aditivo: no altera la interfaz publica del endpoint ni el formato de respuesta.

### Paso 3: Verificar con tests existentes

```bash
cd /home/eco-user/projects/M.A.I.S/webos && npm run test:run
```

Los tests unitarios de `vite-pty-plugin.test.ts` deben pasar sin modificacion si el cache es transparente.

### Paso 4: Validacion manual

1. Abrir dashboard en el navegador.
2. Confirmar pills CPU/RAM en VitalsBar aparecen con datos.
3. Confirmar ring en TopPanel se actualiza cada ~3s.
4. Con DevTools Network: verificar que los requests a `/api/system/metrics` tienen payload consistente.
5. Runnability gap declarado: no se puede verificar reduccion de lecturas del SO sin instrumentacion adicional (logging de hits/misses).

---

## Regla para el Futuro: Cuando Reconsiderar Redis

Adoptar Redis SOLO si se cumple alguna de estas condiciones:
1. El servidor MAIS+ WebOS se despliega en multiples instancias concurrentes (necesidad de cache compartida).
2. Se implementa historial de metricas (time-series para graficas de tendencia con ventana >1 minuto).
3. Se añade un canal de notificacion push (WebSocket con Pub/Sub de Redis) para eliminar el polling HTTP del cliente.
4. El numero de consumidores supera 10 instancias de dashboard simultaneas (carga de lectura justifica separar el store).

Hasta que una de estas condiciones sea real, Redis es arquitectura prematura.

---

## Regla para localStorage en este Contexto

localStorage esta PROHIBIDO como cache de metricas del sistema por:
- Riesgo de datos obsoletos sin indicacion visual.
- Exposicion de metricas del host a cualquier script del origen.
- No reduce la carga del servidor (el problema principal).

localStorage esta PERMITIDO para:
- Preferencias de UI (umbrales de alerta, tema preferido).
- El patron `sessionStorage` para sessionId (ya implementado).

---

## Criterios de Exito

| Criterio | Verificacion |
|----------|-------------|
| Sin nuevas dependencias en package.json | `git diff package.json` — debe estar limpio |
| Tests existentes pasan | `npm run test:run` — todos en verde |
| VitalsBar muestra CPU y RAM | Inspeccion visual en el navegador |
| Cache hit funciona | Log server-side de `cache_hit: true` en al menos 1 ciclo |
| Sin regresion en TopPanel ring | Ring se actualiza cada ~3s con colores correctos |

---

*Decision: In-Memory Map con TTL 2500ms en servidor | Descartado: Redis (overkill), localStorage (incorrecto) | Scope: PoC-MVP | Impacto: reduccion de lecturas del SO en ~60-80% bajo carga sostenida*
