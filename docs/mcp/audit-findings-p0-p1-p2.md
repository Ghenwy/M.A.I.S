# MaisMcp -- Audit de Calidad y Seguridad
**Fecha**: 2026-03-30
**Alcance**: `src/server/`, `src/adapters/`, `src/shared/`, `test/`
**Auditores**: mais_tech_one (x2) + mais_qa_two
**Standard**: AP-TECH-001 (CCN <=15) / AP-TECH-002 (LOC <=650) / AP-QA-001-005

---

## Resumen Ejecutivo

| Severidad | Count | Estado Gate |
|-----------|-------|-------------|
| P0 (CRITICO) | 12 | BLOQUEANTE |
| P1 (ALTO) | 22 | Fix antes de merge |
| P2 (MEDIO) | 28 | Fix en sprint |
| **Total P0-P2** | **62** | |

Tres AP-TECH-001 CCN violations activos. Tres modulos de produccion criticos con 0% cobertura de tests.
El servidor es funcional pero no esta en condiciones de produccion.

---

## P0 -- CRITICOS (bloquean merge)

### CODE-P0-001 | `shared/validator.js:92` | CCN=28 -- VIOLACION AP-TECH-001

`validateAgainstSchema()` tiene CCN estimado en 28 (limite: 15). Siete `if` anidados para required-field loop, property-loop, type checks para string/integer/number/boolean/array/object, minLength/maxLength/enum/minimum/maximum, additionalProperties.

**Fix**: Extraer `validateStringConstraints()`, `validateNumericConstraints()`, `validateRequiredFields()`, `checkAdditionalProperties()` como funciones separadas. Dejar `validateAgainstSchema()` como orquestador.

**Esfuerzo estimado**: 1h

---

### CODE-P0-002 | `rag/rag-adapter.js:316` | CCN=26 -- VIOLACION AP-TECH-001

`query()` tiene CCN estimado en 26 (limite: 15). Steps 1-7 (read root index, build indexData, spawn staleness, spawn intent-router, score domains, load domain indexes, sort+return) en un solo metodo de 111 lineas. Dos subprocess calls, dos early-exit guards, domain fallback scan, for-loop con conditionales anidados.

**Fix**: Extraer `_spawnStalenessCheck()`, `_spawnIntentRouter()`, `_loadAndScoreDomains()` como metodos privados. Mantener `query()` como orquestador de ~30 lineas.

**Esfuerzo estimado**: 1.5h

---

### CODE-P0-003 | `health/release-adapter.js:37` | CCN=16 -- VIOLACION AP-TECH-001

`mapReleaseResult()` tiene CCN=16 (limite: 15) en solo 20 lineas. Handles `typeof gateField === 'object'` vs string vs fallback, mas type guards en cada campo extraido.

**Fix**: Extraer `extractGateStatus(gateField)` y `extractEvidence(rawResult)` como helpers.

**Esfuerzo estimado**: 30min

---

### SEC-P0-004 | `server.js:569` | String de usuario en error response sin sanitizar

El campo `method` del payload JSON del cliente se incrusta verbatim en el error response:
```js
buildErrorResponse(message.id, -32601, `Method not found: ${method}`);
```
`method` viene de `message.method` (linea 537) sin ninguna validacion de longitud ni caracteres. Permite amplificacion de payload y log injection.

**Fix**: `String(method || '').slice(0, 64)` antes de incrustar en el mensaje.

**Esfuerzo estimado**: 5min

---

### SEC-P0-005 | `middleware.js:111-142` | `redactPii()` sin limite de profundidad -- riesgo stack overflow

`redactPii()` se llama recursivamente sobre objetos/arrays sin ningun contador de profundidad. El schema STATE_SYNC define `updates: { type: 'object' }` sin `additionalProperties: false`, lo que permite payloads arbitrariamente profundos que entran en `redactPii` sin guard.

**Fix**: Anadir parametro `depth` con guard `if (depth > 10) return '[DEPTH_LIMIT]'`, siguiendo el patron ya usado en `collectStringValues`.

**Esfuerzo estimado**: 20min

---

### TEST-P0-006 | `shared/validator.js` | 0% cobertura -- modulo critico de produccion

`validator.js` valida TODOS los inputs del servidor MCP. Ninguna funcion tiene tests:
- `checkType()`: 6 branches (string, integer, number, boolean, array, object) -- oscuras
- `validateAgainstSchema()`: required fields, type check, minLength/maxLength/enum, min/max, additionalProperties -- oscuras
- `validate()`: null schema (permissive pass-through), null data, cache hit vs miss -- oscuras

Casos concretos faltantes:
- `validate('mais_memory_search', 'request', { query: '' })` debe fallar
- `validate('nonexistent_tool', 'request', {})` debe retornar `{ valid: true }` (permissive)
- Schema con campo required ausente debe retornar `{ valid: false, errors: [...] }`

**Esfuerzo estimado**: 2h para cobertura completa

---

### TEST-P0-007 | `server/middleware.js` | 0% cobertura -- infraestructura critica sin tests

`middleware.js` gestiona rate limiting, PII redaction, timeouts, retries y deny-read. Cero tests:
- `redactPii`: field-name redaction, value-prefix redaction (`ghp_`, `sk-`, `Bearer `), array traversal, nested object, null/undefined passthrough -- oscuras
- `withTimeout`: happy path; timeout fires y rechaza con MCP_ERR_006 -- oscuras
- `withRetry`: retries en error retryable; para en non-retryable; agota retries y lanza MCP_ERR_007 -- oscuras
- `checkDenyRead`: `.env`, `secrets/`, `token`, `.pem`, `.key`, `settings.local.json`, `.ssh/`, `.aws/` -- oscuras
- `enforceRateLimit`: incrementa hasta 25, lanza MCP_ERR_011 en llamada 26 -- oscura

**Esfuerzo estimado**: 3h para cobertura completa

---

### TEST-P0-008 | `server/router.js` | 0% cobertura

`router.js` gestiona el dispatch de todas las tool calls. Ninguna funcion testada:
- `dispatch`: tool not found lanza MCP_ERR_002; schema validation fail lanza MCP_ERR_004; success llama handler con args + context -- oscuras
- `registerTool` + `listTools`: shape correcta del response -- oscura

**Esfuerzo estimado**: 1h

---

### TEST-P0-009 | `test/e2e/sprint4-rag-e2e.test.js:15` | Shared mutable state -- AP-QA-003 violation

```js
let child = null;  // NIVEL MODULO -- compartido entre los 3 tests
```
Si `afterEach` corre antes de que un test resuelva (race en kill del proceso), el siguiente test ve un `child` no-nulo. El patron correcto (usado en `mcp-e2e.test.js`) es declarar `let child` dentro del bloque `describe`, no a nivel de modulo.

**Fix**: Mover la declaracion `let child;` al interior del bloque `describe` en `sprint4-rag-e2e.test.js`.

**Esfuerzo estimado**: 5min

---

### PERF-P0-010 | `subprocess-runner.js:63` | Stdout sin cap de tamano -- riesgo OOM

```js
stdout += chunk.toString();
stderr += chunk.toString();
```
Sin limite de bytes. En el timeout de 120s del release gate, un subprocess verboso puede acumular cientos de MB antes de que el timeout dispare. `MAX_PAYLOAD_RESPONSE_KB` ya esta definido en `constants.js` (2048 KB) pero no se aplica aqui.

**Fix**: Verificar `Buffer.byteLength(stdout)` en cada chunk; rechazar con `MCP_ERR_008` si supera `MAX_PAYLOAD_RESPONSE_KB * 1024`.

**Esfuerzo estimado**: 30min

---

### PERF-P0-011 | `subprocess-runner.js:18` | Regex greedy para extraer JSON -- fallo silencioso con NDJSON

```js
stdout.match(/\{[\s\S]*\}/g)
```
Greedy. Con dos objetos JSON separados por newline (patron NDJSON), el regex captura desde el primer `{` hasta el ultimo `}`, produciendo JSON invalido que falla sin error observable. Los scripts actuales emiten un solo objeto, por lo que no falla hoy -- pero cualquier subprocess futuro que use NDJSON rompe silenciosamente.

**Fix**: Reemplazar con reverse-line scan: split en `\n`, intentar `JSON.parse()` de la ultima linea hacia atras.

**Esfuerzo estimado**: 45min

---

### TEST-P0-012 | Cobertura global por debajo del gate minimo de branches

Cobertura estimada: ~45% lineas / ~20% branches.
Gate minimo segun `QA_testing.md`: lineas >= 40% (PASS), branches >= 25% (**FAIL**).

Modulos con 0% cobertura en produccion critica: `validator.js`, `middleware.js`, `router.js`.
Sin mutation testing configurado (Stryker no instalado). `package.json` no tiene script de mutation.

---

## P1 -- ALTOS (fix antes del siguiente merge)

### SEC-P1-001 | `rag-adapter.js:408` | Path traversal desde YAML

```js
const domainIndexRelative = domain.index || (domain.path + '/_index.yaml');
const domainIndexPath = path.join(targetRag.path, domainIndexRelative);
```
`domain` viene del YAML root index. Si el YAML contiene `path: "../../.."`, el `path.join()` resultante puede salir del directorio RAG. No hay verificacion de que el path resuelto este dentro de `targetRag.path`.

**Fix**: Despues del `path.join`, verificar `resolvedPath.startsWith(path.resolve(targetRag.path))` antes de llamar a `yamlLoader.loadYaml()`.

**Esfuerzo estimado**: 30min

---

### SEC-P1-002 | `server.js:406-414` | `err.message` sin redactar en tool error results

```js
{ code: 'MCP_ERR_010', message: err.message, type: 'InternalError' }
```
Si un adapter lanza un error cuyo mensaje contiene una ruta de archivo con credenciales (e.g., path resolution failure en un secrets file), ese mensaje llega al cliente sin pasar por `redactPii`.

**Fix**: Pasar `err.message` por `redactPii()` antes de incrustar, o aplicar el mismo regex de PII_VALUE_PREFIXES.

**Esfuerzo estimado**: 15min

---

### PERF-P1-003 | `middleware.js:152` | `withTimeout` no cancela `fn()` al expirar -- racing promise leak

```js
return Promise.race([fn(), timeoutPromise]);
```
Cuando el timeout gana, `fn()` continua ejecutandose en background: subprocesses siguen corriendo, file handles abiertos, efectos secundarios producidos despues de que el caller recibio el error de timeout.

**Fix**: Documentar el comportamiento explicitamente con comentario `// NOTE: fn() continues after timeout -- callers must design for side effects`. Como fix completo: pasar `AbortController` signal a `fn` si el caller lo soporta.

**Esfuerzo estimado**: 30min (documentacion) / 2h (AbortController completo)

---

### PERF-P1-004 | `rag-adapter.js:355-379` | Staleness + intent-router en serie en lugar de paralelo

```js
const stalenessRaw = await spawnWithTimeout(...staleness...);  // hasta 30s
const intentRaw    = await spawnWithTimeout(...intentRouter...); // hasta 30s
```
Dos `await` en serie. Worst-case: 60s de latencia cuando podrian ejecutarse en paralelo. El codigo ya documenta que staleness es non-blocking.

**Fix**:
```js
const [stalenessRaw, intentRaw] = await Promise.all([
  spawnWithTimeout(STALENESS_SCRIPT, [indexDataJson], { ... }),
  spawnWithTimeout(INTENT_ROUTER_SCRIPT, [queryText, indexDataJson], { ... })
]);
```

**Esfuerzo estimado**: 20min

---

### STATE-P1-005 | `middleware.js:17` | `sessionCallCounts` sin TTL ni eviccion -- memory leak

```js
const sessionCallCounts = new Map();
```
Crece indefinidamente. `resetRateLimit` solo borra en `initialize`. Si el cliente no reinicializa, la entrada nunca se limpia. `currentSessionId` se genera con `Date.now()`, por lo que cada restart crea una nueva clave huerfana.

**Fix**: Almacenar timestamp junto al contador y evictar entradas con TTL de, por ejemplo, 1 hora. O anadir cap de 1000 entradas con eviccion LRU.

**Esfuerzo estimado**: 45min

---

### STATE-P1-006 | `agent-adapter.js:39-41` | Cache de agentes sin TTL -- datos obsoletos

```js
let _agents = null;
let _escalation = null;
```
Cacheados para el lifetime del proceso. Si `agents.json` o `escalation-matrix.json` se actualiza en disco (e.g., tras un agent-indexer run), el servidor sirve datos obsoletos hasta reinicio. El `SettingsAdapter` ya tiene patron `refresh` para este problema.

**Fix**: Anadir timestamp `_agentsCachedAt` y TTL de 5 minutos, siguiendo el patron del RAG cache.

**Esfuerzo estimado**: 45min

---

### ERR-P1-007 | `server.js:654` | Unhandled rejection si `writeResponse` lanza en `onLine`

```js
rl.on('line', async function onLine(rawLine) {
  await processMessage(trimmed, router);
});
```
`processMessage` captura errores de parse, pero si `process.stdout` esta cerrado cuando `writeResponse` intenta escribir, la excepcion escapa como unhandled rejection. `setupUncaughtHandlers` solo loguea -- no recupera ni hace shutdown limpio.

**Fix**: Envolver `await processMessage(...)` en try/catch dentro de `onLine`; llamar `gracefulShutdown()` si stdout write falla.

**Esfuerzo estimado**: 20min

---

### ARCH-P1-008 | `server.js:483-487` | Nested ternary -- viola Vertical Code rule

```js
const toolTimeout = toolName === 'mais_release_gate'
  ? RELEASE_GATE_TIMEOUT_MS
  : toolName === 'mais_rag_query'
    ? RAG_QUERY_TIMEOUT_MS
    : REQUEST_TIMEOUT_MS;
```
Ternario anidado. Viola la regla "One Action Per Line" del proyecto.

**Fix**:
```js
const TOOL_TIMEOUTS = {
  mais_release_gate: RELEASE_GATE_TIMEOUT_MS,
  mais_rag_query: RAG_QUERY_TIMEOUT_MS
};
const toolTimeout = TOOL_TIMEOUTS[toolName] || REQUEST_TIMEOUT_MS;
```

**Esfuerzo estimado**: 10min

---

### ERR-P1-009 | `middleware.js:205-230` | `withRetry` descarta error original al agotar retries

Al agotar todos los intentos, `createRetryExhaustedError()` se lanza descartando `lastErr` completamente. El caller no puede inspeccionar la causa raiz del fallo.

**Fix**: Pasar `lastErr` como causa: `throw createRetryExhaustedError(lastErr)`. Actualizar factory para aceptar cause si no lo hace ya.

**Esfuerzo estimado**: 20min

---

### ARCH-P1-010 | `shared/validator.js:40` | `checkType()` CCN=15 -- AT LIMIT

Cualquier nuevo tipo (null, oneOf, pattern) lo empuja por encima del limite. Amenaza estructural inminente.

**Fix**: Extraer una funcion por tipo JSON Schema: `isExpectedString()`, `isExpectedInteger()`, `isExpectedNumber()`, etc.

**Esfuerzo estimado**: 45min

---

### CAP-P1-011 | `write-adapter.js:81` | `patternType` hardcodeado a `'positive'` -- gap de capacidad

El tier `mais` soporta patrones positivos (P-XXXXXX) y negativos (N-XXXXXX) por convencion. El adapter siempre escribe `patternType: 'positive'`. No hay forma de registrar anti-patrones o failures via MCP.

**Fix**: Exponer `patternType` como campo opcional en la interfaz `WriteAdapter.write()`, defaulting a `'positive'`.

**Esfuerzo estimado**: 45min

---

### TIMEOUT-P1-012 | `release-adapter.js` vs `constants.js` | Discrepancia de 30 segundos en timeout

`release-adapter.js` define `RELEASE_TIMEOUT_MS = 120000` (local). `constants.js` define `RELEASE_GATE_TIMEOUT_MS = 150000`. El subprocess se mata 30 segundos antes del timeout del servidor, generando errores de timeout confusos.

**Fix**: Eliminar la constante local de `release-adapter.js` e importar `RELEASE_GATE_TIMEOUT_MS` de `constants.js`.

**Esfuerzo estimado**: 10min

---

### TIMEOUT-P1-013 | `rag-adapter.js:58` y `context-adapter.js` | Timeout constants duplicados inline

`SUBPROCESS_TIMEOUT_MS = 30000` en `rag-adapter.js` y `CONTEXT_TIMEOUT_MS = 30000` en `context-adapter.js` son duplicados del patron de `constants.js`. Si el default cambia en constants, estos quedan desalineados.

**Fix**: Importar `REQUEST_TIMEOUT_MS` de `constants.js` y eliminar las constantes locales.

**Esfuerzo estimado**: 10min

---

### TEST-P1-014 | `shared/validator.js` -- Ramas de validacion sin cobertura de servicio

Branches de los services que validan inputs via `validate()` -- nunca testadas:

- `AgentLookupService.queryAgents()` con `name`/`domain`/`tier` no-string: lanza MCP_ERR_004 -- no testado
- `AgentLookupService.getEscalation()` con string vacio: lanza MCP_ERR_004 -- no testado
- `MemoryWriteService`: `content.length < 10` y `content.length > 500`: lanzan MCP_ERR_004 -- no testados
- `MemorySearchService`: `type` invalido, `limit` fuera de rango -- no testados
- `StateSyncService.list()`: no testado en ningun nivel

**Esfuerzo estimado**: 2h para cubrir todos los casos de validacion

---

### TEST-P1-015 | `health/release-adapter.js` | Sin integration tests

`release-adapter.js` no tiene ningun test de integracion. Solo esta cubierto indirectamente por E2E y smoke. Un cambio en el contrato de `release-gate.js` no seria detectado por ningun suite automatizado antes del E2E.

**Esfuerzo estimado**: 1h

---

### DRY-P1-016 | Patron lazy-loader duplicado 7 veces

El patron `let _module = null; function loadXModule() { if (_module) return _module; try { _module = require(PATH); } ... }` aparece verbatim en:
- `rag-adapter.js`: `loadSettingsModule()` (L74), `loadYamlModule()` (L95)
- `settings-adapter.js`: `loadSettingsModule()` (L34)
- `state-adapter.js`: `loadStateSyncModule()` (L31)
- `agents/agent-adapter.js`: `loadFileUtils()` (L48)
- `memory/search-adapter.js`: `getTfidf()` (L20) -- sin try/catch
- `memory/write-adapter.js`: `getWriterModule()` (L24) -- sin try/catch

Los dos ultimos omiten el try/catch, creando inconsistencia de comportamiento.

**Fix**: Crear `src/shared/lazy-loader.js` con `createLazyLoader(modulePath, errorLabel)`. Reemplazar las 7 instancias.

**Esfuerzo estimado**: 1.5h

---

### ERR-P1-017 | `validators.js:25-36` | Schema malformado tratado igual que schema inexistente

Cuando `fs.readFileSync` o `JSON.parse` falla en `loadSchema()`, la cache guarda `null` y `validate()` retorna `{ valid: true }` (permissive fallback). Un schema existente pero corrupto silenciosamente deshabilita toda validacion para esa tool sin ninguna advertencia.

**Fix**: Distinguir entre "schema file no existe" (permissive aceptable) vs "schema file existe pero es invalido" (loguear warning, fallar cerrado).

**Esfuerzo estimado**: 30min

---

### ERR-P1-018 | `subprocess-runner.js:51` | Default timeout duplicado, no importado de constants

```js
const timeout = options.timeout || 60000;
```
`60000` duplica `REQUEST_TIMEOUT_MS` de `constants.js`. Si el valor cambia en constants, este fallback no se actualiza.

**Fix**: `const { REQUEST_TIMEOUT_MS } = require('../shared/constants'); const timeout = options.timeout || REQUEST_TIMEOUT_MS;`

**Esfuerzo estimado**: 10min

---

### TEST-P1-019 | Tests de integracion de adapters -- branches de error sin cubrir

Branches oscuras en adapters con integration tests existentes:
- `health-adapter.js`: `deriveScore()` con P0/P1 deductions; `deriveGrade()` thresholds A/B/C/D/F; `extractFindings()` con `orphanCount > 0`
- `settings-adapter.js`: `redactSecrets()` sobre array; sobre primitivo; depth > 5
- `state-adapter.js`: `get()` retorna null cuando el estado no existe; `list()` -- no testado en ningún nivel
- `agents/agent-adapter.js`: `queryAgents()` con zero results; `getEscalation()` retornando null

**Esfuerzo estimado**: 2h

---

### DEAD-P1-020 | `middleware.js:205` | `withRetry` exportado pero sin importadores

`withRetry` esta en `module.exports` (linea 315) pero `server.js` no lo importa. Ningun adapter visible lo importa.

**Accion**: Verificar con grep si algun modulo lo usa. Si no hay uso: eliminar de exports o marcar como `@api private`.

**Esfuerzo estimado**: 15min (verificacion + decision)

---

### ARCH-P1-021 | `server.js:199` | `buildRouter` con 9 parametros posicionales

```js
function buildRouter(searchService, writeService, healthCheckService, releaseGateService,
  contextSearchService, stateSyncService, settingsService, agentLookupService, ragQueryService)
```
9 parametros posicionales. Anadir o reordenar un servicio requiere actualizar la firma y todos los call sites.

**Fix**: Aceptar un objeto `services` y desestructurar internamente.

**Esfuerzo estimado**: 30min

---

### ARCH-P1-022 | `server.js:585-594` | `gracefulShutdown` no drena in-flight calls

`isShuttingDown = true` bloquea nuevas llamadas, pero las que estan en ejecucion continuan. El timer de force-exit de 3 segundos puede matar operaciones async a mitad. No hay contador de requests activos.

**Fix**: Anadir contador `_activeRequests++` al inicio de `handleToolsCall` y `_activeRequests--` al final. En `gracefulShutdown`, esperar hasta `_activeRequests === 0` antes del timer de force-exit.

**Esfuerzo estimado**: 1h

---

## P2 -- MEDIOS (fix en sprint / deuda tecnica)

### SEC-P2-001 | `middleware.js:288-306` | Patrones deny-read divididos en dos ubicaciones

Parte de los patrones vienen de `DENY_READ_PATTERNS` (importado de constants), otra parte son regex inline en `checkDenyRead()` (`.ssh`, `.aws`, `.azure`, `.gcp`). Un mantenedor que anade un nuevo patron sensitivo a `constants.js` no vera el bloque inline.

**Fix**: Consolidar todos los patrones en `constants.js:DENY_READ_PATTERNS`. Eliminar el bloque inline.

---

### SEC-P2-002 | `middleware.js:25` | `PII_VALUE_PREFIXES` incompleto

Lista actual: `['ghp_', 'ghc_', 'sk-', 'Bearer ', 'apikey']`. Faltan: `xoxb-` (Slack bot token), `npm_`, `pat_` (GitLab Personal Access Token), `glpat-`, `AKIA` (AWS Access Key ID).

**Fix**: Ampliar la lista. Mover a `constants.js` bajo seccion documentada. Anadir test unitario por cada prefijo.

---

### VALID-P2-003 | `middleware.js:239-243` | `checkPayloadSize` no captura `JSON.stringify` en circular refs

```js
const serialized = JSON.stringify(data);
```
Lanza `TypeError` con referencias circulares. Si un adapter retorna un objeto con back-references, crashea el handler completo.

**Fix**: Envolver en try/catch; retornar `false` (tratar como demasiado grande) si serialize falla.

---

### VALID-P2-004 | `server.js:274,311` | `handleStateSync` y `handleAgentLookup` descartan `trace_id`

```js
async function handleStateSync(args, _context) { ... }
async function handleAgentLookup(args, _context) { ... }
```
El `trace_id` no se propaga al service layer. Estos dos handlers no son trazables en los logs.

**Fix**: Pasar `trace_id: context && context.trace_id` a `stateSyncService` y `agentLookupService`, siguiendo el patron de los demas handlers.

---

### DATA-P2-005 | `server.js:392-404` | `truncateToolResult` descarta el resultado entero

Cuando un response supera `MAX_PAYLOAD_RESPONSE_KB`, el resultado entero se reemplaza por un stub `{ _truncated: true }`. El cliente no recibe ningun contenido parcial. Para una busqueda que retorna 20 resultados y supera el limite, se pierde toda la informacion.

**Fix**: Incluir al menos los primeros N chars del contenido original o truncar el array de findings a un count menor antes de serializar.

---

### STATE-P2-006 | `server.js:55` | `currentSessionId` es estado global mutable con race condition

```js
let currentSessionId = 'default';
```
Reasignado en cada `initialize` (linea 423). Si dos mensajes llegan antes de que el primer `await` complete, ambos pueden leer un `currentSessionId` inconsistente.

**Fix**: Pasar `currentSessionId` como parametro a `handleToolsCall` en lugar de leer la variable de modulo.

---

### ERR-P2-007 | `middleware.js:205-230` | `withRetry` no preserva el error original

`createRetryExhaustedError()` descarta `lastErr` al agotar intentos. El caller no puede inspeccionar la causa raiz.

**Fix**: `throw createRetryExhaustedError(lastErr)` -- pasar la causa original al constructor del error.

---

### ERR-P2-008 | `rag-adapter.js:364` | Fallo de staleness sin logging

```js
} catch (_stalenessErr) {
  // Staleness failure is non-blocking -- findings are still returned
}
```
Si `staleness.js` crashea (path issue, script error), el fallo es completamente invisible en logs.

**Fix**: `logger.warn('Staleness check failed', { error: _stalenessErr.message });`

---

### VALID-P2-009 | `validator.js:100` | `null` tratado como campo ausente

```js
if (data[field] === undefined || data[field] === null)
```
Un campo required explicitamente seteado a `null` reporta "Missing required field". Desvio de semantica JSON Schema donde `null` es un valor valido.

**Fix**: Solo chequear `=== undefined`. Validar el tipo separadamente si el schema especifica tipo no-nullable.

---

### VALID-P2-010 | `validator.js` | Sin validacion de objetos anidados ni items de array

`validateAgainstSchema` solo valida propiedades de nivel superior. Objetos anidados y items de array son type-checked pero sus propiedades no se validan recursivamente. El validator es silenciosamente incompleto para cualquier schema con `properties` dentro de `properties`.

**Fix**: Documentar explicitamente la limitacion, o implementar recursion de profundidad 1.

---

### ARCH-P2-011 | `server.js:61-159` | Schemas inline duplican `schemas/` directory

Los 9 input schemas estan definidos inline en `server.js` (usados para `tools/list`) y tambien existen en `schemas/` (usados para validacion en runtime via `validator`). Dos fuentes de verdad. Un mismatch entre ambos es invisible hasta que un cliente lo ejercita.

**Fix**: Importar schemas desde `schemas/` en lugar de duplicarlos inline.

---

### ARCH-P2-012 | `server.js:274,311` + `server.js:674` | Exports internos innecesarios

`buildServices` y `buildRouter` son helpers de construccion interna exportados en `module.exports`. Amplian la superficie publica del modulo y permiten a tests o modulos externos llamarlos fuera de invariantes de inicializacion.

**Fix**: Exportar solo `start`. Si unit testing requiere acceso, usar un factory module dedicado.

---

### LOG-P2-013 | `logger.js:14-25` | Fallo de creacion de log dir sin senyal observable

El catch de `ensureLogDir()` dice `// logs will be silently dropped` pero no emite nada. En produccion, un log dir mal configurado descarta toda la informacion de diagnostico sin ninguna indicacion.

**Fix**: Un unico `process.stderr.write('[MAIS-MCP] ERROR: Cannot create log dir ...\n')` en el primer fallo antes de silenciar.

---

### ERR-P2-014 | 6 sites en 3 archivos | No-value catch-rethrow (CCN inflado sin beneficio)

Bloques `} catch (err) { throw err; }` sin logging ni wrapping en:
- `agent-adapter.js:125-127`, `167-169`
- `settings-adapter.js:99-101`
- `state-adapter.js:57-58`, `87-88`, `121-122`

No loguean, no enriquecen el error, no hacen cleanup. Inflan CCN en +1 cada uno.

**Fix**: Eliminar los wrappers try/catch en esas 6 ubicaciones. Dejar propagar naturalmente.

---

### VALID-P2-015 | `rag-query-service.js` | Sin limite de longitud en `queryText`

`queryText` se pasa como argumento CLI a `intent-router.js` sin cap de longitud a nivel del adapter. Strings arbitrariamente largos pueden causar `ENAMETOOLONG` o argument list overflow en algunos sistemas.

**Fix**: `if (queryText.length > 2000) throw createValidationError('Query too long: max 2000 chars')` en `RagQueryService.query()`.

---

### JSDOC-P2-016 | `health-adapter.js:53-55` | JSDoc incorrecto en `deriveScore()`

El JSDoc documenta la signature de `mapHealthResult` (retorna `{ score, grade, findings }`), no de `deriveScore` (retorna `number`).

**Fix**: Corregir el JSDoc para reflejar la funcion que realmente documenta.

---

### CONST-P2-017 | `middleware.js:18` | `RATE_LIMIT_MAX_CALLS` deberia estar en `constants.js`

`RATE_LIMIT_MAX_CALLS = 25` es una policy constant documentada en `mcp-rules.md`. Vive en `middleware.js`. Un cambio de politica requiere encontrar esta constante local en lugar de actualizar el archivo canonico.

**Fix**: Mover a `constants.js`. Importar desde ahi.

---

### CONST-P2-018 | `middleware.js:22-25` | Constantes PII deberian estar en `constants.js`

`PII_FIELD_PATTERN` y `PII_VALUE_PREFIXES` tienen implicaciones de seguridad transversales y requieren revision periodica. Vivir en `middleware.js` los hace menos visibles.

**Fix**: Mover a `constants.js` bajo seccion `// PII detection`. Anadir comentario de revision periodica.

---

### CONST-P2-019 | `server.js:587` | Shutdown timeout de 3000ms hardcodeado inline

```js
}, 3000);
```
Deberia ser `SHUTDOWN_TIMEOUT_MS = 3000` en `constants.js` para permitir ajuste sin buscar en el codigo.

---

### BACKOFF-P2-020 | `middleware.js:174-179` | Formula de jitter incorrecta para thundering-herd

```js
const jitter = Math.random() * capped * 0.25;
return Math.floor(capped + jitter);
```
El jitter solo afecta el rango `[BACKOFF_MAX_MS, BACKOFF_MAX_MS * 1.25]`. Todos los reintentos al cap tienen delays similares. Standard exponential backoff con full jitter deberia producir `[0, capped]`.

**Fix**: `return Math.floor(Math.random() * capped);`

---

### TRACE-P2-021 | `server.js:527-529` | `addTraceId` llamado con `{ trace_id: null }` redundante

```js
const reqObj = addTraceId({ trace_id: null });
```
`addTraceId` chequea `if (!req.trace_id)` -- `null` es falsy, funciona, pero es redundante. Pasar `{}` es mas claro.

**Fix**: `const reqObj = addTraceId({});`

---

### NULL-P2-022 | `server.js:448-450` | Sin null guard en `toolName` antes de middleware

```js
const toolName = params.name;
```
Si `params.name` es undefined (payload malformado que pasa el parse), `toolName` es undefined. El router falla con "tool not found" -- capturado por el try/catch, pero sin un mensaje de error claro.

**Fix**: `if (!toolName) { return buildErrorResponse(message.id, -32602, 'Missing required param: name'); }`

---

### PATH-P2-023 | `rag-adapter.js:410` | Concatenacion de string para path en lugar de `path.join()`

```js
domain.path + '/_index.yaml'
```
En Windows produce separadores incorrectos. Inconsistente con el resto del codebase que usa `path.join()`.

**Fix**: `path.join(domain.path, '_index.yaml')`

---

### DEAD-P2-024 | `server.js:392-404` | Parametro `toolResult` en `truncateToolResult` nunca usado

```js
function truncateToolResult(toolResult) {
  // toolResult is never read
```
Relacionado con DATA-P2-005 (resultado descartado). El parametro recibido no se usa para nada.

**Fix**: Usar `toolResult` para incluir contenido parcial (ver DATA-P2-005), o si la funcion no necesita el parametro, eliminarlo.

---

### TEST-P2-025 | Flaky risk -- subprocess timeout test con 500ms wall-clock

`subprocess-runner.test.js`: un test mata un proceso con `setTimeout(10000)` usando un timeout de 500ms. En CI con carga elevada, el scheduler puede no garantizar que 500ms es suficiente para que el proceso arranque.

**Fix**: Documentar como accepted risk. Anadir `{ skip: process.env.CI_SLOW }` guard o aumentar a 2000ms.

---

### TEST-P2-026 | `rag-adapter.integration.test.js` | Tests de 90s sin environment guard

Cuando el RAG esta configurado, los 6 tests de integracion del adapter pueden tardar mas de 9 minutos en total. No hay marcado de slow/skip ni paralelismo.

**Fix**: Anadir `TEST_RAG_INTEGRATION=1` environment guard. Documentar en README de test que requieren `settings.local.json` con RAG configurado.

---

### TEST-P2-027 | `mcp-e2e.test.js` | Setup de entorno no documentado

Los tests E2E requieren `FRAMEWORK_ROOT` correcto, `settings.local.json` con RAG configurado, y proceso hijo del servidor MCP levantado. No hay README ni comentarios que expliquen los prerequisitos.

**Fix**: Anadir `test/README.md` con requisitos de entorno para cada suite (unit / integration / E2E / smoke).

---

### MOCK-P2-028 | Unit tests -- mocks registran solo la ultima llamada

Los hand-rolled mocks usan `_lastQuery`, `_lastOptions` etc. Solo el ultimo call queda registrado. Escenarios multi-call (e.g., `withRetry` llamando un handler 3 veces) no pueden verificarse con estos mocks.

**Fix**: Cambiar a arrays `_calls: []` para registrar el historial completo. Anadir helper `assertCalledWith(n, args)`.

---

## Estimacion de Esfuerzo Total

| Prioridad | Findings | Esfuerzo estimado |
|-----------|----------|-------------------|
| P0 (12) | Gates bloqueantes, CCN violations, 0% coverage critica, security | ~12h |
| P1 (22) | Security, performance, arquitectura, test coverage gaps | ~14h |
| P2 (28) | Deuda tecnica, constantes, logging, test quality | ~10h |
| **Total** | **62** | **~36h** |

---

## Quick Wins (< 30min cada uno, alto impacto)

| Finding | Fix | Impacto |
|---------|-----|---------|
| PERF-P1-004 | `Promise.all()` en staleness+intent-router | -30s latencia worst-case |
| TIMEOUT-P1-012 | Alinear release timeout (120k -> 150k) | Elimina errores confusos de timeout |
| SEC-P0-004 | `method.slice(0, 64)` en error response | Security fix trivial |
| ARCH-P1-008 | Lookup object en lugar de nested ternary | Compliance + legibilidad |
| ERR-P2-008 | `logger.warn` en catch de staleness | Observabilidad critica |
| DEAD-P1-020 | Verificar y limpiar `withRetry` dead export | Reduce superficie |

---

*Generado por auditoria MAIS+ v10.3.2 | mais_tech_one + mais_qa_two | 2026-03-30*
