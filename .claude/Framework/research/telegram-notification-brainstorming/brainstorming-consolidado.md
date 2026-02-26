# BRAINSTORMING: Telegram Notification Bot para MAIS+ Framework

**Fecha**: 2026-02-26
**Issue**: #11 (telegram notificationbot)
**Rama**: feature/telegram_notification
**Fuentes**: 3 investigaciones paralelas (35+ fuentes verificadas)

---

## 1. HALLAZGO CLAVE: El Framework ya tiene 90% de infraestructura

El codebase MAIS+ ya posee:

| Componente existente | Archivo | Utilidad |
|---------------------|---------|----------|
| EventBus con 15 eventos | `dashboard/dashboard-events.js` | Bus de eventos listo para consumir |
| SSE Server en puerto 3333 | `dashboard/dashboard-server.js` | Broadcast a clientes conectados |
| State Manager con persistencia | `dashboard/dashboard-state.js` | Zustand-like, subscribe, persist |
| Post-Execution Hook | `hooks/post-execution.js` | Punto de integracion E14 |
| State Sync | `shared/state-sync.js` | Tracking de delivery, idempotencia |
| Settings/Secrets pattern | `settings.local.json` | Patron para bot_token y chat_id |
| Executor Memory | `executor_memory.json` | Tracking de sesiones y metricas |
| Progress Indicators | `shared/progress-indicator.js` | UX feedback durante envio |

**Solo falta**: Canal de transporte (Telegram), pipeline de notificaciones, y configuracion.

---

## 2. DECISION: Libreria Node.js

### Evaluacion (datos febrero 2026)

| Criterio | grammY v1.39.2 | Telegraf v4.16.3 | GramIO | NTBA |
|----------|----------------|------------------|--------|------|
| TypeScript nativo | Tier 1 (excelente) | Tier 2 (complejo) | Tier 1 | Tier 3 (community) |
| Middleware system | SI, moderno | SI, Koa-like | SI | NO |
| Plugin ecosystem | Extenso (auto-retry, throttler, session) | Bueno (scenes, sessions) | Creciente | Minimo |
| Descargas/semana | ~136K | ~137K | Menor | Decreciente |
| Mantenimiento 2026 | MUY ACTIVO | ACTIVO | ACTIVO | BAJO |
| Documentacion | Superior | Buena | Emergente | Basica |
| Runtimes | Node.js + Deno | Node.js | Node + Bun + Deno | Node.js |

**RECOMENDACION: grammY** (confianza 88%)

Razones: TypeScript-first (alineado con MAIS+), plugin auto-retry maneja rate limits de Telegram automaticamente, middleware extensible para Phase 2 (control remoto), documentacion superior.

---

## 3. DECISION: Webhook vs Long Polling

| Criterio | Long Polling | Webhook |
|----------|-------------|---------|
| Servidor publico requerido | NO | SI (HTTPS) |
| Funciona en entorno local | SI | Requiere ngrok/tunnel |
| Complejidad setup | BAJA | MEDIA-ALTA |
| Latencia | ~1-2s | <100ms |
| Recursos | Conexion permanente | Solo cuando hay update |
| Escalabilidad | Single instance | Multi-instance posible |
| PM2 clustering | NO compatible | SI compatible |

**RECOMENDACION: Long Polling** (confianza 92%)

Razones: MAIS+ es un framework CLI local, sin servidor publico. Long polling funciona out-of-the-box sin configuracion SSL, ngrok, ni infraestructura externa.

---

## 4. ARQUITECTURA PROPUESTA: 3 Capas Desacopladas

```
+---------------------------+
|     MAIS+ Framework       |
|  (executor, agents, etc.) |
+----------+----------------+
           |
           | emit(event)
           v
+----------+----------------+
|    NOTIFICATION BUS       |
|  (EventBus wrapper)       |
|  - Escucha dashboard-     |
|    events.js existente    |
|  - Agrega eventos custom  |
+----------+----------------+
           |
           | process(event)
           v
+----------+----------------+
|  NOTIFICATION PIPELINE    |
|  ROUTE -> GROUP ->        |
|  DEDUP -> DELIVER         |
+----------+----------------+
           |
           | send(message)
           v
+----------+----------------+
|  TRANSPORT ADAPTERS       |
|  - TelegramAdapter        |
|  - ConsoleAdapter (dev)   |
|  - FileAdapter (audit)    |
|  [Future: Slack, Discord] |
+---------------------------+
```

### Pipeline de 4 etapas (inspirado en Prometheus AlertManager)

| Etapa | Funcion | Detalle |
|-------|---------|---------|
| ROUTE | Asignar prioridad | IMMEDIATE / BATCHED / DIGEST segun tipo de evento |
| GROUP | Agrupar relacionados | Ventana de 30s para BATCHED, evitar spam |
| DEDUP | Eliminar duplicados | Idempotency key: hash(event_type + entity_id + time_window) |
| DELIVER | Enviar por canal | TelegramAdapter.send() con auto-retry |

---

## 5. TAXONOMIA DE EVENTOS Y NOTIFICACIONES

### Eventos del framework (20 tipos core)

```
CATEGORIA    EVENTOS                                    PRIORIDAD
-----------  ----------------------------------------   ----------
task.*       task.started                               BATCHED
             task.completed                             IMMEDIATE
             task.failed                                IMMEDIATE
             task.waiting_input                         IMMEDIATE

agent.*      agent.dispatched                           BATCHED
             agent.completed                            BATCHED
             agent.error                                IMMEDIATE
             agent.idle                                 DIGEST

build.*      build.started                              DIGEST
             build.passed                               BATCHED
             build.failed                               IMMEDIATE

test.*       test.suite_passed                          BATCHED
             test.suite_failed                          IMMEDIATE

error.*      error.critical                             IMMEDIATE
             error.recoverable                          BATCHED

input.*      input.required                             IMMEDIATE
             decision.pending                           IMMEDIATE

system.*     framework.started                          IMMEDIATE
             framework.shutdown                         IMMEDIATE

git.*        git.commit_complete                        DIGEST
             git.push_complete                          BATCHED
             git.pr_created                             IMMEDIATE
```

### Niveles de prioridad

| Nivel | Delivery | Agrupacion | Ejemplos |
|-------|----------|------------|----------|
| IMMEDIATE | < 1 segundo | Sin batch | error.critical, input.required, task.failed |
| BATCHED | Ventana 30s | Agrupar por tipo+entidad | task.completed, build.passed |
| DIGEST | Cada 5 minutos | Resumen compacto | agent.idle, build.started |

### Rate Limiting (limites Telegram)

- Global: 30 msgs/segundo por bot token
- Por chat: ~1 msg/segundo (recomendado)
- Plugin auto-retry de grammY maneja 429 automaticamente
- Token bucket con max 25 msg/s (margen de seguridad)

---

## 6. FORMATO DE MENSAJES (Templates HTML)

### 6.1 Principios de diseno

| Principio | Regla |
|-----------|-------|
| Escaneable | Primera linea = tipo + resultado. Sin leer mas, se entiende que paso. |
| Contextual | Siempre incluir QUE tarea/agente/comando + DONDE (plan/branch/file). |
| Accionable | Si requiere accion, incluir instrucciones claras o botones inline (Phase 2). |
| Compacto | Max 10 lineas por mensaje individual. Digest max 20 lineas. |
| Consistente | Prefijo visual fijo por categoria. Misma estructura por tipo de evento. |
| Silenciable | Cada template tiene mute_key para que el usuario pueda silenciar por tipo. |

### 6.2 Sistema de prefijos visuales

```
Prefijo        Significado              Color visual (en Telegram)
-----------    ----------------------   --------------------------
[OK]           Exito / completado       Contexto positivo
[FAIL]         Error / fallo            Contexto negativo
[WAIT]         Requiere input humano    Contexto urgente
[WARN]         Advertencia              Contexto preventivo
[PHASE]        Progreso de fase         Contexto informativo
[AGENT]        Actividad de agente      Contexto informativo
[GIT]          Operacion git            Contexto informativo
[BUILD]        Build / test             Contexto variable (OK/FAIL)
[SYSTEM]       Framework lifecycle      Contexto informativo
[DIGEST]       Resumen periodico        Contexto resumen
```

### 6.3 Templates por categoria

#### TASK (ciclo de vida de tareas)

```html
<!-- task.completed (IMMEDIATE) -->
<b>[OK] Tarea completada</b>
<code>mais_executor</code> finalizo con exito

Duracion: 3m 42s
Subphases: 8/8 completadas
Plan: <i>telegram-bot-integration</i>
Branch: <code>feature/telegram_notification</code>

<!-- task.failed (IMMEDIATE) -->
<b>[FAIL] Tarea fallida</b>
<code>mais_executor</code> fallo en subphase E3

Error: <code>EXEC-003 DoD validation failed</code>
Subphase: 3/8 (Implementation)
Plan: <i>telegram-bot-integration</i>
Ultimo snapshot: <code>.claude/Framework/temp/snapshot-003.json</code>

<!-- task.started (BATCHED) -->
<b>[PHASE] Tarea iniciada</b>
<code>mais_executor</code> ejecutando plan <i>telegram-bot-integration</i>
Subphases: 8 | Scope: MVP | Branch: <code>feature/telegram_notification</code>

<!-- task.waiting_input (IMMEDIATE) -->
<b>[WAIT] Se requiere tu decision</b>

<i>El executor necesita confirmacion:</i>
"Aprobar deploy a staging con 3 tests fallando?"

Contexto: subphase E7 (Final Validation)
Plan: <i>telegram-bot-integration</i>
Esperando desde: 14:32:05
```

#### AGENT (ciclo de vida de agentes)

```html
<!-- agent.dispatched (BATCHED) -->
<b>[AGENT] Agente despachado</b>
<code>mais_z_legion_3</code> asignado a: implement notification service
Tipo: legion | Dominio: backend
Plan: <i>telegram-bot-integration</i> (subphase 3/8)

<!-- agent.completed (BATCHED) -->
<b>[AGENT] Agente finalizo</b>
<code>mais_z_legion_3</code> completo su tarea

Duracion: 2m 15s
Archivos modificados: 4
Report: <code>.claude/Framework/agents/legion3/reports/latest.md</code>

<!-- agent.error (IMMEDIATE) -->
<b>[FAIL] Error en agente</b>
<code>mais_quality_assurance</code> fallo durante ejecucion

Error: <code>QA-007 Test runner timeout</code>
<pre>TimeoutError: Test suite exceeded 120s limit
  at runner.js:284
  at QAAgent.execute(qa-agent.js:142)</pre>
Duracion antes de fallo: 2m 01s

<!-- agent.idle (DIGEST) - se agrupa en digest -->
```

#### ERROR (errores del framework)

```html
<!-- error.critical (IMMEDIATE) -->
<b>[FAIL] Error critico</b>
Componente: <code>mais_fixer</code>
Severidad: CRITICAL

<pre>TypeError: Cannot read property 'fixes' of undefined
  at FixerEngine.apply (fixer-engine.js:142)
  at Pipeline.execute (pipeline.js:87)
  at async main (mais_fixer.js:31)</pre>

Contexto: Plan <i>telegram-bot-integration</i>, subphase E6
Accion requerida: revision manual

<!-- error.recoverable (BATCHED) -->
<b>[WARN] Error recuperable</b>
Componente: <code>mais_analyst_debug</code>
Severidad: MEDIUM

Error: <code>ANALYST-012 Partial analysis - 2 files skipped</code>
Archivos omitidos: <code>legacy/old-parser.js</code>, <code>legacy/compat.js</code>
Auto-recovery: aplicado (fallback a analisis sin legacy)
```

#### INPUT (requiere accion humana)

```html
<!-- input.required (IMMEDIATE) -->
<b>[WAIT] Input requerido</b>
Comando: <code>mais_council</code>

Pregunta: "Que patron de estado prefieres?"

Opciones:
  A) Zustand (ligero, simple)
  B) Redux Toolkit (robusto, middleware)
  C) Context + useReducer (zero deps)

Esperando desde: 14:32:05
Timeout: 30 minutos

<!-- decision.pending (IMMEDIATE) -->
<b>[WAIT] Decision pendiente</b>
Pipeline: <code>mais_dev_team</code>

El pipeline esta pausado esperando aprobacion:
"El PRD tiene 3 requisitos P0 sin tests definidos. Continuar?"

Opciones: Continuar sin tests | Agregar tests | Cancelar
Esperando desde: 15:01:22
```

#### BUILD / TEST (resultados de build y tests)

```html
<!-- build.passed (BATCHED) -->
<b>[OK] Build exitoso</b>
Proyecto: <code>M.A.I.S</code> v10.2.0
Duracion: 45s | Warnings: 2 | Errors: 0

<!-- build.failed (IMMEDIATE) -->
<b>[FAIL] Build fallido</b>
Proyecto: <code>M.A.I.S</code>

<pre>Error: Module not found: '@grammyjs/auto-retry'
  at resolve (webpack.js:142)</pre>
Sugerencia: <code>npm install @grammyjs/auto-retry</code>

<!-- test.suite_passed (BATCHED) -->
<b>[OK] Tests pasaron</b>
Suite: <code>notification-pipeline</code>
Tests: 12/12 | Duracion: 3.2s | Coverage: 87%

<!-- test.suite_failed (IMMEDIATE) -->
<b>[FAIL] Tests fallaron</b>
Suite: <code>notification-pipeline</code>
Tests: 10/12 (2 fallaron) | Duracion: 4.1s

Fallos:
<pre>  FAIL pipeline.group() should batch within 30s window
    Expected: 1 message
    Received: 3 messages

  FAIL pipeline.dedup() should reject duplicate events
    AssertionError: idempotency check failed</pre>
```

#### GIT (operaciones git)

```html
<!-- git.push_complete (BATCHED) -->
<b>[GIT] Push completado</b>
Branch: <code>feature/telegram_notification</code>
Commits: 3 nuevos | Remote: <code>origin</code>
Ultimo: <i>"feat(notifications): add telegram adapter"</i>

<!-- git.pr_created (IMMEDIATE) -->
<b>[GIT] Pull Request creado</b>
PR #14: <i>"feat: Telegram notification bot for MAIS+ Framework"</i>
Branch: <code>feature/telegram_notification</code> -> <code>master</code>
URL: https://github.com/Ghenwy/M.A.I.S/pull/14

<!-- git.commit_complete (DIGEST) - se agrupa en digest -->
```

#### SYSTEM (lifecycle del framework)

```html
<!-- framework.started (IMMEDIATE) -->
<b>[SYSTEM] MAIS+ Framework iniciado</b>
Version: v10.2.0 | Node: v20.11.0
Rama: <code>feature/telegram_notification</code>
Notificaciones: activas (Telegram)
Sesion: <code>SESSION-2026-02-26-143205</code>

<!-- framework.shutdown (IMMEDIATE) -->
<b>[SYSTEM] MAIS+ Framework detenido</b>
Sesion: <code>SESSION-2026-02-26-143205</code>
Duracion total: 2h 15m
Tareas completadas: 5 | Fallos: 1 | Commits: 8
```

### 6.4 Template de DIGEST (resumen periodico)

```html
<!-- Digest cada 5 minutos (si hay actividad) -->
<b>[DIGEST] Resumen (ultimos 5 min)</b>
<code>14:30 - 14:35</code>

Tareas:  2 completadas | 1 en progreso | 0 fallidas
Agentes: 3 activos | 1 idle | 0 errores
Tests:   24/24 pasaron (2 suites)
Git:     2 commits | 0 push

Proxima fase: E5 (Integration) en <i>telegram-bot-integration</i>
Siguiente digest: 14:40

<!-- Digest sin actividad: NO se envia (silencio = todo OK) -->
```

### 6.5 Template de BATCH (mensajes agrupados)

```html
<!-- Batch: multiples eventos del mismo tipo en ventana de 30s -->
<b>[OK] 3 tareas completadas</b>

  1. <code>mais_prd_gen</code> (1m 12s) - PRD generado
  2. <code>mais_plan_creator</code> (2m 05s) - Plan creado (8 subphases)
  3. <code>mais_executor</code> subphase E1 (0m 45s) - Progress init

Pipeline: <code>mais_dev_team</code>
Branch: <code>feature/telegram_notification</code>
```

### 6.6 Inline Keyboard Layouts (Phase 2 ready)

Los templates IMMEDIATE con accion incluiran botones inline cuando Phase 2 este activo:

```
[WAIT] Se requiere tu decision
...
[ Opcion A ]  [ Opcion B ]  [ Opcion C ]
          [ Cancelar ]

[FAIL] Error critico
...
[ Ver logs ]  [ Reintentar ]
       [ Ignorar ]

[GIT] Pull Request creado
...
[ Ver PR ]  [ Aprobar ]
```

Implementacion: `InlineKeyboardMarkup` de Telegram Bot API con `callback_data` que mapea a CommandGateway (Phase 2).

### 6.7 Reglas de formato

| Regla | Aplicacion |
|-------|------------|
| Nombres de comando en `code` | `<code>mais_executor</code>` |
| Nombres de plan en `italic` | `<i>telegram-bot-integration</i>` |
| Paths y branches en `code` | `<code>feature/telegram_notification</code>` |
| Stack traces en `pre` | `<pre>Error at line:42</pre>` |
| Texto descriptivo en plain | Sin formato especial |
| Negrita solo en prefijo | `<b>[OK]</b>`, `<b>[FAIL]</b>` |
| Max lineas por mensaje | 10 (individual), 20 (digest/batch) |
| Separador entre secciones | Linea vacia (no `---` ni HTML hr) |
| Idioma | Castellano tecnico (alineado con MAIS+ framework) |
| Timestamps | HH:MM:SS (hora local del sistema) |

---

## 7. CONFIGURACION Y SEGURIDAD

### Patron de settings (extiende settings.local.json existente)

```json
{
  "secrets": {
    "telegram_bot_token": {
      "value": "__BOT_TOKEN__",
      "description": "MAIS+ Notification Bot token from @BotFather"
    },
    "telegram_chat_id": {
      "value": "__CHAT_ID__",
      "description": "Developer chat/group ID for notifications"
    }
  },
  "notifications": {
    "enabled": true,
    "channels": ["telegram"],
    "verbosity": "normal",
    "batch_window_ms": 30000,
    "digest_interval_ms": 300000,
    "immediate_events": ["error.critical", "input.required", "task.failed", "task.waiting_input"],
    "muted_events": []
  }
}
```

### Seguridad (4 capas)

| Capa | Mecanismo | Implementacion |
|------|-----------|----------------|
| L1: Token | Bot token en settings.local.json (gitignored) | Nunca hardcoded, nunca en repo |
| L2: Chat ID | Whitelist de chats autorizados | ALLOWED_CHAT_IDS middleware |
| L3: Input | Whitelist de comandos (Phase 2) | Regex validation pre-ejecucion |
| L4: Rate | Token bucket por chat_id | Max N comandos/minuto |

---

## 8. EXTENSIBILIDAD: Puerta abierta a control remoto (Phase 2)

### Arquitectura preparada desde Phase 1

```
Phase 1 (notificaciones):
  Framework -> EventBus -> Pipeline -> TelegramAdapter -> Bot -> Usuario

Phase 2 (bidireccional, SIN reescribir Phase 1):
  Usuario -> Bot -> CommandGateway -> Auth -> CommandRouter -> EventBus -> Framework
                                                                    |
                                                              (mismos eventos)
```

### Comandos Phase 2 previstos

```
/status    - Estado del framework (tareas, agentes, errores)
/stop      - Detener tarea actual
/run <cmd> - Ejecutar comando MAIS+
/logs      - Ultimas 10 lineas de log
/approve   - Aprobar accion pendiente (input.required)
/reject    - Rechazar accion pendiente
/help      - Lista de comandos disponibles
```

### Patron de implementacion Phase 2

```javascript
// CommandGateway: se agrega SIN tocar Phase 1
bot.command('status', authMiddleware, async (ctx) => {
  const state = getFrameworkState();
  await ctx.reply(formatStatus(state), { parse_mode: 'HTML' });
});

// El AuthMiddleware es solo chatId whitelist
const authMiddleware = async (ctx, next) => {
  if (!ALLOWED_CHATS.has(String(ctx.chat?.id))) return;
  await next();
};
```

### Session Management (Phase 2)

- Single-user: estado en memoria, session timeout 7 dias
- Estado autoritativo siempre local; Telegram es espejo eventual-consistent
- Subconjunto de estado read-only expuesto: currentTask, agentStatus, lastError, queueDepth

---

## 9. PATHS DE IMPLEMENTACION

### Path A: Minimalista (recomendado para Phase 1)

```
Archivos nuevos:
  .claude/core/scripts/notifications/
    notification-bus.js        - Wrapper del EventBus existente
    notification-pipeline.js   - ROUTE -> GROUP -> DEDUP -> DELIVER
    telegram-adapter.js        - grammY bot, sendMessage con HTML
    notification-config.js     - Lee settings.local.json, defaults
    index.js                   - API publica: init(), notify(), shutdown()

Archivos modificados:
  settings.template.json       - Agregar telegram secrets + notifications config
  hooks/post-execution.js      - Llamar notification-bus al final de E14

Dependencias:
  grammy                       - Bot framework
  @grammyjs/auto-retry         - Rate limit handling
```

Estimacion: 5-8 archivos, ~600-800 LOC total.

### Path B: Full Pipeline desde dia 1

Igual que Path A pero con:
- BullMQ + Redis para cola persistente
- Multiples canales (Telegram + Console + File)
- Dashboard widget para notificaciones

Estimacion: 10-12 archivos, ~1200-1500 LOC.

### Path C: Microservicio separado

Bot como proceso independiente comunicandose via IPC/socket con el framework.

Estimacion: Complejidad alta, ~2000+ LOC, no justificado para single-user.

**RECOMENDACION: Path A** (confianza 90%)

Razones: Minimo viable con maxima calidad. El pipeline en memoria es suficiente para single-user. BullMQ/Redis se agrega solo si se demuestra necesidad (YAGNI). El Adapter pattern permite agregar canales despues sin reescribir.

---

## 10. REFERENCIAS ARQUITECTURALES

| Referencia | Patron aplicable | Fuente |
|------------|-----------------|--------|
| Prometheus AlertManager | Pipeline ROUTE->GROUP->INHIBIT->DEDUP->DELIVER | prometheus.io |
| GitHub Actions notifications | Granularidad por step, no monolitico | github.com |
| claude-code-telegram | Bidireccional via Bot API, sin puertos locales | github.com/RichardAtCT |
| opencode-telegram-bot | Monitor AI tasks from phone | github.com/grinev |
| Jenkins Telegram Plugin | One-way simple, probado en produccion | plugins.jenkins.io |

---

## 11. SELECCION FINAL

| Dimension | Decision | Confianza |
|-----------|----------|-----------|
| Libreria | grammY v1.39.2 | 88% |
| Transporte | Long Polling | 92% |
| Arquitectura | 3 capas (Bus + Pipeline + Adapter) | 90% |
| Path | A: Minimalista | 90% |
| Pipeline | ROUTE -> GROUP -> DEDUP -> DELIVER | 85% |
| Formato | HTML parse_mode | 95% |
| Config | settings.local.json (patron existente) | 95% |
| Eventos core | 20 tipos en 7 categorias | 88% |
| Phase 2 ready | SI (CommandGateway + AuthMiddleware) | 87% |

---

*MAIS+ Framework v10.1.0 | Brainstorming Telegram Notifications*
*Generado: 2026-02-26 | Issue #11 | Branch: feature/telegram_notification*
