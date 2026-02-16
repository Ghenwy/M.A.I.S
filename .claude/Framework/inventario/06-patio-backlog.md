# INVENTARIO MAIS+ FRAMEWORK - Patio/Backlog

**Fecha**: 2026-02-16

---

## Directorio Patio

```
patio/
|-- 2m0rr0w.md                        # Research backlog ordenado por dificultad
|-- cascade-v2-proposal.md            # Propuesta evolucion cascade
|-- scope-matrix-implementation-guide.md  # Guia implementacion
|-- bootstrap-learning-data.json      # Datos aprendizaje inicial
```

---

## Research Backlog (2m0rr0w.md)

### Orden por Dificultad

| # | Task | Dificultad | Tiempo Research | Tiempo Implementacion |
|---|------|------------|-----------------|----------------------|
| 1 | JSON vs TOML | 2/10 | 2-4h | 4-8h |
| 2 | Dashboard | 3/10 | 3-5h | 8-16h |
| 3 | Prompt Enhancer | 4/10 | 4-6h | 8-12h |
| 4 | Context Improvement | 5/10 | 5-8h | 16-24h |
| 5 | Pipeline Command | 6/10 | 6-10h | 20-40h |
| 6 | Self-Correction | 7/10 | 8-12h | 30-50h |
| 7 | RAG Graph | 8/10 | 10-15h | 40-80h |
| 8 | Mini IDE | 8/10 | 12-20h | 80-160h |
| 9 | Desktop/Wrapper | 9/10 | 15-25h | 120-240h |
| 10 | 10x Analysis | FINAL | Depende | Depende |

### Quick Wins (Start Here)

1. **JSON vs TOML** - 2-4h research, impacto inmediato
2. **Dashboard** - Ya hay base TUI, extension natural
3. **Prompt Enhancer** - Hooks ya existen, solo aplicar patron

### Execution Order Recomendado

```
Week 1: Tasks 1, 2, 3 (Easy - Build momentum)
Week 2: Tasks 4, 5 (Medium - Core improvements)
Week 3-4: Tasks 6, 7 (Hard - Deep research)
Week 5-8: Tasks 8, 9 (Very Hard - Major features)
Final: Task 10 (Framework evolution)
```

---

## Task 1: JSON vs TOML (Difficulty: 2/10)

**Por que es facil**: Comparacion de formatos estandar, scripts de conversion abundantes.

### Research Required
- [ ] JSON vs TOML comparison (performance, readability, tooling)
- [ ] Script JS para encodear JSON a TOML
- [ ] Best practices for format migration
- [ ] Impact on existing tooling and workflows

### Sources
- JSON schema documentation
- TOML specification (toml.io)
- Node.js serialization benchmarks

**Estado**: RESEARCH-01 completado (85% confianza)

---

## Task 2: Dashboard (Difficulty: 3/10)

**Por que es facil**: Patrones de dashboard muy conocidos, ya hay TUI dashboard.

### Research Required
- [ ] Dashboard architecture patterns
- [ ] Real-time metrics collection
- [ ] TUI vs Web dashboard tradeoffs
- [ ] Integration with existing TUI

**Estado**: RESEARCH-02 completado (85% confianza, Hybrid TUI+Web recomendado)

---

## Task 3: Prompt Enhancer (Difficulty: 4/10)

**Por que es medio-facil**: Patrones documentados, hooks ya implementados.

### Patterns to Evaluate
- ROSE: Role, Objective, Steps, Expected output
- CO-STAR: Context, Objective, Style, Tone, Audience, Response
- CREATE: Context, Role, Explicit instructions, Additional, Type, Examples
- RTF, TAG, PECRA, CoT, ToT

**Estado**: RESEARCH-03 completado (85% confianza, MAIS-PROMPT propuesto)

---

## Task 4: Context Improvement (Difficulty: 5/10)

### Areas to Review
- Three-tier memory system
- Claude Cascade efficiency
- Preflight context loading
- Memory warmup service

**Estado**: RESEARCH-04 completado (45 fuentes, 85% confianza, 5 propuestas)

---

## Task 5: Pipeline Command (Difficulty: 6/10)

### Key Challenge
Como hacer que NUNCA se interrumpa el workflow hasta resultado final.

### Example
```
/mais_dev_team: /mais_prd_gen -> /mais_plan_creator -> /mais_executor -> /mais_analyst_debug -> /mais_fixer
```

**Estado**: RESEARCH-05 pendiente

---

## Task 6: Self-Correction (Difficulty: 7/10)

### Agents to Study
- GLM 5, Codex, Kimi K2, Lovable, Cursor, Replit Agent, v0.dev

**Estado**: RESEARCH-06 pendiente

---

## Task 7: RAG Graph (Difficulty: 8/10)

**Estado**: RESEARCH-07 completado (39 fuentes, 85% confianza, Hybrid Memgraph+LlamaIndex+LangGraph)

---

## Task 8: Mini IDE (Difficulty: 8/10)

### Paths to Evaluate
- A. Desktop App Nativa (Electron, Tauri, Neutralino)
- B. WebOS + Local Backend (xterm.js + pty + filesystem bridge)

**Estado**: RESEARCH-08 completado (25+ fuentes, 82% confianza, LOCAL execution mandatory)

---

## Task 9: Desktop/Wrapper (Difficulty: 9/10)

### Enfoques
- A. Desktop Nativa (Claude Desktop, Cursor, Goose style)
- B. Wrapper SaaS (Lovable, v0.dev, Bolt.new style)
- C. Hibrido WebOS (Wrapper UI + backend local)

**Estado**: RESEARCH-09 completado (25 fuentes, 88% confianza, Hybrid WebOS recomendado)

---

## Task 10: 10x Analysis (FINAL)

**Depende de**: Tasks 1-9 completados

### Output Expected
- 4 Game-Changers para v10.x
- 6 Mid-Range Improvements
- 10 Quick Wins (Gems)
- Strategic roadmap

**Estado**: 2 sesiones completadas (session-01, session-02)

### Findings Session 01
- 4 Game-Changers: Self-Describing Cascade, Predictive Context, Bidirectional Learning, Semantic Graph
- 6 Mid-Range improvements
- 10 Gems

### Findings Session 02
- Recommendation: HYBRID approach
- Gem 1 first (2h), then Nivel 1 foundation (4-8h)
- NOT mutually exclusive - Nivel 1 establishes base, GC1-4 build on it

---

## Cascade v2 Proposal

**Ubicacion**: patio/cascade-v2-proposal.md

**Contenido**: Propuesta de evolucion del sistema de cascade.

---

## Bootstrap Learning Data

**Ubicacion**: patio/bootstrap-learning-data.json

**Proposito**: Datos iniciales para sistema de aprendizaje.

---

*Generado por: mais_master_orchestrator*
