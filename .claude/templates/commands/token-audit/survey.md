# Token Audit Survey Template

Dynamic survey for interactive token hygiene audit.

---

## Survey Structure

The survey adapts based on findings from P0-P5 analysis.

### Q1: Categories to Optimize

**Question**: "He identificado las siguientes categorias con oportunidad de optimizacion. Cuales quieres abordar?"

**Type**: MultiSelect

**Options** (dynamically generated):

| Option | Label | Description | Enabled When |
|--------|-------|-------------|--------------|
| memory | Memory files | {memory.total_size/1024}KB detectados, ~{memory.total_tokens} tokens | memory.total_size > 50KB |
| sessions | Session docs | {sessions.total_count} archivos acumulados | sessions.total_count > 5 |
| claudeignore | .claudeignore | {exists ? "Actualizar existente" : "Crear nuevo"} | always |
| cascade | Contexto estatico | Solo analisis, sin cambios (CLAUDE.md intocable) | always |

### Q2: Action Level

**Question**: "Que nivel de intervencion prefieres?"

**Type**: SingleSelect

| Option | Label | Description | Actions |
|--------|-------|-------------|---------|
| conservative | Conservador | Solo crear .claudeignore y generar reporte | create_claudeignore, generate_report |
| moderate | Moderado | Archivar sessions + crear .claudeignore + reporte | archive_sessions, create_claudeignore, generate_report |
| aggressive | Agresivo | Todo lo anterior + convertir memory a TOON | archive_sessions, create_claudeignore, convert_toon, generate_report |

### Q3: Execution Mode

**Question**: "Como quieres proceder?"

**Type**: SingleSelect

| Option | Label | Description |
|--------|-------|-------------|
| execute | Ejecutar ahora | Aplicar cambios seleccionados inmediatamente |
| preview | Ver preview | Mostrar exactamente que cambiara antes de confirmar |
| report | Solo reporte | Generar JSON sin modificar nada |

### Q4 (Conditional): Memory Age Threshold

**Condition**: If Q1 includes "memory" AND Q2 is "aggressive"

**Question**: "Vas a convertir memory files a TOON. Confirmar configuracion:"

**Type**: SingleSelect

| Option | Label | Description |
|--------|-------|-------------|
| backup | Crear backup antes | Guardar .json originales en backup/ |
| inplace | Convertir in-place | Reemplazar .json con .toon directamente |
| cancel | Cancelar | No convertir memory files |

---

## Response Processing

### Conservative Mode

```
IF Q2 == "conservative":
  actions = ["create_claudeignore", "generate_report"]
  skip: archive_sessions, convert_toon
```

### Moderate Mode

```
IF Q2 == "moderate":
  actions = ["archive_sessions", "create_claudeignore", "generate_report"]
  skip: convert_toon
```

### Aggressive Mode

```
IF Q2 == "aggressive":
  actions = ["archive_sessions", "create_claudeignore", "convert_toon", "generate_report"]
  REQUIRE: Q4 confirmation for memory conversion
```

### Preview Mode

```
IF Q3 == "preview":
  FOR each action in actions:
    PRINT: "=== {action} ==="
    PRINT: preview_content
  ASK: "Proceder con estos cambios? (y/n)"
  IF y: execute actions
  IF n: generate_report only
```

---

## AskUserQuestion JSON Template

```json
{
  "questions": [
    {
      "question": "He identificado las siguientes categorias con oportunidad de optimizacion. Cuales quieres abordar?",
      "header": "Categorias",
      "multiSelect": true,
      "options": [
        {
          "label": "Memory files ({SIZE}KB detectados)",
          "description": "Analizar y optimizar archivos de memoria"
        },
        {
          "label": "Session docs ({COUNT} archivos)",
          "description": "Archivar sesiones antiguas"
        },
        {
          "label": ".claudeignore ({STATUS})",
          "description": "Crear o actualizar archivo de exclusiones"
        },
        {
          "label": "Contexto estatico (solo analisis)",
          "description": "CLAUDE.md cascade - intocable, solo reporte"
        }
      ]
    },
    {
      "question": "Que nivel de intervencion prefieres?",
      "header": "Accion",
      "multiSelect": false,
      "options": [
        {
          "label": "Conservador",
          "description": "Solo crear .claudeignore y generar reporte"
        },
        {
          "label": "Moderado",
          "description": "Archivar sessions + crear .claudeignore + reporte"
        },
        {
          "label": "Agresivo",
          "description": "Todo lo anterior + convertir memory a TOON"
        }
      ]
    },
    {
      "question": "Como quieres proceder?",
      "header": "Modo",
      "multiSelect": false,
      "options": [
        {
          "label": "Ejecutar ahora",
          "description": "Aplicar cambios seleccionados inmediatamente"
        },
        {
          "label": "Ver preview",
          "description": "Mostrar cambios antes de confirmar"
        },
        {
          "label": "Solo reporte",
          "description": "Generar JSON sin modificar nada"
        }
      ]
    }
  ]
}
```

---

## Validation

- Q1 must have at least 1 selection
- Q2 and Q3 are mandatory
- Q4 only appears conditionally
- Preview mode requires explicit confirmation before execution

---

*MAIS+ Token Audit - Survey Template v1.0*
