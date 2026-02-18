# MAIS+ Framework - Proposed Structure

**Date**: 2026-02-16
**Agent**: mais_technical_excellence
**Scope**: Optimized repository structure with migration map

---

## Executive Summary

**Recommendation**: Minimal disruption approach. Clean up existing structure rather than major reorganization. The current structure is fundamentally sound.

**Key Changes**:
- Remove 8 empty/typo directories (P0-P1)
- Add 6 README files to clarify purposes (P1-P2)
- Optional skill categorization for future scaling (P3)

---

## Current vs Proposed Comparison

### High-Level Comparison

| Aspect | Current | Proposed | Change Type |
|--------|---------|----------|-------------|
| Top-level structure | 10 directories | 10 directories | NONE |
| Framework/ structure | 13 directories | 11 directories | CLEANUP |
| core/ structure | 11 directories | 10 directories | CLEANUP |
| skills/ structure | 28 flat | 28 flat (or categorized) | OPTIONAL |
| Memory/ structure | 3 files + GraphDB | 3 files + GraphDB/README | DOCUMENT |

---

## Proposed Structure Diagram

```
C:\Proyectos\Mais+Framework\
|
+-- .claude/                          # Framework core (SOURCE)
|   +-- CLAUDE.md                     # Source of Truth
|   +-- CHANGELOG.md                  # Change history
|   +-- settings.*.json               # Configuration
|   |
|   +-- agents/                       # 20 specialist agents
|   |   +-- mais_*.md                 # Agent definitions (NO CHANGE)
|   |   +-- CLAUDE.md + README.md + LICENSE
|   |
|   +-- commands/                     # 8 workflow commands
|   |   +-- mais_*.md                 # Command definitions (NO CHANGE)
|   |   +-- CLAUDE.md + README.md + LICENSE
|   |
|   +-- core/                         # Infrastructure
|   |   +-- brandBook/                # Design system (NO CHANGE)
|   |   +-- cleanCode/                # 26 language profiles (NO CHANGE)
|   |   +-- scopeMatrix/              # Project sizing (NO CHANGE)
|   |   |
|   |   +-- scripts/                  # 34 scripts by domain
|   |   |   +-- a11y/                 # (NO CHANGE)
|   |   |   +-- build/                # (NO CHANGE)
|   |   |   +-- changelog/            # (NO CHANGE)
|   |   |   +-- executor/             # (NO CHANGE)
|   |   |   +-- legion/               # (NO CHANGE)
|   |   |   +-- operativa/            # (NO CHANGE)
|   |   |   +-- planning/             # (NO CHANGE)
|   |   |   +-- preflight/            # (NO CHANGE)
|   |   |   +-- research/             # (NO CHANGE)
|   |   |   +-- setup/                # (NO CHANGE)
|   |   |   +-- toon/                 # (NO CHANGE)
|   |   |
|   |   +-- templates/                # Templates by purpose
|   |   |   +-- agentMemory/          # (NO CHANGE)
|   |   |   +-- errors/               # (NO CHANGE)
|   |   |   +-- executor/             # (NO CHANGE)
|   |   |   +-- frameworkMemory/      # (NO CHANGE)
|   |   |   +-- mais_analyst_debug/   # (NO CHANGE)
|   |   |   +-- mais_fixer/           # (NO CHANGE)
|   |   |   +-- maisMemory/           # (NO CHANGE)
|   |   |   +-- plans/                # (NO CHANGE)
|   |   |   +-- progress/             # (NO CHANGE)
|   |   |   +-- specs/                # (NO CHANGE)
|   |   |   - commands/               # REMOVED (empty)
|   |   |   - manifest/               # REMOVED (empty)
|   |   |
|   |   +-- assetsGraficos/           # Graphic assets
|   |   |   +-- README.md             # ADDED
|   |   |   +-- imagenes/             # (NO CHANGE)
|   |   |   +-- videos/               # (NO CHANGE)
|   |   |
|   |   +-- context/                  # Cascade context (NO CHANGE)
|   |   +-- hooks/                    # Git hooks (NO CHANGE)
|   |   +-- index/                    # Agent index (NO CHANGE)
|   |   +-- playBook/                 # Playbook (NO CHANGE)
|   |   - software/                   # REMOVED (all empty)
|   |   +-- test/                     # Test infrastructure
|   |       +-- cascade/              # (NO CHANGE)
|   |       +-- changelog/            # (NO CHANGE)
|   |       +-- memory/               # (NO CHANGE)
|   |       +-- operativa/            # (NO CHANGE)
|   |       +-- planning/             # (NO CHANGE)
|   |       +-- preflight/            # (NO CHANGE)
|   |       +-- setup/                # (NO CHANGE)
|   |       - integration/            # REMOVED or add README
|   |
|   +-- docs/                         # Source docs
|   |   +-- README.md                 # ADDED
|   |   +-- ai/
|   |       +-- README.md             # ADDED
|   |       +-- implementation-guide/
|   |
|   +-- Framework/                    # RUNTIME OUTPUTS
|   |   +-- agents/                   # Agent reports (NO CHANGE)
|   |   +-- cache/                    # Cascade cache (NO CHANGE)
|   |   +-- commands/                 # Command outputs (NO CHANGE)
|   |   +-- DocContratos/             # Architecture docs (NO CHANGE)
|   |   +-- docs/                     # Generated docs (NO CHANGE)
|   |   - donwload/                   # REMOVED (typo + empty)
|   |   +-- hooks/                    # Runtime hooks
|   |   |   +-- README.md             # ADDED
|   |   +-- inventario/               # Inventory (NO CHANGE)
|   |   +-- preflight/                # Certificates (NO CHANGE)
|   |   +-- projects/                 # Generated projects (NO CHANGE)
|   |   - research/                   # REMOVED (duplicate)
|   |   +-- temp/                     # Temporary files (NO CHANGE)
|   |
|   +-- hooks/                        # Hook definitions (NO CHANGE)
|   |
|   +-- Memory/                       # Three-tier memory
|   |   +-- agentMemory.*             # (NO CHANGE)
|   |   +-- frameworkMemory.*         # (NO CHANGE)
|   |   +-- maisMemory.*              # (NO CHANGE)
|   |   +-- GraphDB/
|   |       +-- README.md             # ADDED
|   |
|   +-- output-styles/                # Personas (NO CHANGE)
|   +-- rules/                        # Base rules (NO CHANGE)
|   +-- skills/                       # 28 skills (NO CHANGE or categorize)
|
+-- patio/                            # Proposals/backlog (NO CHANGE)
+-- node_modules/                     # Dependencies (NO CHANGE)
+-- package.json                      # Package config (NO CHANGE)
+-- CLAUDE.md                         # Root SOT (NO CHANGE)
```

---

## Migration Map

### Directories to Delete

| Current Path | Reason | Risk |
|--------------|--------|------|
| `.claude/Framework/donwload/` | Typo + empty | NONE |
| `.claude/core/software/` (entire) | All subfolders empty | NONE |
| `.claude/core/templates/commands/` | Empty | NONE |
| `.claude/core/templates/manifest/` | Empty | NONE |
| `.claude/Framework/research/` | Duplicate of docs/research/ | NONE |

### Files to Create

| Path | Purpose |
|------|---------|
| `.claude/Memory/GraphDB/README.md` | Explain future feature |
| `.claude/Framework/hooks/README.md` | Explain runtime hooks |
| `.claude/core/assetsGraficos/README.md` | Explain asset structure |
| `.claude/docs/README.md` | Explain source vs generated docs |
| `.claude/docs/ai/README.md` | Explain AI docs structure |
| `.claude/skills/mais-playwright/lib/README.md` | Explain placeholder |

### Directories to Keep Empty (with README)

| Path | Purpose |
|------|---------|
| `.claude/Memory/GraphDB/` | Future graph DB |
| `.claude/Framework/commands/*/` | Output directories |
| `.claude/Framework/temp/*/` | Temp directories |

---

## Alternative: Skill Categorization (Optional)

If skill count grows significantly, consider this structure:

```
.claude/skills/
  README.md                     # Updated with categories
  frontend/
    mais-frontend-design-patterns/
    mais-shadcn-compact/
    mais-tailwind-complete/
    mais-frontend-slides/
    senior-frontend/
    mais-design-system-intelligence/
    mais-ui-a11y-tools/
  backend/
    mais-backend-mastery/
    senior-backend/
  languages/
    mais-typescript/
    mais-python/
    mais-java/
    mais-js/
  ops/
    mais-ops-reliability/
    mais-ops-tools/
    mais-playwright/
    mais-security-tools/
  quality/
    mais-quality-tools/
    mais-code-analysis/
  research/
    mais-deepresearch/
    mais-deepresearchmicro/
  planning/
    mais-planning-tools/
    mais-brainstorming/
    mais-game-changing-features/
  automation/
    mais-dispatching-parallel-agents/
    changelog/
  mobile/
    mais-astro/
```

### Migration Commands for Skill Categorization

```bash
# Create category directories
mkdir -p .claude/skills/{frontend,backend,languages,ops,quality,research,planning,automation,mobile}

# Move skills to categories
mv .claude/skills/mais-frontend-design-patterns .claude/skills/frontend/
mv .claude/skills/mais-shadcn-compact .claude/skills/frontend/
mv .claude/skills/mais-tailwind-complete .claude/skills/frontend/
# ... etc.

# Update references in agents/commands
# This requires grep/sed to update paths
```

---

## Impact Assessment

### Changes Requiring Code Updates

| Change | Files Affected | Complexity |
|--------|----------------|------------|
| Delete directories | None (all empty) | LOW |
| Add README files | None (new files) | LOW |
| Skill categorization | Agents, Commands, Skills | MEDIUM |

### Changes Requiring Documentation Updates

| Change | Documentation |
|--------|---------------|
| Delete directories | Update any diagrams |
| Add README files | Update CLAUDE.md cascade |
| Skill categorization | Update skills/CLAUDE.md |

### Backward Compatibility

| Change | Breaking | Mitigation |
|--------|----------|------------|
| Delete empty directories | NO | None needed |
| Add README files | NO | None needed |
| Skill categorization | POTENTIALLY | Keep flat + categorized symlinks |

---

## Execution Checklist

### Phase 1: Cleanup (30 minutes)

- [ ] Delete `.claude/Framework/donwload/`
- [ ] Delete `.claude/core/software/` (entire tree)
- [ ] Delete `.claude/core/templates/commands/`
- [ ] Delete `.claude/core/templates/manifest/`
- [ ] Delete `.claude/Framework/research/`

### Phase 2: Documentation (1 hour)

- [ ] Create `.claude/Memory/GraphDB/README.md`
- [ ] Create `.claude/Framework/hooks/README.md`
- [ ] Create `.claude/core/assetsGraficos/README.md`
- [ ] Create `.claude/docs/README.md`
- [ ] Create `.claude/docs/ai/README.md`
- [ ] Create `.claude/skills/mais-playwright/lib/README.md`

### Phase 3: Verification (15 minutes)

- [ ] Run `find .claude -type d -empty` - should only show intentional empties
- [ ] Verify no broken references
- [ ] Update CLAUDE.md if needed

---

## Post-Migration Structure Metrics

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| Total directories | ~150 | ~142 | -8 |
| Empty directories | 22 | 14 | -8 |
| README coverage | 85% | 95% | +10% |
| Typo directories | 1 | 0 | -1 |

---

*Proposed Structure by mais_technical_excellence | MAIS+ Framework v10.0.0*
