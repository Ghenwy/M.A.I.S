---
name: mais_council
description: "Convoca agentes especializados para debatir, consensuar e implementar cualquier topic. Debate iterativo MIN 3 - MAX 15 rondas, consenso con CleanCode rules, implementacion paralela y review loop hasta cero blockers."
argument-hint: "<descripcion de lo que quieres construir>"
allowed-tools: Task, Read, Write, Edit, Bash
---

# Council: $ARGUMENTS

## Setup

AUTONOMY_MANDATORY: Ejecucion 100% autonoma sin interrupcion humana. Solo STOP si critical blocker sin workaround posible.
FULL_EXECUTION: Comando debe completar todas las fases sin paradas. Reintentar automaticamente en fallos recuperables.

1. Crea `.claude/Framework/commands/mais_council/` si no existe
2. Escribe `.claude/Framework/commands/mais_council/discussion.md`:

```markdown
# Council Topic: $ARGUMENTS

```

3. Escribe `.claude/Framework/commands/mais_council/state.md`:

```yaml
rounds_completed: 0
phase: debate
status: in_progress
```

---

## Protocolo Global

Todos los agentes invocados en este council pueden usar cualquier skill disponible en su contexto si mejora la calidad o velocidad de su output. No necesitan autorizacion explicita: el uso de skills es automatico cuando el agente lo considere beneficioso.

---

## Fase 1 -- Debate (MIN 3 rondas - MAX 15)

**Protocolo**: invoca los agentes UNO A UNO por ronda. Cada uno lee `.claude/Framework/commands/mais_council/discussion.md` completo antes de escribir.

**Senal de cierre**: si un agente no tiene nada nuevo que aportar Y `rounds_completed >= 3`, escribe exactamente `[PASS]` como unica contribucion en su seccion.

**Condicion de salida**: todos los agentes emiten `[PASS]` en la misma ronda -> avanza a Fase 2. Si se alcanza ronda 15 sin consenso universal, avanza igualmente.

Repite el bloque siguiente incrementando N hasta condicion de salida:

```
Task(mais_technical_excellence, "Lee .claude/Framework/commands/mais_council/discussion.md y .claude/Framework/commands/mais_council/state.md. Agrega '## Architect - R{N}'. Perspectiva tecnico-arquitectonica: riesgos, estructura base, responde a puntos previos. Si rounds_completed >= 3 y no tienes nada nuevo: [PASS].")

Task(mais_frontend_ui_platform, "Lee .claude/Framework/commands/mais_council/discussion.md y .claude/Framework/commands/mais_council/state.md. Agrega '## Frontend - R{N}'. UI/UX, stack, component architecture. Responde a architect. Referencias e inspiracion disponibles en: .claude/core/templates/html y .claude/core/templates/html/snippets-utilizables. Consultalas para alinear propuestas con patrones existentes. Si rounds_completed >= 3 y no tienes nada nuevo: [PASS].")

Task(mais_back_api_platform, "Lee .claude/Framework/commands/mais_council/discussion.md y .claude/Framework/commands/mais_council/state.md. Agrega '## Backend - R{N}'. API design, modelo de datos, servicios. Responde a frontend y architect. Si rounds_completed >= 3 y sin aporte nuevo: [PASS].")

Task(mais_quality_assurance, "Lee .claude/Framework/commands/mais_council/discussion.md y .claude/Framework/commands/mais_council/state.md. Agrega '## QA - R{N}'. Edge cases, riesgos de calidad, estrategia de testing. Responde a los demas. Si rounds_completed >= 3 y sin aporte nuevo: [PASS].")

Task(mais_security_specialist, "Lee .claude/Framework/commands/mais_council/discussion.md y .claude/Framework/commands/mais_council/state.md. Agrega '## Security - R{N}'. Vectores de ataque, superficie de exposicion, contramedidas. Responde a los demas. Si rounds_completed >= 3 y sin aporte nuevo: [PASS].")
```

Al final de cada ronda, actualiza `.claude/Framework/commands/mais_council/state.md`:
- Incrementa `rounds_completed` en 1

---

## Fase 2 -- Consenso

Actualiza `.claude/Framework/commands/mais_council/state.md`: `phase: consensus`

Task(mais_technical_excellence, "Lee .claude/Framework/commands/mais_council/discussion.md completo. Lee las CleanCode rules en: .claude/core/cleanCode/{stack}.yaml. GENERA .claude/Framework/commands/mais_council/plan.md con las secciones OBLIGATORIAS: ## Decisiones Tecnicas (acuerdos irrevocables del debate), ## Arquitectura Acordada (diagrama textual ASCII + justificacion), ## Riesgos Abiertos (sin consenso -> como se gestionan en implementacion), ## Tareas por Agente (Formato: Responsable | Ficheros | Dependencias | Criterio de done). Aplica CleanCode rules en todos los criterios. El plan debe ser autosuficiente: ningun agente necesitara preguntar nada durante la implementacion.")

PRINT .claude/Framework/commands/mais_council/plan.md

# AUTONOMY_MANDATORY: Continuar a Fase 3 sin interrupcion humana
CONTINUE directly to Fase 3

---

## Fase 3 -- Implementacion y Review Loop

AUTONOMY_REMINDER: Ejecucion autonoma obligatoria. Completar todas las fases sin interrupcion.

Actualiza `.claude/Framework/commands/mais_council/state.md`: `phase: implementation`

### 3.1 -- Implementacion paralela

Lanza EN PARALELO (bloque unico, sin esperas intermedias):

```
Task(mais_frontend_ui_platform, "Lee .claude/Framework/commands/mais_council/plan.md. Implementa tu seccion. Scope estricto: solo ficheros de frontend. Referencias obligatorias antes de implementar: .claude/core/templates/html y .claude/core/templates/html/snippets-utilizables. Reutiliza snippets existentes antes de crear componentes nuevos. Solo crea nuevo si no existe equivalente.")

Task(mais_back_api_platform, "Lee .claude/Framework/commands/mais_council/plan.md. Implementa tu seccion. Scope estricto: solo ficheros de backend.")

Task(mais_quality_assurance, "Lee .claude/Framework/commands/mais_council/plan.md. Escribe los tests de tu seccion. Documenta cobertura y casos en .claude/Framework/commands/mais_council/qa-report.md.")

Task(mais_security_specialist, "Lee .claude/Framework/commands/mais_council/plan.md. Implementa hardening, validaciones y controles de seguridad de tu seccion. Documenta en .claude/Framework/commands/mais_council/security-report.md.")
```

Espera a que los 4 terminen antes de continuar.

### 3.2 -- Review con Legion

Task(mais_technical_excellence, "Lee .claude/Framework/commands/mais_council/plan.md y todo el codigo generado. Para cada area que requiera verificacion profunda, lanza agentes legion con instrucciones especificas. Ejemplos: Task(legion, 'Verifica consistencia de tipos y contratos entre frontend y backend. Reporta en .claude/Framework/commands/mais_council/legion-contracts.md'), Task(legion, 'Audita el codigo contra los vectores identificados en .claude/Framework/commands/mais_council/discussion.md. Reporta en .claude/Framework/commands/mais_council/legion-security.md'), Task(legion, 'Analiza hot paths y memory leaks. Reporta en .claude/Framework/commands/mais_council/legion-perf.md'). Espera todos los findings de legion. Valida cuales son correctos vs falsos positivos. ESCRIBE .claude/Framework/commands/mais_council/review.md con formato EXACTO: ## [OK] Correcto (lista de lo que cumple el plan), ## [WARN] Mejoras no bloqueantes (lista de sugerencias sin impacto en done), ## [BLOCK] Blockers (- [B1] Responsable: <agente> | <descripcion precisa> - [B2] Responsable: <agente> | <descripcion precisa>). Si no hay blockers, escribe la seccion exactamente asi: ## [BLOCK] Blockers _ninguno_")

### 3.3 -- Loop hasta cero blockers

WHILE .claude/Framework/commands/mais_council/review.md contiene lineas bajo [BLOCK] distintas de 'ninguno':

1. Extrae los [Bx] y sus agentes responsables de review.md
2. Lanza EN PARALELO solo los agentes implicados: `Task(<agente>, "Resuelve [Bx]: <descripcion exacta del blocker>. Lee .claude/Framework/commands/mais_council/plan.md para contexto.")`
3. Espera que terminen
4. Ejecuta 3.2 completo de nuevo
5. Sobreescribe .claude/Framework/commands/mais_council/review.md con el nuevo estado

END WHILE

Actualiza `.claude/Framework/commands/mais_council/state.md`: `phase: done`

---

## Definition of Done

El council se considera completado UNICAMENTE cuando el architect verifica y marca [X] cada item antes de escribir el resumen final. El architect incluye esta checklist completada en `.claude/Framework/commands/mais_council/review.md`.

### Debate
- [ ] Minimo 3 rondas completadas con participacion de todos los agentes
- [ ] Cada agente ha respondido explicitamente a al menos un punto de otro agente
- [ ] Todos los riesgos levantados en debate tienen respuesta o mitigacion registrada

### Plan
- [ ] `.claude/Framework/commands/mais_council/plan.md` contiene las 4 secciones obligatorias sin omisiones
- [ ] Cada tarea tiene: responsable, ficheros, dependencias y criterio de done propio
- [ ] CleanCode rules aplicadas y referenciadas en los criterios de implementacion
- [ ] Usuario ha visto el plan explicitamente

### Implementacion
- [ ] Todos los ficheros listados en el plan existen y no estan vacios
- [ ] Ningun agente ha tocado ficheros fuera de su scope declarado
- [ ] No hay imports, variables ni funciones sin usar
- [ ] No hay TODO, FIXME, console.log ni codigo comentado en produccion
- [ ] Nomenclatura consistente con el stack acordado en plan.md

### Calidad
- [ ] `.claude/Framework/commands/mais_council/qa-report.md` cubre todos los criterios de done del plan
- [ ] Tests ejecutan sin errores
- [ ] Todos los edge cases identificados en debate tienen test correspondiente

### Seguridad
- [ ] `.claude/Framework/commands/mais_council/security-report.md` cubre los vectores identificados en debate
- [ ] Ningun finding de severidad ALTA o CRITICA sin resolver
- [ ] Inputs sanitizados, outputs escapados, secretos fuera del codigo

### Review
- [ ] Seccion [BLOCK] de `.claude/Framework/commands/mais_council/review.md` contiene exactamente `_ninguno_`
- [ ] Todos los findings de legion evaluados y documentados como validos o falsos positivos
- [ ] Si hubo blockers en primera iteracion: segunda ronda completada y verificada

### Entregables presentes
- [ ] `.claude/Framework/commands/mais_council/discussion.md`
- [ ] `.claude/Framework/commands/mais_council/plan.md`
- [ ] `.claude/Framework/commands/mais_council/qa-report.md`
- [ ] `.claude/Framework/commands/mais_council/security-report.md`
- [ ] `.claude/Framework/commands/mais_council/review.md` con DoD marcado

Si algun item no puede marcarse [X], el council NO esta done. El architect documenta el motivo en review.md y relanza el agente responsable.

---

## Outputs

STATE: `.claude/Framework/commands/mais_council/state.md` (rounds, phase, status)
DISCUSSION: `.claude/Framework/commands/mais_council/discussion.md` (debate completo)
PLAN: `.claude/Framework/commands/mais_council/plan.md` (arquitectura, tareas, DoD)
IMPLEMENTATION: Codigo generado segun stack
REPORTS: `.claude/Framework/commands/mais_council/qa-report.md`, `.claude/Framework/commands/mais_council/security-report.md`, `.claude/Framework/commands/mais_council/review.md`

[DONE] Council completado. Muestra resumen al usuario con todos los outputs generados.
