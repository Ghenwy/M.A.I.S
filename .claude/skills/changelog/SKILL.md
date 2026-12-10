---
name: changelog
description: "Generate and maintain changelogs automatically from git history with quality gates. TRIGGER when user needs: generar changelog, actualiza CHANGELOG, genera notas de version, registrar cambios de git, conventional commits validation, historial de commits, actualizar CHANGELOG.md, log de cambios, release notes, version history, historial de versiones, commit history analysis, generate changelog, update changelog, release management, notas de release, validate commit messages, calidad de commits, git log analysis. Uses node scripts with zero dependencies."
---
# Changelog Generator v3.1 - MAIS+ Framework

Skill que mantiene `CHANGELOG.md` (raiz del repo, escrito a mano por version, formato Keep a Changelog) y genera informes de actividad desde git log.

**Regla**: `CHANGELOG.md` nunca se sobrescribe con salida generada. Cada cambio visible para el usuario anade su entrada bajo `## [Unreleased]` (Added, Changed, Fixed, Removed, Security) en el mismo PR. `generate.js` escribe solo el informe de actividad.

## Triggers

Spanish: generar changelog, actualizar changelog, release notes, validar commits, registrar cambios, historial de versiones, notas de version, log de cambios

English: generate changelog, update changelog, release notes, validate commits, commit history, version history, changelog update, git log report

## IA-First Contract
Inputs
- Rango (desde/hasta, tags, fecha)
- Formato (md, compacto)
- Alcance (scope, autor, componente)

Constraints
- No perder historial (FIFO 1000 lineas)
- Respetar convenciones de commit

## Outputs
- `CHANGELOG.md` (raiz): entradas escritas a mano bajo `## [Unreleased]`
- `.claude/Framework/reports/changelog/activity-report.md`: informe generado, no versionado
- `release-notes.md` (si se solicita)

## Error Codes
- `CHANGELOG-NO-COMMITS`: No hay commits en el rango
- `CHANGELOG-FORMAT-FAIL`: Formato de salida invalido

## Que hace?

El informe de actividad se genera desde git log con tres zonas de detalle:
1. **Ultimos 7 dias** - Detalle completo (commit por commit)
2. **Ultimo mes** - Resumen medio (agrupado por dia)
3. **Historial** - Resumen minimo (agrupado por mes)

## Caracteristicas v3.0 (JavaScript)

### Core
- **FIFO automatico**: Maximo 1000 lineas
- **Categorizacion**: Detecta tipos (feat, fix, refactor, docs, style, test, chore)
- **Multi-formato**: Markdown estandar, compacto, JSON
- **Velocity Metrics**: Commits por periodo, promedios diarios

### Scripts
- **Zero dependencies**: Node.js puro sin dependencias externas
- **Windows compatible**: Funciona en PowerShell/CMD
- **Modular**: common.js con funciones compartidas

## Uso

### Generar el informe de actividad:
```bash
node .claude/core/scripts/changelog/generate.js
```

### Modo compacto (formato simplificado):
```bash
node .claude/core/scripts/changelog/generate.js --compact
```

### Filtros avanzados:
```bash
# Solo features
node .claude/core/scripts/changelog/generate.js --scope=feat

# Ultimos 10 commits
node .claude/core/scripts/changelog/generate.js --limit=10

# Filtrar por autor
node .claude/core/scripts/changelog/generate.js --author=Chema
```

### Quality Gate (validacion de commits):
```bash
# Validar un mensaje de commit
node .claude/core/scripts/changelog/commit-quality-gate.js .git/COMMIT_EDITMSG
```

### Release Notes:
```bash
# Desde ultimo tag
node .claude/core/scripts/changelog/release-notes.js --last-tag --version=3.0.0

# Entre refs especificas
node .claude/core/scripts/changelog/release-notes.js --from=v1.0.0 --to=HEAD

# Formato JSON
node .claude/core/scripts/changelog/release-notes.js --last-tag --format=json
```

## Formato del informe de actividad

```markdown
+----------------------------------------------------------------------------
|                        CHANGELOG - MAIS+ FRAMEWORK
|    Generated: 2026-02-13 10:15 UTC                   Total Commits: 22
+----------------------------------------------------------------------------

[R] 22 commits | 9 features | 0 fixes | Last: Feb 13, 2026

+============================================================================
|                    [LIGHTNING] VELOCITY & ACTIVITY METRICS
+============================================================================
|  [CHART] COMMITS BY PERIOD
|     Last 7d:    22 commits  (3.1/day)
|     Last 30d:   22 commits  (0.7/day)
|     Last 90d:   22 commits  (0.2/day)
+============================================================================

+----------------------------------------------------------------------------
|   [CAL] LATEST CHANGES - Last 7 Days
+----------------------------------------------------------------------------
|   [*] NEW (9)
|   [d47b8526] 02/12 - feat(skills): upgrade to MAIS+ v2.0...
```

## Validaciones del Quality Gate

El quality gate valida:
- Formato: Conventional Commits (type: subject o type(scope): subject)
- Longitud subject: 10-72 caracteres
- Longitud body: Max 72 caracteres por linea
- Sin patrones prohibidos: wip, tmp, xxxxx, fix fix, etc.

## Categorias detectadas

| Prefijo | Categoria | Simbolo |
|---------|-----------|---------|
| feat | New Features | * |
| fix | Bug Fixes | ! |
| refactor | Refactor | ? |
| docs | Documentation | # |
| style | Style | $ |
| test | Tests | + |
| chore | Maintenance | ~ |
| perf | Performance | ^ |

## Scripts incluidos

| Script | Proposito |
|--------|-----------|
| `common.js` | Modulo comun (git, parsing, validation) |
| `generate.js` | Informe de actividad desde git log |
| `commit-quality-gate.js` | Validador de mensajes de commit |
| `release-notes.js` | Generador de release notes |

JavaScript puro, sin dependencias.

## Ruta de scripts

```
.claude/core/scripts/changelog/
├── common.js              # Funciones compartidas
├── generate.js            # Informe de actividad
├── commit-quality-gate.js # Validador
└── release-notes.js       # Generador de release notes
```

## Workflow
1. Collect git history for the target range.
2. Normalize entries and group by type.
3. Apply filters, limits, and formatting rules.
4. Write the activity report. Add CHANGELOG.md entries by hand under `## [Unreleased]`.
5. Validate line limits and quality gates.

---
*changelog v3.1 | MAIS+ Framework | JavaScript | Zero Dependencies | Windows Compatible*
