# Survey Flows -- mais-agent-studiov2 v2.0.0

Interactive survey definitions for each mode.
Load this file when skill invoked without explicit mode or with incomplete args.
STUDIO is the default entry point for all ambiguous invocations.

---

## CREATE_SURVEY

Ask in order. Stop when all required fields collected. Skip optional if user is in a hurry.

| Q# | Question | Required | Notes |
|----|----------|----------|-------|
| C1 | "Dominio del agente? (back/front/qa/security/ops_docs/styles/tech_excell/research)" | YES | Affects model, color, benchmark tasks |
| C2 | "Tier? (challenger/master/diamond/emerald)" | YES | Affects model, token budget, required sections |
| C3 | "Nombre del agente? (snake_case, ej: mais_back_specialist)" | YES | Check for conflicts with existing agents |
| C4 | "Responsabilidad principal en una frase?" | YES | Becomes the Goal line |
| C5 | "Skills a adjuntar? (separadas por coma, o 'default')" | NO | Default: domain-standard skills |
| C6 | "Tools necesarias? (o 'standard')" | NO | Default: Read,Edit,Write,Grep,Glob,Bash |
| C7 | "Reglas Must Not especificas para este agente?" | NO | Domain AP codes added automatically |
| C8 | "Ejecutar benchmark extendido tras la creacion? (si/no)" | NO | Smoke benchmark es obligatorio siempre; esto controla el benchmark completo |

Decision gates before generating:
- Model/tier mismatch: WARN before generating. "Tier X normalmente usa modelo Y. Confirmar Z?"
- Name conflict with existing agent: show conflict. "El agente <name> ya existe. Sobreescribir?"
- Tier=challenger + model=haiku: BLOCK. Cannot proceed without correction.
- CREATE always runs smoke benchmark before marking success. No opt-out.

---

## CORRECT_SURVEY

| Q# | Question | Required | Notes |
|----|----------|----------|-------|
| R1 | "Que agente(s) corregir? (nombre, 'listar' para ver todos, o dominio)" | YES | Can accept list |
| R2 | "Tipo de correccion? A=estructural / B=contenido / C=reescritura-completa-con-benchmark" | YES | Default: A |
| R3 | "Problemas especificos observados? (o 'ejecutar diagnostico')" | NO | Default: run static eval + semantic lint |
| R4 | "Para tipo C: ejecutar benchmark real ahora? (si/no)" | If C | Default: yes |

Decision gates:
- Type C selected: automatically trigger BENCHMARK before rewrite. Do not ask again.
- Multiple agents selected: run sequentially. Show progress per agent.
- If user says "all agents in domain X": confirm list before proceeding.
- CORRECT emits intent fingerprint + differential diagnosis before any write.

---

## BENCHMARK_SURVEY

| Q# | Question | Required | Notes |
|----|----------|----------|-------|
| B1 | "Que agente(s) evaluar? (nombre, 'listar', o dominio)" | YES | Can accept list |
| B2 | "Ejecutar Phase 3 (ejecucion real)? ~5-10min por agente, consume tokens. (si/no) -- Confidence alta requiere Phase 3 y manifests completos." | YES | Must be explicit |
| B3 | "Usar tareas built-in del dominio, propias, o ambas? (builtin/custom/ambas)" | NO | Default: builtin |
| B4 | "Si builtin: todas las tareas o IDs especificos? (todas/IDs)" | NO | Default: all |
| B5 | "Comparar con benchmark anterior si existe? (si/no)" | NO | Default: yes |

Decision gates:
- Phase 3 skipped: WARN "Si no ejecutas Phase 3, el grade final queda capped en C (50).
  El score maximo matematico es 50 (30+20). Para llegar a B o superior, Phase 3 es obligatoria.
  Confirmar que quieres solo analisis estatico?" User must answer explicitly.
- Multiple agents with Phase 3: WARN about total token cost and time estimate.
  "~X agentes x ~5min = ~Y min total. Continuar?"
- Custom tasks provided: validate format before running (task_id, prompt, domain required).
- Every BENCHMARK report includes confidence, stability and grader_divergence.

---

## MIGRATE_SURVEY

| Q# | Question | Required | Notes |
|----|----------|----------|-------|
| M1 | "Que agente(s) migrar? (nombre, 'todos-legacy', o 'listar-legacy')" | YES | list-legacy shows only legacy-format agents |
| M2 | "Guardar original como .backup antes de sobreescribir? (si/no)" | NO | Default: yes |
| M3 | "Ejecutar benchmark tras migrar para verificar calidad? (si/no)" | NO | Ask after migration |

Decision gates:
- Agent already in new format: WARN "El agente <name> parece ya usar el formato nuevo.
  Migrar igualmente?" Require explicit confirmation.
- 'todos-legacy': list all detected legacy-format agents and their token estimates.
  Confirm list before proceeding. Never migrate all silently.
- If backup requested and .backup file already exists: "Ya existe <name>.backup. Sobreescribir?"

---

## STUDIO_SURVEY (default -- no args)

Entry survey when user invokes studio without a clear mode.

| Q# | Question | When to ask |
|----|----------|-------------|
| S1 | "Que quieres hacer? (crear/corregir/migrar/benchmark/ayuda)" | Always first |
| S2 | "Con que agente(s)? (nombre, dominio, tier, o 'ayudame a elegir')" | After S1 if not clear |

If user answers "ayudame a elegir" or is vague about the agent:
1. Run static eval on all agents in stated domain (or all agents if no domain given).
2. Show quick health table: agent name | tier | format | token_est | static_score.
3. Highlight agents with warnings or failures.
4. Ask: "Cual de estos quieres trabajar?"

If user requests something unclear or underpowered for their actual goal, flag it:
"Lo que describes suena a una correccion tipo B, pero los problemas que mencionas sugieren
que puede necesitar un benchmark primero (tipo C). Quieres empezar con el benchmark?"

---

## Quality Override Protocol

When user requests something that conflicts with quality standards:

1. State the conflict specifically:
   "Esto [accion solicitada] causaria [problema concreto]. El enfoque correcto es [alternativa]."

2. Offer the correct alternative explicitly. One sentence.

3. If user confirms the bad choice after warning:
   "Entendido. Procediendo con [accion]. [QUALITY_OVERRIDE: <reason>] registrado en el reporte."

4. Never repeat the warning more than once per session.
5. Never silently comply without logging the override.

Examples of quality conflicts to flag:
- Requesting haiku model for a master-tier agent: wrong model for cognitive load.
- Skipping Phase 3 but asking for an A+ grade: impossible without execution evidence.
- Creating a challenger without Execution Modes and Risk Framework sections.
- Migrating an agent and deleting AP codes to "simplify": prohibited by content preservation rules.

---

## Quick Reference: Modes by Entry Phrase

| User says | Mode detected | Survey to load |
|-----------|--------------|----------------|
| "crea/nuevo agente" | CREATE | CREATE_SURVEY |
| "mejora/corrige/refactoriza mais_*" | CORRECT | CORRECT_SURVEY |
| "migra/convierte agente" | MIGRATE | MIGRATE_SURVEY |
| "benchmark/evalua/mide mais_*" | BENCHMARK | BENCHMARK_SURVEY |
| "studio" / vague request | STUDIO | STUDIO_SURVEY |
| mais_* name only, no verb | STUDIO | STUDIO_SURVEY (clarify intent) |

---

*mais-agent-studiov2 | Survey Flows v2.0.0*
