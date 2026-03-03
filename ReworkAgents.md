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

