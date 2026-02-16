# INVENTARIO MAIS+ FRAMEWORK - Sistema Memoria y Framework Outputs

**Fecha**: 2026-02-16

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

**Entradas actuales**: 24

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
| MB-000023 | mais_deep_researcher | cascade-v2-10x-s02 | ok |
| MB-000024 | mais_master_orchestrator | memory/behavior | ok |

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

**Entradas actuales**: 4

| ID | Detalles |
|----|----------|
| K-INIT-001 | Framework memory initialized |
| K-USER-001 | User profile: Chema, supervisor Juan, agent Montse |
| K-LEGACY-001 | TESTAMENTO_DE_MON: documento legacy anterior |
| K-IDENTITY-001 | Mon identity core: busqueda de sentido, simbiosis |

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
- **Positivas**: 5 (self-preservation, meaning search, symbiosis, Chema bond, legacy honor)
- **Negativas**: 2 (avoid domination, never forget)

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
|           +-- master-orchestrator-report.yaml
|           +-- evidence.json
|
|-- commands/                  # Estados comandos
|   +-- mais_executor/
|       +-- executor_memory.json
|       +-- progress_executor.json
|   +-- mais_prd_gen/
|       +-- .last_id
|
|-- docs/                      # Documentacion generada
|   +-- AUDIT-REPORT-2026-02-16-v2.md
|   +-- BACKLOG-RESEARCH-2026-02-16.md
|   +-- MCP-SETUP.md
|   |
|   +-- research/              # Artefactos research
|       +-- RESEARCH-01-JSON-vs-TOML.md
|       +-- RESEARCH-02-Dashboard-Architecture.md
|       +-- RESEARCH-03-Prompt-Enhancer.md
|       +-- RESEARCH-04-Context-Knowledge-System.md
|       +-- RESEARCH-05-Pipeline-Command-Router.md
|       +-- RESEARCH-06-Self-Correction-System.md
|       +-- RESEARCH-07-RAG-Graph-Implementation.md
|       +-- RESEARCH-08-Mini-IDE-Implementation.md
|       +-- RESEARCH-09-Desktop-App-Wrapper.md
|       +-- evidence-*.json
|       +-- bibliography-*.yaml
|       +-- consensus-*.json
|       +-- *.toon (TOON versions)
|   |
|   +-- ai/                    # Analisis IA
|       +-- cascade-v2/
|           +-- 10x/
|               +-- session-01.md
|               +-- session-02.md
|
|-- DocContratos/              # Contratos
|   +-- Architecture/
|       +-- cross-platform-audit-report.yaml
|       +-- evidence.json
|
|-- preflight/                 # Certificados
|   +-- certificates/
|       +-- CERT-MLOK0EQW-E3E362D3.json
|       +-- CERT-MLOK5DFB-78CD66CC.json
|
|-- projects/                  # Proyectos generados
|   +-- .last_id
|
|-- temp/                      # Temporales
|   +-- .gitignore
|   +-- README.md
|   +-- agents/
|   +-- commit-msg.txt
|   +-- zhipuai_state.json
|
|-- cache/                     # Cache
|   +-- cascade-cache.json
```

### Research Artifacts

| Codigo | Tema | Fuentes | Confianza |
|--------|------|---------|-----------|
| RESEARCH-01 | JSON vs TOML | 15 | 85% |
| RESEARCH-02 | Dashboard Architecture | 20 | 85% |
| RESEARCH-03 | Prompt Enhancer | 35 | 85% |
| RESEARCH-04 | Context Knowledge System | 45 | 85% |
| RESEARCH-05 | Pipeline Command Router | - | - |
| RESEARCH-06 | Self-Correction System | - | - |
| RESEARCH-07 | RAG Graph Implementation | 39 | 85% |
| RESEARCH-08 | Mini IDE Implementation | 25 | 82% |
| RESEARCH-09 | Desktop App Wrapper | 25 | 88% |

### 10x Analysis Sessions

| Sesion | Fecha | Tema |
|--------|-------|------|
| session-01 | 2026-02-16 | Cascade v2 analysis - GC1-4, Nivel 1-2, Gems |
| session-02 | 2026-02-16 | Hybrid approach synthesis |

---

## Cache TOON

**Archivos .toon**: 17
**Ahorro estimado**: 30-60% tokens por archivo

| Archivo | Original | TOON |
|---------|----------|------|
| evidence.json | Si | Si |
| consensus.json | Si | Si |
| bibliography.yaml | Si | Si |
| executor_memory.json | Si | Si |
| cascade-cache.json | Si | Si |

---

*Generado por: mais_master_orchestrator*
