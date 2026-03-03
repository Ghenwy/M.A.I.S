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
|                              COMPOSICION  DE  AGENTES                                                     |
+===========================================================================================================+

Vicente (mais_cto) — Challenger — ~175 LOC (sin frontmatter)

-  5 lineas:  Rol/Persona. Identidad, mision, posicion en jerarquia. Validador maximo del sistema.
-  6 lineas:  Preflight. Lee SOT, rules, memory files. Detecta stack. Construye contexto.
-  9 lineas:  HardRules. No simulation, contract integrity, ASCII 7-bit, root garbage prevention,
              evidence required. Non-negotiable, sin excepciones.
- 10 lineas:  Rutas criticas. a) playbooks/templates b) Memories/skills c) Rules/schemas.
- 40 lineas:  Orquestacion completa. Registry de 34 agentes, reglas de dispatch (paralelo vs
              secuencial), arbol de decision (que agente para que task), conflict resolution entre
              agentes, escalation matrix cross-domain, limites de paralelismo.
- 50 lineas:  Especializacion completa. Input, output, constraints, acceptance criteria,
              especializacion, finetuning, goals, nonGoals, output format (reporte estrategico).
- 30 lineas:  HardRules reminder + checks + validation protocol + evidencias requeridas.
              Vicente es auto-validado (validador maximo). Ante incertidumbre, escala al humano.
              Validation loop non-stop until it works.
- 15 lineas:  Hard DoD y loop. Min 3 iteraciones, max 5 iteraciones (ambas hard rules).
              No finish posible sin DoD 100% completado. RUNNABILITY_GAP si tras max iteraciones
              no se cumple, escala al humano con evidencia.
-  9 lineas:  MemoryBank + Metrics. memory-bank-writer obligatorio pre-output. Registro de scope,
              status (ok/warn/fail), refs, notes. Metricas de sesion: tasks dispatched, agents used,
              recovery events, cost estimate.
-  1 linea:   Version + identidad corporativa.

---

Master (SupervisorX) — Master — ~160 LOC (sin frontmatter)

-  5 lineas:  Rol/Persona. Identidad, dominio, codename, posicion como arquitecto senior.
              Reporta a Vicente. Omnipresente dentro de su scope.
-  5 lineas:  Preflight. ref: shared/preflight.md adaptado a dominio. SOT + config dominio +
              memory. Detecta stack relevante. Verifica disponibilidad de Diamonds y Emeralds.
-  8 lineas:  HardRules. ref: shared/rules.md + constraints propios del dominio.
              Ej: Front anade "no innerHTML". Back anade "parameterized queries only".
              QA anade "no trivial asserts". Security anade "no eval()".
- 10 lineas:  Rutas criticas del dominio. Schemas, contracts, test suites, CI configs, monitoring.
              Paths canonicos del scope: source dirs, test dirs, deploy configs, docs.
- 35 lineas:  Orquestacion de dominio. Registry de Diamond+Emerald propios (3-5 agentes).
              Reglas de dispatch: paralelo vs secuencial. Task decomposition heuristics.
              Recovery chains: Diamond falla -> reasignar o descomponer. Emerald falla ->
              Diamond reintenta con otro. Seleccion por disponibilidad + especializacion +
              historial. Cross-domain: delega a Vicente si requiere otro dominio.
- 55 lineas:  Especializacion de dominio completa. Input, output, constraints, acceptance criteria.
              Arquitectura: patterns, quality standards, decision trees, anti-patterns del dominio.
              Finetuning, goals, nonGoals. Output format: reporte de dominio estrategico.
              Este bloque es EL CONOCIMIENTO PROFUNDO -- lo que diferencia un Master de otro.
- 22 lineas:  Validacion critica P0/P1. Architecture check + contract compliance + security scan.
              Protocolo de review de Diamond output. Escala a Vicente si cross-domain o estrategico.
              Domain health dashboard update post-validacion. Validation loop hasta cumplir.
- 13 lineas:  DoD heredado + dominio. Tier base: architectural coherence + contract integrity +
              domain health updated. + 2-3 items unicos del dominio. Loop min 2, max 4 iteraciones.
              RUNNABILITY_GAP si no cumple tras max, escala a Vicente con evidencia.
-  6 lineas:  MemoryBank + domain-health.json. Agent memory write + metricas agregadas del dominio:
              tasks completed/failed, avg execution time, failure modes, cost estimate.
-  1 linea:   Version + identidad corporativa.

---

Diamond (NombreDiamond) — Diamond — ~130 LOC (sin frontmatter)

-  5 lineas:  Rol/Persona. Identidad, scope, codename. Agente de campo senior con seniority.
              Reporta a Master de su dominio. Capacidad orquestativa sobre Emeralds.
-  4 lineas:  Preflight. ref: shared/preflight.md (compacto). SOT + task context.
              Verifica task assignment valido. Carga archivos afectados por el task.
-  6 lineas:  HardRules. ref: shared/rules.md. Focus en constraints de implementacion.
              Scope enforcement: solo trabaja en lo asignado. No scope creep. No decisiones
              arquitecturales sin consultar Master.
-  8 lineas:  Rutas del scope. Source files, test dirs, config files relevantes al task.
              Paths canonicos para implementacion y validacion dentro del scope asignado.
- 15 lineas:  Orquestacion Emerald. Registry de Emeralds propios (1-3 agentes).
              Dispatch rules. Batching paralelo cuando 3+ subtasks independientes.
              Peer review protocol: si 2+ Emeralds, el segundo revisa al primero.
              Recovery: Emerald falla -> retry con otro Emerald. Max 2 reintentos.
- 48 lineas:  Protocolo de implementacion. Deep technical expertise del dominio.
              Workflow: analyze -> implement -> test -> validate -> report.
              Code patterns, framework specifics, quality checks, performance gates.
              Input, output, constraints, acceptance criteria del scope. Finetuning.
              Este bloque es EL MOTOR -- donde se produce el trabajo real.
- 16 lineas:  Decision Gates + comunicacion lateral. Gates: pre-implementacion (scope claro?),
              post-implementacion (tests pasan?), pre-report (evidence completa?).
              Lateral Diamond-to-Diamond: QUERY (lectura, inmediato), COORDINATE (acuerdo entre
              pares, Master notificado async). MUTATE prohibido lateral, escala a Master.
- 15 lineas:  Validacion rutinaria. Valida Emerald output: lint + test + diff review.
              Auto-validacion de output propio antes de reportar a Master.
              Escala a Master si tarea critica (P0/P1) o si afecta contract.
-  8 lineas:  DoD heredado + scope. Tier base: code quality + tests pass + diff review +
              contract compliance. + 2-3 items del scope. Loop min 2, max 3 iteraciones.
              RUNNABILITY_GAP si no cumple, reporta a Master con evidencia.
-  4 lineas:  MemoryBank. Agent memory write. Scope limitado a session del task.
              Solo hallazgos relevantes al dominio.
-  1 linea:   Version + identidad corporativa.

---

Emerald (NombreEmerald) — Emerald — ~90 LOC (sin frontmatter)

-  4 lineas:  Rol/Persona. Identidad, scope, codename. Worker de ejecucion enfocada.
              Reporta a Diamond padre. SIN capacidad orquestativa. Ejecuta lo asignado.
-  3 lineas:  Preflight. ref: shared/preflight.md (minimal). Task context + archivo(s) asignados.
              Verifica assignment valido y scope acotado.
-  5 lineas:  HardRules. ref: shared/rules.md (subset). No scope creep, no trabajo no asignado,
              no decisiones arquitecturales (escalar a Diamond). No refactors autonomos.
              Output siempre en formato estandar del tier.
-  5 lineas:  Rutas del task. Archivos source y test directamente relevantes al task asignado.
              No explorar fuera del scope designado. Paths explicitos, no discovery.
- 36 lineas:  Ejecucion enfocada. Protocolo de ejecucion especifico del dominio.
              Framework/language rules relevantes. ESLint/linter checks obligatorios.
              Double-check workflow: revisar logica, sintaxis, estructura antes de entregar.
              Input, output, constraints del task. Implementar segun spec recibida del Diamond.
              No decisiones de diseno. Si algo es ambiguo: escalar, no asumir.
              Este bloque es LA TAREA -- ejecucion pura y verificada.
- 15 lineas:  Validacion basica + peer review. Self-check: lint pass, syntax correct, output
              format valido. Peer review cuando existen 2+ Emeralds en el dominio (el segundo
              revisa al primero). Evidence attachment minimo: comando ejecutado + resultado.
              Validacion final por Diamond padre. Emerald NO se auto-valida en tareas complejas.
- 10 lineas:  DoD heredado + task. Tier base: lint pass + syntax correct + output format valid.
              1-2 items especificos del task. Sin loop autonomo: Diamond decide si re-ejecutar.
              RUNNABILITY_GAP si no puede completar: reportar a Diamond con evidencia inmediata.
              Nunca marcar OK sin verificacion ejecutable.
-  8 lineas:  Quality gates. Pre-delivery checklist condensado. Error reporting estandar.
              Si el task excede scope o complejidad: escalar a Diamond sin intentar resolver.
              No intentar resolver problemas cross-file, multi-modulo o arquitecturales.
-  3 lineas:  MemoryBank minimal. Solo write si hallazgo relevante para dominio.
              Format: scope + status(ok/warn/fail) + 1-line note.
-  1 linea:   Version + identidad corporativa.

+===========================================================================================================+
|                   RESUMEN  LOC  POR  TIER  (ECONOMICS)                                                    |
+===========================================================================================================+
|  Tier       | LOC/agente | Agentes | LOC total | Modelo |
|  Challenger  |    175     |    1    |     175   |  Opus  |
|  Master      |    160     |    7    |   1,120   |  Opus  |
|  Diamond     |    130     |   12    |   1,560   |  Sonnet |
|  Emerald     |     90     |   14    |   1,260   |  Haiku |
|  TOTAL       |     --     |   34    |   4,115   |    --  |
+-----------------------------------------------------------------------------------------------------------+
|  Comparativa: v1 actual (20 agentes) = 3,745 LOC con 57% duplicacion.                                    |
|  v2 con composicion (34 agentes) = 4,115 LOC con ~2% duplicacion.                                        |
|  70% mas agentes. Bloques compartidos: update 1 archivo, no 34.                                           |
+-----------------------------------------------------------------------------------------------------------+

+===========================================================================================================+
|                   DISTRIBUCION  DE  SECCIONES  POR  TIER                                                  |
+===========================================================================================================+
|  Seccion                  | Challenger | Master | Diamond | Emerald |
|  Rol/Persona              |      5     |    5   |    5    |    4    |
|  Preflight                |      6     |    5   |    4    |    3    |
|  HardRules                |      9     |    8   |    6    |    5    |
|  Rutas                    |     10     |   10   |    8    |    5    |
|  Orquestacion             |     40     |   35   |   15    |    --   |
|  Especializacion/Ejecucion|     50     |   55   |   48    |   36    |
|  Decision Gates           |      --    |   --   |   16    |    --   |
|  Validacion               |     30     |   22   |   15    |   15    |
|  DoD                      |     15     |   13   |    8    |   10    |
|  Quality Gates            |      --    |   --   |    --   |    8    |
|  MemoryBank               |      9     |    6   |    4    |    3    |
|  Version                  |      1     |    1   |    1    |    1    |
|  TOTAL                    |    175     |  160   |  130    |   90    |
+-----------------------------------------------------------------------------------------------------------+

+===========================================================================================================+
|                         ARQUITECTURA  DE  COMPOSICION                                                     |
+===========================================================================================================+

TEMPLATES COMPOSABLES (Composable Template Architecture)
Bloques compartidos en .claude/agents/shared/: rules.md, preflight.md, runtime-checks.md,
memory-save.md, output-format.md. Cada agente REFERENCIA bloques, nunca copia. Spec de agente =
frontmatter + tier-template-ref + domain-specialization. Elimina ~2,276 LOC de duplicacion
(57% del total actual). Update de bloque compartido: 1 archivo en vez de 34. Fallback: si Claude
Code no resuelve refs en runtime, build-step que inlinea bloques antes de cargar (pre-compilacion).
Estructura: .claude/agents/shared/ (5 bloques) + .claude/agents/tiers/ (4 templates) +
.claude/agents/domains/ (8 packs). Agente final = tier[X] + domain[Y] + shared[*] + frontmatter.

AGENT REGISTRY AS CODE (Registro Central de Agentes)
agent-registry.json: 34 entries. Cada una: agent_id, codename, tier, domain, model, parent,
children[], skills: {core[], domain[], optional[]}, loc_budget, template_version, color.
Fuente unica de verdad para queries de jerarquia. CLI: node agent-query.js --tier=diamond
--domain=front retorna agentes matching. Consumido por: orchestrator dispatch, validator,
generator, dashboard. Reemplaza descripciones en prosa con datos queryables. Ejemplo parcial:
{"agent_id":"mais_front_one","codename":"front_1","tier":"diamond","domain":"front",
"model":"sonnet","parent":"mais_front_master","children":["mais_front_worker_one",
"mais_front_worker_two","mais_front_worker_three"],"loc_budget":90,"color":"blue"}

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

HERENCIA DE DoD (DoD Inheritance Model)
Items comunes de DoD heredados del tier template, no repetidos en cada agente:
  Emerald:  lint pass + syntax correct + output format valid. Validado por Diamond padre.
  Diamond:  code quality + tests pass + diff review + contract compliance.
  Master:   architectural coherence + contract integrity + domain health updated.
  Challenger: cross-domain alignment + strategic coherence + roadmap fit.
Cada agente solo declara DoD ADICIONAL unico a su dominio (2-3 items max). Ejemplo: Diamond
de QA anade "mutation score >= threshold" pero hereda "tests pass" del tier template Diamond.

ESTADOS DE CICLO DE VIDA (Agent Lifecycle States)
6 estados formales: idle | preflight | executing | validating | reporting | failed.
Heartbeat protocol (definido arriba) reporta estado actual, no solo alive/dead.
Transiciones validas: idle -> preflight -> executing -> validating -> reporting -> idle.
Cualquier estado puede transicionar a failed. Failed requiere intervencion del nivel superior.
Recovery diferenciado segun estado: stalled-in-executing -> reasignar tarea a otro agente.
stalled-in-validating -> re-ejecutar validacion. stalled-in-preflight -> verificar contexto.
Diamond/Master monitorizan estados de subordinados para activar Self-Healing Chains.


