# MAIS+ Framework - Deprecation Candidates Report
**Generated:** 2026-02-27
**Cutoff date:** 2026-02-20 (7 days without commit activity)
**Scope:** All files excluding skills, commands, agents (active framework components)
**Method:** `git log -1 --format='%ai'` per file/directory - filesystem mtime is unreliable (clone artifact)

---

## SUMMARY

| Category | Files | Risk | Recommendation |
|----------|-------|------|----------------|
| A. Legacy notification modules | 4 | HIGH | Archive after Gateway v3 stabilises |
| B. Legacy notification tests | 5 | MEDIUM | Archive with parent modules |
| C. Changelog scripts | 4 | MEDIUM | Review / remove if pre-commit hook inactive |
| D. Setup scripts (stale) | 1 | LOW | Retain, update docs |
| E. PIPE-TEST artifacts | 41 dirs / 96 files | LOW | Safe to delete |
| F. Framework runtime stale | 8 dirs | LOW | Prune per retention policy |
| G. Inventory snapshot | 15 files | LOW | Superseded by newer runs |
| H. Scattered LICENSE copies | 8 files | NONE | Cosmetic - consolidate or leave |
| I. Memory templates | 5 files | NONE | Intentional scaffolding |
| J. Miscellaneous stale docs | 3 files | LOW | Review |

---

## A. LEGACY NOTIFICATION MODULES
**Last commit:** 2026-02-26 (added during Gateway dev, never activated by bot-daemon)
**Status:** Dead code - `bot-daemon.js` does NOT require `index.js`. These modules are the
pre-Gateway notification stack, superseded entirely by `bot-daemon.js` / `sdk-bridge.js` /
`gateway-http.js`. They are only referenced among themselves (index.js orchestrates the rest).

| File | Last Commit | Superseded By |
|------|-------------|---------------|
| `notifications/index.js` | 2026-02-26 | bot-daemon.js |
| `notifications/notification-bus.js` | 2026-02-26 | bot-daemon.js (Grammy) |
| `notifications/notification-pipeline.js` | 2026-02-26 | sdk-bridge.js |
| `notifications/telegram-adapter.js` | 2026-02-26 | bot-daemon.js (Grammy) |
| `notifications/templates.js` | 2026-02-26 | bot-templates.js |

**Action:** Mark `@deprecated` in header comments. Move to `archive/notifications-v1/` after
Gateway v3 runs stable for 30 days. Do NOT delete yet - rollback reference.

---

## B. LEGACY NOTIFICATION TESTS
**Last commit:** 2026-02-26
**Status:** Tests for modules in Category A. Will fail if those modules are removed.
No equivalent tests exist yet for the new Gateway modules.

| File | Last Commit | Notes |
|------|-------------|-------|
| `test/notifications/index.test.js` | 2026-02-26 | Tests index.js |
| `test/notifications/notification-bus.test.js` | 2026-02-26 | Tests bus |
| `test/notifications/notification-pipeline.test.js` | 2026-02-26 | Tests pipeline |
| `test/notifications/telegram-adapter.test.js` | 2026-02-26 | Tests adapter |
| `test/notifications/notifications.test.js` | 2026-02-26 | Integration |

**Action:** Archive with Category A. Priority: write `bot-daemon.test.js` and
`sdk-bridge.test.js` as replacements before archiving.

---

## C. CHANGELOG SCRIPTS
**Last commit:** 2026-02-13
**Status:** Pre-commit hook infrastructure. No evidence of active use in CI or hook config.
`install-hook.js` installs a git commit-msg hook - unclear if currently active.

| File | Last Commit | Risk |
|------|-------------|------|
| `core/scripts/changelog/commit-quality-gate.js` | 2026-02-13 | MEDIUM |
| `core/scripts/changelog/install-hook.js` | 2026-02-13 | MEDIUM |
| `core/scripts/changelog/release-notes.js` | 2026-02-13 | MEDIUM |
| `core/scripts/changelog/generate.js` | 2026-02-13 | MEDIUM |

**Action:** Run `cat .git/hooks/commit-msg` to verify if hook is active. If not installed,
candidate for removal. If active, document and retain.

---

## D. SETUP SCRIPTS (STALE)
| File | Last Commit | Notes |
|------|-------------|-------|
| `core/scripts/setup/mcp-setup.js` | 2026-02-15 | MCP server setup utility |

**Action:** LOW risk. Utility script - retain but add to CLAUDE.md if still valid.

---

## E. PIPE-TEST ARTIFACTS  [SAFE TO DELETE]
**Location:** `.claude/Framework/commands/mais_dev_team/`
**Last commit:** 2026-02-25
**Status:** Test pipeline contexts generated during `/mais_dev_team` development/QA runs.
These are runtime output artefacts, not source files.

- **41 directories** named `PIPE-TEST-*`
- **96 files** total (`pipeline_context.json`, `pipeline_context.toon` per dir)
- Also present: 3 non-TEST pipeline dirs (`PIPE-AUDI-0015`, `PIPE-CHECK-9001`, `PIPE-P1TE-0019`)

**Action:** Safe to delete all `PIPE-TEST-*` directories. Review the 3 non-test dirs
before deletion (may be reference pipelines). Suggested command:
```bash
rm -rf .claude/Framework/commands/mais_dev_team/PIPE-TEST-*
```

---

## F. FRAMEWORK RUNTIME - STALE OUTPUTS

### F1. Agent Memory Dirs (pre-Feb-25 session)
Last active sessions Feb 25. May contain stale state from previous orchestration runs.

| Directory | Last Commit | Files |
|-----------|-------------|-------|
| `Framework/agents/mais_back_api_platform/` | 2026-02-25 | unknown |
| `Framework/agents/mais_z_legion1/` | 2026-02-25 | unknown |
| `Framework/agents/mais_z_legion2/` | 2026-02-25 | unknown |
| `Framework/agents/mais_z_legion3/` | 2026-02-25 | unknown |
| `Framework/agents/mais_z_legion5/` | 2026-02-25 | unknown |

**Action:** Review contents. If prior session state only, delete and let next orchestration
regenerate. Active agents (ops_guardian, quality_assurance, technical_excellence,
master_orchestrator) are current - DO NOT touch.

### F2. Council Output
| Directory | Last Commit | Files |
|-----------|-------------|-------|
| `Framework/commands/mais_council/` | 2026-02-25 | 24 files |
| `Framework/commands/mais_plan_creator_atdd/` | 2026-02-25 | 1 file |
| `Framework/commands/mais_plan_mode/` | 2026-02-25 | 1 file |

**Action:** Archive or delete. Runtime outputs, not source.

### F3. DocContratos
| Directory | Last Commit | Notes |
|-----------|-------------|-------|
| `Framework/DocContratos/` | 2026-02-25 | Architecture evidence |

**Action:** Review contents. If superseded by current TECHNICAL-DOCS.md, archive.

---

## G. INVENTORY SNAPSHOT  [SUPERSEDED]
**Location:** `.claude/Framework/inventario/`
**Last commit:** 2026-02-25
**Status:** 15 files generated by a framework inventory scan run. A single point-in-time
snapshot. No mechanism to update automatically - will drift from reality.

| Files | Count | Last Commit |
|-------|-------|-------------|
| `00-resumen-ejecutivo.md` through `99-VALIDACION-REPORT.md` | 15 | 2026-02-25 |

**Action:** Either automate regeneration (add to a periodic task) or delete and
note that inventory is generated on-demand. As-is, the data is already 2 days stale.

---

## H. SCATTERED LICENSE FILES  [COSMETIC]
8 duplicate LICENSE files found in subdirectories (identical content to root `./LICENSE`).
`node_modules/` excluded from this count.

```
./.claude/core/LICENSE
./.claude/rules/LICENSE
./.claude/commands/LICENSE
./.claude/output-styles/LICENSE
./.claude/Memory/LICENSE
./.claude/Framework/LICENSE
./.claude/agents/LICENSE
./.claude/skills/LICENSE
```

**Action:** No functional impact. Cosmetic redundancy. Could remove subdirectory copies
and rely on root LICENSE. Low priority.

---

## I. MEMORY TEMPLATES  [INTENTIONAL - RETAIN]
5 `.template.json` files alongside active Memory `.json` files.

| File | Notes |
|------|-------|
| `.claude/settings.template.json` | Settings scaffold for new installs |
| `.claude/Memory/frameworkMemory.template.json` | Memory init template |
| `.claude/Memory/maisMemory.template.json` | Memory init template |
| `.claude/Memory/frameworkMemoryLD.template.json` | LD variant |
| `.claude/Memory/agentMemoryLD.template.json` | LD variant |
| `.claude/Memory/agentMemory.template.json` | Memory init template |

**Action:** RETAIN. These are intentional scaffolding for framework distribution
and fresh installations. Do not delete.

---

## J. MISCELLANEOUS STALE DOCS

| File | Last Commit | Notes |
|------|-------------|-------|
| `core/brandBook/MAIS-brandbook.md` | 2026-02-12 | Design reference. Still valid? |
| `core/hooks/subagent-preflight.md` | 2026-02-13 | Referenced by preflight-cert.js |
| `output-styles/mais-montse.md` | 2026-02-13 | Referenced by mais-start.js |

**Action:**
- `brandBook`: Review for accuracy vs current framework. Update or archive.
- `subagent-preflight.md`: RETAIN - actively referenced by `preflight-cert.js`.
- `mais-montse.md`: RETAIN - actively referenced by `mais-start.js`.

---

## PRIORITY ACTION PLAN

```
IMMEDIATE (safe, no risk):
  [ ] Delete .claude/Framework/commands/mais_dev_team/PIPE-TEST-* (41 dirs, 96 files)

SHORT TERM (after review):
  [ ] Add @deprecated headers to notification-bus.js, notification-pipeline.js,
      telegram-adapter.js, templates.js, index.js
  [ ] Verify changelog git hook status (.git/hooks/commit-msg)
  [ ] Delete stale Framework/agents/ session dirs (legacy legion sessions)
  [ ] Delete mais_council/, mais_plan_creator_atdd/, mais_plan_mode/ outputs

MEDIUM TERM (30 days after Gateway v3 stable):
  [ ] Archive Category A+B to archive/notifications-v1/ branch
  [ ] Regenerate or automate Framework/inventario/ snapshot
  [ ] Review Framework/DocContratos/ vs TECHNICAL-DOCS.md overlap

BACKLOG:
  [ ] Write bot-daemon.test.js + sdk-bridge.test.js (replace legacy tests)
  [ ] Consolidate redundant LICENSE files
  [ ] Update MAIS-brandbook.md (last updated Feb 12)
```

---

## NOT CANDIDATES (confirmed active)

The following old-dated files were cross-referenced and confirmed **actively used**:

| File | Last Commit | Used By |
|------|-------------|---------|
| `core/hooks/subagent-preflight.md` | 2026-02-13 | preflight-cert.js |
| `output-styles/mais-montse.md` | 2026-02-13 | mais-start.js |
| `core/cleanCode/*.yaml` (26 files) | 2026-02-25 | spec-validator.js, stack-to-cleancode.js |
| `core/scripts/status-line.js` | 2026-02-13 | settings.local.json (statusLine hook) |

---

*Report generated by M.A.R.V.I.S - MAIS+ Framework v10.1.0*
*Methodology: git log analysis + import/require cross-reference scan*
