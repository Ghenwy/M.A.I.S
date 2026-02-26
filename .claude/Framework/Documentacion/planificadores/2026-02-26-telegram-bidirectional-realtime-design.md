# Brainstorming: Telegram <-> Claude Code Bidireccional en Tiempo Real

**MAIS+ Framework - Brainstorming v3.0**
**Fecha**: 2026-02-26
**Metodo**: Six Thinking Hats + SCAMPER (decision arquitectonica + mejora de feature)
**Fuentes**: 3 agentes deep research, 63 fuentes, 22+ repos analizados

---

## FASE 0: Deep Context Analysis

### 0.1 Project State
- **Branch**: `feature/telegram_notification` (6 commits pushed)
- **Modulos existentes**: 8 archivos, ~1400 LOC (Grammy bot, IPC, security, templates, hooks)
- **Issue**: #12 (telegram control) - OPEN
- **Stack**: Node.js, grammy@1.39.2, Claude Code CLI 2.1.44
- **Suscripcion**: Claude Max (rateLimitTier: default_claude_max_20x)

### 0.2 Problem Understanding
- **Problema REAL**: El usuario quiere levantarse del PC, ir al salon, y continuar trabajando con Claude Code desde Telegram en su movil. Sin cambio de contexto, sin nueva sesion, sin keyboard local.
- **Quien lo sufre**: Desarrollador individual con workflow movil
- **Impacto**: Interrumpe productividad cuando se aleja del PC
- **Intentos previos**: IPC queue (funciona pero deferred), tmux send-keys (funciona pero requiere tmux)

### 0.3 Constraint Analysis
- Linux 6.8, Ubuntu 24.04 (TIOCSTI deshabilitado)
- VSCode terminal integrada (no tmux por defecto)
- Claude Code NO expone IPC nativa (sockets, pipes)
- Claude -p --resume tiene BUG (Issue #3976)
- child_process.spawn() sin PTY NO funciona con Claude Code (Issue #771)
- CVE-2025-59536: sanitizacion obligatoria de input externo

### 0.4 MAIS+ Strategic Lens
- **Encaja en roadmap**: Si - MAIS+ busca autonomia total del framework
- **Tipo**: Transformacional - habilita workflow completamente nuevo
- **Vision**: Control remoto de agentes IA desde cualquier dispositivo

---

## FASE 1-2: Ideation (Six Hats + SCAMPER)

### Idea 1. Claude Agent SDK Bridge (Grammy + SDK)

**Concepto**: Reemplazar el CLI interactivo por el Agent SDK oficial de Anthropic como backend del bot Telegram. El bot usa `query()` con `resume=session_id` para mantener contexto entre mensajes.

**Por que funciona**: El Agent SDK es la misma infraestructura que usa Claude Code internamente. Soporta sesiones persistentes, streaming, custom tools, y MCP servers in-process. Dos implementaciones de referencia ya existen y funcionan (RichardAtCT, claudegram).

**Implementacion**:
- Instalar `@anthropic-ai/claude-agent-sdk` en el proyecto
- Crear `sdk-bridge.js`: instanciar SDK client, gestionar session_id en SQLite/JSON
- Modificar `bot-daemon.js`: free text -> `sdkClient.query(text, {resume: sessionId})` en vez de tmux/IPC
- Stream response chunks -> enviar a Telegram progresivamente
- Persistir session_id por chat para continuidad

**Mejora**:
- Tiempo real inmediato (no deferred)
- Contexto completo preservado entre mensajes
- Sin dependencia de tmux, keyboard, ni proceso CLI externo

**Ventajas**:
- Patron oficial de Anthropic (SDK first-party)
- 2 repos de referencia completos (Python + TypeScript)
- Streaming nativo para respuestas largas
- MCP servers in-process (<0.1ms por tool call)
- Multi-sesion posible (diferentes directorios)

**Riesgos | Mitigacion**:
- Sesion SDK != sesion CLI interactiva actual -> Aceptar que son sesiones paralelas; el SDK tiene acceso a los mismos archivos del proyecto
- Rate limits del SDK en uso continuo -> Claude Max tiene tier generoso; implementar backoff
- No documentado conflicto SDK+CLI en mismo directorio -> Testear; diferentes session stores
- CVE-2025-59536 sanitizacion -> Sanitizar todo input antes de pasar al SDK

**Alternativas**:
- Python SDK (v0.1.34) vs TypeScript SDK (v0.2.37): TS preferido por coherencia con Grammy
- SQLite vs JSON para session store: JSON suficiente para single-user
- Streaming parcial a Telegram vs respuesta completa: Streaming mejora UX

**Feasibility**: 9/10 | **MAIS+ Score**: 92/100

---

### Idea 2. node-pty Launcher (PTY Wrapper)

**Concepto**: Crear un launcher que inicia Claude Code via `node-pty` con TTY real. El bot Telegram inyecta input con `pty.write()` y captura output con `pty.onData()`. Claude Code cree que tiene un terminal real.

**Por que funciona**: node-pty crea un par PTY master/slave real. El proceso hijo (Claude Code) recibe el slave como stdin/stdout. Escribir al master = simular keyboard input. Es como tmux pero programatico.

**Implementacion**:
- Instalar `node-pty` (npm)
- Crear `claude-launcher.js`: `pty.spawn('claude', [], {name:'xterm-256color', cols:120, rows:40})`
- Parsear output ANSI con `strip-ansi` para enviar texto limpio a Telegram
- Bot daemon: free text -> `pty.write(text + '\r')` para inyectar
- Output watcher: `pty.onData()` -> filtrar prompts -> enviar a Telegram

**Mejora**:
- Input directo en el proceso Claude Code real
- Claude Code mantiene TODO su estado interno (tools, memory, hooks, context)
- Comportamiento identico a usar keyboard

**Ventajas**:
- Preserva la sesion REAL de Claude Code (no es sesion paralela)
- Claude Code usa su sistema de hooks, memory, cascade completo
- Compatible con todos los features de MAIS+
- Probado por so2liu/pty-mcp y gergomiklos/heyagent

**Riesgos | Mitigacion**:
- Requiere LANZAR Claude Code via wrapper (no conectar a existente) -> Aceptable para sesiones "remote-ready"
- Output ANSI es ruidoso (colores, cursor, spinners) -> strip-ansi + regex para extraer texto relevante
- Una sola sesion por instancia -> Suficiente para single-user
- Latencia de parseo output -> Buffer con timeout para agrupar chunks

**Alternativas**:
- node-pty vs socat: node-pty mas integrado en Node.js ecosystem
- Launcher separado vs integrado en bot-daemon: Separado para modularidad
- Parseo ANSI basico vs xterm.js headless: basico suficiente para texto

**Feasibility**: 7/10 | **MAIS+ Score**: 78/100

---

### Idea 3. Hibrido Inteligente (IPC actual + SDK para mensajes remotos)

**Concepto**: Mantener la sesion CLI interactiva en VSCode para trabajo local. Cuando el usuario envia desde Telegram Y Claude esta idle, el bot usa el Agent SDK con `--resume` del session_id actual para procesar el mensaje. Cuando el usuario esta local, el IPC bridge actual (UserPromptSubmit) sigue funcionando.

**Por que funciona**: Combina lo mejor de ambos mundos. No cambia el workflow local (VSCode terminal). Agrega capacidad remota via SDK cuando el usuario se va del PC. El session_id permite compartir contexto.

**Implementacion**:
- Detectar `claude_status === 'idle'` en state-sync.json (ya implementado)
- Cuando idle + mensaje Telegram: bot usa SDK `query(text, {resume: currentSessionId})`
- Cuando busy/local: mantener IPC queue actual (UserPromptSubmit bridge)
- Capturar session_id del proceso CLI actual (via hooks o transcripts)
- Respuesta SDK -> Telegram; resultado queda en el historial de sesion compartido

**Mejora**:
- Preserva workflow local completamente
- Agrega capacidad remota sin romper nada existente
- Contexto compartido entre CLI y SDK (mismo session_id)

**Ventajas**:
- Zero cambio en workflow local
- 1400 LOC existentes se mantienen intactos
- Fallback graceful: si SDK falla, IPC queue sigue funcionando
- Aprovecha TODA la infraestructura existente (hooks, security, audit)

**Riesgos | Mitigacion**:
- Conflicto CLI+SDK simultaneo en mismo session -> Solo activar SDK cuando CLI esta idle; mutex via state-sync.json
- session_id del CLI puede no ser accesible -> Investigar ~/.claude/projects/ para session files
- SDK puede alterar el estado que el CLI espera -> Testear compatibilidad
- Complejidad dual mode -> Abstraer en un dispatcher que decide mode automaticamente

**Alternativas**:
- SDK resume vs SDK sesion independiente: resume preferido para contexto compartido
- Auto-detect idle vs manual toggle desde Telegram: auto-detect con /status override
- Bidireccional completo vs solo consultas desde movil: empezar con consultas, iterar

**Feasibility**: 6/10 | **MAIS+ Score**: 82/100

---

### Idea 4. node-pty Daemon (Siempre via PTY)

**Concepto**: Crear un servicio daemon `claude-pty-daemon.js` que SIEMPRE lanza Claude Code via node-pty. El usuario se conecta localmente via terminal web (xterm.js) o socket, y desde Telegram via el bot. Un unico proceso Claude Code sirve ambos canales.

**Por que funciona**: Centraliza el acceso a Claude Code en un unico daemon con PTY. Tanto el acceso local como remoto pasan por el mismo canal. No hay dos sesiones, es una sola.

**Implementacion**:
- Crear `claude-pty-daemon.js`: spawn Claude Code via node-pty
- Exponer terminal via Unix socket o WebSocket local (puerto 9090)
- Bot Telegram: free text -> write al socket -> output streamed a Telegram
- Terminal local: `websocat ws://localhost:9090` o xterm.js web
- VSCode: custom terminal profile que conecta al daemon

**Mejora**:
- UNA sola sesion accesible desde multiples clientes
- Tiempo real para ambos canales (local y remoto)
- Estado completamente unificado

**Ventajas**:
- Resuelve el problema de raiz: unica sesion, multiples accesos
- Output identico en todos los clientes
- Claude Code tiene TTY real, todos los features funcionan

**Riesgos | Mitigacion**:
- Complejidad alta: daemon + WebSocket + parser ANSI -> Implementar incrementalmente
- Output ANSI a Telegram es problematico -> Filtro inteligente (solo texto post-herramientas)
- Requiere cambiar como se lanza Claude Code -> Script launcher que el usuario ejecuta una vez
- VSCode terminal custom profile -> Documentar setup paso a paso

**Alternativas**:
- WebSocket vs Unix socket: Unix socket mas seguro (no expone puerto)
- xterm.js web vs terminal nativa: terminal nativa mas simple
- Daemon siempre-on vs lanzar bajo demanda: bajo demanda reduce recursos

**Feasibility**: 5/10 | **MAIS+ Score**: 75/100

---

### Idea 5. Grammy Bot + SDK Puro (Rewrite)

**Concepto**: Reescribir el bot como aplicacion standalone que usa SOLO el Agent SDK. Sin CLI, sin hooks, sin IPC. El bot ES el cliente de Claude. Toda interaccion (local via Telegram desktop o remota via movil) pasa por Telegram.

**Por que funciona**: Elimina la dualidad CLI/bot. Si todo pasa por Telegram, no hay problema de sincronizacion de sesiones. El SDK maneja todo.

**Implementacion**:
- Nuevo `mais-telegram-agent.js`: Grammy + Agent SDK + session persistence
- Migrar seguridad existente (auth, rate limit, audit) al nuevo bot
- Agregar MCP servers in-process (filesystem, code execution)
- Interfaz: /new para nueva sesion, /continue para resumir, texto libre para mensajes
- Persistencia: SQLite con session_id + chat_id + project_dir

**Mejora**:
- Arquitectura drasticamente simplificada
- Un solo canal de comunicacion
- No hay dualidad CLI/Telegram

**Ventajas**:
- Mas simple conceptualmente
- Funciona desde cualquier dispositivo (PC y movil son lo mismo)
- Session management nativo del SDK
- Basado en patron probado (RichardAtCT/claude-code-telegram)

**Riesgos | Mitigacion**:
- Pierde el workflow VSCode IDE integration -> VSCode tiene extension Telegram; o aceptar trade-off
- Pierde los hooks del CLI (cascade, memory warmup) -> Reimplementar via SDK callbacks
- 1400 LOC existentes desperdiciados parcialmente -> Reusar modulos de seguridad y templates
- Experiencia de desarrollo limitada a Telegram UI -> Para coding largo, suboptimo

**Alternativas**:
- Full rewrite vs wrapper sobre bot existente: wrapper mas pragmatico
- SQLite vs archivo JSON: SQLite para multi-sesion
- Solo Telegram vs tambien web UI: Telegram first, web despues

**Feasibility**: 7/10 | **MAIS+ Score**: 68/100

---

### Idea 6. Dual-Process Sync (CLI local + SDK remoto con sync)

**Concepto**: Dos procesos Claude Code: uno interactivo en VSCode (para trabajo local) y otro via SDK (para Telegram remoto). Ambos comparten el mismo directorio de proyecto. Un sincronizador mantiene coherencia del contexto via memory files compartidos.

**Por que funciona**: Cada proceso tiene su propia sesion pero trabaja sobre los mismos archivos. El contexto "importante" (decisiones, cambios, memoria) se sincroniza via el sistema de Memory de MAIS+ que ya existe.

**Implementacion**:
- Bot daemon: mensaje Telegram -> SDK `query(text)` con CWD del proyecto
- Memory sync: ambos procesos leen/escriben a `.claude/Memory/` (ya existente)
- State bridge: cuando SDK completa una tarea, escribe resumen a `state-sync.json`
- CLI hook: al volver al PC, UserPromptSubmit inyecta resumen de lo hecho remotamente
- Notificaciones bidireccionales ya implementadas cubren el feedback

**Mejora**:
- No interfiere con sesion local activa
- Trabajo remoto es independiente pero sincronizado
- Aprovecha Memory system de MAIS+ como canal de sync

**Ventajas**:
- Cero riesgo de conflicto de sesiones (son independientes)
- Workflow local inalterado
- Infraestructura existente (Memory, hooks, audit) se reutiliza completamente
- Escalable: podria soportar multiples dispositivos

**Riesgos | Mitigacion**:
- Dos sesiones pueden editar el mismo archivo -> SDK trabaja con --allowedTools limitados o confirmar antes de editar
- Contexto no es 100% compartido (diferentes conversation histories) -> Memory sync compensa; resumen al volver
- Mas complejo de debuggear -> Audit log ya existe, agregar cross-process tracking

**Alternativas**:
- Full sync vs partial sync: partial (solo Memory + state) mas pragmatico
- SDK con todos los tools vs subconjunto seguro: subconjunto para evitar conflictos
- Sync automatico vs manual (/sync command): automatico via hooks

**Feasibility**: 7/10 | **MAIS+ Score**: 80/100

---

### Idea 7. Launcher Script + Auto-tmux (Pragmatico)

**Concepto**: Crear un script `mais-remote.sh` que lanza Claude Code DENTRO de tmux automaticamente, con deteccion y reattach. El usuario ejecuta `mais-remote` en vez de `claude` y obtiene capacidad remota automatica. Minimo cambio, maximo resultado.

**Por que funciona**: tmux send-keys YA FUNCIONA (verificado). El unico problema era que el usuario no iniciaba Claude Code en tmux. Un launcher que lo haga automaticamente elimina la friccion.

**Implementacion**:
- Crear `mais-remote.sh`: detecta/crea sesion tmux "mais", lanza `claude` dentro
- session-start hook (ya implementado) detecta tmux y almacena target automaticamente
- Bot daemon (ya implementado) inyecta via tmux send-keys
- Si usuario abre VSCode terminal, puede hacer `tmux attach -t mais` para ver la sesion
- Agregar `/remote` comando en Telegram para verificar estado de sesion tmux

**Mejora**:
- CERO nuevo codigo en el bot (todo ya funciona)
- Solo un script launcher de ~30 lineas
- Full real-time ya verificado

**Ventajas**:
- Implementacion en 30 minutos (ya casi todo esta hecho)
- tmux send-keys verificado end-to-end
- Sesion REAL de Claude Code (no SDK paralelo)
- Todos los hooks, memory, cascade funcionan
- tmux attach desde cualquier terminal para monitor local

**Riesgos | Mitigacion**:
- Usuario debe recordar usar `mais-remote` en vez de `claude` -> Alias en .bashrc
- tmux dentro de VSCode terminal -> Funcional pero UX no ideal; documentar
- Un solo usuario por sesion tmux -> Suficiente para single-dev
- Output tmux en Telegram es ruidoso -> Ya tenemos extractLastResponse() para respuestas limpias

**Alternativas**:
- tmux vs GNU Screen: tmux mas moderno y ya implementado
- Script bash vs alias simple: script con logica de deteccion
- Launcher manual vs systemd service: manual es suficiente

**Feasibility**: 10/10 | **MAIS+ Score**: 72/100

---

## FASE 3: Ranking y Contrastacion

| # | Idea | Feasibility (30%) | Impacto (40%) | Unico (15%) | MAIS+ Fit (15%) | Score | Priority |
|---|------|-------------------|---------------|-------------|-----------------|-------|----------|
| 1 | Agent SDK Bridge | 9/10 (27) | Alto (36) | Si (14) | Alto (15) | **92** | **NOW** |
| 3 | Hibrido IPC+SDK | 6/10 (18) | Alto (36) | Si (14) | Alto (14) | **82** | NEXT |
| 6 | Dual-Process Sync | 7/10 (21) | Alto (32) | Si (13) | Alto (14) | **80** | NEXT |
| 2 | node-pty Wrapper | 7/10 (21) | Alto (32) | No (10) | Alto (15) | **78** | NEXT |
| 4 | node-pty Daemon | 5/10 (15) | Alto (36) | Si (12) | Medio (12) | **75** | LATER |
| 7 | Launcher Auto-tmux | 10/10 (30) | Medio (28) | No (4) | Medio (10) | **72** | **NOW** |
| 5 | Grammy SDK Rewrite | 7/10 (21) | Medio (24) | No (8) | Alto (15) | **68** | LATER |

---

## FASE 4: Mind Map

```mermaid
mindmap
  root((Telegram Bidireccional))
    SDK_Path["SDK Path (Oficial)"]
      id1["1. Agent SDK Bridge"]
      id3["3. Hibrido IPC+SDK"]
      id5["5. Grammy SDK Rewrite"]
    PTY_Path["PTY Path (Wrapper)"]
      id2["2. node-pty Wrapper"]
      id4["4. node-pty Daemon"]
    Pragmatic["Pragmatico (Ya funciona)"]
      id7["7. Auto-tmux Launcher"]
      id6["6. Dual-Process Sync"]
```

---

## FASE 5: Recomendacion y Next Steps

### GANADORA: Idea 1 - Agent SDK Bridge (Score: 92)

**Justificacion**: Es el patron oficial de Anthropic, tiene 2 implementaciones de referencia completas, no requiere tmux ni wrappers, y proporciona tiempo real inmediato con preservacion de contexto via session resume. La suscripcion Claude Max del usuario asegura rate limits generosos.

### COMPLEMENTO INMEDIATO: Idea 7 - Auto-tmux Launcher (Score: 72)

**Justificacion**: Mientras se implementa el SDK Bridge (Idea 1), el launcher auto-tmux da capacidad remota INMEDIATA con cero codigo nuevo. Se implementa en 30 minutos. Todo el codigo de tmux send-keys ya esta verificado.

### PLAN DE EJECUCION RECOMENDADO

**Fase 1 - AHORA (hoy)**: Idea 7 - Auto-tmux Launcher
- Crear `mais-remote.sh` (30 lineas, 30 min)
- El usuario lanza `mais-remote` para sesiones con control remoto
- tmux send-keys ya funciona end-to-end

**Fase 2 - SIGUIENTE (1-2 dias)**: Idea 1 - Agent SDK Bridge
- Instalar `@anthropic-ai/claude-agent-sdk`
- Estudiar RichardAtCT/claude-code-telegram como referencia
- Crear `sdk-bridge.js` integrado con bot-daemon existente
- Testear: Telegram -> SDK query -> response -> Telegram

**Fase 3 - DESPUES (iterativo)**: Idea 3 - Hibrido inteligente
- Agregar deteccion automatica de modo (local vs remoto)
- Sync via Memory system
- SDK activo solo cuando CLI esta idle

### ACCIONES INMEDIATAS

- [ ] **Do Now**: Crear `mais-remote.sh` launcher (30 min)
- [ ] **Do Now**: Verificar `@anthropic-ai/claude-agent-sdk` esta disponible en npm
- [ ] **Do Next**: Clonar y estudiar RichardAtCT/claude-code-telegram
- [ ] **Do Next**: Implementar sdk-bridge.js minimo viable
- [ ] **Ask**: Confirmar con usuario si prefiere Fase 1 (tmux launcher rapido) o ir directo a Fase 2 (SDK)

---

## Decisiones Pendientes

| Decision | Opciones | Recomendacion |
|----------|----------|---------------|
| SDK language | Python v0.1.34 vs TypeScript v0.2.37 | TypeScript (coherencia con Grammy) |
| Session store | SQLite vs JSON file | JSON para single-user, SQLite si multi |
| Deploy model | Integrado en bot-daemon vs proceso separado | Integrado (menos complejidad ops) |
| Streaming | Chunks parciales vs respuesta completa | Chunks parciales (mejor UX movil) |
| Security | Sanitizar input vs sandbox SDK | Ambos (defense in depth) |

---

*MAIS+ Framework - Brainstorming v3.0*
*Deep Thinking + 7 Ideas Contrastadas + Ranking Accionable*
