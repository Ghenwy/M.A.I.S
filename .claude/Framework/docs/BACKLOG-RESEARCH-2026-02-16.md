# MAIS+ Framework - Research & Development Backlog

**Date**: 2026-02-16
**Status**: Pending Research
**Priority**: High

---

## 1. Document Format Migration: JSON vs Text Formats

### Question
Revisar si todos los documentos generados que no son `.json` (`.md`, `.yaml`, `.txt`) pueden/ deben migrarse a JSON.

### Research Required
- [ ] JSON vs TOML comparison (performance, readability, tooling)
- [ ] Script JS para encodear JSON a TOML
- [ ] Best practices for format migration
- [ ] Impact on existing tooling and workflows
- [ ] Schema validation capabilities per format

### Sources to Consult
- Official JSON schema documentation
- TOML specification (toml.io)
- Node.js serialization benchmarks
- StackOverflow format comparisons

### Expected Output
- Recommendation document with pros/cons
- Migration script if proceeding
- Impact assessment

---

## 2. RAG Graph Implementation

### Question
Investigar como implementar en este proyecto un RAG Graph (sistema similar a RAG pero basado en grafos).

### Research Required
- [ ] Graph-based RAG architectures
- [ ] Knowledge graph integration patterns
- [ ] Neo4j / GraphDB alternatives for JS/Node
- [ ] Vector + Graph hybrid approaches
- [ ] LangGraph / LlamaIndex graph capabilities

### Sources to Consult
- LangGraph documentation
- LlamaIndex graph RAG guides
- Neo4j + LLM integration papers
- Microsoft GraphRAG documentation
- Academic papers on Graph RAG

### Expected Output
- Architecture proposal
- Technology stack recommendation
- Implementation roadmap

---

## 3. Context & Knowledge System Improvement

### Question
Revisión completa para mejorar el sistema de contexto y conocimiento del propio framework.

### Research Required
- [ ] Current memory system bottlenecks
- [ ] Context window optimization strategies
- [ ] Knowledge persistence patterns
- [ ] Cross-session context retention
- [ ] Semantic search integration

### Areas to Review
- Three-tier memory (agentMemory, frameworkMemory, maisMemory)
- Claude Cascade efficiency
- Preflight context loading
- Memory warmup service

### Expected Output
- Gap analysis document
- Improvement proposals (3-5 options)
- Priority matrix

---

## 4. Framework Dashboard Implementation

### Question
Pensar implementaciones de dashboard general del framework.

### Research Required
- [ ] Dashboard architecture patterns
- [ ] Real-time metrics collection
- [ ] TUI vs Web dashboard tradeoffs
- [ ] Integration with existing TUI dashboard

### Features to Consider
- Agent activity monitoring
- Command execution history
- Memory usage statistics
- Preflight status
- Quality gate results
- Changelog visualization

### Expected Output
- Feature specification
- UI/UX mockups
- Technical architecture

---

## 5. Mini IDE Implementation (LOCAL PC)

### Question
Pensar implementaciones de un mini IDE. **Debe conectarse al LOCAL del PC** con acceso completo al filesystem local. Múltiples enfoques posibles.

### Research Required
- [ ] Monaco Editor vs CodeMirror vs Ace
- [ ] LSP (Language Server Protocol) integration
- [ ] Terminal integration patterns
- [ ] Claude Code API integration
- [ ] **Local filesystem access** strategies
- [ ] Desktop frameworks (Electron, Tauri, etc.)
- [ ] **WebOS approach** (web interface + local backend)

### Features to Consider
- Code editor with syntax highlighting
- Integrated terminal (local shell access)
- Claude AI assistant panel
- File explorer (local filesystem)
- Git integration
- Command palette for MAIS+ commands
- **Direct access to .claude/ directory**

### Paths to Evaluate

#### A. Desktop App Nativa
1. **Electron**: Full Node.js, bundle grande (~150MB)
2. **Tauri**: Rust backend, bundle pequeño (~10MB)
3. **Neutralino**: Lightweight (~5MB), limitado
4. **WebView2**: Windows-only, nativo

#### B. WebOS + Local Backend (HYBRID)
- **Concepto**: Escritorio web en navegador que ejecuta aplicaciones locales
- **Arquitectura**: Frontend web + backend local (Node.js/Python) + terminal local en background
- **Ventaja**: Accesible desde cualquier navegador pero con poder local
- **Referencia**: Ya implementado en proyecto anterior del usuario
- **Componentes**:
  - WebOS UI (escritorio virtual en browser)
  - Local server (WebSocket/HTTP para comunicación)
  - Terminal proxy (xterm.js + pty local)
  - Filesystem bridge (API REST a filesystem local)

### Expected Output
- Component architecture para cada enfoque
- Technology selection con tradeoffs
- MVP feature list
- **Proof of concept para WebOS approach**

---

## 6. Desktop App / Claude Code Wrapper Strategy

### Question
Research profundo sobre dos enfoques:
1. **App de escritorio** (tipo Claude Desktop, Goose) que integra Claude Code
2. **Wrapper sobre Claude/LLMs** (tipo Lovable) con UX propia donde el usuario NUNCA ve el modelo subyacente

### Research Required
- [ ] Claude Desktop architecture (how it works)
- [ ] Goose and similar Claude Code integrators
- [ ] Lovable.dev architecture (wrapper model)
- [ ] API endpoint + API key direct integration
- [ ] System prompts, pipelines, workflows abstraction
- [ ] White-label LLM wrapper patterns
- [ ] Electron vs Tauri for desktop
- [ ] WebOS packaging (PWA + local server)

### Enfoques a Evaluar

#### A. Desktop App Nativa (Claude Desktop style)
- Integración directa con Claude Code CLI
- Terminal integrada visible
- Acceso a filesystem local
- Ejemplos: Claude Desktop, Cursor, Goose
- **Ventaja**: Experiencia nativa, offline capabilities
- **Desventaja**: Más desarrollo, distribución más compleja

#### B. Wrapper SaaS/Platform (Lovable style)
- UI propia que oculta el modelo subyacente
- System prompts + pipelines + workflows
- Usuario solo ve "MAIS+ IDE"
- Endpoint + API key configuration
- Ejemplos: Lovable.dev, v0.dev, Bolt.new
- **Ventaja**: UX controlada, más fácil de mantener
- **Desventaja**: Dependencia de APIs, necesita conexión

#### C. Híbrido (WebOS + Local)
- Wrapper UI en browser
- Backend local con Claude Code
- Terminal en background (no visible)
- Mejor de ambos mundos

### Key Questions
1. ¿Es mejor un wrapper sobre Claude Code o una app que lo integra?
2. ¿Cómo hace Lovable para ocultar completamente el modelo?
3. ¿Qué es más fácil de desarrollar y mantener?
4. ¿Qué ofrece mejor UX para usuarios MAIS+?
5. ¿Se puede combinar wrapper UX con acceso local?

### Sources to Consult (MANDATORY)
- Claude Desktop documentation/source
- Goose documentation
- Lovable.dev engineering blog
- v0.dev architecture posts
- Bolt.new technical breakdowns
- Cursor architecture discussions
- Reddit (r/LocalLLaMA, r/ClaudeAI)
- StackOverflow (LLM wrapper patterns)

### Expected Output
- Architecture comparison (3 enfoques)
- Recommendation with justification
- Proof of concept design
- "Make vs Buy" analysis
- Distribution strategy

---

## 7. Command Flow Improvement & Self-Correction

### Question
Cómo mejorar el flujo de comandos garantizando éxito y calidad. Investigar cómo hacen agentes online (GLM 5, Codex, Kimi K2, Lovable) ciclos de auto-corrección hasta ofrecer algo que funciona completamente.

### Research Required
- [ ] Auto-correction loop patterns
- [ ] Error detection and recovery strategies
- [ ] Quality gate automation
- [ ] Retry mechanisms with learning
- [ ] Success criteria validation

### Agents to Study
- GLM 5 (Zhipu AI)
- OpenAI Codex
- Kimi K2 (Moonshot)
- Lovable.dev
- Cursor
- Replit Agent
- v0.dev

### Sources to Consult (MANDATORY)
- Anthropic documentation
- Claude Code documentation
- StackOverflow
- GitLab engineering blogs
- Reddit (r/LocalLLaMA, r/ClaudeAI)
- Official blogs of each agent

### Expected Output
- Self-correction architecture
- Implementation proposal
- Quality metrics definition

---

## 8. Pipeline Command / Command Router

### Question
Crear un comando enrutador/ pipeline que ejecute procesos completos sin interrupción.

### Example: `/mais_dev_team`
```
/mais_prd_gen -> /mais_plan_creator -> /mais_executor -> /mais_analyst_debug -> /mais_fixer
```

### Research Required
- [ ] Command chaining patterns
- [ ] State persistence between commands
- [ ] Error handling and recovery
- [ ] Progress tracking
- [ ] Checkpoint/resume capability
- [ ] Parallel vs sequential execution

### Key Challenge
Cómo hacer que NUNCA se interrumpa el workflow hasta resultado final.

### Sources to Consult (MANDATORY)
- Anthropic documentation (agentic workflows)
- Claude Code documentation (command chaining)
- StackOverflow (pipeline patterns)
- GitLab (CI/CD pipeline inspiration)
- Reddit (agent workflow discussions)

### Expected Output
- Pipeline architecture design
- State machine definition
- Error recovery strategy
- 3-5 implementation options with tradeoffs

---

---

## 9. Prompt Enhancer System

### Question
Research de cómo hacer un prompt enhancer de altísima calidad. Decidir patrón de prompt (ROSE u otros). Implementar usando hooks para que los prompts del usuario que necesiten mejora se haga de manera automática y autónoma.

### Research Required
- [ ] Prompt patterns comparison (ROSE, CO-STAR, CREATE, etc.)
- [ ] Prompt enhancement techniques
- [ ] Hook-based automatic prompt improvement
- [ ] Quality metrics for enhanced prompts
- [ ] User intent preservation during enhancement

### Prompt Patterns to Evaluate
1. **ROSE**: Role, Objective, Steps, Expected output
2. **CO-STAR**: Context, Objective, Style, Tone, Audience, Response
3. **CREATE**: Context, Role, Explicit instructions, Additional context, Type of output, Examples
4. **PROMPT**: Prompt, Role, Objective, Method, Parameters, Template
5. **TRACE**: Task, Request, Audience, Context, Examples
6. **RTF**: Role, Task, Format

### Implementation via Hooks
- Detect when user prompt needs enhancement
- Apply enhancement pattern automatically
- Preserve original intent
- Log enhancements for learning

### Sources to Consult
- Anthropic prompt engineering guides
- OpenAI prompt engineering documentation
- Academic papers on prompt optimization
- LangChain prompt templates
- Reddit (r/PromptEngineering)

### Expected Output
- Pattern selection with justification
- Hook implementation design
- Enhancement quality metrics
- Rollback mechanism

---

---

## 10. Framework 10x Analysis (FINAL)

### Question
**SOLO cuando todos los researchs previos estén completados** y se haya preparado un `.md` exclusivo para cada punto tratado, ejecutar `/mais-game-changing-features` sobre el framework completo.

### Prerequisites (ALL must be completed)
- [ ] Task 1: JSON vs TOML - Decision document ready
- [ ] Task 2: RAG Graph - Architecture proposal ready
- [ ] Task 3: Context Improvement - Gap analysis ready
- [ ] Task 4: Dashboard - Feature specification ready
- [ ] Task 5: Mini IDE - Component architecture ready
- [ ] Task 6: Web/Desktop App - Platform comparison ready
- [ ] Task 7: Self-Correction - Implementation proposal ready
- [ ] Task 8: Pipeline Command - Architecture design ready
- [ ] Task 9: Prompt Enhancer - Pattern selection ready

### Execution
```bash
/mais-game-changing-features
```

### Expected Output
- 4 Game-Changers para MAIS+ Framework v10.x
- 6 Mid-Range Improvements
- 10 Quick Wins (Gems)
- Strategic roadmap for next major version

### Scope
Analysis debe cubrir:
- Architecture evolution
- Memory system enhancement
- Command flow optimization
- IDE integration strategy
- Self-improvement capabilities
- User experience transformation

---

## Priority Matrix

| Task | Impact | Effort | Priority |
|------|--------|--------|----------|
| 1. JSON vs TOML | Medium | Low | P2 |
| 2. RAG Graph | High | High | P1 |
| 3. Context Improvement | High | Medium | P0 |
| 4. Dashboard | Medium | Medium | P2 |
| 5. Mini IDE | High | High | P1 |
| 6. Web/Desktop App | High | Very High | P2 |
| 7. Self-Correction | Very High | High | P0 |
| 8. Pipeline Command | Very High | Medium | P0 |
| 9. Prompt Enhancer | Very High | Medium | P0 |
| 10. Framework 10x Analysis | Transformative | High | P-FINAL |

---

## Next Steps

1. **Inmediato**: Tasks 3, 7, 8, 9 (P0)
2. **Corto plazo**: Tasks 2, 5 (P1)
3. **Medio plazo**: Tasks 1, 4, 6 (P2)
4. **Final**: Task 10 (after ALL previous completed)

---

## Notes

- Each research task should produce a session document in `.claude/docs/ai/`
- Use `/mais-deepresearch` skill for comprehensive research
- Validate sources before including in recommendations
- Keep MAIS+ quality standards in all outputs

---

*Created: 2026-02-16*
*Author: Montse MAIS+ Agent*
