---
name: changelog
description: Use when/Usar cuando you need to generate or update a changelog from git history with quality gates.
---
# Changelog Generator v2.0 - MAIS+ Framework

Skill que genera y mantiene el changelog del framework automaticamente desde git log con capacidades avanzadas.

## Triggers
- generar changelog
- actualizar changelog
- release notes
- validar commits

## IA-First Contract
Inputs
- Rango (desde/hasta, tags, fecha)
- Formato (md, json, compacto)
- Alcance (scope, autor, componente)

Constraints
- No perder historial (FIFO 1000 lineas)
- Respetar convenciones de commit

## Outputs
- `.claude/CHANGELOG.md`
- `CHANGELOG-COMPACT.md` (si --compact)
- `release-notes.md` (si se solicita)

## Error Codes
- `CHANGELOG-NO-COMMITS`: No hay commits en el rango
- `CHANGELOG-FORMAT-FAIL`: Formato de salida invalido
- `CHANGELOG-HOOK-MISSING`: Hook no instalado

## ?Que hace?

Genera changelog acumulativo desde git log con tres zonas de detalle:
1. **Ultimos 7 dias** - Detalle completo (commit por commit)
2. **Ultimo mes** - Resumen medio (agrupado por dia)
3. **Historial** - Resumen minimo (agrupado por mes)

## Caracteristicas v2.0

### Core
- **FIFO automatico**: Maximo 1000 lineas. Si excede, elimina entradas mas viejas
- **Checkpoint**: Guarda el ultimo commit procesado para no reprocesar
- **Categorizacion**: Detecta tipos (feat, fix, refactor, docs, style, test, chore)
- **Multi-formato**: Markdown estandar, compacto, JSON

### Novedades v2.0
- **[Chart] Velocity Metrics**: Commits por periodo, promedios diarios, tendencias (^v->), streak
- **[Warning][?] Breaking Changes Box**: Alerta prominente con breaking changes detectados
- **[Search] Filter Views**: Filtrado por componente, autor, scope, fecha, limite
- **[Edit] Compact Mode**: Salida densa para power users
- **[Target] Quality Gate**: Validacion de formato de commits (pre-commit hook)
- **[EMOJI] Release Notes**: Generacion automatica de release notes

## Uso

### Generar changelog estandar:
```bash
python .claude/skills/changelog/generate.py
```

### Modo compacto (power users):
```bash
python .claude/skills/changelog/generate.py --compact
# Salida: CHANGELOG-COMPACT.md
```

### Filtros avanzados:
```bash
# Solo features del dashboard
python .claude/skills/changelog/generate.py --scope=feat --component=dashboard

# Ultimos 10 commits de Chema
python .claude/skills/changelog/generate.py --author=Chema --limit=10

# Commits desde fecha especifica
python .claude/skills/changelog/generate.py --since=2025-01-01 --until=2025-01-31
```

### Quality Gate (validacion de commits):
```bash
# Instalar hook
python .claude/skills/changelog/install_hook.py

# Desinstalar hook
python .claude/skills/changelog/install_hook.py --uninstall

# Validar manualmente un commit
python .claude/skills/changelog/commit_quality_gate.py .git/COMMIT_EDITMSG
```

### Release Notes:
```bash
# Desde ultimo tag
python .claude/skills/changelog/release_notes.py --last-tag --version=2.0.0

# Entre refs especificas
python .claude/skills/changelog/release_notes.py --from=v1.0.0 --to=HEAD

# Formato JSON
python .claude/skills/changelog/release_notes.py --last-tag --format=json
```

## Formato de salida estandar

```markdown
+----------------------------------------------------------------------------
|                        CHANGELOG - MAIS+ FRAMEWORK
|    Generated: 2026-02-03 17:05 UTC                   Total Commits: 343
+----------------------------------------------------------------------------

[Rocket] 343 commits | 144 features | 11 fixes | Last: Feb 03, 2026
[Package] v9.9.1 | Released: Feb 03, 2026 | Since: Oct 2025

+============================================================================
|                    [Lightning] VELOCITY & ACTIVITY METRICS
+============================================================================
|  [Chart] COMMITS BY PERIOD
|     Last 7d:    26 commits  ( 3.7/day)  ^
|     Last 30d:  115 commits  ( 3.8/day)  v
|     Last 90d:  286 commits  ( 3.2/day)  ->
|  [Target] ACTIVITY INSIGHTS
|     Current streak:  2 day(s)
|     Most active day: 2025-11-11 (26 commits)
|     Activity density: [++++++++++] 100%
+============================================================================

+----------------------------------------------------------------------------
|   [Calendar] LATEST CHANGES - Last 7 Days
+----------------------------------------------------------------------------
|   [*] NEW (7)
|   [c42b1731] 01/27 - feat(git): implement unified git workflow...
|   ...
```

## Validaciones del Quality Gate

El quality gate valida:
- [Check] **Formato**: Conventional Commits (type: subject o type(scope): subject)
- [Check] **Longitud subject**: 10-72 caracteres
- [Check] **Longitud body**: Max 72 caracteres por linea
- [Check] **Sin patrones prohibidos**: wip, tmp, xxxxx, fix fix, etc.

## Categorias detectadas

| Prefijo | Categoria | Emoji |
|---------|-----------|------|
| feat | New Features | [*] |
| fix | Bug Fixes | [Bug] |
| refactor | Refactor | [*][?] |
| docs | Documentation | [EMOJI] |
| style | Style | [EMOJI] |
| test | Tests | [Check] |
| chore | Maintenance | [Tool] |
| perf | Performance | [Lightning] |

## Configuracion

Los limites y rutas se configuran en `generate.py`:
```python
MAX_LINES = 1000          # FIFO maximo
MAX_DETAIL_DAYS = 7       # Zona detalle
MAX_MEDIUM_DAYS = 30      # Zona media
OUTPUT_FILE = ".claude/CHANGELOG.md"
CHECKPOINT_FILE = ".claude/skills/changelog/.checkpoint"
```

## Scripts incluidos

| Script | Proposito |
|--------|-----------|
| `generate.py` | Generador principal de changelog |
| `filters.py` | Modulo de filtrado de commits |
| `commit_quality_gate.py` | Validador de mensajes de commit |
| `install_hook.py` | Instalador/desinstalador de hook |
| `release_notes.py` | Generador de release notes |

## Implementacion

El script `generate.py`:
1. Lee checkpoint (o inicia desde primer commit)
2. Obtiene commits nuevos con `git log`
3. Aplica filtros si estan configurados
4. Categoriza y agrupa por zonas
5. Calcula estadisticas y metricas de velocidad
6. Aplica template con ASCII boxes
7. Si > max_lines: aplica FIFO (elimina entradas viejas)
8. Guarda changelog y checkpoint

---
*Changelog Skill v2.0 | Multi-format | Velocity Metrics | Quality Gate*

## Workflow
1. Collect git history for the target range.
2. Normalize entries and group by type.
3. Apply filters, limits, and formatting rules.
4. Update changelog file in place.
5. Validate line limits and quality gates.

## Examples
**Example 1**
- Input: Update changelog since last tag.
- Output: FIFO entries with quality gate summary.

**Example 2**
- Input: Generate compact changelog for release notes.
- Output: Short summary with metrics and top changes.
