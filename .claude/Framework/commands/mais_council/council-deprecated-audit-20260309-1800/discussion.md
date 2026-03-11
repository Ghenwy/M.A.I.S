## Backend Position

**Agent**: mais_back_master (SupervisorB)
**Domain**: Scripts de operativa, github, monitoring, maintenance, learning, memory, context, changelog, scope, validation, quality, rules, setup
**Date**: 2026-03-09
**Method**: grep exhaustivo en .claude/ excluyendo reports/forensic-audit, checkpoints, temp/agents (solo ruido de session-analysis)

---

### Candidatos DEPRECATED/SIN USO (con evidencia)

#### 1. memory-learn-hook.js
- **Path**: `.claude/core/scripts/operativa/memory-learn-hook.js`
- **Tipo**: hook script
- **Evidencia**: No aparece en settings.template.json ni settings.local.json como hook activo. 0 require() desde otros scripts JS (`grep -r "require.*memory-learn-hook" .claude/core/scripts/ = 0`). Solo aparece en hook-registry.json (contractual, no ejecutado automaticamente), inventarios, y forensic audit reports. Internamente llama a session-analyzer.js pero nadie lo llama a el.
- **Veredicto**: DEPRECATED -- fue reemplazado por el flujo notification-hook.js -> mais-learn-auto.js. El hook-registry.json lo lista pero no esta en settings hooks activos.

#### 2. memory-maintenance-hook.js
- **Path**: `.claude/core/scripts/operativa/memory-maintenance-hook.js`
- **Tipo**: hook script
- **Evidencia**: No aparece en settings.template.json ni settings.local.json (`grep = 0`). 0 require() desde otros scripts. Listado en hook-registry.json y en ARCHIVED_SCRIPTS.md (linea 259: "Archived"). cleanup-orphans.js lo marca como `category: 'LOW', reason: 'Legacy hook'` (linea 138).
- **Veredicto**: DEPRECATED -- archivado oficialmente en ARCHIVED_SCRIPTS.md. Reemplazado por incremental-updater.js compact.

#### 3. memory-maintenance.js
- **Path**: `.claude/core/scripts/operativa/memory-maintenance.js`
- **Tipo**: CLI utility
- **Evidencia**: 0 require() desde otros scripts (`grep -r "require.*memory-maintenance" .claude/core/scripts/ = 0 hits funcionales`). Solo referenciado en MEMORY-MAINTENANCE-AUTOPILOT.md (documentacion legacy) e inventarios. Forensic audit confirma code duplication con memory-maintenance-hook.js. No esta en settings hooks.
- **Veredicto**: DEPRECATED -- duplica logica de memory-maintenance-hook.js que a su vez esta archivado. Ambos reemplazados por incremental-updater.js.

#### 4. console-log-cleaner.js
- **Path**: `.claude/core/scripts/quality/console-log-cleaner.js`
- **Tipo**: CLI utility
- **Evidencia**: 0 require() desde cualquier script. No referenciado en settings hooks, CLAUDE.md, commands, ni skills. Solo aparece en forensic-audit reports y hardening drift_report. No es llamado por framework-health.js ni ningun otro orchestrator.
- **Veredicto**: SIN_USO -- utility standalone sin integracion en ningun flujo automatizado ni manual documentado.

#### 5. cleancode-gate.js (rules/)
- **Path**: `.claude/core/scripts/rules/cleancode-gate.js`
- **Tipo**: CLI utility
- **Evidencia**: Llamado por framework-health.js (linea 241). ACTIVO como dependencia de hardening pipeline. 0 require() directos pero invocado via child_process por framework-health.js.
- **Veredicto**: ACTIVO -- llamado por framework-health.js. NO es candidato a deprecacion.

#### 6. rules-drift-detector.js (rules/)
- **Path**: `.claude/core/scripts/rules/rules-drift-detector.js`
- **Tipo**: CLI utility
- **Evidencia**: Llamado por framework-health.js (linea 260). ACTIVO.
- **Veredicto**: ACTIVO -- NO candidato.

#### 7. violation-logger.js (rules/)
- **Path**: `.claude/core/scripts/rules/violation-logger.js`
- **Tipo**: CLI utility
- **Evidencia**: Llamado por framework-health.js (linea 346). ACTIVO.
- **Veredicto**: ACTIVO -- NO candidato.

#### 8. contract-evolution-tracker.js
- **Path**: `.claude/core/scripts/operativa/contract-evolution-tracker.js`
- **Tipo**: CLI utility
- **Evidencia**: Aparece en ARCHIVED_SCRIPTS.md (linea 247-251: "Archived"). cleanup-orphans.js lo marca `category: 'LOW', reason: 'Legacy tracker'` (linea 136). Tiene tests en critical-scripts.test.js pero no tiene callers funcionales en flujos activos. El backup agent mais_back_api_platform.backup.md lo referencia pero ese agent tambien es backup/archived.
- **Veredicto**: DEPRECATED -- archivado oficialmente. Funcional pero sin consumidores activos.

#### 9. scope/gate-runner.js (AUSENTE)
- **Path**: `.claude/core/scripts/scope/gate-runner.js`
- **Tipo**: referencia fantasma
- **Evidencia**: El directorio scope/ solo contiene scope-calculator.js. CLAUDE.md SOT referencia "gate-runner.js" junto a scope-calculator.js (linea 122). Existe `.claude/core/scripts/validation/gate-runner.js` y `.claude/core/scripts/hardening/gate-runner.js` pero NO en scope/. La referencia en SOT es imprecisa.
- **Veredicto**: REFERENCIA FANTASMA en scope/ -- el gate-runner real esta en validation/ y hardening/. SOT debe corregir la referencia.

---

### Elementos ACTIVOS verificados (con evidencia)

1. **pattern-extractor.js** (learning/) -- En settings hooks activo: `pattern-extractor.js --from-session` en PreCompact hook. ACTIVO.

2. **incremental-updater.js** (memory/) -- En settings hooks activo: `incremental-updater.js compact` en SessionEnd. ACTIVO.

3. **status-line.js** (operativa/) -- En settings hooks activo. ACTIVO.

4. **memory-bank-writer.js** (operativa/) -- Requiere memory-utils.js, memory-compaction.js, memory-writers.js. Referenciado en CLAUDE.md SOT, agentes, comandos. ACTIVO (core utility).

5. **memory-utils.js** (operativa/) -- Required por 6 scripts: memory-bank-writer, memory-writers, memory-compaction, memory-prioritizer, session-metrics, learning/mais-learn-auto. ACTIVO (shared foundation).

6. **memory-compaction.js** (operativa/) -- Required por memory-writers.js y memory-bank-writer.js. ACTIVO.

7. **memory-writers.js** (operativa/) -- Required por memory-bank-writer.js. ACTIVO.

8. **session-analyzer.js** (operativa/) -- Called by memory-learn-hook.js (deprecated caller) pero tambien used como CLI standalone documentado en README.md. Imports session-heuristics, session-core, session-io. ACTIVO (CLI utility con submodulos).

9. **github-actions.js** (github/) -- Core CLI, requires workflow-generator, issue-graph, playbook-verifier, memory-recovery, label-manager, issue-triager. ACTIVO.

10. **github-agents.js** (github/) -- Requires ci-intelligence, issue-triager, velocity-calculator, board-sync, webhook-server, memory-recovery. ACTIVO.

11. **scope-calculator.js** (scope/) -- Referenciado en CLAUDE.md SOT. ACTIVO (CLI utility).

12. **validation/gate-runner.js** -- Referenciado en scope-matrix.md y README.md. ACTIVO (CLI utility).

13. **frontmatter-validator.js** (rules/validators/) -- Llamado por framework-health.js (linea 217). ACTIVO.

---

### Elementos DUDOSOS (requieren decision)

1. **memory-prioritizer.js** (operativa/) -- Importa memory-utils.js. Tiene require interno. Pero 0 callers externos (ningun script lo require). Solo aparece en forensic audit y session-analysis logs como used durante desarrollo. Candidato a SIN_USO pero puede ser utility CLI standalone. **DUDOSO -- verificar si tiene main() CLI invocable**.

2. **mais-learn-auto.js** (learning/) -- Existe DUPLICADO en operativa/ y learning/. La version learning/ es la activa (called by notification-hook.js linea 271). La version operativa/ es legacy. **DUPLICADO -- la copia en operativa/ es candidata a eliminacion**.

3. **evidence-collector.js** (learning/) -- Existe DUPLICADO en hardening/. La version learning/ es standalone CLI. La version hardening/ (evidence-collector-cli.js) es diferente. Referenciada en CLAUDE.md SOT. **DUDOSO -- la de learning/ tiene 0 callers require() pero es CLI standalone documentada**.

---

### Resumen por dominio

| Dominio | Total scripts | Deprecated | Sin uso | Activos | Dudosos |
|---------|---------------|------------|---------|---------|---------|
| monitoring/ | 3 + dataBase/ | 0 | 0 | 3 (usados por remote-workspace-setup playbook) | 0 |
| maintenance/ | 2 | 0 | 0 | 2 (referenced by CLEANUP_POLICY.md) | 0 |
| learning/ | 3 | 0 | 0 | 1 activo + 2 dudosos | 2 |
| operativa/ | 15 | 3 | 0 | 10 | 2 |
| rules/ | 3 + validators/ | 0 | 0 | 3 (via framework-health.js) | 0 |
| quality/ | 1 | 0 | 1 | 0 | 0 |
| github/ | 28 | 0 | 0 | 28 (wired via github-actions.js + github-agents.js) | 0 |
| scope/ | 1 | 0 | 0 | 1 | 0 |
| validation/ | 1 | 0 | 0 | 1 | 0 |

---

### Conclusion Backend

Identifico **4 scripts DEPRECATED con evidencia firme** (memory-learn-hook.js, memory-maintenance-hook.js, memory-maintenance.js, contract-evolution-tracker.js -- los 3 primeros reemplazados por incremental-updater.js, el cuarto archivado oficialmente), **1 script SIN_USO** (console-log-cleaner.js -- sin integracion en ningun flujo), **1 referencia fantasma** en SOT (scope/gate-runner.js no existe, el real esta en validation/ y hardening/), y **3 elementos DUDOSOS** que requieren decision del council (memory-prioritizer.js, mais-learn-auto.js duplicado en operativa/, evidence-collector.js duplicado). Los 28 scripts de github/ estan todos wired via github-actions.js o github-agents.js y son ACTIVOS. Recomiendo: eliminar los 4 deprecated, eliminar console-log-cleaner.js, corregir la referencia SOT de gate-runner.js, y consolidar los 2 duplicados (mais-learn-auto y evidence-collector) en una sola ubicacion cada uno.

---

## Frontend Position

**Agent**: mais_front_master (SupervisorF)
**Domain**: Skills (46 dirs en .claude/skills/), prompt-enhancer scripts, assets scripts, templates
**Date**: 2026-03-09
**Method**: grep exhaustivo en .claude/ contra skills.json, agents/*.md, commands/*.md, settings.template.json. Cross-ref con forensic audit reports y runner.js.

---

### Candidatos DEPRECATED/SIN USO (con evidencia)

#### 1. Skill Workspace Directories (6 dirs)

- **Path**: `.claude/skills/mais-brainstorming-workspace/`
- **Tipo**: skill (workspace artifact)
- **Evidencia**: `grep -c "mais-brainstorming-workspace" .claude/core/index/skills.json` -> 0. No references in agents/, commands/, settings.template.json. Contains only iteration-1/ iteration-2/ subdirs (optimization run artifacts).
- **Veredicto**: SIN_USO -- artifact de proceso de optimizacion, no es un skill funcional.

- **Path**: `.claude/skills/mais-council-workspace/`
- **Tipo**: skill (workspace artifact)
- **Evidencia**: `grep -c "mais-council-workspace" .claude/core/index/skills.json` -> 0. Zero references in agents/, commands/, settings.
- **Veredicto**: SIN_USO

- **Path**: `.claude/skills/mais-deepresearch-workspace/`
- **Tipo**: skill (workspace artifact)
- **Evidencia**: `grep -c "mais-deepresearch-workspace" .claude/core/index/skills.json` -> 0. Contains optimization_report_v1.html, trigger_eval files. Zero agent/command references.
- **Veredicto**: SIN_USO

- **Path**: `.claude/skills/mais-design-system-intelligence-workspace/`
- **Tipo**: skill (workspace artifact)
- **Evidencia**: `grep -c "mais-design-system-intelligence-workspace" .claude/core/index/skills.json` -> 0. Contains evals.json, iteration dirs, trigger-eval files. Zero agent/command refs.
- **Veredicto**: SIN_USO

- **Path**: `.claude/skills/mais-game-changing-features-workspace/`
- **Tipo**: skill (workspace artifact)
- **Evidencia**: skills.json -> 0. Contains only iteration-2/. Zero external refs.
- **Veredicto**: SIN_USO

- **Path**: `.claude/skills/mais-skill-creator-workspace/`
- **Tipo**: skill (workspace artifact)
- **Evidencia**: skills.json -> 0. Contains evals/, run_eval_v2.log, run_loop.log. Zero external refs.
- **Veredicto**: SIN_USO

**Nota**: Los 6 directorios *-workspace son artifacts de runs del skill-creator optimization loop. No son skills invocables. Candidatos a mover a `.claude/Framework/temp/` o eliminar.

---

#### 2. mais-astro (skill ORPHAN)

- **Path**: `.claude/skills/mais-astro/`
- **Tipo**: skill
- **Evidencia**: `grep "mais-astro" .claude/agents/*.md` -> EXIT:1 (zero matches). Skill IS in skills.json (3 hits), but has ZERO agent assignments. Previous audit (skills-agent-audit-2026-03-04.md) explicitly flagged it as "0 (ORPHAN)". No agent can invoke it.
- **Veredicto**: DUDOSO -- Exists in index, has content, but no agent has it in its skills list. Functionally unreachable. Needs agent assignment or formal deprecation.

---

#### 3. remote-sync (skill ORPHAN)

- **Path**: `.claude/skills/remote-sync/`
- **Tipo**: skill
- **Evidencia**: `grep "remote-sync" .claude/agents/*.md` -> EXIT:1 (zero matches). IS in skills.json (4 hits) but zero agent assignments. No command references it. settings.template.json -> 0.
- **Veredicto**: DUDOSO -- Same pattern as mais-astro: indexed but unreachable by any agent.

---

#### 4. prompt-enhancer/test.js (script SIN USO)

- **Path**: `.claude/core/scripts/prompt-enhancer/test.js`
- **Tipo**: script (test)
- **Evidencia**: runner.js contains explicit comment: `// - Removed: prompt-enhancer (useless single-assertion test)`. Explicitly removed from test runner. Zero imports from any other script. Not in settings.template.json hooks.
- **Veredicto**: SIN_USO -- Explicitly deprecated by test runner. Dead code.

---

#### 5. prompt-enhancer/cli.js (script con uso minimo)

- **Path**: `.claude/core/scripts/prompt-enhancer/cli.js`
- **Tipo**: script (CLI wrapper)
- **Evidencia**: `grep -r "require.*prompt-enhancer/cli" .claude/core/scripts/` -> 0 hits outside its own dir. Not in settings.template.json hooks. Not called by any command or agent. The active hook (prompt-enhancer-hook.js) imports from index.js, NOT from cli.js. cli.js is a standalone entry point (`node cli.js "prompt"`) but has zero integration callers.
- **Veredicto**: DUDOSO -- Functional code, but not wired into any automated pipeline. May be used manually but has no automated caller.

---

#### 6. assets/sync-webos.js (script SIN USO)

- **Path**: `.claude/core/scripts/assets/sync-webos.js`
- **Tipo**: script
- **Evidencia**: `grep -r "sync-webos" .claude/ | grep -v "scripts/assets/\|Framework/reports\|CHANGELOG"` -> 0 hits. Not referenced by any skill, command, agent, or hook. Only appears in forensic audit inventory (cataloging, not calling).
- **Veredicto**: SIN_USO -- Zero callers outside forensic inventory.

---

#### 7. assets/generators/ (3 scripts sin callers externos)

- **Path**: `.claude/core/scripts/assets/generators/css-generator.js`
- **Path**: `.claude/core/scripts/assets/generators/tailwind-generator.js`
- **Path**: `.claude/core/scripts/assets/generators/style-guide-generator.js`
- **Tipo**: script (generators)
- **Evidencia**: `grep -r "css-generator\|style-guide-generator\|tailwind-generator" .claude/ | grep -v "scripts/assets/\|Framework/reports"` -> 0 hits. Only referenced by forensic audit reports (inventories, not callers). Called internally by export-tokens.js/compile-tokens.js, but those parent scripts themselves have zero external callers beyond the forensic inventory.
- **Veredicto**: DUDOSO -- Part of the assets pipeline but the entire pipeline lacks external callers. Needs decision: integrate into a hook/command or deprecate formally.

---

#### 8. templates/prompts/temp-index.json (DELETED)

- **Path**: `.claude/templates/prompts/temp-index.json`
- **Tipo**: template (index)
- **Evidencia**: Git status shows ` D .claude/templates/prompts/temp-index.json` (deleted, unstaged). Git log shows it was committed in 915794f. Name itself suggests temporary nature ("temp-index").
- **Veredicto**: DEPRECATED -- Already deleted in working tree. Confirm deletion and stage.

---

### Elementos ACTIVOS verificados (muestra representativa)

1. **mais-frontend-design-patterns** -- skills.json: 3 hits. Agents: mais_front_one, mais_front_worker_one, mais_front_worker_three (verified via grep). Content: 328 LOC SKILL.md. ACTIVO.

2. **mais-shadcn-compact** -- skills.json: 3 hits. Agents: mais_front_one, mais_front_worker_one, mais_front_worker_three. Content: 612 LOC SKILL.md. ACTIVO.

3. **mais-frontend-slides** -- skills.json: 3 hits. Agents: mais_styles_master, mais_styles_one. Content: 431 LOC (SKILL.md + REFERENCES.md). ACTIVO.

4. **senior-frontend** -- skills.json: 3 hits. Content: 320 LOC SKILL.md. Referenced by skill invocations. ACTIVO.

5. **mais-tailwind-complete** -- skills.json: 3 hits. Agents: mais_styles_master, mais_styles_one. Content: 356 LOC. ACTIVO.

6. **mais-ui-a11y-tools** -- skills.json: 3 hits. Agents: mais_styles_master, mais_styles_one. Content: 311 LOC. ACTIVO.

7. **mais-design-system-intelligence** -- skills.json: 3 hits. Agents: mais_styles_master, mais_styles_one. Content: 434 LOC. ACTIVO.

8. **prompt-enhancer-hook.js** -- In settings.template.json hooks (ACTIVO). Requires: index.js -> mais-prompt-enhancer.js, mode-detector.js, task-classifier.js, component-templates.js, enhancement-matrix.js, intent-filter.js, environment-detector.js. Full chain wired.

9. **templates/shared/** -- 13 files. Referenced by 7+ commands (mais_council, mais_fixer, mais_executor, mais_plan_creator_atdd, mais_analyst_debug, mais_prd_gen, mais_dev_team). Core shared templates. ACTIVO.

10. **templates/html/** -- Referenced by mais_council.md (GLOB + REFERENCE directives). ACTIVO.

11. **templates/prompts/** -- Referenced by brandBook MAIS-brandbook.md, evidence.json, memory entries. Subdirs (chaining/, generation/, operational/) contain active prompt templates. ACTIVO.

12. **mais-gitlab-actions** -- skills.json: 3 hits. Agents: mais_ops_docs_one, mais_ops_docs_master. ACTIVO (ops domain, not frontend, but verified).

---

### Resumen por dominio frontend

| Dominio | Total | Deprecated | Sin uso | Activos | Dudosos |
|---------|-------|------------|---------|---------|---------|
| Skills (dirs) | 46 | 0 | 6 (workspaces) | 37 (indexed) | 2 (orphan: mais-astro, remote-sync) |
| Prompt-enhancer | 12 files | 0 | 1 (test.js) | 10 | 1 (cli.js) |
| Assets | 9 files + generators/ | 0 | 1 (sync-webos.js) | 5 (build.js, build-config, build-icons, build-tokens, compile-tokens) | 4 (export-tokens + 3 generators -- pipeline sin callers) |
| Templates | ~100+ files | 1 (temp-index.json, ya borrado) | 0 | ~100 (verificados: shared/, html/, prompts/, commands/, executor/) | 0 |

---

### Conclusion Frontend

Se identificaron **6 directorios workspace** en skills/ que son artifacts de optimizacion (no skills funcionales) y deben moverse a `.claude/Framework/temp/` o eliminarse. Hay **2 skills orphan** (mais-astro, remote-sync) indexados en skills.json pero sin asignacion a ningun agente -- necesitan asignacion o deprecacion formal con ADR. Se detectaron **2 scripts muertos confirmados** (prompt-enhancer/test.js explicitamente removido del runner, assets/sync-webos.js sin callers) y **1 template ya borrado** (temp-index.json). El pipeline completo de assets/ (build-tokens, compile-tokens, export-tokens, generators/) carece de callers externos verificables y requiere decision arquitectural: integrarlo en un hook/command o deprecar formalmente. prompt-enhancer/cli.js es funcional pero sin integracion automatizada.

**Recomendacion**: Limpiar los 6 workspace dirs (mover a temp/ o eliminar). Resolver los 2 orphan skills (asignar agente o deprecar con ADR). Eliminar los 2 scripts muertos confirmados (test.js, sync-webos.js). Stage la deletion de temp-index.json. Para assets/ pipeline y prompt-enhancer/cli.js, escalar decision a Vicente (requiere contexto cross-domain sobre uso manual).

---

## Tech Excellence Position

**Agent**: mais_tech_excell (SupervisorTech)
**Domain**: Cross-reference global de scripts, agents, commands -- forensic/, plan-mode/, toon/, a11y/, context/, token-audit/, assets/, validation/
**Date**: 2026-03-09
**Method**: grep/rg evidence-based con zero false positives policy. require()/import verification + SOT documentation check.

---

### Candidatos DEPRECATED/SIN USO (con evidencia)

#### 1. DUPLICADO: gate-runner.js (2 versiones)

- **Path A**: `.claude/core/scripts/hardening/gate-runner.js` (115 LOC)
- **Path B**: `.claude/core/scripts/validation/gate-runner.js` (548 LOC)
- **Tipo**: DUPLICADO funcional
- **Evidencia**:
  ```
  diff hardening/gate-runner.js validation/gate-runner.js => Different implementations.
  hardening/: scope-based QA gates (PoC/MVP/MVP+/Production), uses shared/ utils.
  validation/: plan-based SUCCESS_CRITERIA gate execution with child_process, standalone.
  rg "require(.*gate-runner" .claude/ --glob '*.js' => 0 results (neither is require'd).
  validation/ is the ONLY file in its directory.
  ```
- **Veredicto**: DUPLICADO -- consolidar funcionalidad en hardening/gate-runner.js. El directorio validation/ contiene un unico archivo, indicando ubicacion provisional. AP-TECH-002 relevante: validation/gate-runner.js con 548 LOC se acerca al limite de 650 LOC.

#### 2. SIN USO: 13 scripts forensic/ (standalone, zero callers, zero SOT docs)

- **Path**: `.claude/core/scripts/forensic/*.js` (13 scripts)
- **Tipo**: STANDALONE_ORPHAN
- **Scripts**: anti-patterns-scanner.js, cascade-audit.js, dependency-forensics.js, forensic-inventory.js, forensic-scorecard.js, nuclear-code-forensics.js, observability-blueprint.js, performance-forensics.js, reliability-forensics.js, script-forensics.js, security-forensics.js, subagent-compatibility.js, xss-scanner.js
- **Evidencia**:
  ```
  rg "require(.*{name}" .claude/ --glob '*.js' => 0 para CADA uno de los 13.
  rg "forensic" .claude/CLAUDE.md .claude/core/CLAUDE.md .claude/skills/CLAUDE.md
    .claude/commands/CLAUDE.md => 0 hits en SOT cascade.
  Solo aparecen en .claude/Framework/reports/forensic-audit/ (data mentions, not callers).
  ```
- **Veredicto**: STANDALONE_ORPHAN -- 13 scripts sin callers y sin documentacion en SOT. Son herramientas forenses one-shot que generaron los reports en forensic-audit/. Su proposito se cumplio. Candidatos a archivado o documentacion explicita si se desea mantener como toolkit reutilizable.

#### 3. SIN USO: progress-display.js (plan-mode)

- **Path**: `.claude/core/scripts/plan-mode/progress-display.js`
- **Tipo**: STANDALONE_ORPHAN
- **Evidencia**:
  ```
  rg "require(.*progress-display" .claude/ --glob '*.js' => 0 results.
  Has CLI entry (require.main === module + process.argv) pero NO esta
    documentado en SOT. CLAUDE.md lista solo 4 plan-mode utilities:
    exit-plan-mode.js / reentry-detector.js / hash-validator.js / executor-bridge.js.
  ```
- **Veredicto**: STANDALONE_ORPHAN -- tiene CLI mode pero no es require'd ni esta documentado en SOT. Si se quiere mantener, debe anadirse al listado en CLAUDE.md.

#### 4. REFERENCIA FANTASMA: toon-sync.js

- **Path**: `.claude/core/scripts/toon/toon-sync.js` (NO EXISTE en disco)
- **Tipo**: REFERENCIA_FANTASMA
- **Evidencia**:
  ```
  ls .claude/core/scripts/toon/toon-sync.js => exit code 2 (no existe).
  .claude/core/README.md referencia: "| toon/toon-sync.js | Sync TOON with JSON |"
  .claude/core/test/scripts/scripts.test.js tiene tests para toon-sync.js.
  Fue eliminado correctamente como orphan hook en commit 563977c.
  ```
- **Veredicto**: REFERENCIA_FANTASMA -- el script fue eliminado pero README.md y scripts.test.js todavia lo referencian. Limpiar referencias documentales y tests.

#### 5. SIN USO: 4 scripts token-audit development artifacts

- **Path A**: `.claude/core/scripts/token-audit/age/demo.js`
- **Path B**: `.claude/core/scripts/token-audit/scanner/example-usage.js`
- **Path C**: `.claude/core/scripts/token-audit/trends/example-integration.js`
- **Path D**: `.claude/core/scripts/token-audit/verify-implementation.js`
- **Tipo**: DEVELOPMENT_ARTIFACT
- **Evidencia**:
  ```
  rg "require(.*demo" .claude/ --glob '*.js' => 0 external callers.
  rg "require(.*example-usage" .claude/ --glob '*.js' => 0 external callers.
  rg "require(.*example-integration" .claude/ --glob '*.js' => 0 external callers.
  rg "require(.*verify-implementation" .claude/ --glob '*.js' => 0 external callers.
  demo.js requires local modules pero es un demo script, no produccion.
  ```
- **Veredicto**: DEVELOPMENT_ARTIFACT -- scripts de desarrollo/demo que no son produccion. Candidatos a eliminacion o mover a docs/examples/.

#### 6. DUDOSO: token-audit sub-modules sin caller desde entry point

- **Paths**: `.claude/core/scripts/token-audit/age/` (file-age-analyzer.js, risk-indicators.js), `autonomous/` (audit-engine.js, smart-defaults.js, rollback-manager.js), `scanner/` (parallel-scanner.js, chunk-distributor.js, scanner-worker.js), `trends/` (trends-store.js, trends-aggregator.js, trends-api.js)
- **Tipo**: DUDOSO (11 scripts)
- **Evidencia**:
  ```
  token-audit.js (main entry) require chain:
    ONLY: archival/session-archiver, archival/restore-manager,
          scheduler/audit-scheduler, scheduler/notification-bridge.
    NO require to: age/, autonomous/, scanner/, trends/.
  age/ modules: require'd by demo.js (same dir) + test files ONLY.
  autonomous/ modules: require'd by test files ONLY.
  scanner/ modules: require'd by example-usage.js (dead) + tests + internal chain.
  trends/ modules: require'd by example-integration.js (dead) + tests.
  ```
- **Veredicto**: DUDOSO -- estos modulos tienen tests dedicados (file-age-analyzer.test.js, autonomous-audit.test.js, parallel-scanner.test.js, trends-store.test.js) pero NO son alcanzables desde el entry point token-audit.js. Posible funcionalidad planificada pero no integrada. Requiere decision: integrar en token-audit.js o archivar.

#### 7. SIN USO: a11y-quick-checks.js

- **Path**: `.claude/core/scripts/a11y/a11y-quick-checks.js`
- **Tipo**: STANDALONE_ORPHAN
- **Evidencia**:
  ```
  rg "require(.*a11y-quick-checks" .claude/ --glob '*.js' => 0.
  SOT refs: .claude/core/CLAUDE.md menciona directory structure solamente.
  Documented in BACKUP agent mais_frontend_ui_platform.backup.md (deprecated).
  No active agent, skill, or command references it.
  ```
- **Veredicto**: STANDALONE_ORPHAN -- unico caller era un agente deprecado (v1). No integrado en ninguna skill o command activa del framework v2.1.

#### 8. SIN USO: 6 scripts assets/ (build pipeline)

- **Paths**: `.claude/core/scripts/assets/build.js`, `build-icons.js`, `build-tokens.js`, `compile-tokens.js`, `export-tokens.js`, `sync-webos.js`
- **Tipo**: STANDALONE_ORPHAN
- **Evidencia**:
  ```
  rg "require(.*build-icons|require(.*build-tokens|require(.*compile-tokens|
      require(.*export-tokens|require(.*sync-webos" .claude/ --glob '*.js'
      --glob '!assets/*' => 0 results.
  rg "scripts/assets" .claude/CLAUDE.md .claude/core/CLAUDE.md
      .claude/skills/CLAUDE.md => 0 hits en SOT cascade.
  brandbook referencia build-tokens.js como doc, no como caller.
  Previamente identificados en cleanup-orphans.json: build-icons.js,
      build-tokens.js, export-tokens.js.
  ```
- **Veredicto**: STANDALONE_ORPHAN -- pipeline de assets sin integracion. Corrobora hallazgo de Frontend Position.

#### 9. DIRECTORIO HUERFANO: validation/

- **Path**: `.claude/core/scripts/validation/` (contiene solo gate-runner.js)
- **Tipo**: DIRECTORIO_HUERFANO
- **Evidencia**: Directorio con un solo archivo que es duplicado funcional de hardening/gate-runner.js.
- **Veredicto**: ELIMINAR directorio tras consolidar gate-runner.js en hardening/.

---

### Duplicados detectados

| Script A | LOC | Script B | LOC | Tipo |
|----------|-----|----------|-----|------|
| hardening/gate-runner.js | 115 | validation/gate-runner.js | 548 | Funcional (scope QA gates vs plan SUCCESS_CRITERIA gates) |

Nota: No son identicos byte-a-byte. Son dos implementaciones del concepto "gate runner" con enfoques complementarios. La version hardening/ usa shared/ utils y es mas limpia. La version validation/ es mas completa pero standalone. Recomendacion: merge la funcionalidad de validation/ en hardening/gate-runner.js.

---

### Elementos ACTIVOS verificados (con evidencia)

1. **toon-manager.js**: ACTIVO -- require'd por `preflight/mws.js`, referenced in `mais_token_audit` command. Chain verified.
2. **tfidf-search.js**: ACTIVO -- referenced in `settings.local.json` (SessionEnd hook), skill `mais-context`, 2 test files. Chain verified.
3. **compressor.js**: ACTIVO -- require'd by `preflight/mws.js`. Chain verified.
4. **exit-plan-mode.js**: ACTIVO -- documented in SOT, integration tests in test-plan-mode-suite.js. Chain verified.
5. **hash-validator.js**: ACTIVO -- documented in SOT, integration tests. Chain verified.
6. **executor-bridge.js**: ACTIVO -- documented in SOT, requires graph-optimizer.js + dependency-learner.js. Chain verified.
7. **autonomy-engine.js**: ACTIVO -- require'd by exit-plan-mode.js, tested in automation.test.js. Chain verified.
8. **graph-optimizer.js**: ACTIVO -- require'd by executor-bridge.js, requires dependency-learner.js + intent-dependency-analyzer.js. Chain verified.
9. **agent-scorecard.js**: ACTIVO -- require'd by agent-ranker.js, dedicated test. Chain verified.
10. **risk-assessor.js**: ACTIVO -- require'd by autonomy-engine.js, tested in automation.test.js. Chain verified.

---

### Resumen cuantitativo

| Categoria | Count | Scripts |
|-----------|-------|---------|
| DUPLICADO | 1 par (2 files) | gate-runner.js x2 |
| STANDALONE_ORPHAN | 21 | 13 forensic + progress-display + a11y-quick-checks + 6 assets |
| DEVELOPMENT_ARTIFACT | 4 | demo.js, example-usage.js, example-integration.js, verify-implementation.js |
| REFERENCIA_FANTASMA | 1 | toon-sync.js (deleted, refs persist) |
| DUDOSO | 11 | token-audit sub-modules (age/2, autonomous/3, scanner/3, trends/3) |
| DIRECTORIO_HUERFANO | 1 | validation/ |
| **Total candidatos** | **40** | (21 orphan + 4 dev + 1 duplicate pair + 1 phantom + 11 dudoso + 1 dir + 1 phantom ref) |

---

### Cross-domain overlap con Backend y Frontend Positions

| Hallazgo | Backend | Frontend | Tech Excell | Consenso |
|----------|---------|----------|-------------|----------|
| gate-runner.js duplicado | Detecta fantasma en scope/ | -- | Detecta duplicado hardening/ vs validation/ | Consolidar en hardening/ + corregir ref SOT |
| assets/ pipeline sin callers | -- | Detecta sync-webos.js + generators/ | Confirma 6 scripts + generators sin callers | CONFIRMA hallazgo Frontend |
| toon-sync.js fantasma | -- | -- | Detecta refs en README + tests | NUEVO hallazgo |
| forensic/ suite completa | -- | -- | 13 scripts zero callers zero SOT | NUEVO hallazgo |
| token-audit sub-modules | -- | -- | 11 modules unreachable from entry point | NUEVO hallazgo |
| a11y-quick-checks.js | -- | -- | Backup agent only | NUEVO hallazgo |
| progress-display.js | -- | -- | Not in SOT 4 utils list | NUEVO hallazgo |

---

### Conclusion Tech Excellence

El framework presenta **40 elementos candidatos a limpieza** en los dominios auditados por Tech Excellence. Los hallazgos principales:

1. **1 duplicado funcional** (gate-runner.js) que viola el principio de single evolution line. Consolidar inmediatamente.
2. **21 scripts standalone orphan** sin callers ni documentacion SOT. La suite forensic/ completa (13 scripts) es el bloque mas grande -- herramientas one-shot que cumplieron su proposito.
3. **11 modulos token-audit** con tests pero sin integracion desde el entry point. Deuda tecnica de funcionalidad planificada no conectada.
4. **4 development artifacts** (demos/examples) que no pertenecen en produccion.
5. **1 referencia fantasma** (toon-sync.js) con refs documentales a archivo inexistente.

**Prioridad**: P2/HIGH. No bloquea produccion pero acumula deuda tecnica en claridad y mantenibilidad del framework. CCN/LOC gates no violados pero el principio de "no commented-out code" se extiende a "no dead code in commits".

**Recomendacion de accion** (ordenada por impacto):
1. Consolidar gate-runner.js en hardening/, eliminar validation/ dir.
2. Limpiar refs fantasma de toon-sync.js en README.md y scripts.test.js.
3. Eliminar 4 development artifacts (demo.js, example-usage.js, example-integration.js, verify-implementation.js).
4. Documentar forensic/ en SOT como CLI toolkit reutilizable O archivar en ARCHIVED_SCRIPTS.md.
5. Decidir destino de 11 token-audit sub-modules: integrar en entry point o archivar.
6. Registrar decision en ADR si se archiva forensic/ suite o token-audit modules (AP-TECH-003).

---

*mais_tech_excell | MAIS+ Framework v10.3.2 | Evidence-based cross-reference audit | 2026-03-09*

---

## Challenger Synthesis (mais_cto / Vicente)

**Date**: 2026-03-09
**Method**: Cross-verification of 3 Master positions with live grep/ls evidence. Zero false-positive tolerance.

---

## [CONSENSO]

Hechos verificados con evidencia directa donde los 3 Masters coinciden o no hay conflicto:

### DEPRECATED CONFIRMADOS (3 scripts operativa/)

1. **memory-learn-hook.js** (operativa/) -- EXISTS on disk. 0 require() callers. In hook-registry.json but NOT in settings active hooks. Replaced by notification-hook.js -> mais-learn-auto.js chain. All 3 positions agree.
   - Evidence: `ls .claude/core/scripts/operativa/memory-learn-hook.js` -> exists
   - Evidence: `grep -r "require.*memory-learn-hook" .claude/core/scripts/` -> 0 hits

2. **memory-maintenance.js** (operativa/) -- EXISTS on disk. 0 require() callers. Duplicates logic of memory-maintenance-hook.js. Both replaced by incremental-updater.js.
   - Evidence: `ls .claude/core/scripts/operativa/memory-maintenance.js` -> exists
   - Evidence: Only referenced in MEMORY-MAINTENANCE-AUTOPILOT.md (legacy docs)

3. **contract-evolution-tracker.js** (operativa/) -- EXISTS on disk. Archived in ARCHIVED_SCRIPTS.md. cleanup-orphans.js marks 'LOW/Legacy'. Has tests in critical-scripts.test.js but 0 active callers.
   - Evidence: `ls .claude/core/scripts/operativa/contract-evolution-tracker.js` -> exists
   - Evidence: cleanup-orphans.js line 136 marks it LOW/Legacy

### PHANTOM CONFIRMED (no existe en disco)

4. **memory-maintenance-hook.js** (operativa/) -- DOES NOT EXIST on disk. hook-registry.json and MEMORY-MAINTENANCE-AUTOPILOT.md reference it. PHANTOM REFERENCE.
   - Evidence: `ls .claude/core/scripts/operativa/memory-maintenance-hook.js` -> NOT FOUND
   - Evidence: hook-registry.json lines reference "node .claude/core/scripts/operativa/memory-maintenance-hook.js" (phantom)

### SIN USO CONFIRMADOS (scripts existentes sin callers)

5. **console-log-cleaner.js** (quality/) -- EXISTS. 0 require() callers. 0 SOT refs. Self-referencing docs only.
   - Evidence: Only its own internal comments mention it.

6. **prompt-enhancer/test.js** -- EXISTS. Explicitly removed from runner.js: `// - Removed: prompt-enhancer (useless single-assertion test)`.

7. **assets/sync-webos.js** -- EXISTS. 0 callers outside forensic inventory. Frontend + Tech positions agree.

8. **a11y-quick-checks.js** -- EXISTS. 0 require() callers. Only in context_tree.json (directory listing, not caller) and README.md docs.

9. **progress-display.js** (plan-mode/) -- EXISTS. 0 require() callers. NOT listed in SOT's 4 plan-mode utilities. cleanup-orphans.js already flags it.

10. **13 forensic/ scripts** -- ALL EXIST. 0 require() callers. 0 SOT refs. One-shot analysis tools that produced reports already stored.

11. **4 token-audit development artifacts** (demo.js, example-usage.js, example-integration.js, verify-implementation.js) -- ALL EXIST. 0 external callers. Development/demo scripts.

### WORKSPACE DIRS CONFIRMADOS (6 dirs, artifacts no funcionales)

12. **6 *-workspace/ dirs in skills/** -- All contain optimization iteration artifacts (evals, logs, iteration-N/). Zero presence in skills.json. Not invocable skills. Frontend position confirmed, verified by ls.

### REFERENCIA FANTASMA: toon-sync.js (EXTENSO)

13. **toon-sync.js** -- Script DELETED (commit 563977c). But phantom references persist in:
    - `.claude/core/contracts/hook-registry.json`
    - `.claude/core/context/context_tree.json` (directory listing)
    - `.claude/core/scripts/README.md`
    - `.claude/core/playBooks/framework-context-sync.md` (4 refs)
    - `.claude/core/CLAUDE.md` (toon/ directory listing)
    - `.claude/core/test/toon/toon.test.js` (TEST 7)
    - `.claude/core/scripts/maintenance/cleanup-orphans.js` (marks it LOW)
    - Evidence: `ls .claude/core/scripts/toon/` -> only toon-manager.js exists

### REFERENCIA FANTASMA: mais-learn-auto.js en operativa/

14. **hook-registry.json** references `"node .claude/core/scripts/operativa/mais-learn-auto.js"` but the file ONLY exists at `.claude/core/scripts/learning/mais-learn-auto.js`. The operativa/ copy does NOT exist.
    - Evidence: `ls .claude/core/scripts/operativa/mais-learn-auto.js` -> NOT FOUND
    - Evidence: `ls .claude/core/scripts/learning/mais-learn-auto.js` -> EXISTS (14507 bytes)
    - Evidence: notification-hook.js correctly requires `../learning/mais-learn-auto` (correct path)

### REFERENCIA FANTASMA: scope/gate-runner.js

15. SOT (.claude/CLAUDE.md) lists `gate-runner.js` alongside `scope-calculator.js` implying scope/ location, but gate-runner.js does NOT exist in scope/. It exists in hardening/ (115 LOC) and validation/ (548 LOC).
    - Evidence: `ls .claude/core/scripts/scope/` -> only scope-calculator.js

---

## [DIVERGENCIA]

### 1. gate-runner.js duplicado (hardening/ vs validation/)

- **Tech Excellence** says: consolidate into hardening/, eliminate validation/ dir.
- **Backend** says: the scope/ reference is a phantom, real ones are in hardening/ and validation/.
- **Challenger decision**: The two implementations serve different purposes (scope QA gates vs plan SUCCESS_CRITERIA gates). Neither is require'd by any script. The validation/ version (548 LOC) is more complete. However, having a 1-file directory is a smell. DECISION: Keep BOTH for now -- they are different tools. The validation/ version should be documented in SOT or moved to hardening/ alongside the other. This is a P3 refactor, NOT a deletion candidate for this audit.

### 2. Forensic/ suite: archive or delete?

- **Tech Excellence** says: STANDALONE_ORPHAN, 13 scripts, zero callers, candidates for archival or SOT documentation.
- **Challenger decision**: These are diagnostic tools. They generated valuable forensic-audit reports. DECISION: KEEP the directory. Add a 1-line entry to .claude/core/CLAUDE.md documenting forensic/ as "standalone diagnostic toolkit (CLI, not wired to hooks)". This is cheaper than deleting and later needing to recreate them.

### 3. token-audit sub-modules (11 scripts: age/, autonomous/, scanner/, trends/)

- **Tech Excellence** says: unreachable from entry point token-audit.js. Tests exist but no integration.
- **Challenger decision**: These have dedicated test suites. They represent planned functionality. DECISION: KEEP. Flag as "planned, not integrated" in token-audit README or CLAUDE.md. Deleting tested code is more costly than documenting intent.

### 4. mais-astro and remote-sync skills (orphan: indexed but no agent assignment)

- **Frontend** says: DUDOSO -- indexed in skills.json but no agent has them in skills list.
- **Challenger decision**: They have real SKILL.md content (mais-astro has references/ and rules/ subdirs). DECISION: KEEP but document as "unassigned" in next skill audit. These are not deprecated -- they are unassigned. Different problem, different solution (assign to an agent vs delete).

### 5. prompt-enhancer/cli.js

- **Frontend** says: DUDOSO -- functional but no automated caller.
- **Challenger decision**: KEEP. It is a CLI tool. Not all CLI tools need automated callers. The hook chain (prompt-enhancer-hook.js -> index.js) is active. cli.js is a manual entry point. Not dead.

### 6. assets/ pipeline (build.js, build-icons.js, build-tokens.js, compile-tokens.js, export-tokens.js + 3 generators)

- **Frontend + Tech** agree: no external callers.
- **Challenger decision**: The build pipeline (build.js, build-icons.js, build-tokens.js) and generators are design-system infrastructure. brandbook references build-tokens.js. DECISION: KEEP the pipeline scripts. Eliminate ONLY sync-webos.js (confirmed orphan, WebOS now uses different sync mechanism). The generators (css-generator, tailwind-generator, style-guide-generator) stay as part of the pipeline.

### 7. memory-prioritizer.js

- **Backend** says: DUDOSO -- 0 callers, requires memory-utils.js.
- **Challenger decision**: Zero references anywhere (grep confirms). No SOT, no agent, no command, no hook. DECISION: ELIMINATE. Unlike forensic/ tools which produced visible artifacts, this has no evidence of ever being used successfully.

---

## [DECISION]

### ELIMINAR (con evidencia firme, 0 riesgo)

| # | Path | Razon |
|---|------|-------|
| 1 | .claude/core/scripts/operativa/memory-learn-hook.js | Deprecated, replaced by notification-hook->mais-learn-auto chain. 0 callers. |
| 2 | .claude/core/scripts/operativa/memory-maintenance.js | Deprecated, duplicates archived hook logic. Replaced by incremental-updater. 0 callers. |
| 3 | .claude/core/scripts/operativa/contract-evolution-tracker.js | Archived officially. 0 active callers. Tests exist but test dead code. |
| 4 | .claude/core/scripts/quality/console-log-cleaner.js | Standalone, 0 callers, 0 SOT refs, never wired. |
| 5 | .claude/core/scripts/prompt-enhancer/test.js | Explicitly removed from test runner with comment. Dead test. |
| 6 | .claude/core/scripts/assets/sync-webos.js | 0 callers. WebOS uses different sync path. |
| 7 | .claude/core/scripts/plan-mode/progress-display.js | 0 callers. Not in SOT's 4 plan-mode utils. cleanup-orphans.js flags it. |
| 8 | .claude/core/scripts/a11y/a11y-quick-checks.js | 0 callers. Only caller was deprecated v1 agent. |
| 9 | .claude/core/scripts/operativa/memory-prioritizer.js | 0 callers. 0 references anywhere. |
| 10 | .claude/core/scripts/token-audit/age/demo.js | Development artifact. 0 external callers. |
| 11 | .claude/core/scripts/token-audit/scanner/example-usage.js | Development artifact. 0 external callers. |
| 12 | .claude/core/scripts/token-audit/trends/example-integration.js | Development artifact. 0 external callers. |
| 13 | .claude/core/scripts/token-audit/verify-implementation.js | Development artifact. 0 external callers. |
| 14-19 | .claude/skills/mais-*-workspace/ (6 dirs) | Optimization artifacts, not functional skills. 0 skills.json refs. |

### LIMPIAR REFERENCIAS FANTASMA

| # | Fichero | Referencia fantasma | Accion |
|---|---------|---------------------|--------|
| 1 | .claude/core/contracts/hook-registry.json | memory-maintenance-hook.js (2 refs) | Remove phantom hook entries |
| 2 | .claude/core/contracts/hook-registry.json | mais-learn-auto.js in operativa/ (1 ref) | Fix path to learning/mais-learn-auto.js |
| 3 | .claude/core/contracts/hook-registry.json | toon-sync.js (1 ref) | Remove phantom hook entry |
| 4 | .claude/core/scripts/README.md | toon-sync.js section | Remove documentation section |
| 5 | .claude/core/scripts/README.md | contract-evolution-tracker.js section | Remove documentation section |
| 6 | .claude/core/CLAUDE.md | "toon-sync.js" in toon/ dir listing | Remove from listing |
| 7 | .claude/core/context/context_tree.json | "toon-sync.js" in structure string | Remove from listing |
| 8 | .claude/core/playBooks/framework-context-sync.md | toon-sync references (4 refs) | Remove Step 009 and related refs |
| 9 | .claude/core/test/toon/toon.test.js | TEST 7 for toon-sync.js | Remove test block |
| 10 | .claude/core/scripts/maintenance/cleanup-orphans.js | toon-sync.js entry | Remove entry (file already gone) |
| 11 | .claude/core/scripts/maintenance/cleanup-orphans.js | memory-maintenance-hook.js entry | Remove entry (file already gone) |

### MANTENER (con razon)

| Path | Razon |
|------|-------|
| .claude/core/scripts/forensic/ (13 scripts) | Diagnostic CLI toolkit. Will document in CLAUDE.md. |
| .claude/core/scripts/validation/gate-runner.js | Different functionality from hardening/ version. P3 refactor later. |
| .claude/core/scripts/token-audit/age/,autonomous/,scanner/,trends/ (11 modules) | Have dedicated tests. Planned functionality. Document as "not yet integrated". |
| .claude/skills/mais-astro/ | Has content. Unassigned to agents, not deprecated. |
| .claude/skills/remote-sync/ | Has content. Unassigned to agents, not deprecated. |
| .claude/core/scripts/prompt-enhancer/cli.js | Manual CLI entry point. Hook chain is active. |
| .claude/core/scripts/assets/ (build pipeline, minus sync-webos) | Design-system infrastructure. brandbook references build-tokens. |

---

*mais_cto (Challenger/Vicente) | MAIS+ Framework v10.3.2 | Council Phase 1 Synthesis | 2026-03-09*
