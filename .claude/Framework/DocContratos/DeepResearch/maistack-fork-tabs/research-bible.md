# Research Bible: MaiStack Conversation Fork Tabs

**Date**: 2026-03-20 | **Sources**: 14 verified | **Depth**: DEEP | **Consensus**: HIGH on primary recommendation

---

## TL;DR (30 segundos)

- `/fork`, `/branch`, `--fork-session` son primitivas REALES y en produccion en Claude Code CLI (Tier A, oficial). Las sesiones bifurcadas se agrupan bajo su raiz en el picker de `/resume`.
- El `session_id` del fork se expone en el campo `session_id` del mensaje `result` del stream JSONL — Gap 1 del research anterior **cerrado**: es extraible del SSE.
- Los permisos de sesion NO se heredan en un fork — deben re-aprobarse. Esto interactua con el bug #109 (Permission Mode).
- MaiStack tiene el 70% de la infraestructura lista. Lo que falta: `ConversationTab` class + `TabBar.svelte` + lazy fork en primer mensaje.
- Patron canonico Svelte 5: clase con `$state` en propiedades (v8-optimizado). Anti-patron critico: exportar variables `$state` directamente entre modulos (solo se importa el valor actual, no la reactividad).

---

## Hallazgos por Pregunta

### Q1: Mejores patrones de UI para bifurcacion de conversaciones en AI IDEs

**Patron 1 — Inline branching** (ChatGPT, Claude.ai web): editar un mensaje anterior genera una nueva rama. Navegacion izquierda/derecha entre versiones. Sin pestanas — ramas como version-slots dentro del mismo hilo. Aplicabilidad a MaiStack: BAJA (requiere edicion de mensajes historicos, complejidad alta).

**Patron 2 — Fork-tab explicito** (LibreChat, Claude Code, Cursor): fork crea sesion completamente independiente navegada via pestanas o selector. Es el modelo iTerm2. Tres modos en LibreChat: solo ruta directa / con ramas relacionadas / todos los mensajes hasta el punto. ESTE es el patron correcto para MaiStack.

**Patron 3 — Tab bar en panel de agente** (Zed AI): Zed annadio barra de tabs al Agent Panel para hilos paralelos. Boton "+" crea nuevo hilo. Cada hilo mantiene historial y posicion de scroll propios. Al volver a un hilo largo, se regresa exactamente al punto anterior sin snap al fondo. Directamente inspirador para la implementacion de MaiStack.

**Patron 4 — Worktree + agente por tab** (Cursor 2.0): Cmd+T abre nueva pestana con agente en worktree aislado. Hasta 20 worktrees por workspace. Evaluacion automatica de runs paralelos en v2.2 (recomienda la mejor solucion). Demasiado pesado para MaiStack — worktrees de git no corresponden a nuestra necesidad de fork de conversacion.

**Fuentes**: LibreChat docs (Tier A), Claude Code official docs (Tier A), Zed AI Agent Panel docs (Tier B), Cursor parallel agents (Tier B), Cursor 2.0 Techzine (Tier B).

---

### Q2: Mecanica tecnica de --fork-session (GAP CERRADO)

**Comportamiento confirmado** (Tier A — docs oficiales Claude Code):

```bash
# Desde CLI:
claude --continue --fork-session         # fork de la sesion mas reciente
claude --resume <nombre|id> --fork-session  # fork de sesion especifica

# Desde dentro de sesion activa:
/fork <nombre>
/branch <nombre>    # alias de /fork
```

**Propiedades criticas**:
1. Fork crea nueva sesion con nuevo UUID propio
2. Copia el historial completo hasta ese punto
3. Sesion original queda intacta
4. Sesiones bifurcadas aparecen agrupadas bajo su raiz en el picker de `/resume` (y en `claude --resume` sin args)
5. **CRITICO**: Permisos de sesion NO se heredan en fork — deben re-aprobarse (interaccion directa con bug #109)

**Extraccion del nuevo session_id** (GAP 1 CERRADO):
El `session_id` esta en el campo `session_id` del `ResultMessage` (Python) / `SDKResultMessage` (TypeScript) — presente en todos los resultados exitosos y de error del stream JSONL/SSE. En `ClaudeCLIAdapter.ts`, el patron de extraccion ya existe en la logica de `extractedSessionId` — aplica identicamente al fork.

**Almacenamiento JSONL**:
`~/.claude/projects/<encoded-cwd>/<session-id>.jsonl`
donde `<encoded-cwd>` = directorio de trabajo con todos los caracteres no-alfanumericos reemplazados por `-`.

**Fuentes**: Claude Code common-workflows oficial (Tier A), wmedia.es fork-session guide (Tier B), Claude Agent SDK hexdocs (Tier B), github.com/anthropics/claude-code issue #16276 y #32631 (Tier A).

---

### Q3: Patron canonico Svelte 5 para estado aislado por tab

**Patron RECOMENDADO — Clase con $state** (Tier A — docs Svelte 5 oficiales + Mainmatter):

```typescript
// domain/tabs/ConversationTab.ts
class ConversationTab {
  messages = $state<Message[]>([]);
  streamingMessageId = $state<string | null>(null);
  activeSessionId = $state<string | null>(null);
  chatError = $state<string | null>(null);
  label = $state<string>('');
  parentSessionId: string | null;
  engine: ChatEngine;

  constructor(label: string, parentSessionId: string | null, engine: ChatEngine) {
    this.label = label;
    this.parentSessionId = parentSessionId;
    this.engine = engine;
  }
}

// MaiStack.svelte
let tabs = $state<ConversationTab[]>([]);
let activeTabIdx = $state(0);
let activeTab = $derived(tabs[activeTabIdx]);
```

**Por que clase y no POJO**:
- v8 (motor JS) optimiza clases mucho mejor que objetos planos
- El proxy profundo de Svelte 5 rastrea mutaciones en propiedades de instancias de clase automaticamente
- Las clases con `$state` son mas performantes: documentado en Svelte 5 official docs

**ANTI-PATRON CRITICO**:
```typescript
// MAL: exportar variable $state directamente entre modulos
let count = $state(0);
export { count }; // Solo importa el valor actual — NO es reactivo en otros modulos
```

**Causa**: limitacion de JavaScript — al importar, solo se recibe el valor en ese momento, no la referencia reactiva. La solucion es exportar siempre un objeto/instancia de clase donde la propiedad vive en una clausura.

**Fuentes**: Mainmatter Svelte 5 global state (Tier B), teta.so Svelte 5 runes guide (Tier B), Svelte 5 official docs (Tier A).

---

### Q4: Comparativa de herramientas AI IDE con tabs paralelos

| Herramienta | Mecanismo | Max paralelo | Aislamiento | Relevancia para MaiStack |
|-------------|-----------|-------------|-------------|--------------------------|
| **Claude Code CLI** | /fork, /branch, --fork-session | Sin limite documentado | Session UUID propio | DIRECTA — mismo CLI que usamos |
| **Zed AI** | Tab bar en Agent Panel, "+" button | Sin limite documentado | Historial + scroll por tab | MUY ALTA — patron UI identico al objetivo |
| **LibreChat** | Fork desde mensaje especifico, 3 modos | Sin limite | Conversacion independiente | ALTA — modelo de datos inspirador |
| **Cursor 2.0** | Cmd+T, worktrees, 20 max | 20 worktrees | Git worktree completo | MEDIA — demasiado pesado para conversacion |
| **Aider** | Sin tabs nativos — multiples terminales | N/A | Sesiones CLI separadas | BAJA — sin UI propia |
| **Continue.dev** | Sin tabs en 2025 | N/A | N/A | BAJA — extension de editor |

---

### Q5: Riesgos de context explosion en forks paralelos

**Problema documentado** (Google Developers Blog, Tier B):
Cuando un agente raiz pasa su historial completo a un sub-agente, y ese sub-agente hace lo mismo, el recuento de tokens se dispara y los agentes se confunden con historial irrelevante. En forks paralelos con 3 tabs en una sesion de 50+ mensajes: potencialmente 3x el contexto activo simultaneamente.

**Datos cuantitativos**:
- Claude Sonnet 4.6 / Opus 4.6: 1M tokens de contexto — el limite duro es alto, pero la calidad de razonamiento se degrada antes de alcanzarlo
- Threshold practico de degradacion: ~32K tokens (dbreunig.com, Tier B, investigacion anterior)
- Mejora con compactacion previa: 26% mejora en calidad de respuesta + reduccion de 90% en tokens (Mem0, Tier C)

**Mitigaciones recomendadas**:
1. **Lazy fork**: no bifurcar al crear la pestana — bifurcar en el primer mensaje. Costo 0 si el usuario no llega a escribir nada en el fork.
2. **Warn-before-fork**: si la sesion tiene >30 mensajes, mostrar aviso con opcion de compactar primero (`/compact` o equivalente)
3. **Hard cap**: maximo 3 tabs — balance entre utilidad y explosion de contexto
4. **Lazy loading de historial**: en el fork, cargar el historial solo cuando es necesario para el primer mensaje, no al crear la pestana

**Fuentes**: Google Developers Blog multi-agent context (Tier B), local-ai-zone context optimization (Tier C), Anthropic context engineering blog (Tier A), dbreunig context failure modes (Tier B).

---

## Decision Matrix Completa

| Opcion | Aplica fork real | Estado CLI preservado | Fit Svelte 5 | Complejidad | Puntuacion |
|--------|---------|----------------------|--------------|------------|-----------|
| **A: ConversationTab $state class + CLI fork-session** | SI | SI | ALTA | MEDIA | **9/10** |
| **B: Multi-instancia MaiStack.svelte** | SI | SI | BAJA | ALTA | 5/10 |
| **C: Session-Switch (tabs como alias de sesion)** | NO | N/A | MEDIA | BAJA | 7/10 |
| **D: Fork en memoria (MessageEditor.forkConversation)** | PARCIAL | NO | ALTA | BAJA-MEDIA | 6/10 |
| **E: Hibrido A+D** (CLI fork para Claude, in-memory para otros) | SI | SI para Claude | ALTA | MEDIA | **9.5/10** |

**Opcion E (hibrida) emerge como la recomendacion definitiva**: CLI fork para `ClaudeCLIAdapter`, in-memory fork via `MessageEditor.forkConversation` para `AnthropicAdapter` / `OpenAICompatAdapter` / `GLMAdapter`. Un `ConversationTab` unico que elige la estrategia en funcion del provider activo.

---

## Gaps Actualizados

| Gap | Severidad anterior | Estado actual |
|-----|--------------------|---------------|
| SSE format para session ID de --fork-session | MEDIO | **CERRADO**: `session_id` en ResultMessage del stream |
| Max procesos claude paralelos por directorio | MEDIO | **ABIERTO**: no documentado. Verificar empiricamente con 3 instancias |
| Permisos no heredados en fork | NO DOCUMENTADO | **NUEVO/CRITICO**: permisos deben re-aprobarse. Interaccion con bug #109 |
| forkOf/forkAtMessage en JSONL | BAJO | ABIERTO: propuesto en issue #32631, no confirmado en produccion |

---

## Recomendaciones Priorizadas

| Prioridad | Accion | Razon |
|-----------|--------|-------|
| P0-NOW | Resolver bug #109 ANTES de implementar fork tabs | Permisos no heredados en fork — sin fix del 109, cada fork tab abrira en modo incorrecto |
| P0-NOW | Implementar Opcion E: ConversationTab class hibrida | 9.5/10 — maxima aplicabilidad, infraestructura 70% lista |
| P1-SOON | Test empirico: 3 procesos claude paralelos en mismo directorio | Unico gap de riesgo MEDIO aun abierto |
| P1-SOON | Implementar warn-before-fork para sesiones >30 mensajes | Mitigacion de context explosion |
| P2-LATER | Lazy loading de historial en fork tab | Optimizacion de tokens — no bloqueante |
| P2-LATER | Compactacion automatica antes de fork | Feature UX avanzada |

---

## Fuentes

| Fuente | Tier | Punto clave |
|--------|------|-------------|
| Claude Code common-workflows (oficial) | A | /fork, /branch, --fork-session confirmados; session_id en ResultMessage; permisos no heredados |
| Anthropic context engineering blog | A | Context explosion en multi-agente; compactacion como mitigation |
| GitHub anthropics/claude-code issue #32631 | A | Spec de branching propuesto; forkOf/forkAtMessage en JSONL |
| GitHub anthropics/claude-code issue #16276 | A | Feature request original de conversation branching |
| Svelte 5 official docs | A | $state en clases, anti-patron de exportacion directa |
| LibreChat fork docs | A | Tres modos de fork, model de datos arbol de mensajes |
| Mainmatter Svelte 5 global state | B | Patron clase vs POJO, anti-patron exportacion directa |
| Zed AI Agent Panel docs | B | Tab bar para hilos paralelos, patron UI |
| Cursor parallel agents / worktrees docs | B | Cmd+T para tabs, max 20 worktrees |
| Cursor 2.0 Techzine | B | Evaluacion automatica de runs paralelos |
| wmedia.es fork-session guide | B | Comportamiento --fork-session, permisos no heredados |
| teta.so Svelte 5 runes guide | B | Clase con $state, performance v8 |
| Google Developers Blog multi-agent | B | Context explosion en sub-agentes |
| dbreunig context failure modes | B | Degradacion practica ~32K tokens |

---

*MAIS+ Deep Research v3.3 | Verificado: 2026-03-20 | 14 fuentes | Consenso: ALTO*
