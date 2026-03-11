---
name: mais_token_audit
description: "Token hygiene auditor con analisis profundo y survey dinamico. Identifica context bloat, memoria excesiva, sesiones acumuladas. Ejecuta acciones segun decisiones del usuario."
argument-hint: "[--report-only]"
allowed-tools: Task, Read, Write, Edit, Bash, Glob, Grep, AskUserQuestion
---

# MAIS+ Token Audit v1.0

Auditoria interactiva de higiene de tokens. Analiza contexto estatico, memory files, session docs y .claudeignore. Presenta hallazgos, survey dinamico, ejecuta acciones.

## CRITICAL RULES

```
INTERACTIVE_MODE: Survey obligatorio antes de ejecutar acciones
NO_DESTRUCTIVE: Nunca eliminar, siempre archivar o mover
BACKUP_FIRST: Crear backup antes de cualquier modificacion
CLAUDE_MD_INTACT: NO modificar CLAUDE.md cascade (intocable)
EVIDENCE_REQUIRED: Adjuntar comandos y outputs para toda accion
```

---

## Protocol

### P0: Preflight

```
EXECUTE: node .claude/core/scripts/hardening/token-audit.js preflight

IF is_mais_project == false:
  PRINT: "ERROR: Not a MAIS+ project"
  HALT

PRINT: "Token Audit initialized"
```

### P1: Inventory CLAUDE.md Cascade

```
EXECUTE: node .claude/core/scripts/hardening/token-audit.js cascade

STORE: cascade_result

PRESENT:
  | Archivo | Lineas | Tokens | Categoria |
  |---------|--------|--------|-----------|
  | {table from cascade_result.files} |

  TOTAL: {cascade_result.total_lines} lineas, ~{cascade_result.total_tokens} tokens

NOTE: CLAUDE.md cascade es INTOCABLE. Solo analisis, sin modificaciones.
```

### P2: Analyze Memory Files

```
EXECUTE: node .claude/core/scripts/hardening/token-audit.js memory

STORE: memory_result

PRESENT:
  | Archivo | Tamano | Tokens | Estado |
  |---------|--------|--------|--------|
  | {table from memory_result.files} |

  TOTAL: {memory_result.total_size / 1024}KB, ~{memory_result.total_tokens} tokens

IF memory_result.issues.length > 0:
  FOR each issue:
    PRINT: "[{issue.severity}] {issue.message}"
```

### P3: Detect Session Docs

```
EXECUTE: node .claude/core/scripts/hardening/token-audit.js sessions

STORE: sessions_result

PRESENT:
  Sessions detectadas: {sessions_result.total_count}

  Por antiguedad:
  - Ultimos 7 dias: {sessions_result.by_age.recent_7d}
  - 7-30 dias: {sessions_result.by_age.recent_30d}
  - 30-90 dias: {sessions_result.by_age.older_30d}
  - >90 dias: {sessions_result.by_age.older_90d}

IF sessions_result.total_count > 20:
  PRINT: "[MEDIUM] Acumulacion significativa de sesiones"
```

### P4: Check .claudeignore

```
EXECUTE: node .claude/core/scripts/hardening/token-audit.js claudeignore

STORE: claudeignore_result

IF claudeignore_result.exists == false:
  PRINT: "[CRITICAL] .claudeignore NO existe"
ELSE:
  PRINT: ".claudeignore existe"
  IF claudeignore_result.recommendations.length > 0:
    FOR each rec:
      PRINT: "  Recomendacion: {rec}"
```

### P5: Calculate Score & Present Summary

```
COMBINE all results:
  data = { cascade, memory, sessions, claudeignore }

CALCULATE score using token-audit.js logic

PRESENT:
  ========================================
  MAIS+ TOKEN AUDIT - RESUMEN
  ========================================

  SCORE: {score}/100 (Grade: {grade})

  Contexto estatico (CLAUDE.md): ~{cascade.total_tokens} tokens
  Memory files: ~{memory.total_tokens} tokens ({memory.total_size/1024}KB)
  Session docs: {sessions.total_count} archivos
  .claudeignore: {exists ? "OK" : "FALTA"}

  HALLAZGOS CRITICOS:
  FOR each issue WHERE severity IN [CRITICAL, HIGH]:
    - [{severity}] {message}

  ACCIONES RECOMENDADAS (por prioridad):
  1. {top 3 recommendations}
  ========================================
```

### P6: Survey Dinamico (HALT - Esperar Usuario)

```
ASKUSERQUESTION:

Pregunta 1: "Categorias a optimizar"
  Header: "Categorias"
  MultiSelect: true
  Options:
    [ ] Memory files ({memory.total_size/1024}KB detectados)
    [ ] Session docs ({sessions.total_count} archivos)
    [ ] .claudeignore ({exists ? "actualizar" : "crear"})
    [ ] Contexto estatico (solo analisis, sin cambios)

Pregunta 2: "Nivel de accion"
  Header: "Accion"
  MultiSelect: false
  Options:
    ( ) Conservador - Solo crear .claudeignore y reporte
    ( ) Moderado - Archivar sessions + .claudeignore + reporte
    ( ) Agresivo - Todo + convertir memory a TOON

Pregunta 3: "Modo de ejecucion"
  Header: "Modo"
  MultiSelect: false
  Options:
    ( ) Ejecutar ahora - Aplicar cambios seleccionados
    ( ) Ver preview - Mostrar cambios antes de confirmar
    ( ) Solo reporte - Generar JSON sin modificar nada

STORE: survey_responses
```

### P7: Execute Actions (Segun Survey)

```
# Accion: Crear .claudeignore
IF survey_responses.categorias includes ".claudeignore":
  IF preview_mode:
    PREVIEW: .claude/templates/commands/token-audit/claudeignore-template.md
  ELSE:
    WRITE: .claudeignore (content from template)
    PRINT: "CREADO: .claudeignore"

# Accion: Archivar sessions
IF survey_responses.categorias includes "Session docs":
  IF survey_responses.nivel IN [Moderado, Agresivo]:
    CREATE: .claude/Framework/archive/sessions-{timestamp}/
    FOR each session WHERE age > 30 days:
      MOVE: session -> archive/
    PRINT: "ARCHIVADAS: {count} sessions"

# Accion: Convertir memory a TOON
IF survey_responses.nivel == "Agresivo" AND survey_responses.categorias includes "Memory files":
  EXECUTE: node .claude/core/scripts/toon/toon-manager.js --convert .claude/Memory/*.json
  PRINT: "CONVERTIDOS: Memory files a TOON"

# Accion: Generar reporte (siempre)
IF survey_responses.modo == "Solo reporte" OR report_requested:
  OUTPUT_PATH = .claude/Framework/reports/token-audit-{timestamp}.json
  EXECUTE: node .claude/core/scripts/hardening/token-audit.js full > {OUTPUT_PATH}
  PRINT: "REPORTE: {OUTPUT_PATH}"
```

### P8: Finalization

```
SUMMARY:
  - Acciones ejecutadas: {list}
  - Tokens ahorrados estimados: ~{savings}
  - Archivos modificados: {count}
  - Reporte generado: {path}

MEMORY: node .claude/core/scripts/operativa/memory-bank-writer.js "mais_token_audit" "token-audit" "score:{score}" "." "Audit completed"

PRINT: "Token audit completado. Score: {score}/100"
```

---

## Survey Template

Ver `.claude/templates/commands/token-audit/survey.md` para template detallado.

---

## Action Executors

### create_claudeignore

```
SOURCE: .claude/templates/commands/token-audit/claudeignore-template.md
TARGET: .claudeignore (project root)

CONTENT: Patrones seguros solo (outputs generados, nunca source)
  - node_modules/
  - dist/, build/, coverage/
  - .claude/Framework/cache/
  - .claude/Framework/logs/
  - *.toon
  - *.log
```

### archive_sessions

```
SOURCE: .claude/Framework/agents/*/, .claude/Framework/commands/*/
TARGET: .claude/Framework/archive/sessions-{YYYY-MM-DD}/

CRITERIA: session-*.md files older than 30 days
ACTION: move (not delete)
BACKUP: automatic via archive directory
```

### convert_memory_toon

```
SOURCE: .claude/Memory/*.json
TARGET: .claude/Memory/*.toon

SCRIPT: node .claude/core/scripts/toon/toon-manager.js --convert
BACKUP: .claude/Memory/backup/*.json (antes de convertir)
```

---

## Error Codes

| Codigo | Descripcion |
|--------|-------------|
| AUDIT-PREFLIGHT-001 | No es proyecto MAIS+ |
| AUDIT-MEMORY-001 | Error leyendo memory files |
| AUDIT-SESSION-001 | Error escaneando sessions |
| AUDIT-IGNORE-001 | Error creando .claudeignore |
| AUDIT-ARCHIVE-001 | Error archivando sessions |
| AUDIT-TOON-001 | Error convirtiendo a TOON |

---

## DoD

```
[ ] P0: Preflight ejecutado
[ ] P1: CLAUDE.md cascade inventariado
[ ] P2: Memory files analizados
[ ] P3: Session docs detectados
[ ] P4: .claudeignore verificado
[ ] P5: Score calculado y resumen presentado
[ ] P6: Survey dinamico ejecutado (AskUserQuestion)
[ ] P7: Acciones ejecutadas segun respuestas
[ ] P8: Memoria actualizada, resumen final
```

---

## Outputs

```
ANALYSIS: JSON output via token-audit.js
REPORT: .claude/Framework/reports/token-audit-{timestamp}.json
CLAUDEIGNORE: .claudeignore (if created)
ARCHIVE: .claude/Framework/archive/sessions-{timestamp}/
```

---

*MAIS+ Framework - Token Audit v1.0 | Interactive Hygiene Auditor*
