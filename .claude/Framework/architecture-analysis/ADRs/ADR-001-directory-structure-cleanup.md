# ADR-001: Directory Structure Cleanup

**Status**: PROPOSED
**Date**: 2026-02-16
**Decision Makers**: Chema, MAIS+ Framework Team
**Supersedes**: N/A

---

## Context

The MAIS+ Framework repository has grown organically, resulting in:
- 22 empty directories without clear purpose
- 1 typo in directory name (`donwload`)
- Duplicate structures (hooks/, research/)
- Missing documentation in several areas

The architecture analysis identified these issues as low-risk cleanup opportunities that would improve maintainability and clarity.

---

## Decision

### Immediate Actions (P0)

**DELETE** the following empty directories:

1. `.claude/Framework/donwload/` - Typo + empty
2. `.claude/core/software/` (entire tree) - All subfolders empty

### High Priority Actions (P1)

**DELETE** the following empty template directories:

1. `.claude/core/templates/commands/`
2. `.claude/core/templates/manifest/`

**ADD** README files to explain future-feature directories:

1. `.claude/Memory/GraphDB/README.md`
2. `.claude/skills/mais-playwright/lib/README.md`

### Medium Priority Actions (P2)

**CONSOLIDATE** duplicate structures:

1. DELETE `.claude/Framework/research/` (use `docs/research/`)
2. ADD `.claude/Framework/hooks/README.md` to clarify purpose

---

## Alternatives Considered

### Alternative 1: Keep All Directories

**Pros**: No changes needed
**Cons**: Confusion for new developers, typo persists, maintenance burden

**Rejected**: Issues are minor but cumulative impact is significant.

### Alternative 2: Major Restructuring

**Pros**: Perfect organization from scratch
**Cons**: High risk, requires updating all references, potential for bugs

**Rejected**: Current structure is fundamentally sound. Evolution over revolution.

### Alternative 3: Just Delete Typos

**Pros**: Minimal change
**Cons**: Misses opportunity to improve documentation

**Rejected**: Does not address the full scope of issues found.

---

## Consequences

### Positive

- Cleaner repository with clear purposes for all directories
- No confusion from typo directories
- Better documentation coverage
- Easier onboarding for new contributors

### Negative

- Requires minor git history awareness (empty directories don't affect history)
- Team must be informed of cleanup

### Neutral

- No code changes required (all deleted directories are empty)
- No breaking changes

---

## Implementation

### Phase 1: Deletions (5 minutes)

```bash
rmdir ".claude/Framework/donwload"
rmdir ".claude/core/software/aplication"
rmdir ".claude/core/software/dashboard"
rmdir ".claude/core/software/Installer"
rmdir ".claude/core/software"
rmdir ".claude/core/templates/commands"
rmdir ".claude/core/templates/manifest"
rmdir ".claude/Framework/research"
```

### Phase 2: Documentation (30 minutes)

Create README files for:
- Memory/GraphDB/
- Framework/hooks/
- core/assetsGraficos/
- docs/
- skills/mais-playwright/lib/

---

## Verification

- [ ] `find .claude -type d -empty` returns only intentional empties
- [ ] No broken references in code
- [ ] All new READMEs exist and are meaningful

---

## References

- [Gap Analysis](../gap-analysis.md)
- [Recommendations](../recommendations.md)
- [Proposed Structure](../proposed-structure.md)

---

*ADR-001 | MAIS+ Framework v10.0.0*
