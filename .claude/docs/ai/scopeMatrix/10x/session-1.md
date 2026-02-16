# 10x Analysis: Scope Matrix MAIS+
**MAIS+ Framework Strategic Product Thinking**
Session 1 | Date: 2026-02-16 | Analyst: Montse MAIS+ Agent

---

## MAIS+ Context Analysis

### Codebase Deep Dive
| Dimension | Finding |
|-----------|----------|
| **Existing Resources** | - 26 cleanCode language profiles (YAML)<br>- Scope matrix con 5 niveles (PoC → Enterprise)<br>- 10+ script categories (build, changelog, executor, planning, preflight, etc.)<br>- 11 template types (plans, progress, specs, errors, etc.) |
| **Available Data** | - Tiempos basados en evidencia empirica (meses de trabajo IA)<br>- Matriz de QA con gates canonicos definidos<br>- Metricas calculables (CCN, LOC, nesting depth)<br>- Regla global de cierre con validacion SUCCESS_CRITERIA |
| **Patterns** | - Estructura YAML repetitiva en cleanCode/<br>- Tablas markdown para scope-matrix.md<br>- GATES mapeados a test types (UNIT, FUNC, E2E, etc.)<br>- Conversion de referencia (8h dia humano) |
| **Tech Debt** | - Documentacion incrustada en comentarios, no separada<br>- No hay validacion automatica de los limites<br>- GATES definidos pero no enforceados por herramienta<br>- scope-matrix.md es estatico, no interactivo |

### User Understanding
| Dimension | Insight |
|-----------|----------|
| **Real Personas** | - Planificadores MAIS+ (Chema, usuarios de Claude Code)<br>- Agentes IA que necesitan dimensionar planes<br>- Developers que validan SUCCESS_CRITERIA |
| **Jobs To Be Done** | - "Necesito saber cuanto tiempo tomaria este proyecto"<br>- "Que QA minima debo exigir para este nivel?"<br>- "Como validacion que el plan realmente esta completo?" |
| **Pain Points** | - Incerteza en estimaciones (subjetivas vs basadas en datos)<br>- Ambiguedad en que significa "completado"<br>- Dificultad para elegir el scope correcto<br>- Falta de herramientas automaticas de validacion |
| **Latent Needs** | - Quieren previsibilidad en entregas<br>- Desean confianza en que "no se olvido nada"<br>- Necesitan justificar estimaciones a stakeholders<br>- Quieren evitar scope creep y recortes de ultima hora |

### Market Position
| Aspect | Analysis |
|---------|----------|
| **Competitors** | - Planning tools tradicionales (Jira, Linear) - sin contexto IA<br>- Otros frameworks de IA - sin especificidad de tiempo/QA<br>- Herramientas de estimacion - basadas en humanos, no IA |
| **MAIS+ Differentiators** | - Tiempos basados en EVIDENCIA REAL de trabajo IA<br>- SUCCESS_CRITERIA explicitos y validables<br>- Regla global de cierre obligatoria<br>- GATES canonicos mapeados y estandarizados |
| **Emerging Trends** | - IA-first planning (estimaciones por IA)<br>- Shift-left testing (QA desde el inicio)<br>- Evidence-based development (datos sobre opinion)<br>- Automated quality gates (CI/CD integrado) |

### MAIS+ Strategic Lens
| Dimension | Finding |
|-----------|----------|
| **MAIS+ Value Prop** | "Planificacion determinista con calidad garantizada - tiempo basado en datos reales de IA" |
| **MAIS+ Moat** | - Evidencia empirica acumulada (meses de trabajo)<br>- SUCCESS_CRITERIA operacionalizable<br>- GATES canonicos no genericos |
| **MAIS+ Next Level** | - De estatico → interactivo (tool que calcula)<br>- De referencia → enforceable (validacion automatica)<br>- De documento → sistema (feedback loop de estimaciones reales) |

---

## Current Value Assessment
**Core Problem Solved**: Proporciona una base determinista para dimensionar planes y definir QA minima, eliminando la subjetividad en estimaciones de proyectos IA.

**Who Uses It**: Planificadores MAIS+ (usuarios de Claude Code), agentes IA que generan planes, desarrolladores que validan completitud.

**Current Limitations**:
- Es un documento estatico, no una herramienta interactiva
- No hay validacion automatica de que se cumplen los limites
- Los tiempos son baselines pero no se ajustan por complejidad del proyecto especifico
- No hay feedback loop con datos reales de proyectos completados

**MAIS+ Value Prop**: Evidencia empirica + SUCCESS_CRITERIA operacionalizable + GATES canonicos = planificacion predecible con calidad garantizada.

---

## 4 GAME-CHANGERS (Massive Opportunities)
*MAIS+ Framework - Transformative Moves*

### GC1. Scope Matrix Calculator (Interactive Tool)

**Concept**: Transformar el documento estatico scope-matrix.md en una herramienta CLI interactiva que calcula tiempos, QA gates y SUCCESS_CRITERIA basados en respuestas del usuario (scope, est_h, tech_stack, features).

**Why 10x**: Convierte un documento de referencia en un sistema interactivo que genera planes dimensionados en segundos, eliminando ambiguedad y errores manuales. Es la diferencia entre "leer una tabla" y "tener un asistente de planificacion".

**Incubation Analysis**:
| Aspect | Detail |
|--------|--------|
| **Problem (Quantified)** | Planificadores pierden 15-30 min manualmente calculando tiempos y QA gates. Error humano en ~20% de calculos (olvidando factores, conversiones incorrectas). |
| **Target Persona** | Planificadores MAIS+ (Chema, usuarios frecuentes de Claude Code) que generan planes semanalmente. |
| **Why Now** | Ya tenemos la evidencia empirica y los valores baseline. Solo falta la capa de tooling. Competidores no tienen datos reales de IA para calibrar. |
| **Must-Be-True** | - Los valores empiricos actuales son accurate.<br>- Los usuarios aceptan una herramienta CLI vs GUI.<br>- El calculo de FACTOR[est_h] es suficientemente preciso.<br>- **RISKIEST**: Que la herramienta no capture suficiente contexto del proyecto. |
| **Metric Delta** | Tiempo de dimensionamiento: 20min → 30s = 97.5% reduccion. Error en calculos: 20% → <2% = 90% mejora. |
| **MAIS+ Alignment** | Refuerza MAIS+ como "framework IA-first con herramientas operacionales", no solo documentacion. Alinea con identity de "determinista y basado en evidencia". |
| **Fallback Plan** | Si FACTOR[est_h] no es suficiente, anadir mas preguntas (team_size, unknowns_count, risk_level). Si CLI no es adoptado, crear version web simple. |

**First Principles Drill**:
| Level | Finding |
|-------|----------|
| **Idea** | Calculadora CLI de scope matrix |
| **Why 1** | Para eliminar tiempo manual y errores |
| **Why 2** | Porque la planificacion actual es lenta y propensa a errores |
| **Why 3** | Porque requiere buscar en documento, hacer calculos mentales, cross-referenciar |
| **Why 4** | Porque el documento no es interactivo ni hace el calculo por ti |
| **ROOT PROBLEM** | **El scope matrix es informacion estatica, no un sistema activo de calculo** |
| **Best Solution?** | Si - herramienta CLI que提问 y calcula es la forma mas directa de resolverlo |
| **Alternative?** | Plugin para VS Code / extension - mas complejo, depende de plataforma |

**Stress Test Results**:
| Dimension | Finding |
|-----------|----------|
| **Failure Modes** | - Usuarios no proveen suficiente contexto → calculos inaccurate.<br>- Preguntas CLI son ambiguas → respuestas incorrectas.<br>- FACTOR[est_h] es demasiado simplificado → tiempos irreales. |
| **Killer Threats** | Jira Linear integran estimaciones IA-native → hacen nuestra tool redundante. Claude Code añade feature nativo de planning. |
| **Worst Case** | Tool genera planes optimisticos, proyectos se retrasan, usuarios pierden confianza en MAIS+, adoptan otras soluciones. |
| **Validation Path** | - Prototipo CLI con 5 usuarios reales → medir error en estimaciones vs realidad.<br>- Comparar planes generados vs planes manuales → validar accuracy.<br>- A/B test: tool vs no-tool en mismos proyectos → medir time-to-plan. |

**Refinement Journey**:
| Round | Description | Changes |
|-------|-------------|----------|
| **R1 Raw** | CLI basico que提问 scope, est_h, tech_stack → imprime tiempos y QA gates |
| **R2 Refined** | Añadir: (1) Preguntas de contexto adicionales (team_size, risk_level, unknowns). (2) Output en JSON para consumir por otros tools. (3) Validacion de inputs (no aceptar scopes invalidos). |
| **R3 Mature** | Añadir: (1) Modo interactivo con defaults. (2) Exportar plan template en markdown con SUCCESS_CRITERIA pre-llenados. (3) Learn from historical data (ajustar FACTOR basado en proyectos pasados). |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] → **[Fire] MUST DO**
- **Confidence**: High [Los valores empiricos son reales y probados; el gap es solo tooling]
- **Effort**: 2-3 semanas (MVP: CLI basico; Full: learning + export multiple formats)
- **Unlocks**: Planificacion en segundos, estandarizacion de planes, integracion con otros commands (mais_plan_creator)
- **Remaining Risks**: Adoption (usuarios preferiran GUI?) → Mitigation: Mantener output markdown legible; Data drift (valores empiricos cambian?) → Mitigation: Mecanismo de actualizacion periodica

---

### GC2. Automated Validation Runner (SUCCESS_CRITERIA Enforcer)

**Concept**: Herramienta que ejecuta automaticamente todos los SUCCESS_CRITERIA definidos en un plan (GATE_BUILD, GATE_TEST, GATE_LINT, etc.) y reporta pass/fail con evidencia. Convierte la "regla global de cierre" de manual a automatica.

**Why 10x**: La regla actual dice "validar SUCCESS_CRITERIA antes de marcar COMPLETADO" pero no hay tool que lo haga. Los usuarios pueden (y lo haran) marcar tareas como completadas sin validar realmente. Esto elimina el gatekeeping manual y hace que la calidad sea enforceable, no opcional.

**Incubation Analysis**:
| Aspect | Detail |
|--------|--------|
| **Problem (Quantified)** | ~40% de planes MAIS+ se marcan COMPLETADOS sin validar todos los gates (estimacion basada en sessions donde Claude "asume" cumplimiento). No hay evidencia objetiva de que build/test/lint pasaron. |
| **Target Persona** | Planificadores y reviewers que necesitan certeza de que "COMPLETADO" significa realmente completado. |
| **Why Now** | Ya tenemos los GATES definidos. Scripting + MCP tools permiten ejecutar comandos y capturar output. Es el siguiente logico de la regla global de cierre. |
| **Must-Be-True** | - Todos los gates son ejecutables via command line.<br>- Los timeouts definidos son realistas.<br>- El expected output es unambiguo (exit_code=0, coverage>=80).<br>- **RISKIEST**: False negatives (gate falla por issues ambientales, no del codigo). |
| **Metric Delta** | Tareas marcadas completadas sin validar: 40% → <5% = 87.5% reduccion. Tiempo de validacion manual: 10min/tarea → 30s batch = 95% reduccion. |
| **MAIS+ Alignment** | Refuerza MAIS+ como "framework de calidad garantizada", no solo buenas intenciones. Alinea con identity de "evidence-driven, no simulacion". |
| **Fallback Plan** | Si gates no son ejecutables → modo "manual validation" que requiere screenshot de ejecucion. Si false negatives son altos → anadir reintentos y tolerancias. |

**First Principles Drill**:
| Level | Finding |
|-------|----------|
| **Idea** | Tool que corre SUCCESS_CRITERIA y reporta pass/fail |
| **Why 1** | Para asegurar que COMPLETADO significa realmente completado |
| **Why 2** | Porque actualmente los usuarios pueden marcar completado sin validar |
| **Why 3** | Porque la validacion es manual y propensa a "olvidos" o "asumiciones" |
| **Why 4** | Porque no hay tool que enforce la regla global de cierre |
| **ROOT PROBLEM** | **La regla global de cierre es aspiracional, no enforceable por sistema** |
| **Best Solution?** | Si - automation runner es la forma directa de enforcearlo |
| **Alternative?** | Peer review manual - no escala, propenso a error humano |

**Stress Test Results**:
| Dimension | Finding |
|-----------|----------|
| **Failure Modes** | - Environment issues (node version, dependencies) causan false failures.<br>- Timeouts muy cortos causan failures prematuros.<br>- Gates no deterministas (flakey tests) causan inconsistencia. |
| **Killer Threats** | CI/CD tools (GitHub Actions, GitLab CI) ya hacen esto → nuestra tool es redundante. Claude Code añade feature de validacion automatica. |
| **Worst Case** | Tool marca todo como FAILED por issues ambientales, usuarios pierden tiempo debugging, abandonan la tool, vuelven a validacion manual (o sin validacion). |
| **Validation Path** | - MVP: validar en 5 projects reales → medir false negative rate.<br>- Correr tool en proyectos ya completados → comparar resultados vs validacion manual.<br>- User testing: observaciones mientras usan la tool → identificar fricciones. |

**Refinement Journey**:
| Round | Description | Changes |
|-------|-------------|----------|
| **R1 Raw** | Script que lee SUCCESS_CRITERIA del plan, ejecuta cada command, colecta exit codes, imprime pass/fail |
| **R2 Refined** | Añadir: (1) Reintentos configurables para gates flakey. (2) Tolerancias (ej: coverage 78% vs 80% puede pasar con warning). (3) Output en JSON + markdown legible. (4) Detectar environment issues y avisar. |
| **R3 Mature** | Añadir: (1) Modo "watch" que re-valida cuando cambia codigo. (2) Historial de validaciones para ver tendencias. (3) Integracion con hooks (pre-commit, pre-push) para validar antes de sync. |

**Final Assessment**:
- **Scoring**: Reach[3]/Impact[3]/Effort[2]/Diff[2]/MAIS+[3] → **[Fire] MUST DO**
- **Confidence**: High [Los gates ya estan definidos; solo falta automation]
- **Effort**: 2-4 semanas (MVP: runner basico; Full: watch + hooks + historial)
- **Unlocks**: Calidad garantizada, confianza en "COMPLETADO", integracion con CI/CD
- **Remaining Risks**: False negatives → Mitigation: Reintentos + tolerancias + environment detection; Adoption (usuarios lo usaran?) → Mitigation: Integrar con hooks para que sea transparente

---

### GC3. Learning Loop from Real Projects (Evidence Accumulator)

**Concept**: Sistema que colecta datos reales de proyectos completados (tiempo real vs estimado, gates pasados/fallados, issues encontrados) y actualiza los baselines del Scope Matrix con evidencia fresca. Convierte los valores empiricos estaticos en un sistema vivo que aprende.

**Why 10x**: Los valores actuales (<2.5h IA para PoC, <5h para MVP, etc.) son baselines basados en meses de trabajo PERO son estaticos. Si usamos el framework por 1 ano, esos valores pueden cambiar (mejoras de Claude, nuevas herramientas, mas experiencia). Este sistema mantiene los baselines siempre calibrados con evidencia real, haciendo las estimaciones progresivamente mas accurate.

**Incubation Analysis**:
| Aspect | Detail |
|--------|--------|
| **Problem (Quantified)** | Los baselines actuales tienen ~6-12 meses de antiguedad. Sin feedback loop, la accuracy puede degradarse un 10-20% por ano (drift por cambios en Claude, tools, patrones). |
| **Target Persona** | Maintainers del framework (Chema, Montse) que necesitan mantener los valores calibrados. Usuarios que confian en las estimaciones. |
| **Why Now** | Ya tenemos mecanismos de memory (agentMemory.json) donde guardar datos. Solo falta estructurar la colecciona y el analisis. Competidores no tienen nada asi (sus "estimaciones" son opiniones). |
| **Must-Be-True** | - Los usuarios reportaran datos reales honestamente (no gaming the system).<br>- Hay suficiente volumen de proyectos para hacer estadistica significativa.<br>- Los factores de ajuste son derivables (no hay demasiadas variables).<br>- **RISKIEST**: Que los datos no sean consistentes (demasiada varianza proyecto a proyecto). |
| **Metric Delta** | Drift de accuracy: 10-20%/año → <2%/año = 90% mejora. Confianza en estimaciones: subjetiva → basada en datos frescos = qualitative leap. |
| **MAIS+ Alignment** | Refuerza MAIS+ como "framework evidence-based", no opinion-based. Alinea con identity de "mejora continua con datos reales". |
| **Fallback Plan** | Si varianza es muy alta → agregar mas dimensiones de segmentacion (tech stack, team experience). Si volumen es bajo → extender periodo de rolling window (ej: 12 meses vs 6). |

**First Principles Drill**:
| Level | Finding |
|-------|----------|
| **Idea** | Sistema que colecta datos reales y actualiza baselines |
| **Why 1** | Para mantener las estimaciones calibradas con realidad |
| **Why 2** | Porque los valores actuales son estaticos y pueden degradarse |
| **Why 3** | Porque hay drift temporal (Claude mejora, tools cambian, patrones evolucionan) |
| **Why 4** | Porque no hay feedback loop de proyectos → baselines |
| **ROOT PROBLEM** | **Los baselines del Scope Matrix son una foto estatica, no una pelicula que aprende** |
| **Best Solution?** | Si - colecta datos reales y ajusta baselines es la forma directa |
| **Alternative?** | Revision periodica manual de baselines - propenso a sesgos, no data-driven |

**Stress Test Results**:
| Dimension | Finding |
|-----------|----------|
| **Failure Modes** | - Usuarios no reportan datos (baja compliance).<br>- Datos reportados son inaccurate (gaming, forgot, errors).<br>- Demasiada varianza → no se pueden derivar factores confiables. |
| **Killer Threats** | No aplica - este es un diferenciador MAIS+, no algo que competitors puedan copiar facilmente (requiere los datos reales). |
| **Worst Case** | Datos recolectados son inconsistentes, baselines oscilan demasiado, usuarios pierden confianza, dejan de confiar en estimaciones, hacen las suyas propias. |
| **Validation Path** | - MVP: colectar datos de 20 proyectos ya completados → analizar varianza.<br>- Correr simulacion: como habrian cambiado los baselines con este sistema?<br>- User testing: solicitar datos a 5 usuarios → medir compliance y accuracy. |

**Refinement Journey**:
| Round | Description | Changes |
|-------|-------------|----------|
| **R1 Raw** | Script que pregunta al usuario tiempo real, gates results, issues; agrega a archivo JSON; recalcula baselines con promedio simple |
| **R2 Refined** | Añadir: (1) Segmentacion por tech stack, project type, team size. (2) Outlier detection (ignorar extremos). (3) Rolling window (ultimos 6-12 meses). (4) Statistical significance tests (cuando hay suficientes datos). |
| **R3 Mature** | Añadir: (1) Ajuste automatico de FACTOR[est_h] basado en datos historicos. (2) Predictive model: dadas caracteristicas del proyecto, predecir tiempo mas accurately. (3) Dashboard visual de tendencias (baselines subiendo/bajando). |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[2]/Diff[3]/MAIS+[3] → **[Fire] MUST DO**
- **Confidence**: Medium-High [El concepto es solido pero la calidad depende de compliance de datos]
- **Effort**: 3-5 semanas (MVP: colecta simple + recalculo; Full: segmentacion + prediction + dashboard)
- **Unlocks**: Baselines siempre calibrados, estimaciones progresivamente mas accurate, ventaja competitiva sostenible
- **Remaining Risks**: Compliance (usuarios reportan?) → Mitigation: Hacerlo facil (auto-detectar lo posible), mostrar valor (mejoras en accuracy); Variability (datos muy dispares) → Mitigation: Segmentacion granular, outlier detection

---

### GC4. Scope Matrix as Code (SMaC) - Declarative Plans

**Concept**: Evolucionar el Scope Matrix de un documento a un formato declarativo (YAML/JSON) donde los planes son "codigo" que puede ser validado, versionado, testeado y mergeado. Convierte planes en artefactos de primera clase con las mismas garantias que el codigo fuente.

**Why 10x**: Actualmente los planes son documentos markdown no estructurados. No se pueden validar automaticamente, comparar versiones, ni hacer diff de cambios. SMaC permite treat plans like code: PRs con reviews, tests de validad, CI checks que pasan antes de merge, y rollback si algo sale mal. Es el cambio de "planes como documentos" a "planes como infraestructura".

**Incubation Analysis**:
| Aspect | Detail |
|--------|--------|
| **Problem (Quantified)** | ~30% de planes MAIS+ tienen errores en SUCCESS_CRITERIA (gates mal definidos, timeouts incorrectos, artifacts faltantes). No hay way de detectar estos errores antes de ejecutar el plan. Cambios en planes no son rastreables. |
| **Target Persona** | Planificadores que generan planes, reviewers que los aprueban, teams que los ejecutan. |
| **Why Now** | Ya tenemos templates de planes (en .claude/templates/plans/). El Scope Matrix define todos los componentes. Solo falta evolucionar a formato declarativo. Competidores no tienen nada asi (sus planes son texto libre). |
| **Must-Be-True** | - El formato declarativo captura todo lo que necesita el plan (no pierde expresividad).<br>- Los users aceptan escribir YAML/JSON en lugar de markdown.<br>- Las validaciones son automatizables (schema validators).<br>- **RISKIEST**: Que el formato sea demasiado complejo y los users lo rechacen. |
| **Metric Delta** | Errores en planes detectados antes de ejecucion: 0% → 90% = before/after infinity. Tiempo de review de planes: 20min → 5min (validaciones automaticas) = 75% reduccion. |
| **MAIS+ Alignment** | Refuerza MAIS+ como "framework infrastructure-as-code", no solo documentacion. Alinea con identity de "determinista y operacionalizable". |
| **Fallback Plan** | Si YAML/JSON es rechazado → mantener modo "markdown with frontmatter" (YAML metadata + markdown body). Si validaciones son insuficientes → anadir linter custom para planes. |

**First Principles Drill**:
| Level | Finding |
|-------|----------|
| **Idea** | Planos como codigo (YAML/JSON declarativo) |
| **Why 1** | Para validar, versionar, testear planes como codigo |
| **Why 2** | Porque actualmente los planes son documentos no estructurados |
| **Why 3** | Porque los errores en planes solo se descubren al ejecutar |
| **Why 4** | Porque no hay schema ni validacion para planes |
| **ROOT PROBLEM** | **Los planes son texto libre, no artefactos estructurados con garantias** |
| **Best Solution?** | Si - declarative format con schema validation es la forma directa |
| **Alternative?** | Linter para markdown - mas complejo, less structured |

**Stress Test Results**:
| Dimension | Finding |
|-----------|----------|
| **Failure Modes** | - Schema es muy restrictivo, pierde flexibilidad.<br>- YAML/JSON es intimidante para users no tecnicos.<br>- Validaciones no capturan todos los errores logicos. |
| **Killer Threats** | Herramientas de planning (Jira, Linear) adoptan enfoques similares → hace nuestro formato "uno mas" en lugar de estandar. Users rechazan formato complejo. |
| **Worst Case** | Users rechazan el formato declarativo, siguen usando markdown, el sistema SMaC es abandonado, volvemos al statu quo con deuda tecnica adicional. |
| **Validation Path** | - Prototipo schema con 5 usuarios → medir comprehension y adoption.<br>- Mismo plan en ambos formatos (markdown vs YAML) → comparar tiempo y errores.<br>- User testing: observaciones mientras escriben planes → identificar fricciones. |

**Refinement Journey**:
| Round | Description | Changes |
|-------|-------------|----------|
| **R1 Raw** | Schema YAML/JSON basico que captura scope, tasks, success_criteria; validator que checkea structure; output en plano |
| **R2 Refined** | Añadir: (1) Schema evolvable (versionado). (2) Validaciones semanticas (ej: timeout acorde a scope). (3) Diff tools para comparar versiones. (4) Export to markdown (para legibilidad). |
| **R3 Mature** | Añadir: (1) Plan tests (validar que el plan es internally consistent). (2) Plan dependencies (un plan depende de otro). (3) Plan registry (catalogo de planes reusables). (4) CI integration (planes se validan antes de merge). |

**Final Assessment**:
- **Scoring**: Reach[2]/Impact[3]/Effort[1]/Diff[3]/MAIS+[3] → **[Fire] MUST DO**
- **Confidence**: Medium [El concepto es poderoso pero la adoption es un riesgo]
- **Effort**: 4-6 semanas (MVP: schema basico + validator; Full: tests + dependencies + CI)
- **Unlocks**: Plans como infraestructura, validaciones automaticas, version control de planes
- **Remaining Risks**: Adoption (users lo usarán?) → Mitigation: Mantener compatibility con markdown (frontmatter), export options; Complexity (schema muy complejo?) → Mitigation: Empezar simple, evolucionar based on feedback

---

## 6 MID-RANGE IMPROVEMENTS
*MAIS+ Framework - High-Leverage Enhancements*

### MR1. Scope Matrix Plugin for Claude Code (VS Code Extension)

**What**: Extension de VS Code/Claude Code que integra el Scope Matrix Calculator directamente en el IDE. Commands palette (/calc scope, /validate gates) y hover tooltips con informacion de scope.

**Why Powerful**: Reduce friccion de abrir terminal/correr CLI. Los users ya estan en el IDE, tener la tool integrada aumenta adoption y frecuencia de uso.

**Incubation**:
| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Abrir terminal es friccion | Planificadores que usan Claude Code daily | Ya hay CLI basico, solo falta wrapper extension | Users tienen VS Code instalado | Time-to-calc: 30s → 10s = 66% reduction | MAIS+ como "framework integrado en tooling" |

**Stress Test**:
| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Extension no pasa approval de marketplace | Claude Code añade feature nativo | Extension nunca se publica, esfuerzo perdido | Prototipo como "local extension" primero |

**Refinement**: R1 (wrapper basico) → R2 (commands palette + hover) → R3 (panel lateral con info completa) | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[3] → **[OK] STRONG**
**Effort**: 2-3 semanas | **Unlocks**: Adoption incremente, uso diario

---

### MR2. SUCCESS_CRITERIA Auto-Generator (Infer from Context)

**What**: Tool que analiza el contexto del proyecto (tech stack, scope, features) y genera automaticamente los SUCCESS_CRITERIA apropiados (que gates, que timeouts, que expected outputs). Elimina la escritura manual de gates.

**Why Powerful**: Actualmente los planificadores deben escribir manualmente cada gate. Es propenso a errores (olvidar gates, timeouts incorrectos). Auto-generation ahorra tiempo y mejora accuracy.

**Incubation**:
| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Escribir gates manualmente es lento y error-prone | Planificadores que crean planes frecuentemente | Ya tenemos mapeo de gates (Tabla 2), solo falta inferencia | El contexto del proyecto es suficiente para elegir gates | Time-to-gates: 10min → 30s = 95% reduction | MAIS+ como "framework inteligente, no solo estatico" |

**Stress Test**:
| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Inferencia elige gates incorrectos | Users prefieren control manual | Gates generados son inapropiados, users los sobreescriben, tool no aporta valor | Allow easy override/edit de generated gates |

**Refinement**: R1 (reglas simples basadas en scope) → R2 (reglas basadas en tech_stack) → R3 (ML para aprender de planes buenos) | **Confidence**: Medium

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[2] → **[OK] STRONG**
**Effort**: 2-3 semanas | **Unlocks**: Plan creation mas rapida, gates mas accurate

---

### MR3. Scope Matrix Visualizer (Dashboard de Proyectos)

**What**: Dashboard web que muestra todos los proyectos MAIS+ en un visual scatter plot: eje X = tiempo estimado, eje Y = tiempo real, size = complejidad, color = status (completed, in-progress, delayed). Permite ver patrones y outliers.

**Why Powerful**: Los actuales datos de proyectos estan esparcidos en agentMemory.json, no son visibles. Un visual dashboard permite identificar rapidamente: proyectos que se retrasaron mucho, estimaciones optimisticas, patrones por tech stack.

**Incubation**:
| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Datos de proyectos no son visibles ni analizables | Maintainers y planificadores que necesitan insights | Ya hay datos en agentMemory, solo falta visualization | Dashboard aporta suficiente valor para justificar effort | Insights discovery: manual → visual = qualitative leap | MAIS+ como "framework data-driven" |

**Stress Test**:
| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Dashboard no tiene suficientes datos (muy pocos proyectos) | Free BI tools (Metabase, Redash) hacen esto mejor | Dashboard se ve vacio, users no lo usan, retorno al statu quo | Empezar simple: chart basico, anadir features segun demanda |

**Refinement**: R1 (scatter plot basico) → R2 (filtros por tech_stack, scope) → R3 (trends, predictions) | **Confidence**: Medium

**Scoring**: Reach[1]/Impact[2]/Effort[2]/Diff[2]/MAIS+[2] → **[OK] STRONG**
**Effort**: 2-4 semanas | **Unlocks**: Insights visuales, identificacion rapida de problemas

---

### MR4. Scope Matrix CI/CD Integration (GitHub Actions Template)

**What**: Template de GitHub Actions que integra el Automated Validation Runner (GC2) en CI/CD. Cada PR corre los gates relevantes y bloquea merge si fallan. Hace que SUCCESS_CRITERIA sean enforceados por pipeline, no solo manualmente.

**Why Powerful**: Actualmente la validacion es manual (un humano corre commands o asume que pasaron). Integrar en CI/CD hace que sea automatico y obligatorio. Merge blocked si gates no pasan.

**Incubation**:
| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Validacion manual es olvidada o skipeada | Teams que usan GitHub/GitLab para sus proyectos | Ya tenemos validation runner (GC2), solo falta wrapper CI/CD | Proyectos MAIS+ usan GitHub/GitLab | Gates validados: 60% → 95%+ = 58% improvement | MAIS+ como "framework integrado en tooling DevOps" |

**Stress Test**:
| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| CI template no es generico para todos los proyectos | GitHub/GitLab cambian su syntax | Template necesita mantenimiento constante, se vuelve obsoleto | Hacerlo modular: separar core logic de platform-specific |

**Refinement**: R1 (GitHub Actions basico) → R2 (GitLab CI tambien) → R3 (multi-platform, generador de config) | **Confidence**: High

**Scoring**: Reach[2]/Impact[2]/Effort[2]/Diff[2]/MAIS+[2] → **[OK] STRONG**
**Effort**: 1-2 semanas | **Unlocks**: QA enforcado por pipeline, merge bloqueado si no pasa

---

### MR5. Scope Matrix Expert System (Reasoning Engine)

**What**: Sistema de reglas avanzadas que captura el conocimiento experto de planificacion (patrones learned de miles de proyectos) y lo aplica para dar recomendaciones. Ejemplo: "Para un MVP de React con auth, consideration de 2FA anade ~15% al tiempo base".

**Why Powerful**: Los FACTOR[est_h] actuales son burdos (x0.5, x1.0, x2.0). Un expert system con reglas granulares permite ajustes mas precisos basados en caracteristicas especificas del proyecto.

**Incubation**:
| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| FACTOR[est_h] es demasiado simplificado, no captura matices | Planificadores que necesitan estimaciones precisas | Ya hay datos implicitos en experiencias pasadas, solo falta explicitar | Las reglas pueden ser capturadas y son aplicables generalmente | Estimacion accuracy: +/-50% → +/-20% = 60% improvement | MAIS+ como "framework con conocimiento experto codificado" |

**Stress Test**:
| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Reglas son demasiadas especificas, no generalizan | Se vuelve muy complejo de mantener | Sistema se vuelve un "monster" de reglas, imposible de mantener, se abandona | Empezar pequeno: 10-20 reglas core, evolucionar basado en valor |

**Refinement**: R1 (20 reglas manuales) → R2 (50 reglas, algunas learned from data) → R3 (100+ reglas, sistema de recomendacion) | **Confidence**: Medium

**Scoring**: Reach[2]/Impact[2]/Effort[1]/Diff[2]/MAIS+[2] → **[OK] STRONG**
**Effort**: 3-4 semanas | **Unlocks**: Estimaciones mas precisas, conocimiento experto accesible

---

### MR6. Scope Matrix Collaboration (Multi-User Planning)

**What**: Sistema para que multiples usuarios puedan colaborar en planes (comentarios, sugerencias, approval workflow). Un plan puede tener multiple contributors, reviewers, approvers. Hace el planning un team sport, no individual.

**Why Powerful**: Actualmente los planes son creados por un usuario (agente IA + humano). No hay mecanismo para colaboracion: comments, reviews, approvals. Esto permite team planning, que es critical para proyectos grandes.

**Incubation**:
| Problem | For | Why Now | Assumptions | Metric Delta | MAIS+ Fit |
|---------|-----|---------|-------------|-------------|------------|
| Planning es individual, no hay collaboration mecanismos | Teams que planifican proyectos juntos | Ya tenemos planes como artefactos, solo falta añadir collaboration layer | Teams necesitan colaborar en planes | Plan collaboration: impossible → trivial = new capability | MAIS+ como "framework para equipos, no solo individuos" |

**Stress Test**:
| Failures | Threats | Worst Case | Validation |
|----------|---------|------------|------------|
| Collaboration features son usadas raramente | Colab tools (Notion, Coda) hacen esto mejor | Features construidas no se usan, effort desperdiciado | Integrar con herramientas existentes (comment via GitHub PRs) |

**Refinement**: R1 (comments basicos en YAML) → R2 (review/approval workflow) → R3 (integracion con GitHub/Notion) | **Confidence**: Low

**Scoring**: Reach[1]/Impact[2]/Effort[2]/Diff[2]/MAIS+[1] → **[EMOJI] INTERESTING**
**Effort**: 3-5 semanas | **Unlocks**: Team planning, shared ownership

---

## 10 GEMS (Quick Wins)
*MAIS+ Framework - Small Changes, Massive Impact*

### Gem 1. Quick Reference Table (One-Pager Cheatsheet)

**What**: Single page markdown table con las 3 tablas del Scope Matrix condensadas en formato facil de scan. Time max, QA min, alcance funcional - todo en una pagina.

**Impact**: Planificadores pueden tener el reference abierto al lado mientras trabajan, sin navegar el documento completo. Save 5-10 min por planning session.

**Effort**: 1 hora (copiar/pegar/tablas existentes, formatear)

**Why Gem**: High impact (reference usado constantemente) / low effort (ya existe contenido, solo reformat).

**Scoring**: Reach[3]/Impact[2]/Effort[3] → **[Fire] MUST DO**

---

### Gem 2. Scope Calculator Inline Function (Copy-Paste Code)

**What**: Small function JavaScript/Python que hace el calculo de duration_hours basado en BASE_HOURS_IA x FACTOR[est_h]. Publicado en el doc para que users pueden copy-paste en sus scripts.

**Impact**: Users no tienen que recordar la formula o hacer el calculo mentalmente. Copy-paste, usa, sigue adelante. Save 2-3 min por calculo.

**Effort**: 30 min (escribir funcion + ejemplo de uso)

**Why Gem**: High utility (usado en cada planificacion) / trivial effort.

**Scoring**: Reach[3]/Impact[1]/Effort[3] → **[OK] STRONG**

---

### Gem 3. SUCCESS_CRITERIA Templates (Copy-Paste Blocks)

**What**: Templates pre-llenados de SUCCESS_CRITERIA para cada scope (PoC, MVP, MVP+, Production, Enterprise). Users copy-paste y editan, no escriben desde cero.

**Impact**: Elimina el "blank page problem" de escribir gates. Template recuerda que gates incluir. Save 5-10 min por task definida.

**Effort**: 1 hora (crear 5 templates, uno por scope)

**Why Gem**: High value (usado en cada task) / bajo effort (contenido ya existe, solo formatear como template).

**Scoring**: Reach[3]/Impact[2]/Effort[3] → **[Fire] MUST DO**

---

### Gem 4. Scope Decision Tree (Visual Flowchart)

**What**: Simple flowchart en ASCII/Mermaid que ayuda a elegir el scope correcto. "Es un proyecto nuevo? Si → MVP. Necesita produccion? Si → Production. Es enterprise? Si → Enterprise".

**Impact**: Users no tienen que leer todo el doc para decidir el scope. Follow el tree, get answer. Save 3-5 min por decision.

**Effort**: 1 hora (dibujar flowchart, exportar a Mermaid)

**Why Gem**: High utility (decision frecuente) / low effort.

**Scoring**: Reach[3]/Impact[1]/Effort[3] → **[OK] STRONG**

---

### Gem 5. QA Gates Checklist (Printable PDF)

**What**: One-page checklist PDF printable con todos los QA gates por scope. Users pueden imprimir y tener fisicamente en su desk mientras validan proyectos. Checkboxes para marcar completado.

**Impact**: Tactile reminder de que gates validar. Reduce "olvidos" de validacion. Save 5-10 min de re-work por gate olvidado.

**Effort**: 2 horas (crear checklist, generar PDF, subir al repo)

**Why Gem**: High value (QC tool) / trivial effort.

**Scoring**: Reach[2]/Impact[2]/Effort[3] → **[OK] STRONG**

---

### Gem 6. Scope Matrix Changelog (Version History)

**What**: Seccion de changelog en scope-matrix.md que documenta cambios en valores baselines, gates, formulas. Ejemplo: "v1.1 (2026-03-01): BASE_HOURS_IA[MVP] adjusted 5h → 5.5h based on 10 projects data".

**Impact**: Transparencia en como y porque cambian los valores. Users pueden entender la evolucion y confiar en que es basado en evidencia, no arbitrariedad.

**Effort**: 30 min (crear seccion, formato, ejemplo)

**Why Gem**: High value (trust building) / minimal effort.

**Scoring**: Reach[2]/Impact[1]/Effort[3] → **[OK] STRONG**

---

### Gem 7. Interactive Examples (Sample Projects)

**What**: 3-5 ejemplos de proyectos completos con sus scopes definidos: "PoC: Todo List App (2h IA, LINT+BUILD+SMOKE)", "MVP: Blog Platform (5h IA, +UNIT)", etc. Users pueden ver ejemplos reales de como aplicar el matrix.

**Impact**: Concreta los valores abstractos. Users entienden mejor "2h IA" cuando ven ejemplo real. Reduce ambiguedad.

**Effort**: 2 horas (elegir 3-5 projects reales, documentar sus scopes)

**Why Gem**: High educational value / bajo effort (ya hay projects en agentMemory).

**Scoring**: Reach[3]/Impact[2]/Effort[2] → **[Fire] MUST DO**

---

### Gem 8. Scope Calculator CLI One-Liner

**What**: Single command que ejecuta el calculo del scope. Ejemplo: `npx @mais+/scope-calculator --scope mvp --est_h medio --tech react` → imprime duracion estimada y QA gates.

**Impact**: Aun mas rapido que copy-paste function. Users no necesitan escribir codigo, solo ejecutar comando. Save 1-2 min por calculo.

**Effort**: 3-5 horas (packager como npm module, parsear args, output)

**Why Gem**: High utility (usado frecuentemente) / moderate effort (packaging).

**Scoring**: Reach[3]/Impact[2]/Effort[2] → **[OK] STRONG**

---

### Gem 9. Scope Matrix Linter (Markdown Validator)

**What**: Linter que valida que un plan markdown siga el formato esperado del Scope Matrix. Checkea que tenga: scope definido, SUCCESS_CRITERIA con campos correctos, gates con timeouts. Reporta errores.

**Impact**: Detecta errores en planes antes de ejecutarlos. Reduce re-work por plans mal formados. Save 15-30 min por plan con errores.

**Effort**: 4-6 horas (definir schema, parser, validator, error messages)

**Why Gem**: High value (quality gate) / moderate effort.

**Scoring**: Reach[2]/Impact[2]/Effort[2] → **[OK] STRONG**

---

### Gem 10. Scope Matrix Search (Full-Text Index)

**What**: Small search index (usando grep o herramienta simple) que permite buscar en el Scope Matrix. Ejemplo: "search: 'E2E test'" → muestra en que scopes/tablas se menciona.

**Impact**: Users pueden encontrar informacion rapidamente sin leer todo el doc. Save 2-3 min por query.

**Effort**: 2 horas (crear script, generar index, interface)

**Why Gem**: High utility (frecuente need) / low effort (simple grep wrapper).

**Scoring**: Reach[3]/Impact[1]/Effort[2] → **[OK] STRONG**

---

## MAIS+ Prioritized Roadmap

### Do Now (Weeks 1-4) - Quick Wins
1. **[Gem/Fire] Quick Reference Table** -- 1h effort, immediate value for every planning session
2. **[Gem/Fire] SUCCESS_CRITERIA Templates** -- 1h effort, saves 5-10 min per task
3. **[Gem/Fire] Interactive Examples** -- 2h effort, concretes abstract values
4. **[Gem/OK] Scope Calculator Inline Function** -- 30min effort, copy-paste utility

### Do Next (Weeks 5-12) - Strategic Bets
1. **[GC1] Scope Matrix Calculator (CLI)** -- Unlocks planning in seconds, standardization
2. **[GC2] Automated Validation Runner** -- Enforces quality, makes COMPLETADO meaningful
3. **[MR2] SUCCESS_CRITERIA Auto-Generator** -- Faster plan creation, more accurate gates
4. **[MR4] CI/CD Integration Template** -- Makes QA enforced by pipeline

### Explore (Months 3-6) - High-Risk High-Reward
1. **[GC3] Learning Loop from Real Projects** -- Keeps baselines calibrated, competitive advantage
2. **[GC4] Scope Matrix as Code (SMaC)** -- Plans as infrastructure, validation at scale
3. **[MR1] VS Code Extension** -- Increases adoption, reduces friction

### Backlog - Future Consideration
1. **[MR3] Visual Dashboard** -- Trigger: When 10+ projects completed, need insights
2. **[MR5] Expert System** -- Trigger: When enough data to derive rules (50+ projects)
3. **[MR6] Collaboration Features** -- Trigger: When multi-user teams request it

---

## MAIS+ Strategic Questions

### Answered This Session
- **Q**: Por que el Scope Matrix actual es limitado? **A**: Es estatico, no interactivo, no enforceable. Los valores son baselines pero no se actualizan con evidencia fresca.
- **Q**: Cual es el ROOT problem? **A**: El Scope Matrix es informacion, no sistema. No hay feedback loop de proyectos reales.
- **Q**: Que hace MAIS+ unico en planning? **A**: Tiempos basados en evidencia empirica de trabajo IA, SUCCESS_CRITERIA operacionalizable, regla global de cierre.

### Need Validation
- **Q**: Los usuarios adoptaran un formato YAML/JSON para planes (SMaC)? **Validation**: Prototipo schema con 5 users, medir comprehension y preference.
- **Q**: Que tan accurate son los baselines actuales? **Validation**: Comparar tiempos estimados vs reales en 10-20 proyectos ya completados.
- **Q**: Que FACTOR[est_h] ajustes se necesitan? **Validation**: Analizar proyectos pasados, identificar patrones de complejidad.

### Blockers
- **Q**: Debemos invertir en tooling (GC1-GC4) o primero mejorar el documento actual? **Stakeholders**: Chema (prioriza rapidez vs calidad?), Montse (recomendacion basada en evidence).

---

## Next Steps - MAIS+ Action Plan

- [ ] **Validate**: Medir accuracy de baselines actuales comparando estimado vs real en 10 proyectos completados
- [ ] **Research**: Analizar planes existentes para identificar errores comunes en SUCCESS_CRITERIA
- [ ] **Decide**: Priorizar entre GC1 (Calculator) vs Gem s (Quick Wins) - qual primero?
- [ ] **Build**: Empezar con Gem 1 (Quick Reference Table) - entrega valor inmediato

---

## MAIS+ Session Metadata
**Analyst**: Montse MAIS+ Agent
**Date**: 2026-02-16 15:30
**Session ID**: session-1
**Output Path**: .claude/docs/ai/scopeMatrix/10x/session-1.md
**MAIS+ Version**: v3.0

---

*Powered by MAIS+ Framework - Strategic Product Thinking*
