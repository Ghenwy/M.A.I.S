# ADR-002: Skill Organization Strategy

**Status**: PROPOSED
**Date**: 2026-02-16
**Decision Makers**: Chema, MAIS+ Framework Team
**Supersedes**: N/A

---

## Context

The MAIS+ Framework currently has 28 skills organized in a flat structure under `.claude/skills/`. Each skill is a directory containing the skill definition and optional subdirectories for references, scripts, and rules.

### Current State

| Category | Skills | Current Structure |
|----------|--------|-------------------|
| Frontend | 7 | Flat |
| Backend | 2 | Flat |
| Languages | 4 | Flat |
| Ops | 4 | Flat |
| Research | 2 | Flat |
| Planning | 3 | Flat |
| Automation | 2 | Flat |
| Quality | 2 | Flat |
| Mobile | 1 | Flat |
| Architecture | 1 | Flat |
| **Total** | **28** | **Flat** |

### Problem

As the framework grows:
- Finding related skills becomes harder
- Navigation requires knowing skill names
- No logical grouping for related capabilities

---

## Decision

### Recommendation: MAINTAIN FLAT STRUCTURE

**Rationale**:
1. 28 skills is still manageable in flat structure
2. Naming convention (`mais-*`, `senior-*`) provides implicit categorization
3. CLAUDE.md and README.md already document categories
4. Categorization adds navigation overhead

### Threshold for Categorization

Implement domain-based subfolders when:
- Skill count exceeds 40
- Related skills become hard to find
- Team requests categorization

---

## Alternatives Considered

### Alternative 1: Immediate Categorization

```
skills/
  frontend/
    mais-frontend-design-patterns/
    mais-shadcn-compact/
    ...
  backend/
    mais-backend-mastery/
    senior-backend/
  ...
```

**Pros**:
- Better organization for large numbers
- Easier to find related skills
- Clear domain boundaries

**Cons**:
- Requires updating all skill references
- More complex navigation (3 levels instead of 2)
- Risk of misclassification
- Skills may span categories

**Effort**: 2-4 hours + testing

### Alternative 2: Tag-Based Classification

Add tags to skill metadata instead of directories:

```markdown
---
tags: [frontend, react, components]
---
```

**Pros**:
- No directory restructuring
- Skills can have multiple tags
- Flexible searching

**Cons**:
- Requires tooling to search by tag
- No visual organization in filesystem

**Effort**: 1-2 hours (add tags to each skill)

### Alternative 3: Hybrid (Flat + README Categories)

Keep flat structure but enhance README categorization:

```markdown
## Skills by Category

### Frontend (7)
- mais-frontend-design-patterns
- mais-shadcn-compact
...

### Backend (2)
...
```

**Pros**:
- No restructuring
- Clear documentation
- Easy to update

**Cons**:
- Manual categorization in README
- Not enforced by structure

**Effort**: 30 minutes

---

## Consequences

### If Maintaining Flat Structure (CHOSEN)

**Positive**:
- No breaking changes
- Simple navigation
- Consistent with current agent/command structure

**Negative**:
- May need categorization later if framework grows significantly

**Neutral**:
- Skill count growth should be monitored

### If Implementing Categorization (DEFERRED)

**Positive**:
- Better organization for 40+ skills
- Clear domain boundaries

**Negative**:
- Breaking change for all skill references
- Migration effort
- Some skills may not fit cleanly

---

## Implementation

### Current: Enhance Documentation (30 min)

Update `.claude/skills/README.md` with clear category table:

| Category | Skills | Count |
|----------|--------|-------|
| Frontend | mais-frontend-design-patterns, mais-shadcn-compact, mais-tailwind-complete, mais-frontend-slides, senior-frontend, mais-design-system-intelligence, mais-ui-a11y-tools | 7 |
| Backend | mais-backend-mastery, senior-backend | 2 |
| Languages | mais-typescript, mais-python, mais-java, mais-js | 4 |
| ... | ... | ... |

### Future: Categorization (when 40+ skills)

1. Create category directories
2. Move skills to categories
3. Update all references in agents/commands
4. Add symlinks for backward compatibility
5. Update documentation

---

## Metrics to Monitor

| Metric | Current | Threshold | Action |
|--------|---------|-----------|--------|
| Total skills | 28 | 40 | Consider categorization |
| Skills per category (avg) | 2.5 | 5 | No action |
| Time to find skill | < 30s | > 60s | Review organization |

---

## References

- [Structure Report](../structure-report.md)
- [Gap Analysis](../gap-analysis.md)

---

*ADR-002 | MAIS+ Framework v10.0.0*
