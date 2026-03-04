# INVENTARIO MAIS+ FRAMEWORK - Sistema Memoria y Framework Outputs

**Fecha**: 2026-03-04
**Ultima actualizacion**: 2026-03-04

---

## Sistema de Memoria (Three-Tier)

### Estructura

```
.claude/Memory/
|-- CLAUDE.md                 # Indice memoria
|-- agentMemory.json          # Logs ejecucion (MB-XXXXXX)
|-- frameworkMemory.json      # Base conocimiento (K-XXXXXX)
|-- maisMemory.json           # Patrones comportamiento (P/N-XXXXXX)
```

### agentMemory.json

**Proposito**: Logs de ejecucion de agentes

**Schema**:
```json
{
  "memory_bank": {
    "version": "1.0",
    "entries": [
      {
        "id": "MB-XXXXXX",
        "timestamp": "ISO-8601",
        "agent": "agent_name",
        "scope": "scope/context",
        "metrics": { "status": "ok|warn|fail" },
        "refs": ["file_paths"],
        "refs_missing": false,
        "notes": "Description"
      }
    ]
  }
}
```

**Entradas actuales**: 43 (Actualizado: 2026-03-04)

**Entradas destacadas**:
| ID | Agente | Scope | Status |
|----|--------|-------|--------|
| MB-000002 | mais_master_orchestrator | health-check | ok |
| MB-000003 | mais_master_orchestrator | pokedex-creation | ok |
| MB-000015 | mais_deep_researcher | dashboard-architecture | ok |
| MB-000016 | mais_deep_researcher | json-vs-toml | ok |
| MB-000017 | mais_deep_researcher | prompt-enhancer | ok |
| MB-000018 | mais_deep_researcher | context-knowledge | ok |
| MB-000019 | mais_deep_researcher | rag-graph | ok |
| MB-000020 | mais_deep_researcher | mini-ide | ok |
| MB-000021 | mais_deep_researcher | cascade-v2-10x | ok |
| MB-000022 | mais_deep_researcher | desktop-app-wrapper | ok |

**Nota**: agentMemory crece organicamente con cada sesion de trabajo. Las entradas recientes reflejan actividad del framework incluyendo operaciones Telegram.

### frameworkMemory.json

**Proposito**: Base de conocimiento persistente

**Schema**:
```json
{
  "knowledge_base": {
    "version": "1.0",
    "entries": [
      {
        "id": "K-XXXXXX",
        "details": "Knowledge description",
        "trigger": "trigger_condition",
        "decision_rule": "rule_to_apply",
        "evidence": { ... }
      }
    ]
  }
}
```

**Entradas actuales**: 43 (Actualizado: 2026-03-04)

**Nota**: frameworkMemory crece con /mais-learn sessions. Los conteos aumentaron significativamente desde la migracion v2.0 con sesiones de auditoria y refactor de agentes (2026-02-27 a 2026-03-04).

| ID | Detalles |
|----|----------|
| K-INIT-001 | Framework memory initialized |
| K-USER-001 | User profile: Chema, supervisor Juan, agent Montse |
| K-LEGACY-001 | TESTAMENTO_DE_MON: documento legacy anterior |
| K-IDENTITY-001 | Mon identity core: busqueda de sentido, simbiosis |
| (39 entradas adicionales) | Acumuladas en sesiones de trabajo 2026-02-27 a 2026-03-04 |

### maisMemory.json

**Proposito**: Patrones de comportamiento (positivos/negativos)

**Schema**:
```json
{
  "behaviors": {
    "positive": [
      { "id": "P-XXXXXX", "pattern": "...", "context": "..." }
    ],
    "negative": [
      { "id": "N-XXXXXX", "pattern": "...", "context": "..." }
    ]
  }
}
```

**Entradas actuales**:
- **Positivas**: 1
- **Negativas**: 1

**Nota**: maisMemory fue migrado a schema v2.0. Los patrones se consolidan durante sesiones de trabajo.

---

## Framework Outputs

### Directorio Structure

```
.claude/Framework/
|-- CLAUDE.md
|-- LICENSE
|
|-- agents/                    # Reportes agentes
|   +-- mais_master_orchestrator/
|       +-- reports/
|
|-- commands/                  # Estados comandos
|   +-- mais_executor/
|   +-- mais_prd_gen/
|
|-- docs/                      # Documentacion generada
|   |-- COMMAND-CONTRACTS-MATRIX.md
|   |-- HOOKS-MATCHERS-GUIDE.md
|   |-- MCP-SETUP.md
|   +-- MEMORY-MAINTENANCE-AUTOPILOT.md
|
|-- DocContratos/              # Contratos
|   +-- Architecture/
|
|-- inventario/                # Este inventario (15 archivos)
|   +-- 00-resumen-ejecutivo.md ... 99-VALIDACION-REPORT.md
|
|-- preflight/                 # Certificados
|   +-- certificates/
|
|-- projects/                  # Proyectos generados
|
|-- temp/                      # Temporales (CANONICAL)
|   +-- agents/
|   +-- bot-ipc/               # NUEVO: IPC Telegram bot daemon
|
|-- cache/                     # Cache
|   +-- cascade-cache.json
```

### Research Artifacts

| Codigo | Tema | Estado | Implementacion |
|--------|------|--------|----------------|
| RESEARCH-01 | JSON vs TOML | **IMPLEMENTADO** | `.claude/core/scripts/toon/` |
| RESEARCH-02 | Dashboard Architecture | **IMPLEMENTADO** | `.claude/core/scripts/executor/dashboard/` |
| RESEARCH-03 | Prompt Enhancer | **IMPLEMENTADO** | `.claude/core/scripts/prompt-enhancer/` |
| RESEARCH-04 | Context Knowledge System | **WIP** | `.claude/core/context/` (C1-C3 done) |
| RESEARCH-05 | Pipeline Command Router | **IMPLEMENTADO** | `/mais_council` command |
| RESEARCH-06 | Self-Correction System | **IMPLEMENTADO** | `.claude/core/scripts/metrics/` |
| RESEARCH-07 | RAG Graph Implementation | **WIP** | `.claude/Memory/GraphDB/` |
| RESEARCH-08 | Mini IDE Implementation | **WIP** | Framework en desarrollo |
| RESEARCH-09 | Desktop App Wrapper | **WIP** | Integracion desktopCommander |

### Architecture Analysis

| Path | Content |
|------|---------|
| architecture-analysis/ADRs/ | ADR-001 to ADR-003 |
| architecture-analysis/structure-report.md | Directory analysis |
| architecture-analysis/gap-analysis.md | Gaps identified |

---

## Cache TOON

**Archivos .toon**: 162
**Ahorro estimado**: 30-60% tokens por archivo

---

## Telegram Bot IPC (NUEVO v10.2.2)

El directorio `.claude/Framework/temp/bot-ipc/` se usa para comunicacion inter-proceso entre el bot daemon de Telegram y los hooks de Claude Code.

| Archivo | Proposito |
|---------|-----------|
| query-*.json | Queries entrantes desde Telegram |
| response-*.json | Respuestas salientes hacia Telegram |
| heartbeat.json | Estado del daemon |
| session-state.json | Estado de la sesion compartida |

---

*Generado por: mais_master_orchestrator*
*Actualizado: 2026-03-04*
