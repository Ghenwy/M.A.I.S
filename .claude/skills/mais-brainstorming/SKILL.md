---
name: mais-brainstorming
description: Use when/Usar cuando necesitas ideas estructuradas con multiples opciones contrastadas, pensamiento profundo y razonamiento tecnico. Output compacto con bullets accionables.
---

# Brainstorming v3.0 - MAIS+ Edition

Ideacion estructurada con pensamiento profundo, multiples opciones contrastadas y output accionable.

**v3.0 NOVEDADES**:
- **Deep Thinking Phase**: Nueva fase de analisis profundo antes de idear
- **Guaranteed Output**: 5-7 ideas (no 1-2), todas contrastadas
- **Actionable Bullets**: Implementacion, mejora, ventajas, riesgos por idea
- **Technical Focus**: Output simple pero tecnico, eficaz, facil de entender
- **MAIS+ Quality**: Ideas de maxima calidad y efectividad

---

## IA-First Contract

### Inputs
- **Tema**: Problema, feature, decision o estrategia
- **Objetivo**: Que se quiere lograr
- **Restricciones**: Tiempo, equipo, stack, budget

### Constraints
- Max 10 archivos leidos (context-aware)
- Pregunta de clarificacion antes de idear
- Output estructurado (no free-form)

### Outputs
- `idea-map.md` - Mapa mental con todas las ideas
- `ideas-ranked.json` - Ideas scored con metadata
- `next-steps.md` - Siguientes pasos recomendados

### Quality Gates
- 5-7 ideas minimo (no 1-2 solas)
- Cada idea con feasibility (1-10) y accionabilidad
- Todas con: como implementar, mejora, ventajas, riesgos
- Al menos 3 enfoques contrastados por idea
- MAIS+ quality: ideas efectivas, aplicables

### Error Codes
- `BRAIN-MISSING-GOAL`: Objetivo no definido
- `BRAIN-SCOPE-AMBIGUOUS`: Alcance insuficiente
- `BRAIN-NO-ALTERNATIVES`: Menos de 3 opciones
- `BRAIN-NO-ACTION`: Ideas sin accionabilidad

---

## Workflow v3.0

### FASE 0: Deep Context Analysis (NUEVA)

Antes de idear, analizar profundo:

**0.1 Project State**
- Ultimos 10-20 commits relevantes
- Issues abiertas relacionadas
- Docs recientes en `.claude/Framework/Documentacion/`
- Stack detectado (si existe)

**0.2 Problem Understanding**
- Cual es el PROBLEMA REAL?
- Quien lo sufre?
- Que impacto tiene?
- Que soluciones se intentaron?

**0.3 Constraint Analysis**
- Limites tecnicos
- Limites de tiempo/equipo
- Dependencias externas

**0.4 MAIS+ Strategic Lens**
- Encaja en roadmap actual?
- Es incremental o transformacional?
- Alinea con vision MAIS+?

Output: Context Matrix con insights profundos.

---

### FASE 1: Structured Ideation (Metodos)

Segun el tipo de problema, elegir metodo:

**SCAMPER** (para features/mejoras):
- S: Substitute - Que podemos reemplazar?
- C: Combine - Que podemos mezclar?
- A: Adapt - Que podemos adaptar de otros contextos?
- M: Modify - Que podemos cambiar/reespacializar?
- P: Put to other use - A que otro use aplicamos esto?
- E: Eliminate - Que podemos quitar?
- R: Reverse - Que podemos invertir?

**Six Thinking Hats** (para decisiones/estrategia):
- White: Datos/hechos objetivos
- Red: Sentimientos/intuicion del usuario
- Black: Precauciones/riesgos
- Yellow: Beneficios/ventajas
- Green: Creatividad/alternativas
- Blue: Proceso/plan accion

**5 Whys** (para problemas/bugs):
- Preguntar "por que?" 5 veces hasta raiz
- Generar 2-3 soluciones atacando raiz

**Reverse Brainstorming** (para obstaculos):
- "Como causariamos [problema]?"
- Invertir cada respuesta en solucion

---

### FASE 2: Idea Generation (5-7 minimo)

Generar multiples opciones con formato estructurado:

```markdown
## Idea 1. [Nombre]

**Concepto**: Una linea (que es)

**Por que funciona**: Razonamiento tecnico (2-3 lineas)

**Como implementarla**:
- [Paso 1]: Accion concreta
- [Paso 2]: Accion concreta
- [Paso 3]: Accion concreta

**En que mejora**:
- [Aspecto 1]: Mejora especifica
- [Aspecto 2]: Mejora especifica

**Ventajas**:
- [Ventaja 1]: Beneficio claro
- [Ventaja 2]: Beneficio claro

**Riesgos**:
- [Riesgo 1] -> [Mitigacion]
- [Riesgo 2] -> [Mitigacion]

**Feasibility**: X/10 (tecnica, tiempo, complejidad)
**Enfoques alternativos**:
- [Alternativa A]: Enfoque diferente
- [Alternativa B]: Enfoque diferente
```

---

### FASE 3: Contrastacion y Ranking

Comparar ideas entre si:

| Idea | Feasibility | Impacto | Unico | MAIS+ Fit | Score (0-100) |
|-------|-------------|----------|--------|------------|----------------|
| Idea 1 | 7/10 | Alto | Si | Alto | 85 |
| Idea 2 | 5/10 | Medio | No | Medio | 52 |

**Scoring Formula**:
- Feasibility (30%): Tecnica + tiempo + complejidad
- Impacto (40%): Cuanto mejora el problema
- Unico (15%): Diferenciacion / copiable
- MAIS+ Fit (15%): Alineacion con calidad MAIS+

---

### FASE 4: Visualizacion (Mind Map)

Generar mapa mental con clusters:

```mermaid
mindmap
  root(([TOPIC]))
    Idea1[Podria X porque...]
    sub1.1[Ventaja:...]
    sub1.2[Riesgo:...]
    Idea2[O alternativamente Y...]
    Idea3[O combinando con Z...]
    Idea4[O invirtiendo W...]
    Idea5[O simplificando V...]
    Idea6:::cluster
      sub6.1[Enfoque A]
      sub6.2[Enfoque B]
    Idea7:::cluster
    
    classDef idea fill:#1E90FF,stroke:#0B0B45,color:#fff
    classDef cluster fill:#0B0B45,stroke:#fff,color:#1E90FF
```

---

### FASE 5: Output Estructurado

Guardar en `.claude/Framework/Documentacion/planificadores/YYYY-MM-DD-<topic>-design.md`:

**Seccion 1: Contexto Analizado**
- Commits revisados: [count]
- Docs consultadas: [list]
- Problema identificado: [descripcion]
- Restricciones: [list]

**Seccion 2: Ideas Generadas (5-7)**
- Cada idea con bullets accionables
- Implementacion, mejora, ventajas, riesgos
- Enfoques alternativos contrastados

**Seccion 3: Ranking y Recomendacion**
- Tabla de scoring
- Ganadora con justificacion
- Next steps con prioridad

**Seccion 4: Mind Map**
- Mermaid code para visualizacion

**Seccion 5: Next Steps**
- Acciones inmediatas (Do Now)
- Investigacion necesaria (Do Next)
- Decisiones pendientes (Ask)

---

## Metodos Configuracion

```yaml
IDEATION_METHODS:
  SCAMPER:
    trigger: feature, mejora, enhancement, redesign
    output: 5-7 ideas, una por letra
    min_ideas: 5
    
  SIX_HATS:
    trigger: decision, estrategia, roadmap, arquitectura
    output: 1-2 ideas por hat, 6 hats minimo
    min_ideas: 6
    
  FIVE_WHYS:
    trigger: problema, bug, error, performance, bottleneck
    output: cadena why + 2-3 soluciones raiz
    min_ideas: 2
    
  REVERSE:
    trigger: bloqueo, obstaculo, riesgo, "no se puede"
    output: causas invertidas -> soluciones
    min_ideas: 3
```

---

## Context Detection Keywords

```yaml
CONTEXT_KEYWORDS:
  auth: "**/auth*", "**/login*", "**/user*", "**/session*"
  dashboard: "**/dashboard*", "**/ui*", "**/frontend*", "**/view*"
  api: "**/api*", "**/backend*", "**/routes*", "**/controller*"
  database: "**/db*", "**/sql*", "**/models*", "**/schema*"
  testing: "**/test*", "**/spec*", "**/__tests__*"
  perf: "**slow*", "**/performance*", "**/optimization*"
  security: "**/security*", "**/vulnerab*", "**/auth*"
```

---

## Principios v3.0

**Pensamiento Profundo**:
- Analizar contexto antes de idear
- Entender problema real (no superficie)
- Considerar multiples enfoques
- Contrastar opciones entre si

**Calidad MAIS+**:
- Ideas accionables (no teoricas)
- Implementacion concreta (steps claros)
- Riesgos mitiganados (no solo listar)
- Ventajas cuantificadas (no genericas)

**Eficacia**:
- 5-7 ideas minimo (no 1-2 solas)
- Output simple pero tecnico
- Sin verbosidad innecesaria
- Facil de entender y ejecutar

**Deterministico**:
- Mismo formato siempre
- Bullets, no parrafos largos
- Scoring objetivo (no subjetivo)

---

## Ejemplos de Uso

### Ejemplo 1: Feature Onboarding

**Input**: "Necesitamos mejorar el onboarding de usuarios nuevos"

**FASE 0 - Deep Context**:
- Commits: onboarding-v2 add, welcome-email fix
- Docs: onboarding-specs.md
- Problema: 40% drop-off en step 2

**FASE 1-2 - SCAMPER Ideation**:
- S: Welcome video -> Interactive tour
- C: Tour + checklist combined
- A: Adapt from product X (guides)
- M: Modify progress indicators
- P: Put to mobile-first
- E: Eliminate PDF manual download
- R: Reverse -> Start with use case, not features

**Output**: 7 ideas contrastadas con bullets accionables

### Ejemplo 2: Decision Arquitectura

**Input**: "Monolito o microservicios para proyecto X?"

**FASE 1-2 - Six Hats Ideation**:
- White: Data actual 2TB, growing 20%/mes
- Red: Equipo teme monolito lento
- Black: Microservicios anaden complejidad ops
- Yellow: Monolito mas rapido de desplegar
- Green: Micros permiten escalar independiente
- Blue: Migration faseada en 12 meses

**Output**: 6 enfoques con ventajas/riesgos comparados

---

## Output Templates

### Template Por Idea (Compacto)

```markdown
## [N]. [Nombre Idea]

**Concepto**: [Una linea clara]

**Por que**: [Razonamiento tecnico 2-3 lineas]

**Implementacion**:
- bullet1: [Accion concreta]
- bullet2: [Accion concreta]
- bullet3: [Accion concreta]

**Mejora**:
- bullet1: [Aspecto + mejora]
- bullet2: [Aspecto + mejora]

**Ventajas**:
- bullet1: [Beneficio claro]
- bullet2: [Beneficio claro]

**Riesgos | Mitigacion**:
- [Riesgo] -> [Plan para mitigar]

**Alternativas**:
- [Enfoque A]: [Diferencia clave]
- [Enfoque B]: [Diferencia clave]

**Feasibility**: X/10 | **MAIS+ Score**: Y/100
```

### Template Ranking

```markdown
## Ranking de Opciones

| Idea | Feasibility | Impacto | Unico | MAIS+ Fit | Score | Priority |
|-------|-------------|----------|--------|------------|-------|----------|
| [Nombre] | X/10 | [Alto/Medio/Bajo] | [Si/No] | [Alto/Medio/Bajo] | XX | [Now/Next/Later] |
```

---

## Version History
- v3.0: Deep thinking, 5-7 ideas garantizadas, bullets accionables, MAIS+ quality
- v2.0: AI-powered ideation + visualization + context-aware (deprecado)
- v1.0: Dialogue-only brainstorming (deprecado)

---

*Brainstorming v3.0 - MAIS+ Framework*
*Deep Thinking + Structured Options + Actionable Output*
