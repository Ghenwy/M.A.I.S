# GitHub Definitivo — MAIS+ Feature Catalog v1.1

Catalogo centralizado de features GitHub seleccionadas para implementacion.
Fuentes: 11 sesiones de analisis game-changer. Ajustes de usuario aplicados. Merges de redundancias ejecutados.
Analisis de implementabilidad: chain-of-thought completo por feature.

**Fecha**: 2026-03-06 | **Revision**: v1.1 (correcciones post-verificacion)
**Branch activo**: feature/dashboard | **Framework**: MAIS+ v10.3.2

---

## Convenciones

```
Dificultad: 1 (trivial) → 5 (esfuerzo mayor / riesgo alto)
Prioridad:  P0 (critico) | P1 (alta) | P2 (media) | P3 (baja)
Horizonte:  NOW (0-2 semanas) | SOON (1-2 meses) | LATER (3+ meses)
Esfuerzo:   horas estimadas IA autonoma (MAIS+ scope matrix)
[MERGED]:   dos o mas features fusionados por redundancia
[ADJUSTED]: ajuste especifico del usuario aplicado
[WebOS]:    integrar en dashboard WebOS, NO en TUI
```

### Merges aplicados

| ID | Features fusionados | Razon |
|---|---|---|
| GC-01 | CI Healer Agent + CI Triage Agent | Mismo dominio: detectar fallos CI + diagnosticar + reparar |
| GC-03 | GitHub Events Pipeline + Event-Driven Orchestration | Mismo mecanismo: webhook → agente MAIS+ |
| GC-04 | Development Intelligence Engine + GitHub Velocity Observatory + DORA | Mismo target: metricas de engineering en WebOS |
| GC-06 | Institutional Memory Recovery + Commit Narrative Intelligence | Mismo corpus: git history. Enfoques complementarios |

---

## Componentes MAIS+ Disponibles (referencia transversal)

| Componente | Descripcion | Relevancia |
|---|---|---|
| `github-actions.js` | CLI helper ~533 LOC, 16 endpoints REST | Base de toda integracion GitHub |
| `.claude/core/test/runner.js` | Test runner interno MAIS+, 22+ suites | Target de MR-04 (reporter) |
| WebOS stack | Svelte + Express server, endpoints /api/* | Target de features [WebOS] |
| `mais-git-sync` skill | Workflow git seguro 6 fases | Consumidor de mejoras GitHub |
| Agent hierarchy | 34 agentes, dispatch via Agent tool | IA-first para analisis y triaje |
| Memory system | 3-tier JSON (agentMemory/frameworkMemory/maisMemory) | Persistencia de aprendizajes |
| Notification system | Telegram hooks, 6 eventos | Alertas y notificaciones |
| settings.local.json | PAT GitHub almacenado (scopes: repo, workflow) | Autenticacion centralizada |
| cleanCode gate | CCN <=15, modulo <=650 LOC | Constraint de calidad invariable |

---

## PARTE I — GAME CHANGERS

---

### GC-01 — Autonomous CI Intelligence Agent [MERGED]

**Fuentes**: github-operations/session-1, github-playbook/session-2, session-3, session-13
**Merge**: Autonomous CI Healer Agent + Autonomous CI Triage Agent — mismo dominio, enfoques complementarios.
**Prioridad**: P1 | **Horizonte**: SOON | **Dificultad**: 4/5 | **Esfuerzo**: ~12h IA
**Prerequisito critico**: MR-02 (Fix 302 Redirect) debe estar implementado antes — es el bloqueante.

#### Descripcion

Agente autonomo que detecta fallos de CI, diagnostica la causa raiz y actua en dos modos segun el patron:

**Modo A — Patron conocido (auto-repair / Healer)**:
Cuando un workflow falla, el agente descarga los logs via API, los pasa por un catalogo de patrones (regex + heuristica), identifica la causa (ENOENT, FAIL, TypeError, stack trace, dependencia rota, test flaky, linting, timeout), construye el fix correspondiente y crea un PR automatico con descripcion estructurada del diagnostico y score de confianza.

**Modo B — Patron desconocido (root cause analysis / Triage)**:
Si el patron no esta en el catalogo o el score de confianza es bajo, dispatcha mais_analyst_debug con los logs como contexto. El agente genera un analisis estructurado (causa probable, OS afectado, impacto, acciones sugeridas) y lo publica como issue en GitHub etiquetado `ci-diagnosis` + `needs-review`.

El ciclo completo: FAIL detectado → logs descargados → patron identificado → fix aplicado o diagnosis creada → PR/issue publicado — sin intervencion humana.

#### Analisis Chain-of-Thought

**Paso 1**: Los logs de CI requieren manejo especial de 302 redirect (GitHub redirige a CDN). Este es el bloqueante documentado en multiples sesiones. Sin MR-02 implementado, el endpoint `GET /repos/{owner}/{repo}/actions/runs/{run_id}/logs` falla silenciosamente. Gap: MR-02 primero.

**Paso 2**: Catalogo de patrones. Archivo `.claude/core/data/ci-patterns.json` con estructura `{ id, pattern: regex, cause, fix_template, confidence_threshold }`. Patrones iniciales (10-20): npm ci fail, lint error, test timeout, ENOENT path, port conflict, TypeScript error, OOM kill. Expandible sin codigo.

**Paso 3**: Confidence score. `matchPattern(logs)` retorna `{ known: bool, pattern_id, confidence: 0-100, fix_template }`. Auto-rerun solo con `--auto` flag Y confidence >= 85. Por debajo: siempre modo B (diagnosis).

**Paso 4**: Auto-fix PR (Modo A). Para patrones con fix automatizable: rama `fix/ci-auto-{timestamp}`, aplicar fix via script segun template, `createPR` via github-actions.js (ya existe). PR body incluye: patron detectado, logs relevantes (top 20 lineas), confidence score.

**Paso 5**: Diagnosis issue (Modo B). Dispatch mais_analyst_debug via Agent tool con logs y metadatos del run. Output → issue body formateado → `issues create` via github-actions.js.

**Paso 6**: Loop detection critico. Si el agente abre un PR que a su vez falla CI, detectar el loop via label `X-auto-generated: ci-healer` en el PR. Si el run falla Y el PR tiene ese label → escalar a human review, NO intentar otro fix.

**Componentes disponibles**: github-actions.js (runs list, createPR, issue-create). Agent tool para dispatch. Falta: log download + unzip.

**Gaps a construir**:
- Fix MR-02 primero (302 redirect)
- Endpoint download + unzip logs (Node.js: AbortSignal.timeout + unzipper o Buffer)
- `ci-patterns.json` catalogo inicial con 15 patrones comunes
- `matchPattern(logs)` funcion pura, CCN <= 8
- Loop detector via PR labels
- `node github-actions.js ci-triage {run_id} [--auto]` command

---

### GC-02 — Repository Health Intelligence Score

**Fuentes**: github-playbook/session-11
**Prioridad**: P1 | **Horizonte**: SOON | **Dificultad**: 3/5 | **Esfuerzo**: ~8h IA

#### Descripcion

Score compuesto 0-100 ("MAIS+ Vitality Index") que mide la salud del repositorio en tiempo real combinando 8 senales ponderadas. El score se muestra en CLI y WebOS badge. Si el score cae por debajo de 60, se dispara automaticamente mais_analyst_debug para diagnostico proactivo.

Dimensiones del score:
- CI pass rate ultimas 30 runs (25%)
- PR merge velocity: dias promedio open→merge (20%)
- Issue close rate: resueltos/abiertos ultimas 4 semanas (15%)
- Branch freshness: main recibe commits regulares (15%)
- Dependency debt: dependabot alerts abiertas (10%)
- Test coverage trend: delta positivo o negativo (si disponible) (5%)
- Documentation completeness: README + CHANGELOG existen y actualizados (5%)
- Branch hygiene: sin ramas zombi > 10 dias sin actividad (5%)

Score < 60 → auto-trigger mais_analyst_debug con breakdown de dimensiones como contexto.

#### Analisis Chain-of-Thought

**Paso 1**: CI pass rate. Runs API, filtrar por conclusion=success/failure en ultimos 30 runs. Ratio calculado localmente. Ya disponible en github-actions.js.

**Paso 2**: PR merge velocity. GET /pulls?state=closed, `merged_at - created_at` para cada PR cerrado en las ultimas 4 semanas. Media aritmetica en horas.

**Paso 3**: Issue close rate. GET /issues?state=closed&since={4 weeks ago} vs GET /issues?state=open. Ratio resueltos/nuevos.

**Paso 4**: Dependabot. GET /repos/{owner}/{repo}/dependabot/alerts?state=open. Graceful degradation si 404 (repos sin Dependabot habilitado).

**Paso 5**: Score = suma ponderada de las dimensiones normalizadas (cada una de 0 a su peso maximo). Funcion `computeVitalityScore(metrics)` retorna `{ score: 0-100, breakdown: {dimension: value}, grade: A/B/C/D/F }`.

**Paso 6**: Auto-trigger. Si score < 60: dispatch mais_analyst_debug con el breakdown completo como contexto de diagnostico. Esto convierte el score en un sistema proactivo, no solo reportero.

**Paso 7**: WebOS. Endpoint Express `/api/github/health-score` + badge Svelte en panel MR-13 (GitHub Panel).

**Gaps a construir**:
- `health-score.js` modulo (~150 LOC, 6 funciones puras)
- `node github-actions.js vitality` command
- Auto-trigger logica (condicional post-calculo)
- Endpoint Express + badge Svelte

---

### GC-03 — Event-Driven Agent Orchestration [MERGED]

**Fuentes**: github-operations/session-1, github-playbook/session-2, session-3
**Merge**: GitHub Events → MAIS+ Agent Trigger Pipeline + GitHub Event-Driven Agent Orchestration — mismo mecanismo webhook, enfoques desde dos sesiones distintas.
**Prioridad**: P2 | **Horizonte**: LATER | **Dificultad**: 4/5 | **Esfuerzo**: ~16h IA

#### Descripcion

Servidor webhook que recibe eventos de GitHub y los enruta a agentes MAIS+ especializados de forma asincrona. Transforma el framework de pull (polling manual) a push (event-driven). Cada evento dispara el agente correcto con el contexto exacto. Tambien se integra con el daemon de Telegram para notificaciones y control bidireccional: eventos GitHub llegan a Telegram, y desde Telegram se pueden disparar reruns, crear issues, aprobar PRs.

Mapa de eventos → agentes:
- `issues.opened` → mais_analyst_debug (triaje automatico)
- `pull_request.opened` → mais_front/back master segun archivos modificados
- `check_run.completed` con conclusion=failure → GC-01 CI Intelligence Agent
- `push` a main → mais_qa_master (smoke tests)
- `pull_request_review.requested` → mais_council (debate + consensus)
- `release.published` → G-10 README Auto-Update

#### Analisis Chain-of-Thought

**Paso 1**: Servidor webhook. Node.js Express, puerto configurable, `POST /webhook`. HMAC-SHA256 verification contra `X-Hub-Signature-256`. Secret en settings.local.json. Prerequisito: registrar webhook via github-actions.js o manual en GitHub Settings.

**Paso 2**: Event queue file-based. `.claude/Framework/temp/webhook-queue.jsonl`. Cada evento se appenda al queue. Procesador asincrono con `setInterval(processQueue, 2000)`. Garantiza que evento lento no bloquea el siguiente. Persistencia entre reinicios del servidor.

**Paso 3**: Loop detection critico. `X-GitHub-Delivery` ID tracking en LRU cache (ultimas 100 deliveries). Si el mismo delivery llega dos veces → descartado. Si una accion del agente genera un nuevo evento → detectar via metadatos del PR/commit (label `X-auto-generated`).

**Paso 4**: Router tabla. `routeEvent(eventType, action, payload)` → `{ agent_type, context }`. Implementado como tabla de configuracion JSON, no switch hardcoded. CCN de la funcion de routing: <= 5.

**Paso 5**: Dispatch via Agent tool con contexto estructurado del payload GitHub.

**Gaps a construir**:
- `webhook-server.js` (~200 LOC, modular: server + verifier + queue + router)
- HMAC verification middleware (funcion pura, testable)
- Event queue processor asincrono
- Loop detector LRU
- Router tabla JSON configurable
- `node github-actions.js webhook register <url> <events>` command (prerequisito)

**Riesgo**: Exponer puerto publico requiere tunneling en dev (ngrok) o servidor con IP publica en prod. Alternativa para entornos cerrados: GitHub Actions workflow como trigger (sin servidor expuesto).

---

### GC-04 — Development Intelligence Engine + Velocity Observatory [MERGED, WebOS]

**Fuentes**: github-playbook/session-15, session-17, session-18
**Merge**: Development Intelligence Engine (Temporal Analytics) + GitHub Velocity Observatory (Analytics Dashboard + DORA Metrics) — mismo objetivo, mismo target WebOS, complementarios.
**[WebOS]**: Panel dedicado en dashboard WebOS, no en TUI.
**Prioridad**: P1 | **Horizonte**: SOON | **Dificultad**: 4/5 | **Esfuerzo**: ~14h IA

#### Descripcion

Panel completo de metricas de engineering en WebOS. Transforma los 289+ commits de historia git, runs de CI, y datos de issues en un dashboard vivo de inteligencia de desarrollo. Combina DORA metrics con analytics temporales y metricas de velocidad de equipo. Permite identificar cuellos de botella, medir mejora continua y tomar decisiones basadas en datos observacionales.

**DORA Metrics**:
- Deployment Frequency: workflow runs exitosos por semana con event=push a main
- Lead Time for Changes: tiempo desde primer commit de un PR hasta su merge
- Mean Time to Recovery (MTTR): issues tipo `bug` — tiempo open→close
- Change Failure Rate: ratio de PRs revertidos o hotfixes sobre total deploys

**Development Intelligence (Temporal Analytics)**:
- Commit velocity trends: commits/dia, ratio feat:fix a lo largo del tiempo
- CI green rate historica: ¿esta CI mejorando o deteriorandose?
- Framework Health Trajectory Score: score compuesto que evoluciona en el tiempo
- Patrones predictivos: que tipos de commit preceden fallos de CI

**Velocity Observatory**:
- PR throughput semanal (merged vs abandoned ratio)
- Issue velocity: abiertos vs cerrados por semana (ultimas 12 semanas)
- Commit frequency heatmap por dia de la semana
- Review turnaround: tiempo PR open → primera review
- Code churn por autor (lineas add/del via commits API)

#### Analisis Chain-of-Thought

**Paso 1**: Toda la data es REST excepto prediccion que requiere analisis local de patrones. Deployment frequency: filtrar workflow runs por conclusion=success + event=push + branch=main. Lead time: commits API para primer commit del PR, PR API para `merged_at`. MTTR: issues API con labels=bug + state=closed, calcular closed_at - created_at.

**Paso 2**: Change failure rate. Buscar PRs con titulo o label que contenga `revert` o `hotfix`. Ratio sobre total de PRs merged en el mismo periodo.

**Paso 3**: Predictive patterns. Analisis local del historial de commits + CI runs: correlacionar tipos de commit (chore, feat, fix) con runs que fallan en las siguientes 24h. Output: JSON de patrones {commit_pattern: failure_rate}.

**Paso 4**: Arquitectura WebOS. Endpoints Express separados para evitar timeout:
- `/api/github/dora` → DORA metrics 4 KPIs
- `/api/github/velocity` → throughput, heatmap, churn
- `/api/github/trajectory` → score historico, CI green rate

**Paso 5**: Cache con TTL 5 minutos para no agotar rate limit. Map en memoria + timestamp. `GET /rate_limit` antes de batch de calls.

**Paso 6**: `GithubVelocity.svelte` — tabs: DORA | Velocity | Trajectory. Charts: SVG custom para no introducir dependencias pesadas. Patron de registro en Boot.ts + Dock.ts segun MEMORY.md.

**Gaps a construir**:
- 3 endpoints Express + cache service
- `velocity-calculator.js` modulo (funciones puras, testable, cada una CCN <= 10)
- `GithubVelocity.svelte` con tabs y SVG charts
- Registro en WebOS Boot.ts + Dock.ts

---

### GC-05 — Codebase Intelligence Graph (Churn + Coupling + Debt Map)

**Fuentes**: github-operations/session-12
**Prioridad**: P3 | **Horizonte**: LATER | **Dificultad**: 5/5 | **Esfuerzo**: ~30h IA

#### Descripcion

Mapa vivo de deuda tecnica construido combinando GitHub Commits API + Blame API + analisis AST local. Cuatro dimensiones de riesgo:

- **Churn (Cambio frecuente)**: archivos modificados con mayor frecuencia en ultimas N semanas. Alta churn = alto riesgo de bugs acumulados.
- **Coupling (Acoplamiento)**: archivos que siempre se modifican juntos en el mismo commit. Acoplamiento implicito no reflejado en la arquitectura declarada.
- **Code Age (Antiguedad)**: archivos no tocados en >6 meses. Pueden ser estables o pueden ser codigo olvidado con deuda latente.
- **Single-Contributor Risk**: archivos que solo una persona ha modificado en los ultimos 90 dias. Bus factor = 1. Conocimiento no compartido.

Output: `MAIS+ Debt Map JSON` + reporte human-readable en `.claude/Framework/reports/debt-map-{date}.md`. Visualizacion interactiva en WebOS via D3.js force-directed graph. Nodos coloreados por score de riesgo compuesto.

#### Analisis Chain-of-Thought

**Paso 1**: Churn. `git log --since="8 weeks ago" --name-only --format=""` en local. Contar ocurrencias por archivo. Top 20 archivos por churn. No requiere API remota.

**Paso 2**: Coupling. Analizar commits donde aparecen 2+ archivos juntos. Para cada par (A, B): si aparecen juntos en >= 5 commits del ultimo mes → edge de acoplamiento. Construir adjacency list.

**Paso 3**: Code Age. `git log --format="%ai" -- {filepath} | head -1` para ultimo commit de cada archivo. Archivos con fecha > 180 dias: potencial dead code o deuda.

**Paso 4**: Single-Contributor Risk. `git log --format="%ae" -- {filepath}` para extraer autores. Si solo 1 autor en ultimos 90 dias: marcar como riesgo.

**Paso 5**: Score de riesgo compuesto por archivo: `risk = (churn_rank * 0.4) + (coupling_count * 0.3) + (age_score * 0.15) + (single_contributor * 0.15)`. Normalizar 0-100.

**Paso 6**: Visualizacion. D3.js force-directed graph en WebOS. Nodos = archivos, edges = coupling, color = risk score (verde → rojo). Click en nodo → detalle de las 4 dimensiones.

**Paso 7**: Cache del grafo en `.claude/Framework/temp/codebase-graph.json` + timestamp. Invalidar si hay commits nuevos desde la ultima generacion.

**Gaps a construir**: git log parsers (4 funciones locales), graph builder, risk scorer, D3.js Svelte component, cache invalidation. Mayor esfuerzo del catalogo. Recomendar LATER cuando los demas features esten estables.

---

### GC-06 — Institutional Memory Recovery + Commit Narrative Intelligence [MERGED]

**Fuentes**: github-playbook/session-15, session-17, github-operations/session-12
**Merge**: Institutional Memory Recovery via Git Intelligence (queryable) + Commit Narrative Intelligence (generativo) — mismo corpus: git history + issues + PRs. Enfoques complementarios.
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 3/5 | **Esfuerzo**: ~10h IA

#### Descripcion

Capa de inteligencia sobre la historia del repositorio que responde dos tipos de preguntas complementarias:

**Sub-componente A — Institutional Memory Recovery (Queryable)**:
Responde preguntas en lenguaje natural: "por que se elimino el modulo cascade?", "que se decidio sobre el sistema de autenticacion?". Triggerable via `/mais-git-query '<pregunta>'` o desde agentes al iniciar sesion. Extrae automaticamente decisiones arquitectonicas como entradas `K-XXXXXX` en frameworkMemory.json. Usa PR descriptions, issue comments y commit messages como fuente.

**Sub-componente B — Commit Narrative Intelligence (Generativo)**:
Procesa todos los commits del historial (289+ mensajes Conventional Commits) con un agente MAIS+ y genera: (1) log de decisiones arquitectonicas implicitas (ADRs que nunca se escribieron), (2) "project pulse" semanal (que cambio esta semana y por que), (3) explicaciones on-demand de cualquier archivo via `github-actions.js explain <file>`. Transforma el git log de auditoria en conocimiento institucional buscable.

La combinacion: el Sub-B genera el conocimiento, el Sub-A lo hace consultable.

#### Analisis Chain-of-Thought

**Paso 1 (Sub-A)**: `git log --follow --all -- {filepath}` da historia completa incluyendo renombrados. Parsear para commits, autores, fechas, mensajes.

**Paso 2 (Sub-A)**: Para cada commit relevante, buscar PR asociado via `GET /repos/{owner}/{repo}/commits/{sha}/pulls` (requiere header `Accept: application/vnd.github.groot-preview+json`). Extraer descripcion del PR + review comments + issues referenciados.

**Paso 3 (Sub-A)**: Dispatch mais_analyst_debug con todo el contexto agregado. Prompt: "Analiza esta historia y genera narrativa explicando la evolucion arquitectonica, decisiones clave y razonamiento detras de cada cambio significativo. Identifica ADRs implicitos."

**Paso 4 (Sub-A)**: Guardar ADRs identificados como entradas K-XXXXXX en frameworkMemory.json automaticamente.

**Paso 5 (Sub-B)**: `github-actions.js explain <file>` — obtiene git log del archivo, extrae commits con mayor impacto (por lineas cambiadas), agrega PR/issue context, dispatcha agente para narrativa generativa.

**Paso 6 (Sub-B)**: Weekly pulse. `github-actions.js pulse [--week=YYYY-WW]` — agrupa commits de la semana por tipo (feat/fix/chore/refactor), agrega contexto de PRs cerrados e issues resueltos, genera resumen narrativo.

**Gaps a construir**:
- `node github-actions.js memory-recovery {filepath}` (Sub-A)
- `node github-actions.js explain {filepath}` (Sub-B)
- `node github-actions.js pulse [--week]` (Sub-B)
- Funcion `fetchCommitPRs(sha)` en github-actions.js
- Prompts estructurados para mais_analyst
- Auto-writer de K-XXXXXX a frameworkMemory.json

---

### GC-07 — Intelligent Cross-Branch Awareness Engine

**Fuentes**: github-playbook/session-2
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 3/5 | **Esfuerzo**: ~8h IA

#### Descripcion

Servicio que monitoriza todas las ramas activas, detecta conflictos potenciales antes de que sucedan, identifica divergencia de trabajo paralelo, y notifica proactivamente cuando una rama de feature se queda atrasada respecto a main. Se integra con mais-git-sync para ofrecer "branch health" en cada commit.

Cuando un agente inicia trabajo en una rama, recibe: "master tiene 12 commits nuevos desde que ramificaste. 3 archivos se solapan con tus cambios. Probabilidad de conflicto: ALTA en src/shell/Boot.ts."

Beneficio cuantificado: resolucion de conflictos pasa de 15-60min reactivo → 2-5min proactivo.

#### Analisis Chain-of-Thought

**Paso 1**: Listar ramas activas. GET /repos/{owner}/{repo}/branches. Filtrar: excluir main/master/develop, excluir ramas sin actividad en > 7 dias (usando `commit.commit.author.date`).

**Paso 2**: Para cada rama activa: GET /repos/{owner}/{repo}/compare/{base}...{head}. Retorna `ahead_by`, `behind_by`, lista de archivos modificados en el diff de cada rama.

**Paso 3**: Deteccion de conflictos potenciales. Para cada par de ramas (A, main): si sus diffs modifican los mismos archivos → riesgo. Implementar como interseccion de sets de archivos. No requiere merge simulado.

**Paso 4**: Score de riesgo = `(shared_files_count / total_files_branch) * 100`. Si score > 60: alerta HIGH. Si 30-60: MEDIUM. Si < 30: LOW.

**Paso 5**: Output CLI tabla: | Rama | Commits ahead | Behind main | Archivos solapados | Score riesgo |. Con flag `--notify` puede postear un issue o comentario de alerta.

**Gaps a construir**:
- `node github-actions.js branch-awareness [--notify]` command
- Funcion `compareMultiBranches(branches)` con fetch paralelas (Promise.all)
- Score calculator (funcion pura)
- Formateador de tabla CLI

---

### GC-08 — Projects V2 Bidirectional Sync (Live Board State) [ADJUSTED]

**Fuentes**: github-operations/session-1, github-playbook/session-2, session-3
**[ADJUSTED]**: Explorar alternativas al MAIS+ executor como mecanismo de trigger.
**Prioridad**: P2 | **Horizonte**: LATER | **Dificultad**: 4/5 | **Esfuerzo**: ~12h IA

#### Descripcion

Sincronizacion bidireccional entre GitHub Projects V2 (kanban boards) y el estado real de issues/PRs. Cuando un issue cambia de estado, el board se actualiza automaticamente. El board pasa de ser snapshot estatico a superficie de gestion de proyecto viva y autonoma.

**Problema de API**: GitHub Projects V2 usa exclusivamente GraphQL — REST API no lo soporta. `github-actions.js` actual es REST-only. Se requiere anadir cliente GraphQL.

#### Tres alternativas al MAIS executor (evaluadas)

**Alternativa A: Git hooks post-commit** — Dificultad: 2
- El hook post-commit detecta issue referenciado en el commit message, llama a script GraphQL para mover la card en el board.
- PRO: local, sin servidor expuesto, inmediato tras cada commit.
- CONTRA: solo funciona en la maquina del committer. No funciona en CI ni otros contribuidores.

**Alternativa B: CLI command `board sync`** — Dificultad: 3
- `node github-actions.js board sync` — trigger manual o invocado desde mais-git-sync workflow.
- PRO: control explicito, integrable en el flujo existing.
- CONTRA: no automatico, requiere invocacion manual en cada ciclo de trabajo.

**Alternativa C: GitHub Actions workflow (RECOMENDADA)** — Dificultad: 4
- Workflow YAML: `on: { issues: { types: [opened, closed, labeled] }, pull_request: { types: [opened, merged] } }`
- Llama GraphQL API con token que tenga scope `project` (GITHUB_TOKEN no suficiente por defecto).
- PRO: 100% automatico, funciona para todo el equipo, sin servidor expuesto, sin dependencia de maquina local.
- CONTRA: latencia ~30s, requiere PAT con scope `project` almacenado como Actions secret.

#### Recomendacion de implementacion

Fase 1: Alternativa B (CLI `board sync`, ~3h) — valida GraphQL client sin infraestructura adicional.
Fase 2: Alternativa C (GitHub Actions workflow, ~8h adicionales) — automatizacion completa.
Fase 3 opcional: Alternativa A como complemento local para feedback inmediato.

**Gaps a construir**:
- Cliente GraphQL en github-actions.js: funcion `graphqlQuery(query, variables)` usando node-fetch + endpoint `https://api.github.com/graphql`
- `board-sync.js` modulo con queries Projects V2 (getProjectItems, updateItemStatus)
- Para Fase 2: `.github/workflows/board-sync.yml`
- PAT con scope `project` documentado en settings.template.json

---

### GC-09 — MAIS+ GitHub Actions Native Integration (Self-Hosted CI Agent)

**Fuentes**: github-playbook/session-14
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 3/5 | **Esfuerzo**: ~8h IA

#### Descripcion

Integracion nativa de MAIS+ con GitHub Actions en dos dimensiones:

**Dimension 1 — Generador de workflows reutilizables**:
Genera workflows GitHub Actions optimizados para el stack MAIS+ detectado automaticamente (Node.js, Python, Docker). Templates para: CI/CD con coverage, release automatico, linting, security scan. El generador analiza el proyecto (package.json, requirements.txt, Dockerfile) y produce el YAML correcto.

**Dimension 2 — MAIS+ como CI Agent (Self-Hosted)**:
MAIS+ puede ejecutarse DENTRO de un GitHub Actions workflow como un paso de pipeline. Un step invoca a mais_analyst_debug o mais_fixer sobre el codigo del PR, y el resultado se postea como review comment. En entornos con runner self-hosted: MAIS+ corre en la maquina del runner con acceso completo al repo y al framework. Convierte el pipeline de CI en un pipeline con inteligencia IA integrada.

El "Self-Hosted CI Agent" se refiere a esta segunda dimension: MAIS+ corriendo como agente dentro de un runner (self-hosted o GitHub-hosted) para enriquecer el pipeline con analisis IA.

#### Analisis Chain-of-Thought

**Paso 1**: Deteccion de stack. Leer package.json (Node), requirements.txt (Python), Dockerfile. Determinar: lenguaje principal, test runner (jest/pytest), linter (eslint/ruff).

**Paso 2**: Template engine. Templates YAML en `.claude/core/templates/github-actions/`. Variables: `{node_version}`, `{test_command}`, `{lint_command}`. Sustitucion simple via string.replace.

**Paso 3**: Templates a generar: `ci.yml` (lint+test+coverage), `release.yml` (tag → publish + G-10 README update), `security.yml` (dependabot + secret scan), `pr-analysis.yml` (invoca mais_analyst via step).

**Paso 4**: CI Agent step (Dimension 2). El step `mais-review` en un workflow: checkout repo, instalar claude-code CLI, invocar `claude -p mais_analyst_debug --diff $(git diff origin/main)`, postear output como PR comment via github-actions.js.

**Paso 5**: Verificar que `pr-analysis.yml` no crea loop: usar `github.actor != 'github-actions[bot]'` como condicion de guarda.

**Gaps a construir**:
- `/templates/github-actions/` con 4 templates YAML base
- `workflow-generator.js` modulo (stack detector + template renderer)
- `node github-actions.js workflow generate --type=ci` command
- `pr-analysis.yml` template con step mais-review

---

## PARTE II — MEDIUM ROCKS

---

### MR-01 — Intelligent Issue Auto-Triager

**Fuentes**: github-operations/session-1, github-playbook/session-2
**Prioridad**: P1 | **Horizonte**: SOON | **Dificultad**: 3/5 | **Esfuerzo**: ~8h IA

#### Descripcion

Al crearse un issue nuevo, un agente MAIS+ lo analiza automaticamente y aplica: labels apropiados (bug/feature/docs/security/question), prioridad DevFamily trio (P0-P3 / CRITICAL-LOW / NOW-LATER), asignacion de responsable segun dominio (backend/frontend/qa/ops), sugerencia de milestone, y stub de plan de implementacion. Reduce el tiempo de triaje de 10min → 2min.

#### Analisis Chain-of-Thought

**Paso 1**: Trigger. Sin webhook (GC-03): polling via `node github-actions.js issues list --state=open --since={last_check}`. `last_check` persistido en `.claude/Framework/temp/triage-state.json`. Con webhook: evento `issues.opened`. Empezar con polling, migrar a webhook cuando GC-03 este implementado.

**Paso 2**: Analisis IA. Dispatch mais_analyst_debug con prompt estructurado: "Analiza este issue. Clasifica en JSON: { tipo: bug|feature|docs|security|question, prioridad: P0|P1|P2|P3, severidad: CRITICAL|HIGH|MEDIUM|LOW, horizonte: NOW|SOON|LATER, dominio: backend|frontend|qa|ops|devops, milestone_sugerido: string|null }."

**Paso 3**: Aplicar resultado. Labels via `issues add-label`, assignee via `issues assign`, milestone via `issues add-to-milestone`. Todos estos endpoints ya existen en github-actions.js.

**Paso 4**: Comentario estructurado en el issue con el resultado del triaje para transparencia.

**Gaps a construir**:
- `issue-triager.js` modulo
- Polling loop con persistencia de `last_check`
- Prompt de clasificacion DevFamily trio
- JSON response validator con schema

---

### MR-02 — Fix 302 Redirect in getJobLogs + Add Request Timeouts

**Fuentes**: github-operations/session-1, github-playbook/session-2, session-3, session-13
**Prioridad**: P0 | **Horizonte**: NOW | **Dificultad**: 1/5 | **Esfuerzo**: ~1h IA
**Criticidad**: BLOQUEANTE para GC-01 (CI Intelligence Agent). Multiples sesiones lo identifican como prerequisito.

#### Descripcion y Fix

Bug critico en `github-actions.js`: las llamadas fetch no siguen correctamente los redirects 302 que GitHub emite al servir logs (redireccion a CDN). Ademas, sin timeout configurado, una red lenta congela el proceso indefinidamente.

```javascript
// ANTES (bug):
const res = await fetch(url, { headers });

// DESPUES (fix):
const res = await fetch(url, {
  headers,
  redirect: 'follow',
  signal: AbortSignal.timeout(15000)  // 15 segundos
});
```

Aplicar a TODAS las llamadas fetch en github-actions.js (aproximadamente 16 ocurrencias). Buscar con Grep y aplicar sistematicamente. Verificacion: `node github-actions.js runs` debe retornar sin colgar en < 15s.

---

### MR-03 — CI Status in Dashboard [WebOS]

**Fuentes**: github-operations/session-1, github-playbook/session-2
**[WebOS]**: Dashboard WebOS, NO el TUI. Aplicable al mismo dashboard que MR-13.
**Prioridad**: P1 | **Horizonte**: SOON | **Dificultad**: 2/5 | **Esfuerzo**: ~4h IA

#### Descripcion

Panel en WebOS que muestra en tiempo real el estado de los workflows de CI/CD: nombre del workflow, ultimo run, estado (passing/failing/pending), duracion, enlace directo al log. Polling cada 30s con cleanup de interval en onDestroy.

**Implementacion**:
- Express endpoint `/api/github/ci` → llama a Runs API → retorna JSON normalizado
- `CiStatus.svelte` o tab en `GithubPanel.svelte` (MR-13)
- Badge de color por estado: green (success) / red (failure) / yellow (in_progress)
- Click en badge → abre `html_url` del run (G-08 ya anade este campo)
- Polling con `setInterval(fetchCI, 30000)` + `onDestroy(() => clearInterval(timer))`

---

### MR-04 — Structured Test Reporter (JUnit/JSON Output from runner.js)

**Fuentes**: github-playbook/session-2
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 2/5 | **Esfuerzo**: ~4h IA

#### Descripcion

[IMPORTANTE: "runner.js" se refiere al runner INTERNO de MAIS+ en `.claude/core/test/runner.js`, NO a artifacts de CI externos]

Anadir soporte de salida estructurada (JUnit XML y/o JSON) al test runner existente de MAIS+ (`.claude/core/test/runner.js`, 22+ suites). Actualmente el runner genera output de texto plano que no puede ser parseado por herramientas de CI. Con salida JUnit/JSON: los resultados son consumibles por GitHub Actions, dashboards de CI, y por el GC-01 CI Intelligence Agent para correlacionar fallos de tests con runs de CI.

#### Analisis Chain-of-Thought

**Paso 1**: Entender la arquitectura actual de runner.js. Lee el archivo, identifica donde se acumulan los resultados de cada suite (passed/failed/skipped, duracion, errores).

**Paso 2**: Anadir flag `--reporter=junit|json` al CLI del runner.

**Paso 3**: Implementar `JUnitReporter`: genera `test-results.xml` en `.claude/Framework/reports/` con estructura estandar `<testsuites><testsuite><testcase>...</testcase></testsuite></testsuites>`.

**Paso 4**: Implementar `JsonReporter`: genera `test-results.json` con schema `{ suites: [{ name, tests, passed, failed, skipped, duration, cases: [...] }] }`.

**Paso 5**: En GitHub Actions: anadir step `Upload Test Results` usando action `actions/upload-artifact` con los archivos generados. Esto permite visualizar resultados en la UI de GitHub Actions.

**Gaps a construir**:
- Leer runner.js primero para entender estructura de resultados existente
- `JUnitReporter` clase (~50 LOC)
- `JsonReporter` clase (~30 LOC)
- Flag `--reporter` en CLI del runner
- Documentar en README del test framework

---

### MR-05 — Analytics Export [WebOS]

**Fuentes**: github-playbook/session-15
**[WebOS]**: Integrar en panel GitHub de WebOS.
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 2/5 | **Esfuerzo**: ~3h IA

#### Descripcion

Panel en WebOS con estadisticas del repositorio: stars, forks, watchers, issues abiertos/cerrados, PRs abiertos/merged, top contribuidores, lenguajes. Exportable como CSV o JSON desde el propio panel para uso en reportes externos o en frameworkMemory.json.

**Implementacion**: Endpoint `/api/github/analytics` → GET /repos/{owner}/{repo} (stats basicas) + GET /repos/{owner}/{repo}/contributors + GET /repos/{owner}/{repo}/languages. Componente Svelte con tabla + botones de export CSV/JSON con `Blob` download.

---

### MR-06 — Issue Velocity Dashboard [WebOS]

**Fuentes**: github-playbook/session-15
**[WebOS]**: Panel en WebOS. Puede ser un tab dentro de GC-04 (Velocity Observatory) o una seccion de MR-13 (GitHub Panel).
**Prioridad**: P1 | **Horizonte**: SOON | **Dificultad**: 2/5 | **Esfuerzo**: ~4h IA

#### Descripcion

Grafico de issues abiertos vs cerrados por semana (ultimas 12 semanas). Muestra tendencia de resolucion del equipo. Si GC-04 se implementa primero, este feature es un tab adicional del mismo panel — compartir el endpoint `/api/github/issue-velocity`.

**Implementacion**: GET /issues con filtros de fecha, agrupar por semana en el servidor, SVG bar chart en Svelte. El endpoint puede ser identico al de GC-04 Velocity Observatory con la misma data.

---

### MR-07 — Branch Hygiene Automator [ADJUSTED: 10 dias]

**Fuentes**: github-operations/session-1, github-playbook/session-2, session-3
**[ADJUSTED]**: Umbral de 10 dias sin actividad (el documento original proponia 30 — el usuario especifica 10).
**Prioridad**: P1 | **Horizonte**: NOW | **Dificultad**: 2/5 | **Esfuerzo**: ~3h IA

#### Descripcion

Detecta ramas con mas de 10 dias sin commits ni PR activo. Las marca para revision y opcionalmente las elimina (con confirmacion explicita). Evita la acumulacion de ramas zombi que generan confusion en el repositorio.

```javascript
// github-actions.js nueva funcion: hygiene
async function branchHygiene(daysThreshold = 10) {
  const branches = await fetchAllBranches(); // con paginacion MR-11
  const now = Date.now();
  const protected = ['main', 'master', 'develop', 'feature/dashboard'];
  const stale = branches.filter(b => {
    const lastCommit = new Date(b.commit.commit.author.date).getTime();
    return (now - lastCommit) > (daysThreshold * 86400000)
      && !protected.includes(b.name)
      && !b.protected;  // respetar branch protection rules
  });
  // Output: tabla con rama, ultimo commit, dias de antiguedad, PR abierto si/no
  // Con --delete: confirmacion interactiva antes de eliminar cada rama
}
```

`node github-actions.js hygiene [--days=10] [--delete]`

---

### MR-08 — PR Template + Auto-Review Checklist Generator

**Fuentes**: github-playbook/session-2
**Prioridad**: P1 | **Horizonte**: NOW | **Dificultad**: 2/5 | **Esfuerzo**: ~2h IA

#### Descripcion

Template `.github/PULL_REQUEST_TEMPLATE.md` con checklist estandar MAIS+ (incluye DevFamily trio: tipo, prioridad, severidad). Adicionalmente, script que analiza el diff de un PR y anade checklist contextual segun el tipo de cambio detectado:
- Cambios en `src/` → checklist de tests
- Cambios en auth/ o security/ → checklist de seguridad OWASP
- Cambios en `.claude/CLAUDE.md` → checklist de cascada y actualizacion de Memory
- Cambios en `.github/` → checklist de workflow validation

`node github-actions.js pr-checklist {pr_number}` — fetch diff, detecta tipos, postea checklist como review comment.

---

### MR-09 — Issue Relationship Graph (Blocks / Blocked-By Mapping)

**Fuentes**: github-playbook/session-2
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 3/5 | **Esfuerzo**: ~5h IA

#### Descripcion

Construye grafo de relaciones entre issues parseando sus bodies: dependencias ("Depends on #N", "Blocked by #N"), cierres en cascada ("Closes #N"), referencias ("Refs #N"). Visualizacion ASCII en CLI con flag `--depth=N` para recursividad controlada.

`node github-actions.js issue-graph {issue_number} [--depth=2]`

Opcional: visualizacion en WebOS como panel D3.js lightweight (reusa infraestructura de GC-05 si implementada).

---

### MR-10 — PR Code Review Agent (Auto-Comment)

**Fuentes**: github-operations/session-1, github-operations/session-12, github-playbook/session-17
**Prioridad**: P1 | **Horizonte**: SOON | **Dificultad**: 4/5 | **Esfuerzo**: ~10h IA

#### Descripcion

Agente autonomo que hace code review de PRs: descarga el diff completo, selecciona el agente MAIS+ apropiado segun los dominios afectados (frontend/backend/qa/security), ejecuta el analisis contra las reglas cleanCode y security de MAIS+, y publica comentarios de review estructurados (usando DevFamily trio por cada hallazgo) via GitHub Review API.

#### Analisis Chain-of-Thought

**Paso 1**: Fetch diff. GET /repos/{owner}/{repo}/pulls/{pr}/files. Retorna lista de archivos con `patch` (diff unificado). Concatenar en contexto estructurado para el agente.

**Paso 2**: Seleccion de agente por dominio de archivos modificados:
- `*.svelte` / `*.tsx` / `src/shell/` → mais_front_master
- `server/` / `*.js` (backend) → mais_back_master
- `*.test.*` / `*.spec.*` → mais_qa_master
- `auth/` / `security/` → mais_security_master
- Mixto (>2 dominios) → mais_cto

**Paso 3**: Prompt de review. "Revisa este diff contra las reglas MAIS+ (CCN <=15, LOC <=125, sin silent catch, sin innerHTML= directo, parametrized queries). Identifica bugs, violaciones, problemas de seguridad, casos borde. Por cada hallazgo: { file, line, severity, description, suggestion }. Formato JSON array."

**Paso 4**: Post review comments. POST /repos/{owner}/{repo}/pulls/{pr}/reviews con el body del review + lista de comments por archivo+linea. Anadir `pr-review` command a github-actions.js.

**Gaps a construir**:
- `pr-review.js` modulo (diff fetcher + agent router + review formatter + poster)
- `node github-actions.js pr-review {pr_number} [--agent=auto|front|back|qa|security]`
- Schema JSON para hallazgos con DevFamily trio
- Review comment formatter segun GitHub API spec

---

### MR-11 — Pagination + Rate Limit Resilience Layer

**Fuentes**: github-playbook/session-2, session-3
**Prioridad**: P0 | **Horizonte**: NOW | **Dificultad**: 2/5 | **Esfuerzo**: ~3h IA

#### Descripcion

github-actions.js actualmente devuelve solo la primera pagina (30 items por defecto de GitHub API). Para repos con muchos issues, PRs o runs, los resultados son incompletos. Anade: paginacion automatica via Link header, respeto de rate limit via headers X-RateLimit-*, y backoff automatico cuando remaining < 10.

```javascript
async function fetchAll(url, headers) {
  let results = [];
  let nextUrl = url;
  while (nextUrl) {
    const res = await fetch(nextUrl, {
      headers,
      redirect: 'follow',                     // MR-02 aplicado
      signal: AbortSignal.timeout(15000)       // MR-02 aplicado
    });
    const remaining = parseInt(res.headers.get('X-RateLimit-Remaining') || '100');
    if (remaining < 10) {
      const reset = parseInt(res.headers.get('X-RateLimit-Reset') || '0') * 1000;
      const waitMs = Math.max(0, reset - Date.now()) + 1000;
      await new Promise(r => setTimeout(r, waitMs));
    }
    const data = await res.json();
    results = results.concat(Array.isArray(data) ? data : [data]);
    const link = res.headers.get('Link') || '';
    const match = link.match(/<([^>]+)>;\s*rel="next"/);
    nextUrl = match ? match[1] : null;
  }
  return results;
}
```

Reemplazar fetch directo en todos los list endpoints de github-actions.js por `fetchAll`. Prerequisito: MR-02 ya aplicado.

---

### MR-12 — GitHub Actions Reusable Workflow Generator

**Fuentes**: referenciado en multiples sesiones, session-3
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 2/5 | **Esfuerzo**: ~3h IA

#### Descripcion

CLI que genera workflows GitHub Actions reutilizables (tipo `workflow_call`) para patrones comunes del proyecto. Complementa GC-09 con foco en composabilidad. Templates incluidos: test matrix multi-version de Node, deploy condicional por environment (staging/production), release notes auto-generation.

`node github-actions.js workflow generate --reusable --type=test-matrix|deploy|release`

Templates en `.claude/core/templates/reusable-workflows/`. Variables interpoladas con placeholders. Verifica que no sobreescriba workflow existente sin `--force`.

---

### MR-13 — WebOS GitHub Operations Panel

**Fuentes**: github-playbook/session-17
**Prioridad**: P1 | **Horizonte**: SOON | **Dificultad**: 3/5 | **Esfuerzo**: ~8h IA

#### Descripcion

Panel principal de operaciones GitHub en WebOS. Agrega en una sola vista con tabs: lista de issues activos, PRs abiertos con status de review, estado de CI (tab de MR-03), ramas activas, milestones. Acciones rapidas accesibles sin salir del dashboard: crear issue (modal form), rerun de workflow, ver logs de CI.

Estructura Svelte: `GithubPanel.svelte` con tabs internos: Issues | PRs | CI | Branches | Milestones. Cada tab carga datos on-demand, no precarga todo al montar.

#### Analisis Chain-of-Thought

**Paso 1**: 5 endpoints Express necesarios:
- `/api/github/issues` → issues abiertos con labels + assignee + milestone
- `/api/github/prs` → PRs abiertos con review status, CI status, base branch
- `/api/github/ci` → (MR-03, ya definido)
- `/api/github/branches` → ramas activas con last commit date
- `/api/github/milestones` → milestones con progreso open/closed issues

**Paso 2**: `GithubPanel.svelte`. Tab navigation con CSS transitions, sin dependencias JS externas. Loading skeleton por tab. Error state per tab (un endpoint fallando no bloquea los demas).

**Paso 3**: Acciones en panel. "Create Issue" → modal form → POST /api/github/issues → github-actions.js issue-create. "Rerun workflow" → POST /api/github/ci/{run_id}/rerun. Ambos con feedback de exito/error en UI.

**Paso 4**: Registro en WebOS segun patron MEMORY.md: APP_LOADERS lazy import en Boot.ts + BUILT_IN_APPS en Dock.ts + DESKTOP_SHORTCUTS + ICON_SVG.

**Gaps a construir**: 5 endpoints Express, `GithubPanel.svelte` (tabs + subcomponentes), modal de creacion de issue, Boot.ts + Dock.ts registration.

---

## PARTE III — GEMS (Quick Wins)

---

### G-01 — Fix `base` Branch Default (createPR)

**Fuentes**: github-playbook/session-13
**Prioridad**: P0 | **Horizonte**: NOW | **Dificultad**: 1/5 | **Esfuerzo**: ~30min IA

#### Descripcion

Bug en `createPR` de github-actions.js: el campo `base` esta hardcodeado como `'main'`. Si el repo usa `master` u otra rama por defecto, el PR se abre contra la rama incorrecta o falla.

```javascript
// FIX: detectar rama por defecto del repo
async function getDefaultBranch(owner, repo, headers) {
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}`,
    { headers, signal: AbortSignal.timeout(15000) }
  );
  const data = await res.json();
  return data.default_branch; // 'main', 'master', 'trunk', etc.
}

// En createPR: base = options.base || await getDefaultBranch(owner, repo, headers)
```

---

### G-02 — Issue Template Auto-Fill (DevFamily Trio Format) [ADJUSTED]

**Fuentes**: github-operations/session-1, github-playbook/session-2, session-3, session-13
**[ADJUSTED]**: Integrar en los templates EXISTENTES en `.github/ISSUE_TEMPLATE/`, no crear nuevos desde cero.
**Prioridad**: P1 | **Horizonte**: NOW | **Dificultad**: 1/5 | **Esfuerzo**: ~1h IA

#### Descripcion

Enriquecer los templates de issue EXISTENTES en `.github/ISSUE_TEMPLATE/` con campos del DevFamily trio (priority, severity, horizon) y contexto MAIS+ (version del framework, branch actual, scope). El comando `github-actions.js issues create --template=bug` pre-rellena automaticamente: version MAIS+ del CLAUDE.md, branch actual via git, scope detectado segun los archivos modificados.

**Implementacion**: Editar los YAMLs existentes anadiendo campos dropdown para priority/severity/horizon. Script de pre-relleno lee `.claude/CLAUDE.md` (version), `git branch --show-current` (branch), `git diff --name-only --cached` (scope por directorio).

---

### G-03 — Label Color Sync from MAIS+ BrandBook Tokens

**Fuentes**: referenciado en sesiones multiples
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 2/5 | **Esfuerzo**: ~2h IA

#### Descripcion

Sincroniza los colores de labels GitHub con los tokens de color del MAIS+ BrandBook (`MAIS-brandbook.md`):
- P0 → rojo mais-error (#FF4444)
- security → naranja mais-warning (#FF8800)
- feature → azul mais-blue (#1E90FF)
- docs → verde mais-info (#00CC88)

`node github-actions.js labels sync` — lee brandbook tokens, mapea a labels, actualiza via PATCH /repos/{owner}/{repo}/labels/{name}. Con `--dry-run` para previsualizar cambios.

---

### G-04 — `health` Preflight Command

**Fuentes**: github-playbook/session-13
**Prioridad**: P0 | **Horizonte**: NOW | **Dificultad**: 2/5 | **Esfuerzo**: ~2h IA

#### Descripcion

Verificacion rapida antes de cualquier operacion GitHub. Calls paralelas a: `/user` (token valido), `/rate_limit` (cuota restante), `/repos/{owner}/{repo}` (acceso al repo + default branch), header `X-OAuth-Scopes` (scopes del PAT). Output compacto OK/WARN/FAIL por check.

```
$ node github-actions.js health
[OK] Token: valid (user: Ghenwy)
[OK] Rate limit: 4892/5000 remaining, reset in 42min
[OK] Repo: Ghenwy/M.A.I.S accessible (private)
[OK] Default branch: master
[OK] Scopes: repo, workflow, project
[WARN] Secret scanning: endpoint returns 404 (GitHub Advanced Security not active)
[WARN] Code scanning: endpoint returns 404 (GitHub Advanced Security not active)
```

Usar como primer paso de cualquier sesion de trabajo con GitHub.

---

### G-05 — Batch Issue Labelling (`issue label` command)

**Fuentes**: github-operations/session-1, github-playbook/session-2
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 2/5 | **Esfuerzo**: ~2h IA

#### Descripcion

Aplicar o quitar labels a multiples issues en batch, con filtros de seleccion: por milestone, por assignee, por patron de titulo (regex), por rango de IDs. Util para organizar issues al inicio de un sprint o despues de una sesion de planeacion.

```
node github-actions.js issue label --issues=12,13,14 --add=sprint-1
node github-actions.js issue label --filter=milestone:v1.0 --add=ready --remove=pending
node github-actions.js issue label --filter=title:ci --add=ci,automation
```

---

### G-06 — Add Secret Scanning Alert Configuration

**Fuentes**: github-playbook/session-17
**Prioridad**: P1 | **Horizonte**: NOW | **Dificultad**: 2/5 | **Esfuerzo**: ~2h IA

#### Descripcion

`node github-actions.js security secrets` — lista alertas de secret scanning activas (tipo de secreto detectado, archivo, estado open/resolved, fecha). Para repos publicos la API esta disponible sin costo. Para repos privados sin GitHub Advanced Security: degrada gracefully con WARN en lugar de fallar.

Implementar como primer paso de G-07 (health command) que ya incluye el check de disponibilidad del endpoint.

**Nota de plan**: Este gem valida si el endpoint es accesible en el plan actual antes de invertir en GC features que dependan de secret scanning.

---

### G-07 — Commit Frequency ASCII Chart

**Fuentes**: referenciado en sesiones de analytics
**Prioridad**: P3 | **Horizonte**: LATER | **Dificultad**: 2/5 | **Esfuerzo**: ~2h IA

#### Descripcion

`node github-actions.js stats commits` — GET /repos/{owner}/{repo}/stats/commit_activity (52 semanas de datos pre-agregados por GitHub). Renderizar como heatmap ASCII en terminal: una fila por semana, columnas = dias, intensidad por numero de commits. Visual instantaneo de actividad sin salir del CLI.

---

### G-08 — Run URL in `runs` Output

**Fuentes**: github-operations/session-1, github-playbook/session-2
**Prioridad**: P0 | **Horizonte**: NOW | **Dificultad**: 1/5 | **Esfuerzo**: ~15min IA

#### Descripcion

El comando `runs` actual no incluye el URL directo al run en GitHub. Una linea de fix: incluir `run.html_url` en el output de cada fila. Permite abrir el run directamente desde la salida del CLI sin navegar manualmente por la UI de GitHub.

Fix en la funcion de formateo de la tabla de runs: anadir columna `URL` con `run.html_url`.

---

### G-09 — Branch-Linked Progress Comment (`sync` Command)

**Fuentes**: github-playbook/session-13
**Prioridad**: P1 | **Horizonte**: NOW | **Dificultad**: 2/5 | **Esfuerzo**: ~2h IA

#### Descripcion

`node github-actions.js sync` — detecta el issue vinculado desde el nombre de la rama activa (patron `feature/issue-N-*` o `fix/issue-N-*`), genera resumen del diff actual (archivos modificados + estadisticas via `git diff --stat HEAD`) y lo publica como progress comment en el issue vinculado.

Complementa el flujo de mais-git-sync: mientras el skill hace el commit+push, este comando puede postear progreso intermedio sin necesidad de commitear.

**Implementacion**: Reutiliza la logica de deteccion de issue del mais-git-sync skill (pattern matching ya definido). `git diff --stat HEAD` para el resumen. Issue comment via endpoint existente en github-actions.js.

---

### G-10 — README Auto-Update on Release

**Fuentes**: github-playbook/session-18
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 3/5 | **Esfuerzo**: ~4h IA

#### Descripcion

Al crear un release, script que actualiza automaticamente secciones marcadas del README.md: version badge, link al changelog de la version, seccion de instalacion (si cambia package version). Usa markers HTML para delimitar secciones actualizables sin tocar el resto del README.

```markdown
<!-- MAIS:VERSION -->v10.3.2<!-- /MAIS:VERSION -->
<!-- MAIS:BADGE -->![CI](...)<!-- /MAIS:BADGE -->
```

`node github-actions.js readme update --version={tag}` — parsea README buscando markers, reemplaza contenido entre markers, commitea el README actualizado. Se integra en el template `release.yml` de GC-09.

---

### G-11 — Commit-to-Issue Auto-Link in Playbook

**Fuentes**: referenciado en playbook docs
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 2/5 | **Esfuerzo**: ~2h IA

#### Descripcion

Git hook post-commit que extrae referencias a issues del commit message (patron `#N`, `Closes: #N`, `Refs: #N`) y registra la relacion commit→issue en frameworkMemory.json como entrada K-XXXXXX para trazabilidad interna MAIS+. Complementa el linkeo automatico nativo de GitHub en la UI con persistencia en el sistema de memoria del framework.

---

### G-12 — CI Status Badge in README

**Fuentes**: referenciado en multiples sesiones
**Prioridad**: P0 | **Horizonte**: NOW | **Dificultad**: 1/5 | **Esfuerzo**: ~10min IA

#### Descripcion

Una linea de markdown que da visibilidad instantanea del estado de CI en el repo. Anadir al README.md:

```markdown
![CI](https://github.com/Ghenwy/M.A.I.S/actions/workflows/ci.yml/badge.svg)
```

Cero dependencias. Sin codigo a escribir. `node github-actions.js badge` puede generar el markdown automaticamente para cualquier workflow (G-04 puede incluir esto como output).

---

### G-13 — Milestone Management (`milestone` commands)

**Fuentes**: github-operations/session-1, github-playbook/session-2, session-3, session-13
**Prioridad**: P1 | **Horizonte**: NOW | **Dificultad**: 2/5 | **Esfuerzo**: ~2h IA

#### Descripcion

CRUD completo de milestones en github-actions.js via REST API. No requiere GraphQL.

```
node github-actions.js milestones list
node github-actions.js milestones create "v1.1" --due=2026-04-01 --description="..."
node github-actions.js milestones close 5
node github-actions.js milestones assign {milestone_number} --issues=12,13,14
node github-actions.js milestones progress {milestone_number}  # open/closed count + %
```

Anadir 5 funciones a github-actions.js usando endpoints REST estandar.

---

### G-14 — Playbook Auto-Verification Script

**Fuentes**: github-playbook/session-3
**Prioridad**: P2 | **Horizonte**: SOON | **Dificultad**: 2/5 | **Esfuerzo**: ~3h IA

#### Descripcion

Script que verifica que los 16 endpoints documentados en el playbook `.claude/core/playBooks/github.md` son accesibles y responden correctamente. Hit all 16 endpoints, reporta PASS/FAIL por cada uno, y actualiza automaticamente la fecha "Verified YYYY-MM-DD" en el playbook si todos pasan.

`node github-actions.js playbook verify` — ejecuta la bateria de verificacion, genera reporte, y si pasan todos: edita el playbook para actualizar la fecha de verificacion. Elimina la necesidad de verificacion manual periodica.

---

## APENDICE — Matrices de Implementacion

### Secuencia recomendada por horizonte

**NOW (0-2 semanas)** — Bugs criticos + quick wins sin prerequisitos:

| ID | Feature | Dificultad | Esfuerzo | Prerequisito |
|---|---|---|---|---|
| G-12 | CI Status Badge README | 1 | 10min | Ninguno |
| G-08 | Run URL in runs output | 1 | 15min | Ninguno |
| G-01 | Fix base branch default | 1 | 30min | Ninguno |
| MR-02 | Fix 302 Redirect + Timeouts | 1 | 1h | Ninguno — **ejecutar primero** |
| G-02 | Issue Template Auto-Fill | 1 | 1h | Ninguno |
| G-04 | `health` command | 2 | 2h | MR-02 |
| G-09 | sync command | 2 | 2h | Ninguno |
| G-06 | Secret Scanning Alert | 2 | 2h | G-04 |
| G-13 | Milestone Management | 2 | 2h | Ninguno |
| MR-07 | Branch Hygiene (10 dias) | 2 | 3h | MR-02 |
| MR-11 | Pagination + Rate Limit | 2 | 3h | MR-02 |
| MR-08 | PR Template + Checklist | 2 | 2h | Ninguno |

**SOON (1-2 meses)** — Features de valor medio:

| ID | Feature | Dificultad | Esfuerzo | Prerequisito |
|---|---|---|---|---|
| MR-03 | CI Status WebOS | 2 | 4h | MR-02, MR-11 |
| MR-04 | Structured Test Reporter | 2 | 4h | Leer runner.js primero |
| MR-05 | Analytics Export WebOS | 2 | 3h | MR-11 |
| MR-06 | Issue Velocity WebOS | 2 | 4h | MR-11 |
| GC-02 | Repository Health Score | 3 | 8h | MR-11 |
| GC-09 | GitHub Actions Generator | 3 | 8h | Ninguno |
| MR-12 | Reusable Workflow Generator | 2 | 3h | GC-09 |
| MR-13 | WebOS GitHub Panel | 3 | 8h | MR-03 |
| GC-06 | Institutional Memory + Narrative | 3 | 10h | Ninguno |
| GC-07 | Cross-Branch Awareness | 3 | 8h | MR-11 |
| GC-04 | Dev Intelligence + DORA WebOS | 4 | 14h | MR-13 |
| MR-01 | Issue Auto-Triager | 3 | 8h | MR-11 |
| MR-10 | PR Code Review Agent | 4 | 10h | MR-02, MR-11 |
| G-03 | Label Color Sync | 2 | 2h | Ninguno |
| G-10 | README Auto-Update | 3 | 4h | Ninguno |
| G-11 | Commit-to-Issue Link | 2 | 2h | Ninguno |
| G-14 | Playbook Auto-Verify | 2 | 3h | G-04 |
| MR-09 | Issue Relationship Graph | 3 | 5h | MR-11 |

**LATER (3+ meses)** — Features complejos o con dependencias mayores:

| ID | Feature | Dificultad | Esfuerzo | Prerequisito |
|---|---|---|---|---|
| GC-01 | CI Intelligence Agent | 4 | 12h | MR-02, MR-11 |
| GC-03 | Event-Driven Orchestration | 4 | 16h | GC-01, webhook infra |
| GC-08 | Projects V2 Sync | 4 | 12h | GraphQL client |
| GC-05 | Codebase Intelligence Graph | 5 | 30h | GC-04, D3.js en WebOS |
| G-07 | Commit Frequency ASCII | 2 | 2h | MR-11 |

### Esfuerzo total estimado

| Horizonte | Features | Esfuerzo |
|---|---|---|
| NOW | 12 | ~20h IA |
| SOON | 18 | ~115h IA |
| LATER | 5 | ~72h IA |
| **Total** | **35** | **~207h IA** |

(35 entradas = 40 features originales - 4 merges - 1 eliminado por redundancia con user list)

### Consideraciones especiales

| Feature | Consideracion |
|---|---|
| GC-08 Projects V2 | Requiere PAT con scope `project`. GITHUB_TOKEN no tiene este scope. |
| GC-03 Webhook | Requiere endpoint publico. ngrok en dev, servidor propio en prod. |
| GC-01 CI Intelligence | Loop detection critico — PRs auto-generados deben marcarse. |
| GC-05 Codebase Graph | Feature mas complejo. D3.js en WebOS es prerequisito practico. |
| G-06 Secret Scanning | Solo repos publicos sin costo. Repos privados requieren GitHub Advanced Security. |
| MR-04 Test Reporter | Leer runner.js actual ANTES de implementar para entender la arquitectura existente. |

---

*MAIS+ Framework v10.3.2 | GitHub Definitivo v1.1 | Actualizado: 2026-03-06*
*Fuentes: github-operations/session-1, session-12 | github-playbook/session-1,2,3,11,13,14,15,17,18*
*Total features: 35 entradas (40 originales, 4 merges, 0 extras no solicitados)*
