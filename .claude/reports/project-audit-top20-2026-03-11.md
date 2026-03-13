# Auditoria Profunda E2E -> Top 20 Game Changers

Fecha: 2026-03-11
Scope ponderado: 70% framework / 30% producto
Horizonte: 90 dias
Regla de corte: solo cambios con efecto multiplicador real; se excluyeron mejoras cosmeticas, locales o de bajo impacto sistemico.

## Base de evidencia ejecutada

Comandos y resultados clave usados para esta auditoria:

- `cd webos && npm run check`
  Resultado: `svelte-check` encontro `0 errors` y `10 warnings`.
- `cd webos && npm run test:run`
  Resultado: `46` test files, `757` tests, todo verde.
- `cd agent-lab && npm run check`
  Resultado: TypeScript check verde.
- `cd agent-lab && npm test`
  Resultado: `4` test files, `26` tests, todo verde.
- `node .claude/core/test/runner.js --all`
  Resultado: fallo masivo en sandbox con `spawnSync /bin/sh EPERM` en suites criticas.
- `node .claude/core/scripts/hardening/script-usage-audit.js --output json`
  Resultado: `240` scripts, `80` huérfanos, `66` sin owner conocido.
- `node .claude/core/scripts/hardening/drift-detector.js --source .claude/commands --runtime .claude/core/scripts --output json`
  Resultado: `333` issues, `8` criticas por comandos que apuntan a runtime inexistente.
- `node .claude/core/scripts/hardening/framework-health.js --check scripts,drift,rules,cleancode,agent-eval,rsi --output text`
  Resultado: `0 findings`, `PASS`, contradiciendo los subchecks directos.
- `node .claude/core/scripts/hardening/agent-eval-autopilot.js --agent mais_cto --output json`
  Resultado: `globalAvg 67`, `criticalIssues 2`.
- `node .claude/core/scripts/hardening/rsi-loop.js --diagnose-only`
  Resultado: `mais_cto` con `grade B`, gaps altos, pero `judge.verdict = PASS`.

## Tesis ejecutivas

1. El problema central no es falta de features; es una crisis de verdad operativa. El framework declara health, drift control y quality gates, pero parte de sus verificadores no emiten resultados utilizables y el health consolidado puede dar falsos verdes.
2. El framework crecio mas rapido que su gobierno. Hay demasiados scripts, demasiados entrypoints y demasiados contratos documentales sin una fuente unica de verdad ejecutable.
3. La superficie privilegiada esta incrustada en capas de desarrollo y UI. `webos` y `agent-lab` mezclan dashboard, shell, filesystem, GitHub, Claude y bash en servidores de conveniencia con blast radius alto.
4. La autonomia actual es demasiado optimista para el nivel de riesgo que asume. El sistema puede editar y ejecutar con criterios de aceptacion debiles o semanticamente inconsistentes.
5. El repo no opera como monorepo real. Framework, `webos` y `agent-lab` evolucionan con pipelines, contratos y niveles de verificabilidad distintos.
6. La complejidad esta concentrada en unos pocos monolitos de backend privilegiado y paneles operacionales gigantes; eso reduce velocidad, dificulta auditoria y amplifica fallos.
7. Producto y framework estan demasiado acoplados al filesystem y a rutas locales del operador. Eso limita despliegue, portabilidad y la capacidad de endurecer seguridad de forma limpia.

## Top 20 Game Changers

### 1. Rehacer los quality gates para que fallen cerrado y consuman salidas estructuradas reales
Puntaje: 95/100

Problema estructural: el sistema de salud y release puede declarar `PASS` cuando los subcontroles reales estan fallando o no emiten evidencia util.

Causa raiz: varios verificadores de bajo nivel no imprimen JSON ni texto consumible, y `framework-health` confia en `tryParseJson(..., fallback feliz)` en vez de validar contrato de salida.

Sintomas y evidencia:
- `framework-health.js` usa fallbacks permisivos para `rules` y `cleancode`, por ejemplo `valid: true` y `pass: true` cuando no puede parsear salida (`.claude/core/scripts/hardening/framework-health.js:215-245`).
- `frontmatter-validator.js` construye `report` pero no hace `console.log(report)` ni en JSON ni en texto (`.claude/core/scripts/rules/validators/frontmatter-validator.js:140-170`).
- `cleancode-gate.js` construye `result` pero tampoco lo imprime; solo sale por `process.exit` (`.claude/core/scripts/rules/cleancode-gate.js:313-353`).
- Aun asi, el health consolidado devolvio `0 findings / PASS`, mientras `script-usage-audit` y `drift-detector` devolvieron decenas de incidencias reales.

Impacto negativo actual: la organizacion pierde su radar. Cualquier claim de hardening, production-readiness o release gate queda epistemicamente comprometido.

Por que es exponencial y no marginal: arreglar este punto cambia el sistema completo de toma de decisiones. Cada future cambio, fix o release pasa de apoyarse en "sensacion de salud" a evidencia ejecutable y bloqueante.

Arquitectura objetivo:
- Todo gate debe emitir un envelope estructurado unico: `gate_id`, `version`, `started_at`, `finished_at`, `status`, `findings[]`, `summary`, `evidence[]`, `producer`, `exit_policy`.
- El agregador consolidado no debe tener logica de "adivinar" el resultado; si un subgate no produce salida valida, el estado debe ser `BROKEN_GATE`, no `PASS`.
- El sistema debe distinguir explicitamente entre `PASS`, `FAIL`, `BROKEN_GATE` y `SKIPPED_BY_POLICY`; hoy todo lo que no parsea bien tiende a convertirse en silencio operativo.
- La salud del framework debe derivarse de contratos de salida verificables y no de convenciones implícitas de `stdout`.

Cambio concreto propuesto:
- Corregir primero los emisores defectuosos: `frontmatter-validator`, `cleancode-gate` y cualquier otro gate que hoy calcule `report/result` pero no lo imprima.
- Introducir una libreria comun de salida para gates, por ejemplo `emitGateResult(result, format)` y `emitGateFailure(error, policy)`, para evitar que cada script reimplemente `stdout/stderr/exit`.
- Reescribir `framework-health` para que valide tres cosas por cada subgate: `exitCode`, `schema de salida` y `consistencia interna`.
- Eliminar todos los fallbacks felices del agregador; si un subgate devuelve vacio o basura, el agregado debe bloquear.
- Agregar un `gate-of-gates` suite que rompa CI si cualquier gate no emite JSON valido o si un consolidado pasa con subgates fallidos.

Plan de implementacion sugerido:
- Fase A: estandarizar envelope y helper comun de salida.
- Fase B: migrar gates criticos (`rules`, `cleancode`, `drift`, `usage-audit`, `release-gate`, `framework-health`).
- Fase C: crear meta-tests de consistencia entre subgates y consolidadores.
- Fase D: publicar artefactos de salud en CI para que la decision sea auditable, no solo el exit code.

Criterios de aceptacion:
- `framework-health` no puede reportar `PASS` si algun subgate falla, no emite salida, o emite salida que no cumple schema.
- Cero gates criticos con `stdout` vacio cuando su contrato exige reporte.
- Paridad exacta entre findings consolidados y findings de subgates para los casos de prueba conocidos.
- CI debe subir el JSON consolidado y los JSON individuales de los subgates.

Metricas de exito:
- `0` falsos verdes en el suite de meta-validacion.
- `100%` de gates criticos con schema versionado y salida valida.
- `0` decisiones de release basadas solo en `exitCode` sin artefacto.
- Tiempo de diagnostico de fallos de gate reducido de "leer codigo" a "leer artefacto".

Dificultad: media
Riesgo: medio
Retorno: muy alto
Orden recomendado: dias 0-15; desbloquea casi todo el roadmap.

### 2. Sustituir el sistema markdown-first de comandos por un command registry compilado y validado contra runtime real
Puntaje: 93/100

Problema estructural: los slash commands viven en markdown y pueden referenciar scripts inexistentes sin que el contrato operativo se rompa hasta tarde.

Causa raiz: la documentacion actua como fuente primaria del contrato, pero no hay compilacion obligatoria hacia un registry ejecutable ni validacion de existencia en build time.

Sintomas y evidencia:
- `drift-detector` detecto `333` issues y `8` criticas por scripts runtime inexistentes.
- `mais_plan_creator.md` referencia `complexity-analyzer.js`, `dag-validator.js` y `agent-mapper.js` que no existen (`.claude/commands/mais_plan_creator.md:58,246-265,318-322`).
- `mais_prd_gen.md` referencia `qa-gates-mapper.js` inexistente (`.claude/commands/mais_prd_gen.md:165`).
- `mais_change.md` referencia `provider/change-provider.js` inexistente (`.claude/commands/mais_change.md:25`).

Impacto negativo actual: los comandos son menos confiables cuanto mas documentados parecen. Eso destruye la confianza del operador y genera deuda de soporte invisible.

Por que es exponencial y no marginal: mover de markdown libre a registry compilado elimina una clase entera de drift documental-runtime. Cada comando nuevo hereda validacion, versionado y tooling.

Cambio concreto propuesto: crear `commands.registry.(json|ts|toon)` generado desde definiciones estructuradas, validar existencia real de scripts/handlers en CI, generar markdown desde el registry y no al reves.

Dificultad: media-alta
Riesgo: medio
Retorno: muy alto
Orden recomendado: dias 0-20; depende del item 1.

### 3. Reducir drásticamente el sprawl de runtime con un portfolio de scripts gobernado por owner, estado y SLA
Puntaje: 91/100

Problema estructural: el framework opera sobre una cartera de scripts que ya excede la capacidad informal de gobierno.

Causa raiz: crecimiento aditivo sin poda sistematica, sin inventario ejecutable obligatorio y sin ownership enforceado.

Sintomas y evidencia:
- `script-usage-audit` reporto `240` scripts, `80` huérfanos y `66` sin owner conocido.
- La propia base contiene inventarios de scripts faltantes o huérfanos en `cleanup-orphans.js` (`.claude/core/scripts/maintenance/cleanup-orphans.js:80-115,142`), señal de que el problema es conocido pero no cerrado.
- El repo esta dominado por `.claude` (`1704` archivos) frente a `webos` (`220`) y `agent-lab` (`83`), confirmando que el costo cognitivo principal esta en el framework.

Impacto negativo actual: cada cambio toca una maraña de runtime parcial, sin saber con certeza que scripts siguen vivos, cuales son internos, cuales son legacy y cuales son deuda activa.

Por que es exponencial y no marginal: no es "limpiar archivos"; es reducir de forma programatica la entropia del sistema que sostiene todo el framework.

Cambio concreto propuesto: implantar un `runtime portfolio` con campos obligatorios (`owner`, `status`, `public_contract`, `consumers`, `tests`, `deprecation_date`), archivar o borrar scripts sin consumidor verificable, y bloquear nuevos scripts sin metadata y sin test de existencia.

Dificultad: alta
Riesgo: medio-alto
Retorno: muy alto
Orden recomendado: dias 0-30; se apoya en el registry del item 2.

### 4. Extraer el control plane privilegiado fuera de Vite plugins hacia un backend endurecido
Puntaje: 90/100

Problema estructural: `webos` expone filesystem, shell, GitHub y rutas de token audit desde plugins de Vite, mezclando UI y control plane privilegiado en la misma capa.

Causa raiz: el producto se construyo como desktop-in-browser de conveniencia local y fue absorbiendo capacidades operativas directamente en el dev server.

Sintomas y evidencia:
- `vite-fs-plugin.ts` expone `/api/fs/*`, `/api/shell/exec` y permite roots como `/home`, `/etc`, `/var`, `/usr`, `/opt`, `/root` (`webos/src/server/vite-fs-plugin.ts:27-30,84-87,159-239,345-390`).
- `vite-token-routes` escribe snapshots al store real del framework y permite `CORS: *` (`webos/src/api/token-routes.ts:214-245,325-338`).
- `vite-github-plugin.ts` mete integracion GitHub de control operacional dentro del servidor de Vite (`webos/src/server/vite-github-plugin.ts:1-180`).

Impacto negativo actual: el blast radius de un bug o abuso del frontend es desproporcionado; ademas se hace casi imposible endurecer seguridad, auditar permisos o desplegar por capas.

Por que es exponencial y no marginal: separar el control plane cambia la topologia de riesgo completa. Permite seguridad real, despliegue desacoplado, testing de backend y contratos estables.

Cambio concreto propuesto: mover FS/shell/GitHub/token-audit a un servicio backend dedicado con auth, capability scopes, auditoria y adapters tipados; dejar `webos` como cliente.

Dificultad: alta
Riesgo: alto
Retorno: muy alto
Orden recomendado: dias 0-45; programa estructural del trimestre.

### 5. Introducir autenticacion, capacidades y aislamiento de sesion para todos los endpoints privilegiados y terminales
Puntaje: 89/100

Problema estructural: la superficie privilegiada actual asume confianza local demasiado amplia.

Causa raiz: el modelo de seguridad es de "entorno de dev amistoso", pero las capacidades expuestas ya son de control operativo completo.

Sintomas y evidencia:
- `vite-fs-plugin` entrega el token CSRF por `GET /api/csrf-token` y luego permite escritura/borrado/exec sobre roots muy amplios (`webos/src/server/vite-fs-plugin.ts:275-299,321-390`).
- `vite-token-routes` habilita `Access-Control-Allow-Origin: *` y no usa CSRF para POST que persisten snapshots (`webos/src/api/token-routes.ts:214-245,335-338,369-372`).
- `agent-lab` expone `/ws/terminal` y crea un bash real por conexion (`agent-lab/server.js:687-709`).

Impacto negativo actual: el sistema esta demasiado cerca de convertir errores de UI o requests maliciosas en ejecucion local de alto privilegio.

Por que es exponencial y no marginal: no es endurecer un endpoint; es introducir un modelo de seguridad coherente para toda la plataforma local.

Cambio concreto propuesto: capability tokens por feature, auth de sesion para SSE/WS/POST, handshake firmado para terminal, roots por workspace y principio de least privilege por endpoint.

Dificultad: alta
Riesgo: medio-alto
Retorno: muy alto
Orden recomendado: dias 0-45; en paralelo con el item 4.

### 6. Rediseñar el pipeline RSI/benchmark para que sea evidence-gated, reversible y human-approved por defecto
Puntaje: 88/100

Problema estructural: el sistema puede diagnosticar gaps serios y aun asi autorizar flujo de mejora/autopatching con criterios demasiado laxos.

Causa raiz: la semantica de judgement y de pipeline privilegia "seguir iterando" sobre "bloquear cuando la evidencia no alcanza".

Sintomas y evidencia:
- `generateJudgement()` considera `PASS` mientras no exceda `maxHighGaps` y `maxTotalGaps`, aunque existan gaps altos (`.claude/core/scripts/hardening/rsi-domain.js:171-197`).
- `rsi-loop --diagnose-only` devolvio `grade B`, gap `sc` de `50` puntos y aun asi `judge.verdict = PASS`.
- `agent-lab` lanza RSI con `Read,Edit,Write,Bash` (`agent-lab/server.js:408-412,542-546`).
- `/api/rsi/patch/review` es un stub que siempre responde "manual review required" y no cierra un verdadero control humano (`agent-lab/server.js:419-431`).

Impacto negativo actual: la automatizacion puede editar artefactos sensibles con una nocion de "mejora" demasiado optimista e inconsistente.

Por que es exponencial y no marginal: endurecer este flujo mejora calidad, seguridad, confiabilidad y confianza operativa a la vez.

Cambio concreto propuesto: separar diagnostico, propuesta, simulacion, aprobacion y aplicacion; bloquear `PASS` si hay gaps altos no explicados; exigir benchmark comparativo, patch preview estructurado, rollback verificable y aprobacion humana para cualquier mutacion.

Dificultad: alta
Riesgo: alto
Retorno: muy alto
Orden recomendado: dias 0-30; depende de los items 1 y 9.

### 7. Convertir el repo en un monorepo real con build/test/release graph para framework, webos y agent-lab
Puntaje: 86/100

Problema estructural: el repositorio contiene varios productos/sistemas pero no los gobierna como un portfolio tecnico integrado.

Causa raiz: hay varios `package.json` y pipelines separados, sin workspace root, sin grafo de dependencias y sin CI transversal.

Sintomas y evidencia:
- El `package.json` raiz solo define `build:webos`; no orquesta `agent-lab` ni los subproyectos del framework.
- `test.yml` instala deps raiz, corre el runner del framework y build de `webos`, pero no ejecuta `agent-lab` (`.github/workflows/test.yml:1-102`).
- `agent-lab` tiene checks y tests propios, pero estan fuera del pipeline raiz (`agent-lab/package.json:1-28`).

Impacto negativo actual: CI parcial, drift entre subproductos, tiempos de feedback desiguales y release readiness imposible de afirmar para el repo completo.

Por que es exponencial y no marginal: un monorepo real permite gobernar dependencias, pipelines, ownership y cambios transversales con una sola topologia.

Cambio concreto propuesto: adoptar workspaces y un build graph (`pnpm`/`npm workspaces` + `turbo`/`nx`), con tasks declarativas para framework, `webos`, `agent-lab`, y CI selectiva por cambios.

Dificultad: media-alta
Riesgo: medio
Retorno: alto
Orden recomendado: dias 15-45.

### 8. Hacer verificable el framework en entornos restringidos: runner shellless, fixtures deterministas y cero dependencia accidental de `/bin/sh`
Puntaje: 85/100

Problema estructural: la verificacion local del framework es fragil y depende demasiado de shell commands construidos como string.

Causa raiz: el runner y muchas suites usan `execSync()` con strings y `shell:true`, lo que aumenta fragilidad, acopla a entorno y reduce portabilidad.

Sintomas y evidencia:
- El runner raiz ejecuta cada suite con `execSync(\`node ...\`)` (`.claude/core/test/runner.js:475-496`), lo que en sandbox dio `spawnSync /bin/sh EPERM`.
- Hay suites que usan `shell: true`, por ejemplo `dev-team-scripts.test.js` (`.claude/core/test/dev_team/dev-team-scripts.test.js:47`).
- El resultado observado fue fallo masivo del runner raiz mientras `webos` y `agent-lab` si validaron correctamente con sus runners nativos.

Impacto negativo actual: la principal prueba del framework no es robusta fuera del entorno ideal. Eso frena adopcion, debugging y cualquier automatizacion segura.

Por que es exponencial y no marginal: convertir la verificacion en deterministicamente portable hace que cada desarrollador y cada CI vea la misma realidad.

Cambio concreto propuesto: migrar runner y suites a `spawnSync/execFile` sin shell, fixtures in-memory, helpers para temp dirs y perfiles de ejecución por entorno.

Dificultad: media
Riesgo: medio
Retorno: alto
Orden recomendado: dias 0-30; apalanca el item 7.

### 9. Establecer un contrato canonico de evaluacion, benchmark, scoring y verdict
Puntaje: 84/100

Problema estructural: el sistema de evaluacion mezcla multiples shapes y semanticas, lo que obliga a normalizaciones ad hoc y puede producir decisiones incoherentes.

Causa raiz: cada modulo fue agregando su propio esquema (`agents`, `scores`, `diagnoses`, `history`, `task_score`, `total`) sin un modelo comun versionado.

Sintomas y evidencia:
- `agent-lab` normaliza `diagnoses` a `agents` porque la UI espera otra forma (`agent-lab/server.js:321-324`).
- `App.svelte` mezcla benchmark, diagnosis, pipeline, trends e history con varios contratos heterogeneos (`agent-lab/src/App.svelte:1-260`).
- `agent-eval-autopilot` devolvio `globalAvg 67`, mientras `rsi-loop` trató el mismo caso como `grade B` con `PASS`, mostrando semanticas distintas para evaluar "suficientemente bueno".

Impacto negativo actual: los dashboards, pipelines y gates pueden hablar de la misma entidad con significados distintos.

Por que es exponencial y no marginal: un contrato unico elimina traducciones, reduce errores silenciosos y permite gobernar toda la cadena de evaluacion con una sola semantica.

Cambio concreto propuesto: definir `EvaluationResult v1`, `Diagnosis v1`, `PatchProposal v1`, `GateDecision v1`, `HistoryEntry v1`; versionar schemas y bloquear consumidores que no los respeten.

Dificultad: media-alta
Riesgo: medio
Retorno: alto
Orden recomendado: dias 0-30; depende del item 1.

### 10. Desacoplar framework y producto de rutas locales del repo y del home del operador
Puntaje: 83/100

Problema estructural: varias piezas asumen layout local concreto del filesystem y del repo.

Causa raiz: la arquitectura actual usa descubrimiento de raiz por walking del repo, globals runtime y rutas absolutas del usuario como mecanismo de acoplamiento.

Sintomas y evidencia:
- `webos` hace fetch de `/api/system/mais-root` y almacena `window.WEBOS_ROOT` para operar (`webos/src/main.ts:9-19`).
- `agent-lab` hardcodea `CLAUDE_BIN = '/home/eco-user/.local/bin/claude'` y resuelve project root buscando `.claude` (`agent-lab/server.js:37-45`).
- `token-routes` y otros plugins hacen `require.resolve('../../.claude/...')` y usan `process.cwd()` como raiz implicita (`webos/src/api/token-routes.ts:225-227,268-275`).

Impacto negativo actual: despliegue frágil, testing acoplado a maquina local, y dificultad para convertir el producto en un sistema endurecible o distribuible.

Por que es exponencial y no marginal: desacoplar rutas permite separar producto, backend y framework, lo que habilita despliegue real y seguridad coherente.

Cambio concreto propuesto: introducir discovery/config explicito por entorno, injection de paths, service manifests y un `workspace context` tipado en vez de globals y rutas hardcoded.

Dificultad: media-alta
Riesgo: medio
Retorno: alto
Orden recomendado: dias 15-45.

### 11. Sustituir la orquestacion sync basada en `spawn/execSync` por jobs, workers y cola con provenance
Puntaje: 82/100

Problema estructural: varios flujos largos se ejecutan sincronicamente dentro del servidor HTTP, mezclando request handling con procesos costosos y control de estado.

Causa raiz: se priorizo velocidad de implementacion con `spawn` y `execSync` incrustados en endpoints.

Sintomas y evidencia:
- `/api/eval/run`, `/api/rsi/run`, `/api/benchmark/real` y `/api/pipeline/run` lanzan Claude o benchmarks desde el request handler (`agent-lab/server.js:326-442,446-650`).
- El pipeline hace benchmarks, diagnosis, patching y re-eval dentro de un `while` en el request lifecycle (`agent-lab/server.js:452-650`).

Impacto negativo actual: bloqueo operativo, dificultad para cancelar/reintentar, estados inconsistentes y trazabilidad incompleta.

Por que es exponencial y no marginal: pasar a jobs desacopla UX de ejecucion, mejora robustez y permite observabilidad, timeouts, retries y permisos finos.

Cambio concreto propuesto: crear un job orchestrator con store de estado, workers dedicados por tipo (`benchmark`, `rsi`, `eval`, `terminal`) y event stream derivado del job store.

Dificultad: alta
Riesgo: medio-alto
Retorno: alto
Orden recomendado: dias 30-60; depende de 4, 5 y 9.

### 12. Eliminar los endpoints y paneles de “exito ficticio” y convertirlos en operaciones verificables de verdad
Puntaje: 81/100

Problema estructural: parte del sistema responde como si una operacion existiera aunque aun sea un stub o un mock.

Causa raiz: se priorizo UX/dashboarding antes que operacion real end-to-end.

Sintomas y evidencia:
- `handleRunNow()` devuelve `Audit triggered successfully` pero no dispara ninguna auditoria (`webos/src/api/token-routes.ts:300-318`).
- `handleAuditStatus()` en el mismo plugin declara scheduler state mockeado (`webos/src/api/token-routes.ts:190-197`).
- `/api/rsi/patch/review` es un stub permanente (`agent-lab/server.js:419-431`).

Impacto negativo actual: el operador no puede distinguir claramente entre capacidad real, stub o placebo operativo.

Por que es exponencial y no marginal: la confianza del sistema operativo depende de que cada boton represente trabajo real o diga explicitamente que no existe.

Cambio concreto propuesto: prohibir endpoints mock en superficies operativas; exigir estados `not_implemented`, `simulated`, `executing`, `verified`, con contratos y badges visibles en UI.

Dificultad: media
Riesgo: bajo
Retorno: alto
Orden recomendado: dias 0-30.

### 13. Fragmentar los monolitos de backend privilegiado en modulos de capacidad con contracts tipados
Puntaje: 80/100

Problema estructural: varias piezas criticas concentran demasiadas responsabilidades en archivos gigantes.

Causa raiz: crecimiento por acumulacion de features sin rediseño de bounded contexts.

Sintomas y evidencia:
- `vite-fs-plugin.ts` tiene `1294` lineas.
- `agent-lab/server.js` concentra API, SSE, PTY, benchmark, pipeline y static serving en un unico archivo.
- `token-routes.ts` tiene `403` lineas y mezcla tendencias, snapshots, file ages, scheduler y CORS.

Impacto negativo actual: blast radius alto, testabilidad costosa, cambios lentos y auditorias mas caras.

Por que es exponencial y no marginal: modularizar el backend privilegiado reduce simultaneamente complejidad, riesgo y costo de cambio.

Arquitectura objetivo:
- Cada capacidad privilegiada debe vivir en su propio modulo con cuatro capas: `router/handler`, `schema DTO`, `policy/authorization`, `service/adapter`.
- Ningun archivo deberia mezclar a la vez routing, validacion, policy, business logic, filesystem y broadcasting de eventos.
- Las dependencias privilegiadas deben ser explicitas. Un modulo de `filesystem` no debe conocer `SSE`, `terminal` o `benchmark history`; solo su contrato y sus adapters.
- La capa de entrada debe estar tipada y versionada: request DTO, response DTO, error DTO y metadata de permisos.

Cambio concreto propuesto:
- Partir `vite-fs-plugin` en modulos de `filesystem-read`, `filesystem-write`, `shell-exec`, `system-info`, `plans`, `sessions`.
- Partir `agent-lab/server.js` en `eval-api`, `rsi-api`, `benchmark-api`, `pipeline-api`, `events-gateway`, `pty-gateway`, `static-app`.
- Partir `token-routes` en `trends`, `snapshots`, `file-age`, `scheduler-status`.
- Introducir un `CapabilityContext` tipado con `request_id`, `actor`, `scope`, `workspace_root`, `policy_verdict`, `logger`.
- Forzar que todo handler retorne `Result<T, CapabilityError>` o equivalente, en vez de escribir respuestas mezclando logica de negocio y HTTP.

Plan de implementacion sugerido:
- Paso 1: extraer schemas y errores compartidos sin mover comportamiento.
- Paso 2: extraer services puros por capacidad.
- Paso 3: mover policy checks y observabilidad a middlewares dedicados.
- Paso 4: dejar los plugins/servers como "composition root" muy delgados.
- Paso 5: reescribir tests para validar capacidades por separado y no solo por archivo monolitico.

Criterios de aceptacion:
- Ningun modulo privilegiado >300 LOC salvo adapters de compatibilidad temporales.
- Cero handlers que hagan parsing, policy, IO y serializacion en la misma funcion.
- Cada capacidad debe tener su propio set de tests y su propio contrato tipado.
- Los errores deben salir con codigos estables por capability, no con strings ad hoc.

Metricas de exito:
- Reduccion del LOC de los archivos privilegiados top 5 en al menos 50%.
- Tiempo medio de cambio en `filesystem`, `pipeline` y `terminal` reducido al no tocar zonas laterales.
- Cobertura de tests por capability, no solo cobertura agregada del archivo legado.
- Disminucion del numero de regresiones cruzadas entre features no relacionadas.

Dificultad: media-alta
Riesgo: medio
Retorno: alto
Orden recomendado: dias 30-60; depende del item 4.

### 14. Re-arquitecturar el dashboard operacional en bounded contexts y data loaders separados
Puntaje: 78/100

Problema estructural: el frontend operacional esta dominado por paneles muy grandes que mezclan view state, data orchestration y negocio.

Causa raiz: el dashboard crecio por agregacion de widgets/paneles sin dividir entre dominio, estado y presentacion.

Sintomas y evidencia:
- `GithubPanel.svelte` tiene `1063` lineas; `PlanList.svelte` `1004`; `CleanCodePanel.svelte` `685`; `AgentObservatory.svelte` `458`.
- `svelte-check` detecto warnings de reactividad capturada en `PlanList.svelte` y `MaisDashboard.svelte`, señal de complejidad no trivial.

Impacto negativo actual: cada cambio en UX operacional cuesta mas de lo debido y aumenta el riesgo de regresiones reactivas.

Por que es exponencial y no marginal: dividir por bounded contexts mejora mantenibilidad, performance y capacidad de evolucionar el producto sin rehacerlo completo.

Arquitectura objetivo:
- El dashboard debe tener tres niveles claros: `domain loaders`, `orchestrators/containers`, `presentational panels`.
- Ningun panel visual debe hacer al mismo tiempo fetch, polling, normalizacion, derivacion de metricas y render complejo.
- Los dominios operacionales deben estar separados: `plans`, `github`, `agent observability`, `memory`, `economics`, `alerts`, `benchmarks`.
- La reactividad debe depender de stores o loaders tipados, no de copias locales manuales y efectos que re-sincronizan estado.

Cambio concreto propuesto:
- Extraer un loader por dominio que resuelva fetch, refresh, cache, normalizacion y estados `idle/loading/error/ready`.
- Convertir paneles gigantes en composiciones de widgets pequenos: tabla/lista, encabezado de estado, acciones, empty-state, error-state, inspector lateral.
- Introducir `view models` tipados para que la UI no trabaje contra payloads crudos de API.
- Mover reglas de negocio visuales fuera del componente Svelte cuando no sean puramente presentacionales.
- Reducir `MaisDashboard.svelte` a composition shell, routing interno y layout.

Plan de implementacion sugerido:
- Fase 1: identificar 5 bounded contexts fijos y mover sus fetchers a loaders dedicados.
- Fase 2: convertir `GithubPanel` y `PlanList` en pilotos de la nueva arquitectura.
- Fase 3: introducir libreria interna de estados operativos (`loading`, `empty`, `stale`, `error`, `refreshing`).
- Fase 4: homogeneizar widgets y shared visual primitives.

Criterios de aceptacion:
- Ningun panel nuevo puede mezclar networking y render sin pasar por loader/store.
- Los componentes top del dashboard deben bajar por debajo de ~250-300 LOC.
- `svelte-check` debe quedar sin warnings de captura de reactividad en las areas refactorizadas.
- Cada bounded context debe poder probarse con fixtures de datos sin mockear todo el dashboard.

Metricas de exito:
- Menos LOC y menos branching en los paneles de mayor churn.
- Menor tiempo para agregar un nuevo panel o cambiar una fuente de datos existente.
- Menor numero de regresiones UI causadas por cambios de shape en APIs.
- Performance percibida mejor por granularidad de refresh y render selectivo.

Dificultad: media
Riesgo: medio
Retorno: medio-alto
Orden recomendado: dias 45-90.

### 15. Introducir un modelo de datos versionado para memory, reports, history y snapshots
Puntaje: 77/100

Problema estructural: la persistencia operativa se apoya en JSON y JSONL ad hoc, con escrituras directas y schemas informales.

Causa raiz: se optimizo velocidad de evolucion sobre estabilidad del modelo de datos.

Sintomas y evidencia:
- `appendHistory()` agrega snapshots en `history.jsonl` sin schema version (`agent-lab/server.js:50-73`).
- El pipeline escribe `rsi-history.json` directamente desde el request handler (`agent-lab/server.js:607-646`).
- El framework declara multiples memorias y reportes JSON (`.claude/CLAUDE.md:59-65`) sin un registry central de schemas versionados.

Impacto negativo actual: migraciones dolorosas, analytics fragiles, riesgo de corrupcion silenciosa y consumidores acoplados a formatos implícitos.

Por que es exponencial y no marginal: un data model estable permite evolucionar automation, dashboards y reporting sin romper toda la cadena.

Arquitectura objetivo:
- Mantener storage file-backed en esta ventana de 90 dias, pero volverlo gobernable: cada documento debe tener `schema`, `version`, `producer`, `generated_at`, `data`.
- Ninguna escritura operativa debe ir directo a disco sin pasar por un repositorio o adapter que valide schema y haga atomic write.
- Memory, reports, history y snapshots deben pertenecer a un registry comun de schemas con compatibilidad explicita.
- Los consumidores no deben leer "lo que haya" en JSON, sino un tipo versionado y migrable.

Cambio concreto propuesto:
- Definir schemas versionados para al menos: `agentMemory`, `frameworkMemory`, `maisMemory`, `rsi-history`, `benchmark history`, `eval reports`, `token snapshots`, `trend aggregates`.
- Crear un `schema registry` en el repo con validadores y migradores.
- Introducir adapters de lectura/escritura: `MemoryRepository`, `HistoryRepository`, `ReportRepository`, `SnapshotRepository`.
- Reemplazar `appendFileSync` y `writeFileSync` dispersos por operaciones con versionado, atomicidad y checksum opcional.
- Incluir compatibilidad de lectura para formatos legacy mientras se completa la migracion.

Plan de implementacion sugerido:
- Fase 1: inventario completo de todos los artefactos JSON/JSONL que el framework produce o consume.
- Fase 2: elegir schemas `v1` y escribir validadores + migradores `legacy -> v1`.
- Fase 3: encapsular todas las escrituras nuevas detras de repositories.
- Fase 4: migrar dashboards y pipelines para que lean solo schemas registrados.

Decisiones de diseño recomendadas:
- No migrar todavia a SQLite o base de datos generalista; primero estabilizar contrato y ownership del dato.
- Usar JSON schema o Zod como fuente de verdad y generar validadores desde alli.
- Tratar JSONL solo como formato de append log si cada linea tambien va envelopeada y versionada.

Criterios de aceptacion:
- Cero escrituras nuevas a archivos operativos fuera de repositories versionados.
- Todo artefacto operativo debe declarar `schema` y `version`.
- Debe existir un comando o suite que valide compatibilidad de todos los artefactos persistidos.
- Las migraciones deben ser deterministas y reversibles cuando aplique.

Metricas de exito:
- Reduccion de errores por shape mismatch entre productores y consumidores.
- Capacidad de leer datos viejos tras cambios de formato sin tocar UI ni pipelines.
- Menor costo de agregar nuevas metricas o campos a reports/histories.
- Menor riesgo de corrupcion por escrituras concurrentes o parciales.

Dificultad: media-alta
Riesgo: medio
Retorno: medio-alto
Orden recomendado: dias 30-75; depende del item 9.

### 16. Brokerizar integraciones externas y secretos detras de boundaries explicitos
Puntaje: 76/100

Problema estructural: GitHub, Claude y otras integraciones atraviesan varias capas del sistema sin un boundary operativo unico.

Causa raiz: integraciones añadidas donde hacian falta, no donde arquitectonicamente debian vivir.

Sintomas y evidencia:
- `vite-github-plugin.ts` carga clientes GitHub directamente en el servidor de Vite (`webos/src/server/vite-github-plugin.ts:1-180`).
- `agent-lab` hardcodea la ubicacion del binario Claude y elimina `CLAUDECODE` para saltarse el guard de nesting (`agent-lab/server.js:31-45`).
- `CLAUDE.md` centraliza secretos en `settings.local.json`, pero el acceso operativo a integraciones esta distribuido (`.claude/CLAUDE.md:31-45`).

Impacto negativo actual: seguridad difusa, testing dificil, mayor acoplamiento y mas puntos para errores de configuracion.

Por que es exponencial y no marginal: un integration broker baja el costo de todas las integraciones actuales y futuras, y endurece secretos y permisos.

Cambio concreto propuesto: crear servicios de integracion dedicados (`claude-runner`, `github-broker`, `telegram-broker`) con interfaces tipadas, capability scopes y policy enforcement central.

Dificultad: alta
Riesgo: medio-alto
Retorno: medio-alto
Orden recomendado: dias 30-75; depende de 4 y 5.

### 17. Migrar definiciones de agentes de markdown libre a manifests schema-backed con prompts compilados
Puntaje: 75/100

Problema estructural: los agentes son artefactos markdown editables y evaluables, pero no hay un formato operacional mas riguroso entre definicion, benchmark y patching.

Causa raiz: los agentes nacieron como prompts humanos, no como artefactos compilables con schema estricto y build pipeline.

Sintomas y evidencia:
- `agent-lab` pipeline hace backup y edita directamente `.claude/agents/<agent>.md` (`agent-lab/server.js:517-576`).
- La evaluacion de agentes depende de scripts heurísticos (`agent-eval-autopilot.js`, `agent-benchmark-runner.js`) y el propio repo contiene reportes que ya detectan divergencia de budgets y specs.

Impacto negativo actual: dificil garantizar contratos estables, diff semanticamente significativos y migraciones seguras.

Por que es exponencial y no marginal: convertir agentes en manifests compilables habilita tooling, linting, diffing semantico y evaluacion mas confiable.

Arquitectura objetivo:
- La fuente de verdad del agente deja de ser el markdown libre y pasa a ser un manifest schema-backed.
- El markdown final sigue existiendo, pero como artefacto compilado para runtime humano/legacy, no como fuente primaria de datos.
- Benchmark, lint, budgets, tools, tiers, routing y constraints deben leerse desde el manifest y no inferirse por heuristica textual siempre que sea posible.
- Los cambios automaticos deben editar un AST o modelo estructurado, no texto markdown arbitrario.

Cambio concreto propuesto:
- Definir un `agent manifest` con campos minimos obligatorios: identidad, tier, model, tools, skills, routing, hard rules, output contract, benchmark profile, token budget, escalation policy, evidence policy.
- Elegir un formato fuente concreto; para este repo tiene sentido usar `.toon` o JSON schema-backed por consistencia con el framework. La recomendacion operativa es `.toon` como source y markdown compilado como target.
- Compilar desde el manifest:
  - markdown/prompt final compatible con el runtime actual,
  - index machine-readable,
  - benchmark profile,
  - lint report,
  - diff semantico.
- Mantener una capa de compatibilidad temporal para agentes legacy mientras dura la migracion.

Plan de implementacion sugerido:
- Fase 1: definir schema `agent-manifest v1` y compilador `manifest -> markdown`.
- Fase 2: migrar 3-5 agentes piloto de alto valor (`mais_cto`, algun master, algun diamond, algun emerald).
- Fase 3: adaptar `agent-eval-autopilot` y `agent-benchmark-runner` para leer primero el manifest.
- Fase 4: prohibir nuevos agentes markdown-only.
- Fase 5: mover el patching automatico desde texto libre a operaciones estructuradas sobre manifest.

Beneficios sistemicos concretos:
- Diff semantico: se puede ver si cambio tools, routing, hard rules o benchmark profile, y no solo lineas de markdown.
- Migracion segura: budgets, tiers y contratos dejan de depender de regex y heuristicas.
- Benchmark mas fiable: los checks pueden comparar runtime contra contratos declarados estructuralmente.
- Menor riesgo de que un autopatcher rompa formato, frontmatter o semantica transversal.

Criterios de aceptacion:
- Los agentes piloto deben poder compilar markdown byte-for-byte suficientemente equivalente para el runtime actual.
- Benchmark y lint deben poder correr usando solo el manifest en los agentes migrados.
- Ningun cambio automatico debe editar markdown directamente para los agentes migrados.
- Debe existir un diff semantico legible entre dos manifests de agente.

Metricas de exito:
- % de agentes migrados al nuevo formato.
- % de evaluacion de agente que deja de depender de heuristica textual.
- Caida en errores de formato/frontmatter por ediciones automaticas.
- Menor tiempo para crear, migrar o corregir agentes complejos.

Dificultad: alta
Riesgo: alto
Retorno: medio-alto
Orden recomendado: dias 45-90; depende de 2, 9 y 15.

### 18. Separar framework y showcase apps en paquetes con ownership y ciclo de vida distintos
Puntaje: 74/100

Problema estructural: el mismo repo intenta ser framework operativo, producto `webos` y laboratorio `agent-lab`.

Causa raiz: se consolidaron verticalmente artefactos con naturalezas distintas sin definir frontera de producto ni de ownership.

Sintomas y evidencia:
- Distribucion de archivos muy sesgada: `.claude` domina el repo por margen amplio.
- `webos` y `agent-lab` dependen directamente de piezas del framework via paths relativos y acceso directo a `.claude`.

Impacto negativo actual: prioridades mezcladas, deuda transferida de framework a producto y dificultad para afirmar "production ready" para algo concreto.

Por que es exponencial y no marginal: separar los paquetes permite gobernar roadmap, versionado y riesgos por producto real.

Cambio concreto propuesto: definir paquetes internos distintos (`mais-framework-core`, `mais-webos-app`, `mais-agent-lab`) con contracts de dependencia claros y ownership separado.

Dificultad: media-alta
Riesgo: medio
Retorno: medio-alto
Orden recomendado: dias 45-90; se apoya en 7 y 10.

### 19. Convertir lifecycle, deprecation y certificacion en policy-as-code
Puntaje: 73/100

Problema estructural: el sistema detecta drift, missing runtime y huérfanos, pero no los convierte sistematicamente en politicas de bloqueo o archivado.

Causa raiz: la deteccion existe; la gobernanza coercitiva no.

Sintomas y evidencia:
- `cleanup-orphans.js` ya enumera scripts faltantes/huerfanos prioritarios pero el repo sigue referenciandolos (`.claude/core/scripts/maintenance/cleanup-orphans.js:80-115,142`).
- `README.md` sigue hablando de quality gates y production readiness mientras el health consolidado puede ocultar fallos reales (`README.md:79,444-449`).

Impacto negativo actual: deuda conocida que no caduca, certificaciones que no se invalidan solas y degradacion lenta pero acumulativa.

Por que es exponencial y no marginal: convertir reglas de lifecycle en codigo hace que el sistema se defienda solo contra recaidas.

Arquitectura objetivo:
- Cada artefacto operativo relevante debe tener lifecycle explicito: `proposed`, `active`, `deprecated`, `archived`, `removed`.
- La deprecacion no puede ser un comentario ni una convencion oral; debe tener fecha, owner, reemplazo, deadline y regla de enforcement.
- La certificacion (`production-ready`, health badge, release-ready) debe ser un artefacto con TTL y prerequisitos verificables, no un claim permanente en docs.
- Las politicas deben ejecutarse automaticamente en CI y en validaciones locales, no depender de que alguien recuerde mirarlas.

Cambio concreto propuesto:
- Definir policies ejecutables para al menos estos casos:
  - `missing_runtime_reference`
  - `unknown_owner`
  - `orphan_script_age > threshold`
  - `deprecated_but_still_referenced`
  - `stub_on_operational_surface`
  - `certification_expired`
  - `gate_without_evidence`
  - `public_contract_without_tests`
- Asociar a cada policy una severidad y una accion: `warn`, `block`, `archive-candidate`, `remove-candidate`.
- Emitir decisiones de policy como artefactos estructurados, no solo como logs.
- Integrar el resultado de policy engine con badges, docs generadas y workflows.

Diseño operativo recomendado:
- Los manifests/registries de los items `1`, `2` y `3` se convierten en input del policy engine.
- Toda certificacion debe incluir:
  - fecha de emision,
  - fecha de expiracion,
  - suites requeridas,
  - gates requeridos,
  - evidencia adjunta,
  - hash/version del estado certificado.
- Si la evidencia expira o cambia el estado del repo, la certificacion debe invalidarse automaticamente.

Plan de implementacion sugerido:
- Fase 1: definir catalogo de policies y mapping de severidad/accion.
- Fase 2: enchufar el policy engine a drift, usage-audit, health y release-gate.
- Fase 3: introducir reporte consolidado de lifecycle por artifact type.
- Fase 4: bloquear en CI los casos mas peligrosos y dejar los demas en modo advisory temporal.

Criterios de aceptacion:
- Ninguna referencia a runtime faltante puede llegar a `active`.
- Ninguna certificacion puede seguir vigente si su evidencia esta vencida o su prerequisito ya no pasa.
- Los artefactos `deprecated` no pueden seguir en rutas publicas sin policy exception explicita.
- El reporte de lifecycle debe responder de forma determinista: que esta activo, que esta muriendo, que debe archivarse y por que.

Metricas de exito:
- Reduccion sostenida de scripts huerfanos y referencias rotas.
- `0` certificaciones vencidas mostradas como vigentes.
- `0` stubs operativos sin bandera visible y policy registrada.
- Menor tiempo entre deteccion de deuda y accion de bloqueo/archivo.

Dificultad: media
Riesgo: bajo-medio
Retorno: medio-alto
Orden recomendado: dias 30-90; depende de 1, 2 y 3.

### 20. Exigir provenance y observabilidad obligatoria para cada decision automatica, patch y gate
Puntaje: 72/100

Problema estructural: el sistema dice ser evidence-driven, pero no toda decision automatica deja rastro explicito y verificable.

Causa raiz: la observabilidad se implemento como salida o reporte accesorio, no como contrato obligatorio de cada automatismo.

Sintomas y evidencia:
- El pipeline `agent-lab` agrega algo de history, pero la cadena completa `benchmark -> diagnosis -> patch -> gate -> rollback/accept` no queda normalizada en un ledger unico (`agent-lab/server.js:456-646`).
- Algunos scripts criticos ni siquiera emiten su propio reporte estructurado (`frontmatter-validator`, `cleancode-gate`).

Impacto negativo actual: debugging caro, postmortems incompletos y baja auditabilidad de la autonomia.

Por que es exponencial y no marginal: provenance transversal reduce MTTR, mejora confianza y convierte cada automatismo en una capacidad operable de verdad.

Cambio concreto propuesto: ledger de automatizacion con `decision_id`, inputs, outputs, evidence refs, actor, permisos, verdict, rollback status y hash del artefacto tocado.

Dificultad: media
Riesgo: bajo-medio
Retorno: medio-alto
Orden recomendado: dias 45-90; depende de 9, 11 y 15.

## Roadmap de ejecucion en tres oleadas

### 0-30 dias

- Rehacer quality gates y meta-tests de gates (`1`).
- Compilar registry de comandos y bloquear referencias a runtime inexistente (`2`).
- Lanzar portfolio de scripts con owners/estado/SLA y poda inicial (`3`).
- Endurecer RSI y pipeline con approval real, rollback fuerte y criterios fail-closed (`6`).
- Hacer shellless el runner y las suites mas criticas (`8`).
- Definir contrato canonico de evaluacion/scoring/verdict (`9`).
- Eliminar endpoints de exito ficticio y señalizar stubs (`12`).

### 31-60 dias

- Extraer control plane privilegiado a backend endurecido (`4`).
- Añadir auth/capabilities/session isolation en HTTP/SSE/WS (`5`).
- Convertir el repo en monorepo real con CI transversal (`7`).
- Desacoplar paths y contexto de runtime del layout local (`10`).
- Sustituir orquestacion sync por job queue/workers (`11`).
- Descomponer backend privilegiado por capacidades (`13`).
- Introducir schemas versionados de history/report/memory (`15`).
- Activar policy-as-code para drift/lifecycle (`19`).

### 61-90 dias

- Re-arquitectura del dashboard operacional por bounded contexts (`14`).
- Brokerizacion de integraciones externas y secretos (`16`).
- Manifests schema-backed para agentes y prompts compilados (`17`).
- Separacion framework vs showcase apps en paquetes con ownership distinto (`18`).
- Ledger de provenance y observabilidad obligatoria (`20`).

## Matriz de dependencias

| Programa | Desbloquea |
|---|---|
| `1. Gates veraces` | `2`, `6`, `9`, `19`, `20` |
| `2. Command registry` | `3`, `17`, `19` |
| `3. Portfolio de scripts` | `7`, `19` |
| `4. Backend endurecido` | `5`, `11`, `13`, `16` |
| `5. Auth/capabilities` | `11`, `16` |
| `6. RSI evidence-gated` | `17`, `20` |
| `7. Monorepo real` | `8`, `14`, `18` |
| `9. Contrato canonico de evaluacion` | `6`, `11`, `15`, `20` |
| `10. Desacople de paths` | `4`, `18` |
| `11. Jobs/workers` | `20` |
| `15. Data model versionado` | `17`, `20` |

## Juicio final

Si solo se ejecutan estas 20 mejoras, el proyecto cambiaria materialmente en 90 dias por cinco razones:

1. Pasaria de un framework con salud declarativa a uno con salud demostrable.
2. Reduciria radicalmente el riesgo operativo de su superficie privilegiada.
3. Convertiria la autonomia actual en una autonomia gobernable.
4. Haria al repo verificable y desplegable como sistema, no como coleccion de artefactos.
5. Bajaria el costo de cambio futuro al atacar las causas raiz y no solo sus sintomas.

La conclusion mas dura es tambien la mas util: el mayor riesgo hoy no es que falten capacidades; es que el sistema actual puede exagerar su propia robustez. El trimestre debe usarse para recuperar verdad operativa, reducir blast radius y poner bajo gobierno la autonomia que ya existe.
