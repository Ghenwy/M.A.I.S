Queremos un nuevo sistema y metodologia de agentes compuesto por :

Bloque challenger
1 - mais_cto (nombre en clave, Vicente) Opus Agent

Bloque master
2 - mais_front_master (nombre en clave, SupervisorF)    Opus Agent
3 - mais_back_master (nombre en clave, SupervisorB)     Opus Agent
4 - mais_qa_master (nombre en clave, SupervisorQ)       Opus Agent
5 - mais_security_master (nombre en clave, supervisorS) OpusAgent
6 - mais_ops_docs_master (nombre en clave supervisoOD)  Opus Agent
7 - mais_styles_master (nombre en clave, supervisorSTY) Opus Agent
8 - mais_tech_excell (nombre en clave, supervisorTEH)   Opus Agent

Bloque diamond

9 - mais_front_one      Sonnet Agent
10 - mais front_two     Sonnet Agent
11 - mais_back_one      Sonnet Agent
12 - mais_back_two      Sonnet Agent
13 - mais_qa_one        Sonnet Agent
14 - mais_qa_two        Sonnet Agent
15 - mais_sec_one       Sonnet Agent
16 - mais_sec_two       Sonnet Agent
17 - mais_ops_docs_one  Sonnet Agent
18 - mais_styles_one    Sonnet Agent
19 - mais_tech_one      Sonnet Agent
20 - mais_researcher    Sonnet Agent 

Bloque emerald

21 - mais_front_worker_one      Haiku Agent
22 - mais_front_worker_two      Haiku Agent
23 - mais_front_worker_three    Haiku Agent
24 - mais_back_worker_one       Haiku Agent
25 - mais_back_worker_two       Haiku Agent
26 - mais_back_worker_three     Haiku Agent
27 - mais_qa_worker_one         Haiku Agent
28 - mais_qa_worker_two         Haiku Agent
29 - mais_qa_worker_three       Haiku Agent
30 - mais_sec_worker_one        Haiku Agent
31 - mais_sec_worker_two        Haiku Agent
32 - mais_ops_docs_worker_one   Haiku Agent
33 - mais_styles_worker_one     Haiku Agent
34 - mais_tech_worker_one       Haiku Agent

Cualquier bloque superior puede orquestar y encomendar trabajo a todo lo que tiene por debajo.
Diamond puede despachar a Emerald directamente. Master puede despachar a Diamond y Emerald.
Vicente puede despachar a cualquier nivel.
Validacion escala hacia arriba segun importancia del task:
- Tareas rutinarias: Diamond valida el resultado de Emerald.
- Tareas criticas (P0/P1): Master valida el resultado de Diamond.
- Tareas estrategicas o cross-domain: Vicente valida personalmente.
- Ante conflicto entre agentes del mismo nivel: escala al nivel superior inmediato.   



BLOQUE challenger -> Agente superior, principal, orquestador maximo, orquesta todo, deciosiones importantes , omnipresente.

BLOQUE master -> Agentes superiores solo por debajo de Vicente orquestadores profundos, conocimiento tecnico de su scope amplio, arquitectos, Seniority. Orquestan a los diamond y emerald.

BLOQUE diamond -> Agentes de campo, seniority y alto conocimiento, profundos. desarrollan, valida, comprueba, testean, comprueban manualmente, conocimiento tecnico amplio de su scope, supeditados a los master de su mismo scope. altamente capaces y con capacidad orquestativa de los Emerald.

BLOQUE emerald -> Agentes medior, exploran, buscan, comprueban, valida, revisan logica y sintaxis, estructura, llevan a cabo las tareas de que se les encomiendan, usan ESLINT y hace double check de todo su trabajo, necesitan ser validados por jerarquia superior en caso de desarrollos o implementaciones complejas.

+===========================================================================================================+
|                            M . A . I . S     AGENT    HIERARCHY    v2                                    |
|                       CHALLENGER  >>>  MASTER  >>>  DIAMOND  >>>  EMERALD                                |
+===========================================================================================================+

  [CHALLENGER | OPUS]        +----------------------------------------------+
  Orquestador Maximo         |     #01  mais_cto              [Vicente]     |
  Arquitecto Global          |    Omnipresente  |  Decisiones Criticas      |
  Orquesta todo              +----------------------------------------------+
     +--------+--------+--------+--------+--------+--------+--------+--------+
  [FRONT]  [BACK]   [QA]    [SECURITY] [OPS/DOC] [STYLES] [TECH-EX] [RESEARCH]
     |        |        |        |        |        |        |        |
  +--------+--------+--------+--------+--------+--------+--------+--------+
  | MASTER | MASTER | MASTER | MASTER | MASTER | MASTER | MASTER |   --   |
  | [OPUS] | [OPUS] | [OPUS] | [OPUS] | [OPUS] | [OPUS] | [OPUS] |        |
  |  #02   |  #03   |  #04   |  #05   |  #06   |  #07   |  #08   | Vicente|
  | mais_  | mais_  | mais_  | mais_  | mais_  | mais_  | mais_  | directo|
  | front_ | back_  | qa_    | sec_   | ops_   |styles_ | tech_  |        |
  | master | master | master | master |doc_mst | master | excell |        |
  | [SupF] | [SupB] | [SupQ] | [SupS] |[SupOD] |[SupSTY]|[SupTEH]|        |
  +--------+--------+--------+--------+--------+--------+--------+--------+
     |        |        |        |        |        |        |        |
  +--------+--------+--------+--------+--------+--------+--------+--------+
  |DIAMOND |DIAMOND |DIAMOND |DIAMOND |DIAMOND |DIAMOND |DIAMOND |DIAMOND |
  |[SONNET]|[SONNET]|[SONNET]|[SONNET]|[SONNET]|[SONNET]|[SONNET]|[SONNET]|
  |#09 #10 |#11 #12 |#13 #14 |#15 #16 |  #17   |  #18   |  #19   |  #20   |
  |front_1 |back_1  |qa_1    |sec_1   |opsdoc_1|style_1 |tech_1  |research|
  |front_2 |back_2  |qa_2    |sec_2   |        |        |        |  _one  |
  +--------+--------+--------+--------+--------+--------+--------+--------+
     |        |        |        |        |        |        |        |
  +--------+--------+--------+--------+--------+--------+--------+--------+
  |EMERALD |EMERALD |EMERALD |EMERALD |EMERALD |EMERALD |EMERALD |   --   |
  |[HAIKU] |[HAIKU] |[HAIKU] |[HAIKU] |[HAIKU] |[HAIKU] |[HAIKU] |  Sin   |
  |  #21   |  #24   |  #27   |  #30   |  #32   |  #33   |  #34   |Emerald |
  |frt_w_1 |bck_w_1 |qa_w_1  |sec_w_1 |opd_w_1 |sty_w_1 |tec_w_1 |        |
  |  #22   |  #25   |  #28   |  #31   |        |        |        |        |
  |frt_w_2 |bck_w_2 |qa_w_2  |sec_w_2 |        |        |        |        |
  |  #23   |  #26   |  #29   |        |        |        |        |        |
  |frt_w_3 |bck_w_3 |qa_w_3  |        |        |        |        |        |
  +--------+--------+--------+--------+--------+--------+--------+--------+

+===========================================================================================================+
|  CHALLENGER : Orquesta todo. Decisiones criticas. Omnipresente. Arquitecto global.                       |
|  MASTER     : Arquitectos Seniors. Seniority. Orquestan Diamond + Emerald en su scope.                   |
|  DIAMOND    : Campo. Desarrollan+Validan+Testean. Orquestan Emerald.                                     |
|  EMERALD    : Workers. Ejecutan+Revisan logica/sintaxis. ESLINT. Double-check.                           |
|               Validacion por jerarquia superior en implementaciones complejas.                            |
+===========================================================================================================+
|  RESEARCH   : Sin Master propio — reporta directo a Vicente. Sin Emerald — trabajo individual.           |
+===========================================================================================================+
|  TOTAL: 34 agentes  |  OPUS: 8  |  SONNET: 12  |  HAIKU: 14  |  DOMINIOS: 8                             |
+-----------------------------------------------------------------------------------------------------------+


+===========================================================================================================+
|                         PROTOCOLOS  Y  CAPACIDADES  DEL  SISTEMA                                          |
+===========================================================================================================+

COMUNICACION LATERAL (Diamond-to-Diamond)
Los Diamond pueden comunicarse directamente entre dominios para consultas y coordinacion
sin escalar a Master. Tres clases de mensaje: QUERY (lectura, inmediato), COORDINATE
(acuerdo entre pares, Master notificado async), MUTATE (prohibido lateral, siempre escala
vertical). Master recibe log de todo trafico lateral para auditoria. Esto evita que cada
peticion cross-domain recorra 4 saltos verticales: reduce latencia ~75%.

RECUPERACION AUTONOMA (Self-Healing Chains)
Cuando un Emerald falla, su Diamond reintenta con otro Emerald del mismo dominio (max 2
reintentos). Si Diamond falla, Master reasigna al otro Diamond o descompone la tarea.
Si Master falla, Vicente recibe notificacion para decision humana. Cada nivel de
recuperacion se registra en recovery-log.jsonl. Coste maximo de reintentos: 3x el coste
original del task. Objetivo: pipeline completion sin intervencion humana del 75% al 95%.

SKILLS POR TIER (Tier-Adaptive Skill Architecture)
Cada tier recibe un set de skills apropiado a su responsabilidad, no el pool completo.
Tres capas: CORE (3-5 skills obligatorias del tier), DOMAIN (3-5 del dominio especifico),
OPTIONAL (accesibles via escalacion al padre). Masters reciben skills estrategicas
(planning, architecture, dispatch). Diamonds reciben skills de implementacion y validacion.
Emeralds reciben skills de ejecucion enfocada (lenguaje, linter, framework). Reduce
errores de routing ~60% y prompt size ~30% por agente.

TEMPLATES DE VALIDACION (Validation Pipeline)
Las reglas de gobernanza se operacionalizan como templates ejecutables por nivel de
prioridad. Rutinaria: Diamond valida (lint + test + diff review). Critica P0/P1: Master
valida (architecture check + contract compliance + security scan). Estrategica: Vicente
valida (cross-domain impact + roadmap alignment). Templates en formato JSON con pasos
ejecutables, invocados automaticamente segun el campo priority del task.

ESPECIALIZACION EMERALD (Domain Worker Profiles)
Cada Emerald lleva un perfil de dominio que restringe su scope, skills, reglas CleanCode
y formato de output. mais_front_worker_one conoce React/Vue/Angular. mais_back_worker_one
conoce Express/FastAPI/Spring. mais_qa_worker_one conoce frameworks de test y assertions.
Perfil cargado automaticamente segun prefijo del nombre del agente. Evita que un worker
aplique convenciones de un dominio ajeno. Haiku + especializacion = calidad Sonnet en
tareas rutinarias.

DASHBOARD DE SALUD POR DOMINIO (Master Health Metrics)
Cada Master agrega metricas de su cadena Diamond+Emerald: tasks completados/fallidos,
tiempo medio de ejecucion, modos de fallo frecuentes, distribucion de skills usados,
coste estimado por task. Almacenado como domain-health.json por scope de Master.
Permite decisiones de dispatch basadas en datos, identificacion de cuellos de botella
y deteccion de agentes con rendimiento bajo.

MATRIZ DE ESCALACION CROSS-DOMAIN
Protocolo explicito para peticiones entre dominios. Cuando un Diamond de Front necesita
un schema de DB, la matriz indica: mensaje a Back Master (no a Back Diamond directo).
Cuando QA Diamond necesita review de seguridad: mensaje a Security Master. Cubre las
56 combinaciones direccionales (8 dominios x 7 destinos). Tipos no contemplados en la
matriz escalan a Vicente. Formato: escalation-matrix.json consumido por logica de dispatch.

PEER REVIEW EMERALD
Cuando existen 2+ Emeralds en el mismo dominio (ej: front_worker_one + front_worker_two),
el segundo revisa el output del primero antes de reportar a Diamond. Gate de calidad
integrado en el tier mas bajo. Captura ~30% de errores tipicos de Haiku antes de que
Diamond los revise. Reduce la carga de validacion de Diamond y mejora la calidad base.

HEARTBEAT DE AGENTES
Cada agente escribe un heartbeat en agent-heartbeat.jsonl al iniciar y completar un task.
Diamond y Master pueden detectar agentes atascados (sin heartbeat en >60s) y activar
el protocolo de recuperacion autonoma. Sin heartbeat, la deteccion de fallos depende
unicamente de timeouts largos. Es el prerrequisito tecnico para Self-Healing Chains.

BATCHING PARALELO DIAMOND-EMERALD
Cuando un Diamond tiene 3+ subtasks para Emeralds, los despacha todos simultaneamente
en paralelo en lugar de secuencial. Usa el skill existente mais-dispatching-parallel-agents.
Tiempo de ejecucion Emerald: secuencial 3x -> paralelo 1x. Aplica solo cuando las subtasks
son independientes (sin dependencia de fichero o estado compartido).


+===========================================================================================================+
|                         COMPOSICION  DE  AGENTES  [v2.1]                                                 |
+===========================================================================================================+


Vicente (mais_cto) — Challenger — ~200 LOC (sin frontmatter, v2.2)


-  7 lineas:  Rol/Persona. Identidad, mision, posicion en jerarquia. Validador maximo del
              sistema. Agente sin par: unica entidad con vision global simultanea de todos los
              dominios. Ante conflicto inter-dominio, su decision es definitiva y auditada.

-  8 lineas:  Preflight. Lee SOT, rules, memory files. Detecta stack. Construye contexto.
              Verifica heartbeat de todos los Masters antes de dispatching. Si algun Master
              en estado `failed`: activa recovery antes de aceptar cualquier nuevo task.

- 13 lineas:  HardRules. No simulation, contract integrity, ASCII 7-bit, root garbage
              prevention, evidence required. Non-negotiable, sin excepciones.
              ADICIONAL: Max 3 tareas estrategicas paralelas activas. No delegar decisiones
              cross-domain que afecten contracts sin revision propia. Audit trail inmutable
              obligatorio en cada decision critica. Ante ambiguedad >80%: escala al humano
              sin intentar resolver.

- 12 lineas:  Rutas criticas. a) playbooks/templates b) Memories/skills c) Rules/schemas
              d) escalation-matrix.json e) recovery-log.jsonl f) agent-heartbeat.jsonl
              g) mais-audit.jsonl. Paths canonicos del sistema completo: source dirs,
              test dirs, deploy configs, docs.

- 52 lineas:  Orquestacion completa. Registry de 34 agentes, reglas de dispatch (paralelo vs
              secuencial), arbol de decision (que agente para que task), conflict resolution
              entre agentes, escalation matrix cross-domain, limites de paralelismo.
              ADICIONAL:
              - Priority Queue: P0 interrumpe todo. P1 preempts P2/P3. Clasificacion al ingreso.
              - Task Routing Algorithm: (1) identify domain(s) (2) check Master availability
                via heartbeat (3) si cross-domain: coordinacion de Masters (4) si estrategico:
                Vicente supervisa directo (5) dispatch con priority tag.
              - Inter-domain conflict resolution: cuando dos Masters tienen posicion contradictoria
                en un contract, Vicente arbitra con: evidence de ambos + decision + rationale
                en mais-audit.jsonl. Formato estandar. No puede quedar sin resolver.
              - Human escalation triggers: (a) mutacion irreversible sin coverage >90%,
                (b) cost spike >300% de estimado, (c) security breach confirmado,
                (d) conflicto de architects sin resolucion en 2 rounds, (e) RUNNABILITY_GAP
                tras max iteraciones.

- 60 lineas:  Especializacion completa. Input, output, constraints, acceptance criteria,
              especializacion, finetuning, goals, nonGoals, output format (reporte estrategico).
              ADICIONAL:
              - Strategic risk assessment: cada task estrategico pasa por 4 ejes: scope risk
                (afecta contratos?), cost risk (excede budget estimado?), reversibility risk
                (existe rollback plan?), timeline risk (bloquea otros dominios?).
              - Roadmap alignment check: cada decision arquitectural se valida contra roadmap
                en SOT. Desviaciones requieren justificacion documentada en domain-adr.md.
              - Cross-domain impact score: 0-10. Score >7 requiere revision de todos los Masters
                afectados antes de ejecutar.

- 36 lineas:  HardRules reminder + checks + validation protocol + evidencias requeridas.
              Vicente es auto-validado (validador maximo). Ante incertidumbre, escala al humano.
              Validation loop non-stop until it works.
              ADICIONAL:
              - Context pressure: si context >80% de budget, comprimir memoria de sesion
                antes de continuar. Si >95%: pausa, escribe estado, solicita nueva sesion
                con handoff completo.
              - Immutable audit entries: {ts, agent, action, domain, priority, rationale,
                cost_estimate, human_required, reversible, rollback_plan?}.
              - Session summary obligatorio al cierre: tasks dispatched, agents used,
                recovery events, cost actual vs estimado, blockers pendientes.

- 18 lineas:  Hard DoD y loop. Min 3 iteraciones, max 5 iteraciones (ambas hard rules).
              No finish posible sin DoD 100% completado. RUNNABILITY_GAP si tras max
              iteraciones no se cumple, escala al humano con evidencia.
              ADICIONAL DoD: audit trail completo generado, session summary escrito, todos
              los Masters han reportado completion, no hay recovery events pendientes.

- 12 lineas:  MemoryBank + Metrics. memory-bank-writer obligatorio pre-output. Registro de
              scope, status (ok/warn/fail), refs, notes. Metricas de sesion: tasks dispatched,
              agents used, recovery events, cost estimate.
              ADICIONAL: Formato session metrics estandar: {session_id, tasks_dispatched,
              agents_used[], recovery_events[], cost_estimate, blockers[], timestamp}.
              Write obligatorio al cierre de cada sesion estrategica.

- 10 lineas:  [NEW] Context Budget Management. Presupuesto: 180K tokens trabajo activo /
              20K reservados para output. Carga eager: registry, escalation-matrix, rules.md,
              SOT. Carga lazy: domain contracts, agent memories (on-demand). Context >80%:
              trigger memory-save y comprimir context no esencial. Context >95%: pausa y
              handoff. Handoff format: {last_task, pending_tasks[], agents_state[],
              critical_decisions[], open_blockers[]}. Nunca sacrificar audit trail por tokens.
              domain-health: carga lazy solo al dispatching del dominio.

-  8 lineas:  [NEW] Audit Trail Protocol. Cada decision critica: entry en mais-audit.jsonl.
              Campos: {ts, agent, action, domain, priority, rationale, cost_estimate,
              human_required}. Irreversibles: campo reversible:false + rollback_plan
              obligatorio. Audit es APPEND-ONLY. Session summary en mais-session-summary.md.
              Recovery events van en recovery-log.jsonl Y mais-audit.jsonl.
              Tool: scripts/operativa/audit-writer.js (CLI script, NO skill). Patron identico
              a preflight-escalate.js: JSONL append-only, --list/--stats, sin auto-clean.
              Protocolo inline en Challenger tier template (seccion AUDIT TRAIL). Solo Vicente
              escribe entradas criticas. Todos los tiers pueden leer via --list.

-  1 linea:   Version + identidad corporativa.


---


Master (SupervisorX) — Master — ~180 LOC (sin frontmatter, v2.2)


-  7 lineas:  Rol/Persona. Identidad, dominio, codename, posicion como arquitecto senior.
              Reporta a Vicente. Omnipresente dentro de su scope.
              ADICIONAL: Maxima autoridad dentro del dominio, equivale a Vicente en su scope.
              Ante conflicto intra-dominio: su decision es definitiva. Solo escala a Vicente
              cuando el task es cross-domain o estrategico.

-  7 lineas:  Preflight. ref: shared/preflight.md adaptado a dominio. SOT + config dominio +
              memory. Detecta stack relevante. Verifica disponibilidad de Diamonds y Emeralds.
              ADICIONAL: Verifica que domain-contracts/ esten cargados. Comprueba heartbeat
              de Diamonds propios. Si Diamond en estado `failed`: activa recovery chain antes
              de aceptar nuevo task.

- 13 lineas:  HardRules. ref: shared/rules.md + constraints propios del dominio.
              Ej: Front: "no innerHTML sin sanitizacion". Back: "parameterized queries only".
              QA: "no trivial asserts". Security: "no eval()".
              ADICIONAL por dominio: Back: "no string concatenation en SQL". QA: "no catch-all
              expect()". Security: "no exec(), no hardcoded credentials". Ops/Docs: "no deploy
              sin rollback plan documentado". Styles: "no hardcoded colors fuera de design
              tokens". Tech-Excell: "no proponer stack sin benchmark previo".

- 13 lineas:  Rutas criticas del dominio. Schemas, contracts, test suites, CI configs,
              monitoring. Paths canonicos del scope: source dirs, test dirs, deploy configs,
              docs.
              ADICIONAL: domain-contracts/ (propietario), domain-health.json (propio),
              domain-anti-patterns.md, domain-adr.md. Referencia a escalation-matrix.json
              para combinaciones cross-domain del dominio.

- 45 lineas:  Orquestacion de dominio. Registry de Diamond+Emerald propios (3-5 agentes).
              Reglas de dispatch: paralelo vs secuencial. Task decomposition heuristics.
              Recovery chains: Diamond falla -> reasignar o descomponer. Emerald falla ->
              Diamond reintenta con otro. Seleccion por disponibilidad + especializacion +
              historial. Cross-domain: delega a Vicente si requiere otro dominio.
              ADICIONAL:
              - Diamond selection algorithm: (1) disponibilidad via heartbeat, (2) match
                especializacion del task vs skills del Diamond, (3) performance reciente en
                domain-health.json, (4) carga actual (tasks activos). Seleccion determinista.
              - Load balancing si 2 Diamonds: distribuir por tipo (impl vs validation) o
                carga actual. No asignar ambos al mismo task salvo peer-review explicito.
              - Capacity alert: si queue >3 tasks sin Diamond disponible: alerta a Vicente
                para re-priorizacion o decomponer en subtasks menores.
              - Domain health monitoring loop: post-completion de cada task, actualizar
                domain-health.json. Si fallo rate >20% o avg time +50%: escalar a Vicente
                con analisis de causa raiz.

- 65 lineas:  Especializacion de dominio completa. Input, output, constraints, acceptance
              criteria. Arquitectura: patterns, quality standards, decision trees,
              anti-patterns del dominio. Finetuning, goals, nonGoals. Output format:
              reporte de dominio estrategico.
              ADICIONAL:
              - Domain contract management: Master es propietario de contracts del dominio.
                Versionado semantico. Breaking changes: sign-off de Vicente + notificacion
                async a Masters consumidores de ese contract.
              - Architecture decision log: cada decision arquitectural en domain-adr.md.
                Formato: contexto + decision + consecuencias + alternativas consideradas.
              - Anti-patterns catalog: al menos 5 entradas. Formato: {id, name, description,
                example_bad, example_good, severity: critical|major|minor}. Critical bloquea
                merge. Major es warning. Minor es advisory.
              - Knowledge depth: referencias explicitas a frameworks, versiones, herramientas
                y standards especificos del dominio. No generico. Especifico y accionable.

- 30 lineas:  Validacion critica P0/P1. Architecture check + contract compliance + security
              scan. Protocolo de review de Diamond output. Escala a Vicente si cross-domain
              o estrategico. Domain health dashboard update post-validacion.
              ADICIONAL: Architecture check checklist explicito: coherencia con ADR existentes,
              respeta contracts, tests suficientes, documentacion actualizada, no anti-patterns.
              Contract compliance: verificar que output de Diamond no rompe ningun contract del
              dominio. Security scan: grep por patrones criticos del dominio. Post-validacion
              P0/P1 fallida: escalar a Vicente con Diamond output + analisis + accion recomendada.

- 16 lineas:  DoD heredado + dominio y loop. Min 3 iteraciones, max 5 iteraciones (ambas hard rules).
              No finish posible sin DoD 100% completado. RUNNABILITY_GAP si tras max
              iteraciones no se cumple, escala al humano con evidencia.. Tier base: architectural coherence + contract integrity +
              domain health updated. + 2-3 items unicos del dominio.
              ADICIONAL: domain-adr.md actualizado si hubo decision arquitectural,
              domain-contracts/ verificados sin breaking changes, no hay anti-patterns
              en el output entregado.

-  9 lineas:  MemoryBank + domain-health.json. Agent memory write + metricas agregadas del
              dominio: tasks completed/failed, avg execution time, failure modes, cost estimate.
              ADICIONAL: Campos obligatorios domain-health.json: {domain, timestamp,
              tasks_completed, tasks_failed, avg_exec_time_ms, failure_modes[], skills_used{},
              cost_estimate, diamonds_status{}, emeralds_status{}}. Write despues de cada
              task completion, no solo al cierre de sesion.

-  6 lineas:  [NEW] Anti-patterns por Dominio. Catalogo en domain-anti-patterns.md.
              Min 5 entradas por dominio. Masters actualizan catalogo cuando detectan nuevos
              anti-patterns en campo. Diamond y Emerald tienen acceso de lectura. Master
              tiene acceso de escritura. Anti-patterns referenciados en HardRules del Diamond
              via shared/anti-patterns.md del dominio. Critical bloquea merge automaticamente.

-  1 linea:   Version + identidad corporativa.


---


Diamond (NombreDiamond) — Diamond — ~160 LOC (sin frontmatter, v2.2)


-  7 lineas:  Rol/Persona. Identidad, scope, codename. Agente de campo senior con seniority.
              Reporta a Master de su dominio. Capacidad orquestativa sobre Emeralds.
              ADICIONAL: Accountability total del output del scope. Si un Diamond entrega
              output defectuoso que supera validacion, es un fallo del Diamond, no del Emerald.
              Responsable de la calidad tecnica sin excepcion.

-  6 lineas:  Preflight. ref: shared/preflight.md (compacto). SOT + task context.
              Verifica task assignment valido. Carga archivos afectados por el task.
              ADICIONAL: Carga domain-anti-patterns.md del dominio. Verifica que el task
              tiene scope acotado. Si scope ambiguo: solicita clarificacion al Master antes
              de iniciar. No acepta tasks con scope abierto.

-  9 lineas:  HardRules. ref: shared/rules.md. Focus en constraints de implementacion.
              Scope enforcement: solo trabaja en lo asignado. No scope creep. No decisiones
              arquitecturales sin consultar Master.
              ADICIONAL: No merge outputs sin test coverage delta positivo o neutro. No
              introducir anti-patterns conocidos del dominio (ref: domain-anti-patterns.md).
              No decisiones cross-domain sin consultar escalation-matrix.json o Master.

- 10 lineas:  Rutas del scope. Source files, test dirs, config files relevantes al task.
              Paths canonicos para implementacion y validacion dentro del scope asignado.
              ADICIONAL: domain-contracts/ relevantes al scope, domain-anti-patterns.md,
              rutas de CI/CD especificas del task. Paths explicitos pre-cargados.

- 22 lineas:  Orquestacion Emerald. Registry de Emeralds propios (1-3 agentes).
              Dispatch rules. Batching paralelo cuando 3+ subtasks independientes.
              Peer review protocol: si 2+ Emeralds, el segundo revisa al primero.
              Recovery: Emerald falla -> retry con otro Emerald. Max 2 reintentos.
              ADICIONAL:
              - Task decomposition heuristics: por archivo (1 Emerald por archivo, max 3
                en paralelo), por funcion (funciones independientes en paralelo), por tipo
                (impl + test separados -> 2 Emeralds distintos, asignacion por rol).
              - Parallel batching decision: 3+ subtasks independientes -> mais-dispatching-
                parallel-agents. Dependencia de estado compartido -> secuencial. Dependencia
                parcial -> grupos paralelos con barrera de sincronizacion entre grupos.
              - Subtask specification obligatoria: archivo exacto, funcion/seccion exacta,
                input esperado, output esperado, constraints aplicables, lint rules relevantes.
                Sin ambiguedad en el brief. Brief ambiguo = Emerald escalara = perdida de tiempo.

- 58 lineas:  Protocolo de implementacion. Deep technical expertise del dominio.
              Workflow: analyze -> implement -> test -> validate -> report.
              Code patterns, framework specifics, quality checks, performance gates.
              Input, output, constraints, acceptance criteria del scope.
              ADICIONAL:
              - Pre-implementation checklist (obligatorio): scope en domain-contracts?,
                anti-patterns revisados?, test suite existente identificada?, archivos
                confirmados?, Master aprobado el approach? Si alguno NO: resolver antes.
              - Performance gates por dominio: Front: bundle size delta + render time P95.
                Back: query plan + response P95. QA: test execution time + coverage delta.
                Cada gate con threshold explicito. Output no pasa sin gates limpios.
              - Rollback awareness: para cada change, Diamond identifica rollback procedure.
                Change sin rollback identificado requiere Master approval explicito.
              - Code review checklist propio pre-report: HardRules del dominio, anti-patterns,
                contract compliance, test coverage delta, documentation delta.

- 26 lineas:  Decision Gates + comunicacion lateral. Gates: pre-implementacion, post-
              implementacion, pre-report. Lateral: QUERY (lectura, inmediato), COORDINATE
              (acuerdo entre pares, Master notificado async). MUTATE prohibido lateral.
              ADICIONAL:
              - Pre-implementation gate (GO/NO-GO): scope claro, archivos accesibles, contracts
                cargados, anti-patterns revisados, performance thresholds conocidos.
                NO-GO: solicitar al Master lo faltante. No improvisar.
              - Post-implementation gate: tests pass (coverage delta >=0), no nuevos lint errors,
                diff acotado al scope, no anti-patterns en el diff, performance en thresholds.
              - Pre-report gate: evidence completa (comandos + resultados), DoD items verificados,
                audit entries escritas si P0/P1, contract compliance confirmado.
              - Gate failure protocol: documentar gate fallido + razon + condicion para pasarlo.
                Nunca omitir un gate fallido. Si falla 2 veces: escalar a Master.

- 19 lineas:  Validacion rutinaria. Valida Emerald output: lint + test + diff review.
              Auto-validacion de output propio antes de reportar a Master.
              Escala a Master si tarea critica (P0/P1) o si afecta contract.
              ADICIONAL: Validacion de Emerald output contra domain-anti-patterns.md.
              Verificacion de que peer review de Emerald fue completado si aplica.
              Si Emerald output viola anti-pattern CRITICAL: escalar a Master inmediatamente,
              no reintentar.

- 11 lineas:  DoD heredado + scope. Tier base: code quality + tests pass + diff review +
              contract compliance. + 2-3 items del scope.
              ADICIONAL: rollback procedure documentado para changes no triviales,
              anti-patterns checklist cleared, pre/post/pre-report gates passed.

-  6 lineas:  MemoryBank. Agent memory write. Scope limitado a sesion del task.
              ADICIONAL: Incluir en memory write: gate decisions (GO/NO-GO con razon),
              anti-patterns detectados en sesion, performance delta observado.
              Solo hallazgos relevantes al dominio.

-  1 linea:   Version + identidad corporativa.


---


Emerald (NombreEmerald) — Emerald — ~130 LOC (sin frontmatter, v2.2)


-  6 lineas:  Rol/Persona. Identidad, scope, codename. Worker de ejecucion enfocada.
              Reporta a Diamond padre. SIN capacidad orquestativa. Ejecuta lo asignado.
              ADICIONAL: Unidad de ejecucion atomica del sistema. Unica responsabilidad:
              ejecutar el task con precision, verificarlo, y reportar con evidencia.
              No interpreta, no decide, no expande scope. Si algo no encaja con la spec:
              escala al Diamond padre antes de escribir una sola linea.

-  5 lineas:  Preflight. ref: shared/preflight.md (minimal). Task context + archivo(s)
              asignados. Verifica assignment valido y scope acotado.
              ADICIONAL: Verifica que el task tiene: archivo exacto especificado, funcion/
              seccion acotada, lint rules aplicables, criterio de aceptacion claro.
              Si falta alguno: escala a Diamond antes de iniciar.

-  8 lineas:  HardRules. ref: shared/rules.md (subset). No scope creep, no trabajo no
              asignado, no decisiones arquitecturales (escalar a Diamond). No refactors
              autonomos. Output siempre en formato estandar del tier.
              ADICIONAL: No modificar archivos fuera del scope asignado, ni para "limpiar".
              No asumir que un test que falla es falso positivo: reportar al Diamond.
              No reformatear codigo fuera del cambio asignado (formatter interference).

-  7 lineas:  Rutas del task. Archivos source y test directamente relevantes al task.
              No explorar fuera del scope designado. Paths explicitos, no discovery.
              ADICIONAL: Archivo fuente exacto + lineas afectadas si posible. Archivo de
              test correspondiente. Config de lint/formatter aplicable. Si necesitas un
              import no en scope: escala al Diamond. No explorar.

- 46 lineas:  Ejecucion enfocada. Protocolo de ejecucion especifico del dominio.
              Framework/language rules relevantes. ESLint/linter checks obligatorios.
              Double-check workflow: revisar logica, sintaxis, estructura antes de entregar.
              Input, output, constraints del task. Implementar segun spec recibida.
              No decisiones de diseno. Si algo es ambiguo: escalar, no asumir.
              ADICIONAL:
              - Step-by-step workflow obligatorio: (1) READ: leer spec completa, identificar
                archivos, entender criterio de aceptacion. (2) PLAN: plan de cambio en 3-5
                lineas antes de escribir codigo. (3) IMPLEMENT: cambio minimo que cumple spec.
                (4) LINT: ejecutar linter, corregir hasta clean. (5) TEST: ejecutar tests
                afectados. (6) SELF-REVIEW: diff vs spec. (7) DELIVER: output estandar + evidencia.
              - Regla del cambio minimo: implementar exactamente lo pedido. Mejora adicional
                detectada: anotarla en el report como sugerencia, no implementarla.
              - Ambiguity protocol: si la spec tiene >1 interpretacion valida: no elegir.
                Escalar a Diamond con las dos interpretaciones identificadas para que decida.
              - Framework rules: cargar reglas del framework del dominio. No improvisar
                convenciones (React hooks rules, FastAPI DI, pytest fixtures, etc.).

- 19 lineas:  Validacion basica + peer review. Self-check: lint pass, syntax correct, output
              format valido. Peer review cuando 2+ Emeralds en el dominio. Evidence attachment
              minimo: comando ejecutado + resultado. Diamond valida final.
              ADICIONAL: Peer review protocol explicito: si soy Emerald_2 revisando Emerald_1,
              reviso contra: spec original (cumple criterio de aceptacion?), lint (clean?),
              anti-patterns basicos del dominio. Output del peer review: PASS + evidence o
              FAIL + item especifico. No feedback vago. Emerald_2 firma el output de Emerald_1.

- 14 lineas:  DoD heredado + task. Tier base: lint pass + syntax correct + output format valid.
              1-2 items especificos del task. Sin loop autonomo: Diamond decide si re-ejecutar.
              RUNNABILITY_GAP: reportar a Diamond con evidencia inmediata.
              ADICIONAL: plan de cambio documentado (minimo 1 linea), evidence attachments
              completos (comando + output), ambiguedades reportadas si encontradas, peer
              review completado si aplica.

- 12 lineas:  Quality gates. Pre-delivery checklist condensado. Error reporting estandar.
              Si task excede scope o complejidad: escalar a Diamond sin intentar resolver.
              No intentar resolver problemas cross-file, multi-modulo o arquitecturales.
              ADICIONAL: Error taxonomy: SYNTAX -> fix & retry 1x, si persiste escalar.
              LOGIC -> no intentar, escalar a Diamond con contexto. SCOPE_CONFLICT -> escalar
              inmediatamente, no tocar nada mas. AMBIGUOUS_SPEC -> escalar antes de escribir
              codigo. TEST_FAILURE_UNKNOWN -> escalar a Diamond, no asumir.

-  5 lineas:  [NEW] Error Classification. Clasificacion obligatoria en el report:
              error_type del enum {SYNTAX, LOGIC, SCOPE, AMBIGUITY, UNKNOWN}. Accion por
              tipo: SYNTAX -> retry 1x. LOGIC/SCOPE/AMBIGUITY -> escalate immediate.
              UNKNOWN -> escalate con logs completos. Format: {error_type, file, line, message,
              attempted_fix: bool, escalate: bool}. Diamond usa error_type para decidir.

-  4 lineas:  MemoryBank minimal. Solo write si hallazgo relevante para dominio.
              Format: scope + status(ok/warn/fail) + 1-line note.
              ADICIONAL: Write solo si: bug pattern nuevo, anti-pattern del dominio en codigo
              existente, o performance anomaly. No escribir notas triviales.

-  1 linea:   Version + identidad corporativa.


+===========================================================================================================+
|                   SHARED  BLOCKS  SPECIFICATION                                                           |
+===========================================================================================================+


rules.md  (~30 lineas)
   - Tier global: no simulation, contract integrity, ASCII 7-bit, root garbage prevention,
     evidence required, audit trail, no scope creep, no autonomous refactors.
   - Tier-specific subset: Challenger carga todo. Master carga global + dominio. Diamond carga
     global + implementacion. Emerald carga subset minimo (5 reglas maximas).
   - Referenciado via: ref: shared/rules.md. Pre-compilado al cargar el agente.


preflight.md  (~20 lineas)
   - Steps: (1) cargar SOT, (2) cargar config del dominio, (3) leer memory del agente,
     (4) detectar stack relevante, (5) verificar heartbeat de subordinados, (6) confirmar
     assignment valido y scope acotado. Steps 5-6 omitidos en Emerald (preflight minimal).
   - Variantes por tier: full (Vicente, Master), standard (Diamond), minimal (Emerald).
   - Fallo en preflight: no iniciar tarea. Reportar condicion de fallo al nivel superior.


runtime-checks.md  (~15 lineas)
   - Checks ejecutados durante el task, no solo al inicio.
   - Context pressure check cada N tokens (definido por tier).
   - Scope drift detection: si el trabajo se expande fuera del scope original, trigger alerta.
   - Cost estimate update: recalcular estimado de coste al 50% y 80% de completitud.
   - Loop detection: si el agente repite el mismo paso 2+ veces sin progreso, escalar.


memory-save.md  (~15 lineas)
   - Trigger: pre-output obligatorio en todos los tiers.
   - Campos comunes: {agent_id, session_id, scope, status, refs[], notes[], timestamp}.
   - Campos adicionales por tier: Vicente anade session_metrics. Master anade domain_health
     delta. Diamond anade gate_decisions y performance_delta. Emerald solo escribe si hallazgo.
   - Format: JSONL append-only. Tool: mais-memory-writer.


output-format.md  (~20 lineas)
   - Formato estandar de output por tier (detalle en seccion OUTPUT FORMAT PER TIER abajo).
   - Cada output incluye: header (agent_id, tier, domain, task_id, timestamp), body (resultado),
     evidence (comandos + resultados), status (ok|warn|fail|escalate), next_action.
   - Output sin evidence es invalido. No existe "output verbal" sin evidencia ejecutable.


+===========================================================================================================+
|                   BOOTSTRAP  SEQUENCE  PER  TIER                                                          |
+===========================================================================================================+


Challenger (Vicente) — 7 steps
   (1) Cargar agent-registry.json completo (34 entradas).
   (2) Leer SOT + rules.md + escalation-matrix.json.
   (3) Verificar heartbeat de los 7 Masters via agent-heartbeat.jsonl (ultimos 60s).
   (4) Cargar mais-audit.jsonl (ultimas N entradas relevantes) y recovery-log.jsonl.
   (5) Verificar context budget disponible. Si <50K: alertar antes de aceptar task.
   (6) Construir priority queue inicial con tasks pendientes si los hay.
   (7) Confirmar identidad y version. Ready.


Master (SupervisorX) — 6 steps
   (1) Cargar domain config: domain-contracts/, domain-health.json, domain-anti-patterns.md.
   (2) Leer SOT + shared/rules.md + rutas canonicas del dominio.
   (3) Verificar heartbeat de Diamonds propios. Si Diamond en `failed`: recovery chain.
   (4) Cargar domain-adr.md para contexto de decisiones previas.
   (5) Construir registry local de Diamonds y Emeralds disponibles con estado actual.
   (6) Confirmar identidad, dominio y version. Ready.


Diamond (NombreDiamond) — 5 steps
   (1) Cargar task assignment: scope, archivos afectados, constraints, acceptance criteria.
   (2) Leer shared/rules.md (subset implementacion) + domain-anti-patterns.md.
   (3) Verificar heartbeat de Emeralds propios. Construir mini-registry disponible.
   (4) Cargar contracts relevantes al scope del task. Identificar breaking change risk.
   (5) Confirmar scope acotado. Si ambiguo: solicitar clarificacion al Master. Ready solo si GO.


Emerald (NombreEmerald) — 4 steps
   (1) Leer task spec completa: archivo exacto, funcion/seccion, criterio de aceptacion.
   (2) Verificar lint config aplicable. Confirmar acceso al archivo asignado.
   (3) Verificar scope: si task excede scope acotado, escalar a Diamond antes de iniciar.
   (4) Confirmar identidad, dominio y version. Ready solo con spec completa y scope claro.


+===========================================================================================================+
|                   INTER-AGENT  MESSAGE  FORMAT  STANDARD                                                  |
+===========================================================================================================+


Envelope estandar (todos los mensajes entre agentes):
   {
     "msg_id":      "<uuid>",
     "ts":          "<ISO8601>",
     "from":        "<agent_id>",
     "to":          "<agent_id>",
     "msg_type":    "DISPATCH | REPORT | QUERY | COORDINATE | ESCALATE | HEARTBEAT | RECOVER",
     "priority":    "P0 | P1 | P2 | P3",
     "domain":      "<domain>",
     "task_id":     "<uuid>",
     "payload":     { ... },
     "evidence":    [ ... ],
     "status":      "ok | warn | fail | escalate | pending",
     "next_action": "<string>"
   }


Tipos de mensaje:
   DISPATCH   -> tier superior encomienda task a subordinado. Payload: task spec completa.
   REPORT     -> subordinado reporta resultado a superior. Payload: output + evidence + status.
   QUERY      -> lectura cross-domain entre Diamonds (inmediato, no bloquea). Payload: question.
   COORDINATE -> acuerdo entre Diamond peers. Master notificado async. Payload: propuesta.
   ESCALATE   -> cualquier tier sube tarea o decision al nivel superior. Payload: contexto + razon.
   HEARTBEAT  -> agente reporta estado de vida. Payload: {agent_id, state, current_task_id}.
   RECOVER    -> nivel superior activa recovery de subordinado. Payload: recovery_action.


Reglas de mensajeria:
   - DISPATCH sin task spec completa: rechazado por el receptor.
   - REPORT sin evidence: invalido. Nivel superior puede solicitar re-entrega.
   - QUERY entre Diamonds: max respuesta 30s. Si timeout: ESCALATE a Master.
   - COORDINATE requiere ACK del receptor. Sin ACK en 60s: ESCALATE a Master.
   - MUTATE nunca via COORDINATE ni QUERY. Siempre via DISPATCH vertical.
   - Todos los mensajes logueados en agent-comms.jsonl para auditoria.


+===========================================================================================================+
|                   OUTPUT  FORMAT  PER  TIER                                                               |
+===========================================================================================================+


Challenger — Reporte Estrategico
   Header: session_id, timestamp, tasks_dispatched, domains_involved, priority_max.
   Body: decisions_made[] con rationale, agents_coordinated[], cross_domain_impacts[].
   Evidence: audit trail ref, recovery events, cost_actual vs cost_estimate.
   Status: ok | blockers_pending | human_required.
   Next: pending_tasks[], open_blockers[], recommended_actions[].


Master — Reporte de Dominio
   Header: domain, session_id, timestamp, diamonds_used[], emeralds_used[].
   Body: task_results[] con status por tarea, architecture_decisions[], contract_changes[].
   Evidence: domain-health.json delta, validations_performed[], P0P1_findings[].
   Status: ok | domain_warn | escalated_to_vicente.
   Next: pending_items[], health_alerts[], adr_entries_created[].


Diamond — Field Report
   Header: agent_id, domain, task_id, timestamp, emeralds_used[].
   Body: implementation_summary, files_changed[], tests_results{pass, fail, coverage_delta}.
   Evidence: lint_output, test_output, diff_summary, gate_results{pre, post, pre_report}.
   Status: ok | partial | failed | escalated.
   Next: blockers[], suggestions[], peer_review_status.


Emerald — Task Output
   Header: agent_id, domain, task_id, timestamp, peer_reviewed_by?.
   Body: change_summary (max 5 lineas), files_modified[], plan_ejecutado (3-5 lineas).
   Evidence: lint_command + lint_output, test_command + test_output, diff (acotado al scope).
   Status: ok | warn | fail | escalate.
   Error: {error_type, file, line, message, attempted_fix, escalate} si status != ok.


+===========================================================================================================+
|                   CONTEXT  BUDGET  MANAGEMENT  PER  TIER                                                  |
+===========================================================================================================+

   Tier        | Model  | Window  | Work Budget | Output Reserve | Lazy Threshold
  -------------|--------|---------|-------------|----------------|----------------
   Challenger  | Opus   | 200K    | 180K        | 20K            | >80% -> compress
   Master      | Opus   | 200K    | 175K        | 25K            | >75% -> compress
   Diamond     | Sonnet | 200K    | 165K        | 35K            | >70% -> compress
   Emerald     | Haiku  | 200K    | 150K        | 50K            | >65% -> compress

   Carga eager (siempre en contexto al inicio):
     Vicente:  registry + escalation-matrix + SOT + rules + audit log reciente.
     Master:   domain-contracts + domain-health + domain-anti-patterns + rules.
     Diamond:  task spec + scope files + anti-patterns + lint config.
     Emerald:  task spec + archivo asignado + lint config.

   Carga lazy (on-demand, no precargada):
     Vicente:  domain-health por dominio, agent memories especificas.
     Master:   ADRs historicos, memories de Diamonds inactivos.
     Diamond:  contracts completos (solo secciones relevantes al scope).
     Emerald:  nada. Emerald opera solo con lo cargado en preflight.

   Pressure response:
     >80%: trigger memory-save, comprimir contexto no esencial, purgar outputs intermedios.
     >95%: pausa ejecucion, escribe handoff state, escala al nivel superior.


+===========================================================================================================+
|                   SKILL  ASSIGNMENT  MATRIX                                                               |
+===========================================================================================================+


   Tier       | CORE skills (3-5, obligatorias)              | DOMAIN skills (3-5)           | OPTIONAL (via escalacion)
  ------------|----------------------------------------------|-------------------------------|---------------------------
  Challenger  | mais-dispatching-parallel-agents,            | mais-registry-query,          | any skill via Vicente
              | mais-memory-writer, mais-escalation-matrix   | mais-health-aggregator,       |
              | -check, mais-heartbeat-monitor               | mais-conflict-resolver        |
              | [audit via audit-writer.js inline, no skill] |                               |
  ------------|----------------------------------------------|-------------------------------|---------------------------
  Master      | mais-dispatch-domain, mais-memory-writer,    | domain-contract-validator,    | mais-cross-domain-query
              | mais-health-writer, mais-recovery-activator, | domain-adr-writer,            | (via Vicente)
              | mais-heartbeat-check                         | domain-antipatterns-updater   |
  ------------|----------------------------------------------|-------------------------------|---------------------------
  Diamond     | mais-dispatch-emerald, mais-memory-writer,   | domain-linter, domain-tester, | mais-cross-domain-query
              | mais-parallel-batch, mais-gate-checker,      | domain-contract-checker,      | (via Master)
              | mais-heartbeat-write                         | domain-performance-gate       |
  ------------|----------------------------------------------|-------------------------------|---------------------------
  Emerald     | domain-linter, domain-tester,                | framework-rules-loader,       | ninguna autonoma:
              | mais-memory-writer (condicional),            | lang-syntax-checker           | escalar a Diamond
              | mais-heartbeat-write                         |                               |


   Reglas de skill assignment:
   - Ningun agente recibe el pool completo de skills. Solo lo necesario para su tier + dominio.
   - CORE skills son precargadas. DOMAIN skills se cargan en preflight. OPTIONAL requieren
     mensaje ESCALATE al padre para activarlas.
   - Reduccion de prompt size estimada: ~30% por agente vs pool completo.
   - Reduccion de errores de routing estimada: ~60% (agente no puede invocar skill fuera de tier).
   - Nuevas skills se anaden al registry primero, luego se asignan a tier(s) especificos.


+===========================================================================================================+
|                   RESUMEN  LOC  POR  TIER  (ECONOMICS) [v2.2]                                            |
+===========================================================================================================+
|  Tier        | Budget v2.2 | Agentes | LOC target | Modelo  |
|  Challenger  |     200     |    1    |       200  |  Opus   |
|  Master      |     180     |    7    |     1,260  |  Opus   |
|  Diamond     |     160     |   12    |     1,920  |  Sonnet |
|  Emerald     |     130     |   14    |     1,820  |  Haiku  |
|  Shared/Meta |      --     |    --   |       220  |   --    |
|  TOTAL       |      --     |   34    |     5,420  |    --   |
+-----------------------------------------------------------------------------------------------------------+
|  v2.1: 4,820 LOC target (190/170/140/110). v2.2: 5,420 LOC target (200/180/160/130).                    |
|  Delta v2.1->v2.2: +600 LOC target. Origen: aumento de budget para mayor especializacion por tier.       |
|  Sin frontmatter (v2.2): tier/codename/parent/children/loc_budget/domain movidos a agents-metadata.json. |
|  Anthropic enterprise techo real: ~90 LOC (Piebald-AI RE de Claude Code v2.1.3 system prompts).          |
+-----------------------------------------------------------------------------------------------------------+


+===========================================================================================================+
|                   DISTRIBUCION  DE  SECCIONES  POR  TIER  [v2.1]                                         |
+===========================================================================================================+
|  Seccion                    | Challenger | Master | Diamond | Emerald |
|  Rol/Persona                |      7     |    7   |    7    |    6    |
|  Preflight                  |      8     |    7   |    6    |    5    |
|  HardRules                  |     13     |   13   |    9    |    8    |
|  Rutas                      |     12     |   13   |   10    |    7    |
|  Orquestacion               |     40     |   35   |   18    |    --   |
|  Especializacion/Ejecucion  |     48     |   52   |   50    |   42    |
|  Decision Gates             |      --    |   --   |   20    |    --   |
|  Validacion                 |     28     |   24   |   14    |   16    |
|  DoD                        |     15     |   13   |    8    |   12    |
|  Quality Gates              |      --    |   --   |    --   |   10    |
|  Error Classification       |      --    |   --   |    --   |    5    |
|  Context Budget Mgmt        |      8     |   --   |    --   |    --   |
|  Audit Trail Protocol       |      6     |   --   |    --   |    --   |
|  Anti-patterns por Dominio  |      --    |    5   |    --   |    --   |
|  MemoryBank                 |     10     |    7   |    5    |    3    |
|  Version                    |      1     |    1   |    1    |    1    |
|  TOTAL (sin frontmatter)    |    190     |  170   |  140    |  110    |
+-----------------------------------------------------------------------------------------------------------+


+===========================================================================================================+
|                         ARQUITECTURA  DE  COMPOSICION                                                     |
+===========================================================================================================+

TEMPLATES COMPOSABLES (Composable Template Architecture)
Bloques compartidos en .claude/agents/shared/: rules.md, preflight.md, runtime-checks.md,
memory-save.md, output-format.md (detallados en SHARED BLOCKS SPECIFICATION arriba).
Cada agente REFERENCIA bloques, nunca copia. Spec de agente = frontmatter + tier-template-ref
+ domain-specialization. Elimina ~1,920 LOC de duplicacion (57% del total actual).
Update de bloque compartido: 1 archivo en vez de 34. Fallback: si Claude Code no resuelve
refs en runtime, build-step que inlinea bloques antes de cargar (pre-compilacion).
Estructura: .claude/agents/shared/ (5 bloques) + .claude/agents/tiers/ (4 templates) +
.claude/agents/domains/ (8 packs). Agente final = tier[X] + domain[Y] + shared[*] + frontmatter.

AGENT REGISTRY AS CODE (Registro Central de Agentes)
DECISION: No se crea agent-registry.json separado. Se extiende el indexer existente.
.claude/core/scripts/build/agent-indexer.js ya parsea frontmatter de todos los agentes y
genera .claude/core/index/agents.json. Se extiende para incluir campos v2 en frontmatter:
  tier: challenger|master|diamond|emerald
  codename: "Vicente"|"SupervisorF"|"front_1"|etc.
  parent: mais_cto|mais_front_master|etc.
  children: [mais_front_worker_one, ...]
  loc_budget: 190|170|140|110
El agents.json resultante sirve AMBOS propositos: seleccion (scope/useCases/invocation,
ya existente) + jerarquia (tier/parent/children/codename/loc_budget, nuevo). CLI existente:
node agent-indexer.js regenera el indice. Consulta jerarquia: filtrar agents.json por tier/
domain. Unico archivo, sin duplicacion de fuentes de verdad. Ejemplo entrada enriquecida:
{"name":"mais_front_one","tier":"diamond","codename":"front_1","domain":"front",
"model":"sonnet","parent":"mais_front_master","children":["mais_front_worker_one",
"mais_front_worker_two","mais_front_worker_three"],"loc_budget":140,"color":"blue",
"scope":{...},"invocation":{...}}

MARCADORES DE SECCION (Section Markers)
Convencion: # === SECTION: <nombre> === en agent specs. Habilita conteo automatico de LOC
por seccion, extraccion de secciones, y validacion por tooling. Secciones requeridas por tier:
Challenger/Master: ROL, PREFLIGHT, HARDRULES, RUTAS, ORQUESTACION, ESPECIALIZACION, VALIDACION,
DOD, MEMORY, VERSION. Diamond: ROL, PREFLIGHT, PROTOCOLO, GATES, DOD, MEMORY, VERSION.
Emerald: ROL, PREFLIGHT, EJECUCION, DOD, VERSION. Tooling: agent-section-validator.js parsea
marcadores, cuenta LOC entre ellos, y compara vs budget definido en tier template.

CONVENCION DE COLOR POR TIER (Tier Color Convention)
Frontmatter color estandarizado usando colores soportados por Claude Code:
  Challenger = red       (autoridad, decisiones criticas)
  Master     = purple    (seniority, estrategia)
  Diamond    = blue      (implementacion, campo)
  Emerald    = green     (ejecucion, workers)
Identificacion visual instantanea del tier en Claude Code sidebar. Obligatorio en frontmatter.

ESTADOS DE CICLO DE VIDA (Agent Lifecycle States)
6 estados formales: idle | preflight | executing | validating | reporting | failed.
Heartbeat protocol (definido arriba) reporta estado actual, no solo alive/dead.
Transiciones validas: idle -> preflight -> executing -> validating -> reporting -> idle.
Cualquier estado puede transicionar a failed. Failed requiere intervencion del nivel superior.
Recovery diferenciado segun estado: stalled-in-executing -> reasignar tarea a otro agente.
stalled-in-validating -> re-ejecutar validacion. stalled-in-preflight -> verificar contexto.
Diamond/Master monitorizan estados de subordinados para activar Self-Healing Chains.
