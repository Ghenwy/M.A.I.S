# Plan: Remediacion Quirurgica -- Auditoria de Reglas MAIS+ v10.3.2

## Context

Auditoria completa de 26 ficheros (17 en `.claude/rules/` + 9 CLAUDE.md cascade) revelo:
- Score global: 6.4/10
- 1 contradiccion P0 (Task tool vs Agent tool)
- 5 violaciones ASCII 7-bit en 3 ficheros CLAUDE.md
- 7 categorias de datos stale (skills, suites, prompts, notifications, fechas, phantom command)
- 6 paths fantasma referenciados pero inexistentes
- 4 anomalias estructurales (footer duplicado, numeracion rota, fecha frontmatter, regla redundante)
- 1 fichero 100% redundante (rules-core-compressed.md)

Objetivo: elevar score de 6.4 a ~8.0+ con cambios quirurgicos en 6 fases independientes.

---

## Dependency Graph

```
Phase 1 (P0 fix) -----> Phase 4 (stale data) [ambos tocan rules.md y SOT]
Phase 2 (ASCII)  -----> independiente
Phase 3 (struct) -----> Phase 6 (consolidacion) [Phase 3 modifica compressed, Phase 6 lo elimina]
Phase 5 (phantom)-----> independiente
```

Orden de ejecucion: 1 -> 2 -> 3 -> 4 -> 5 -> 6

---

## FASE 1: Contradiccion P0 -- "Task tool" vs "Agent tool"

**Riesgo**: ALTO. Son herramientas diferentes en Claude Code. 3/4 ficheros dicen "Agent tool", solo rules.md dice "Task tool".

### Fix 1.1: `.claude/rules/rules.md` L79

```
OLD: use **Task tool** (no output limit) instead of Skill tool
NEW: use **Agent tool** (no output limit) instead of Skill tool
```

### Fix 1.2: `.claude/rules/rules.md` L80

```
OLD: retry via Task tool with the correct
NEW: retry via Agent tool with the correct
```

### Fix 1.3: `.claude/commands/CLAUDE.md` L35

```
OLD: via Task tool, not Skill tool
NEW: via Agent tool, not Skill tool
```

### Validacion Fase 1

```bash
grep -rn "Task tool" .claude/rules/rules.md .claude/commands/CLAUDE.md
# Expected: 0 matches
grep -n "Agent tool" .claude/rules/rules.md | head -3
# Expected: L79, L80
```

**LOC impact**: 0
**Commit**: `fix(rules): correct Task tool -> Agent tool contradiction (P0)`

---

## FASE 2: Violaciones ASCII 7-bit

**Riesgo**: ALTO. Los ficheros CLAUDE.md violan la regla que ellos mismos imponen.

### Fix 2.1: `.claude/CLAUDE.md` L69 -- em dash U+2014

```
OLD: ## Agents (34) — v2.1.1 Hierarchy
NEW: ## Agents (34) -- v2.1.1 Hierarchy
```

### Fix 2.2: `.claude/agents/CLAUDE.md` L23 -- em dash U+2014

```
OLD: ## Agents (34) — v2.1.1 Hierarchy
NEW: ## Agents (34) -- v2.1.1 Hierarchy
```

### Fix 2.3: `.claude/agents/CLAUDE.md` L27 -- em dash U+2014

```
OLD: agents.json` — Machine-readable
NEW: agents.json` -- Machine-readable
```

### Fix 2.4: `.claude/core/CLAUDE.md` L38 -- star emoji U+2B50

```
OLD: |-- integration/     # Integration tests (v10.3.2+) ⭐
NEW: |-- integration/     # Integration tests (v10.3.2+)
```

### Fix 2.5: `.claude/core/CLAUDE.md` L93 -- em dash U+2014

```
OLD: .claude/core/scripts/shared/` — use these
NEW: .claude/core/scripts/shared/` -- use these
```

### Validacion Fase 2

```bash
LC_ALL=C grep -Prn '[^\x00-\x7F]' .claude/CLAUDE.md .claude/agents/CLAUDE.md .claude/core/CLAUDE.md
# Expected: 0 matches
```

**LOC impact**: 0
**Commit**: `fix(ascii): remove 5 non-ASCII chars (em dashes + emoji) from CLAUDE.md cascade`

---

## FASE 3: Anomalias Estructurales

**Riesgo**: MEDIO. Footers duplicados, numeracion rota, fechas inconsistentes.

### Fix 3.1: `.claude/rules/github-rules.md` -- eliminar footer duplicado L21-22

Eliminar las 2 lineas del primer footer (L21: `---`, L22: `*MAIS+ Framework v10.3.2 | GitHub Rules*`).
Mantener solo el footer completo de L24-25 con fecha.

```
DELETE lines 21-22:
---
*MAIS+ Framework v10.3.2 | GitHub Rules*
```

**LOC**: 25 -> 23

### Fix 3.2: `.claude/rules/rules.md` -- renumerar secciones Operation Rules

```
L72 OLD: ## 5. Directory Creation Verification (MANDATORY)
L72 NEW: ## 4. Directory Creation Verification (MANDATORY)

L78 OLD: ## 6. Heavy Command Dispatch (Token Limit Protection)
L78 NEW: ## 5. Heavy Command Dispatch (Token Limit Protection)
```

### Fix 3.3: `.claude/rules/rules-core-compressed.md` -- fix fecha frontmatter

```
L7 OLD: last_verified: 2026-03-04
L7 NEW: last_verified: 2026-03-05
```

### Fix 3.4: `.claude/rules/rules-core-compressed.md` -- merge regla #9 en #1

Regla 1 y regla 9 son semanticamente redundantes (ambas sobre RUNNABILITY_GAP).

```
L16 OLD: 1. No Simulation: Never simulate results. Declare RUNNABILITY_GAP if cannot verify.
L16 NEW: 1. No Simulation: Never simulate results. Declare RUNNABILITY_GAP if cannot verify. Never mark OK/READY without evidence.

DELETE L24: 9. RUNNABILITY_GAP: Declare when execution cannot be verified. Never mark OK/READY without evidence.

Renumerar: 10->9, 11->10, 12->11, 13->12
```

**LOC**: 32 -> 30

### Fix 3.5: `.claude/rules/rules.md` L14 -- trailing whitespace

```
L14 OLD: "...read this rules.md complete. " (trailing space)
L14 NEW: "...read this rules.md complete."
```

### Validacion Fase 3

```bash
grep -c "MAIS+ Framework" .claude/rules/github-rules.md
# Expected: 1
grep -n "^## [0-9]" .claude/rules/rules.md
# Expected: sequential 1,2,3,4,5
head -8 .claude/rules/rules-core-compressed.md | grep "last_verified"
# Expected: 2026-03-05
grep -c "RUNNABILITY_GAP" .claude/rules/rules-core-compressed.md
# Expected: 1 (merged)
```

**LOC impact total**: -4
**Commit**: `fix(rules): structural fixes -- duplicate footer, section numbering, frontmatter date, rule dedup`

---

## FASE 4: Datos Stale

**Riesgo**: MEDIO. Conteos incorrectos desinforman a agentes y usuarios.

### Fix 4.1: Skills count 37 -> 38 (3 ficheros)

SOT ya dice 38 (correcto). Ficheros stale:

**4.1a** `CLAUDE.md` (root) L30:
```
OLD: **Skills** (37), **Agents** (34)
NEW: **Skills** (38), **Agents** (34)
```

**4.1b** `.claude/templates/CLAUDE.md` L17:
```
OLD: | 37 skills |
NEW: | 38 skills |
```

**4.1c** `.claude/skills/CLAUDE.md` -- verificar L27. Si dice 37, cambiar a 38. [VERIFY AT EXECUTION]

### Fix 4.2: Test suites count (2 ficheros)

Verificado: 33 suite keys en runner.js TEST_SUITES. SOT dice 22.

**4.2a** `.claude/CLAUDE.md` (SOT) L145:
```
OLD: | 22 suites |
NEW: | 33 suites |
```

**4.2b** `.claude/core/CLAUDE.md` L36:
```
OLD: # Test framework (22+ suites)
NEW: # Test framework (33 suites)
```

### Fix 4.3: Prompts count (templates/CLAUDE.md, 5 lineas)

Verificado contra prompts-index.json: 184 total, 147 generation, 37 operational.

**4.3a** L34: `93 prompts` -> `184 prompts`
**4.3b** L43: `Prompts Library (93 prompts)` -> `Prompts Library (184 prompts)`
**4.3c** L49: `| 65 |` -> `| 147 |`
**4.3d** L50: `| 30 |` -> `| 37 |`
**4.3e** L56: `94 prompts` -> `184 prompts`

### Fix 4.4: Notification modules 7 -> 14 (core/CLAUDE.md)

**4.4a** `.claude/core/CLAUDE.md` L27:
```
OLD: # Telegram notification system (7 modules)
NEW: # Telegram notification system (14 modules)
```

### Fix 4.5: GitHub Playbook date (3 ficheros)

Verificado: github.md footer dice `Last Verified: 2026-03-05`.

**4.5a** `.claude/CLAUDE.md` (SOT) L55:
```
OLD: (VERIFIED 2026-02-19)
NEW: (VERIFIED 2026-03-05)
```

**4.5b** `.claude/core/CLAUDE.md` L82:
```
OLD: | 2026-02-19 |
NEW: | 2026-03-05 |
```

**4.5c** `.claude/rules/playbooks.md` L15:
```
OLD: Verified 2026-03-02
NEW: Verified 2026-03-05
```

### Fix 4.6: Phantom command /mais_dashboard -> /tui (SOT L126)

```
OLD: **Dashboard**: `/mais_dashboard` |
NEW: **Dashboard**: `/tui` |
```

### Validacion Fase 4

```bash
grep -rn "37 skills" CLAUDE.md .claude/skills/ .claude/templates/CLAUDE.md
# Expected: 0
grep -rn "22 suites\|22+ suites" .claude/CLAUDE.md .claude/core/CLAUDE.md
# Expected: 0
grep -rn "93 prompts\|94 prompts" .claude/templates/CLAUDE.md
# Expected: 0
grep "7 modules" .claude/core/CLAUDE.md
# Expected: 0
grep "2026-02-19" .claude/CLAUDE.md .claude/core/CLAUDE.md
# Expected: 0
grep "/mais_dashboard" .claude/CLAUDE.md
# Expected: 0
```

**LOC impact**: 0
**Commit**: `fix(data): update stale counts -- skills 38, suites 33, prompts 184, notifications 14, dates, dashboard ref`

---

## FASE 5: Paths Fantasma

**Riesgo**: BAJO. Referencias a paths inexistentes. Documentacion inexacta pero no behavioral.

### Fix 5.1: `.claude/core/CLAUDE.md` L35 -- legacy symlink phantom

```
OLD: |-- templates/           # MIGRATED -> .claude/templates/ (legacy symlink)
NEW: |-- templates/           # MIGRATED -> .claude/templates/ (removed)
```

### Fix 5.2: `.claude/core/CLAUDE.md` L71 -- notifications/index.js phantom

L71 referencia `index.js` que no existe. L72 ya cubre `notification-hook.js` (el entry point real).
Eliminar L71 entera.

```
DELETE L71: | scripts/notifications/index.js | Telegram notifications (init/notify/shutdown) |
```

**LOC**: 98 -> 97

### Fix 5.3-5.5: `.claude/Framework/CLAUDE.md` -- 3 paths fantasma

Eliminar 3 lineas que referencian dirs inexistentes:

```
DELETE L31: |   |-- ai/cascade-v2/   # Cascade evolution docs
DELETE L32: |   |-- research/        # RESEARCH-02 to RESEARCH-09 reports
DELETE L36: |-- hooks/               # Git hooks
```

**LOC**: 89 -> 86

### Fix 5.6: `settings.template.json` phantom -- DEFERRED

SOT L52 referencia `settings.template.json` que no existe en root. Dos opciones:
a) Crear el fichero (fuera de scope de esta remediacion)
b) Anotar como "(create from secrets structure)"

**Decision**: DEFER. No es critico y crear el fichero requiere decision de contenido separada.

### Validacion Fase 5

```bash
for p in ".claude/core/templates" ".claude/core/scripts/notifications/index.js" \
         ".claude/Framework/docs/ai/cascade-v2" ".claude/Framework/docs/research" \
         ".claude/Framework/hooks"; do
  grep -rl "$(basename $p)" .claude/core/CLAUDE.md .claude/Framework/CLAUDE.md 2>/dev/null
done
# Expected: 0 matches for deleted references
wc -l .claude/core/CLAUDE.md .claude/Framework/CLAUDE.md
# Expected: core ~97 (<=100), Framework ~86 (<=100)
```

**LOC impact**: -4
**Commit**: `fix(docs): remove 5 phantom path references from CLAUDE.md cascade`

---

## FASE 6: Consolidacion -- Eliminar rules-core-compressed.md

**Riesgo**: BAJO. Fichero 100% redundante. Todas sus reglas existen en ficheros fuente.

### Justificacion

- 14 reglas (12 tras Fase 3): TODAS duplicadas de rules.md, security.md, behaviour.md, develop_basics.md
- Fecha ya desincronizada (evidencia de maintenance burden)
- No listado en README.md ni en "Extended Rules" de rules.md (huerfano)
- SOT ya tiene Critical Rules 1-11 que cubren lo mismo
- Ahorro: ~265 tokens por conversacion

### Accion

```bash
git rm .claude/rules/rules-core-compressed.md
```

### Verificacion post-eliminacion

```bash
[ -f .claude/rules/rules-core-compressed.md ] && echo "FAIL" || echo "OK: deleted"
grep -rn "rules-core-compressed" .claude/ --include="*.md" | grep -v plans/ | grep -v temp/
# Expected: 0 matches en ficheros activos
```

**LOC impact**: -30
**Commit**: `chore(rules): remove redundant rules-core-compressed.md (100% covered by source files)`

---

## DOUBLE-CHECK FINAL (post todas las fases)

```bash
echo "=== DC1: P0 CONTRADICTION ==="
grep -rn "Task tool" .claude/rules/ .claude/commands/CLAUDE.md && echo "FAIL" || echo "PASS"

echo "=== DC2: ASCII 7-BIT ==="
LC_ALL=C grep -Prn '[^\x00-\x7F]' .claude/CLAUDE.md .claude/agents/CLAUDE.md .claude/core/CLAUDE.md .claude/rules/*.md 2>/dev/null && echo "FAIL" || echo "PASS"

echo "=== DC3: STRUCTURAL ==="
grep -c "MAIS+ Framework" .claude/rules/github-rules.md | grep -q "^1$" && echo "PASS" || echo "FAIL"

echo "=== DC4: STALE DATA ==="
grep -rn "37 skills\|22 suites\|93 prompts\|7 modules\|2026-02-19\|/mais_dashboard" \
  .claude/CLAUDE.md .claude/core/CLAUDE.md .claude/templates/CLAUDE.md .claude/skills/CLAUDE.md CLAUDE.md && echo "FAIL" || echo "PASS"

echo "=== DC5: PHANTOM PATHS ==="
[ -f .claude/rules/rules-core-compressed.md ] && echo "FAIL" || echo "PASS"

echo "=== DC6: LOC LIMITS ==="
echo "SOT:"; wc -l .claude/CLAUDE.md           # <=200
echo "rules.md:"; wc -l .claude/rules/rules.md  # <=200
echo "README.md:"; wc -l .claude/rules/README.md # <=100
wc -l .claude/rules/*.md | sort -rn | head -5
find .claude -name "CLAUDE.md" -exec wc -l {} \; | sort -rn | head -5

echo "=== DC7: TEST SUITE ==="
node .claude/core/test/runner.js --all 2>&1 | tail -5
# Expected: 0 FAIL
```

---

## Resumen de Impacto

| Dimension | Antes | Despues | Mejora |
|-----------|-------|---------|--------|
| Contradicciones P0 | 1 | 0 | Eliminada |
| ASCII violations | 5 | 0 | 100% clean |
| Datos stale | 24 verificaciones FAIL | ~2 (deferred) | 92% fix |
| Footers duplicados | 1 | 0 | Eliminado |
| Ficheros redundantes | 1 | 0 | -265 tokens |
| Reglas redundantes internas | 1 (compressed #1/#9) | 0 | Merged |
| LOC total eliminadas | 0 | -38 | Mas lean |
| Ficheros tocados | 0 | ~15 | 6 commits atomicos |

**Score estimado post-remediacion**: 7.8-8.2/10

---

## Ficheros Criticos (orden de mas ediciones)

| Fichero | Fases | Ediciones |
|---------|-------|-----------|
| `.claude/CLAUDE.md` (SOT) | 2,4 | ASCII L69 + suites L145 + playbook L55 + dashboard L126 |
| `.claude/core/CLAUDE.md` | 2,4,5 | ASCII L38,L93 + suites L36 + notifications L27 + playbook L82 + phantom L35,L71 |
| `.claude/rules/rules.md` | 1,3 | Task->Agent L79-80 + numbering L72,L78 + whitespace L14 |
| `.claude/templates/CLAUDE.md` | 4 | prompts count 5 lineas |
| `.claude/rules/rules-core-compressed.md` | 3,6 | date fix + rule merge + DELETE |
| `.claude/rules/github-rules.md` | 3 | footer duplicado |
| `.claude/Framework/CLAUDE.md` | 5 | 3 phantom paths |
| `.claude/agents/CLAUDE.md` | 2 | ASCII L23,L27 |
| `.claude/commands/CLAUDE.md` | 1 | Task->Agent L35 |
| `.claude/rules/playbooks.md` | 4 | date fix L15 |
| `CLAUDE.md` (root) | 4 | skills 37->38 |

---

## Rollback Strategy

Cada fase es un commit atomico. Rollback individual: `git revert <hash>`.
Rollback total: `git revert HEAD~6..HEAD` (6 commits).

---

## Items DEFERRED (fuera de scope)

1. `settings.template.json` -- crear fichero real (requiere decision de contenido)
2. Skills category breakdown en skills/CLAUDE.md (automation: 12->14, other: 2->3)
3. Prompts history entry L77 en templates/CLAUDE.md (referencia historica, no normativa)
4. HARDRULES inline en 34 agent specs (~4,500 tokens redundancia) -- requiere plan separado
5. Reglas inenforceable (31% del total) -- requiere refactor de contenido, no solo fixes
6. Coverage gaps (rate limiting, migration safety, GDPR) -- requiere nuevas reglas
7. README.md near limit (97/100) -- no se toca; si Phase 6 elimina compressed, no necesita entry

---

## Constraints

- Todos los ficheros deben cumplir LOC limits de file-limits.md
- ASCII 7-bit en rules/ y CLAUDE.md (sin acentos, sin emoji)
- Conventional commits (fix/chore)
- git commit only -- NO push salvo peticion explicita
- Verificar antes de cada commit (pre-commit gate)
- Un cambio logico por commit
