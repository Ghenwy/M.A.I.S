# Codebase Scanner Module

Auto-extracts context from codebase before ideation. Provides evidence-based inputs for feature brainstorming.

## HARD RULES

### CS-001: Mandatory Execution
This module MUST execute for EVERY session.
- NO skip allowed
- Output REQUIRED before P1 may start

### CS-002: Output Required
Scanner MUST produce:
- Context Matrix (resources count, pain points count, tech debt count, user flows count)
- Working memory storage for next phase

IF empty result: Report "Context gap detected" and continue with available data (soft fail)

## Scan Targets (Parallel)

| Target | Tool | Pattern | Purpose |
|--------|------|---------|---------|
| Resources | Glob | `**/*.{ts,tsx,js,jsx,md,json}` | Identify components, endpoints, features |
| Patterns | Grep | `TODO\|FIXME\|FEATURE\|PAIN\|BOTTLENECK` | Find friction points |
| Tech Debt | Grep | `HACK\|XXX\|BUG\|SLOW\|COMPLEX` | Find improvement opportunities |
| User Flows | Grep | `route\|path\|endpoint\|page\|screen` | Identify user journeys |

## Filters (Noise Reduction)

```
Exclude: node_modules, .git, dist, build, vendor, __tests__, .next, coverage
Min file size: 100 bytes
Max files per category: 20
```

## Execution Commands

```bash
# Resources scan
glob_pattern="**/*.{ts,tsx,js,jsx}" head_limit=20

# Friction points scan
grep_pattern="TODO|FIXME|FEATURE|PAIN|BOTTLENECK" output_mode=content head_limit=30

# Tech debt scan
grep_pattern="HACK|XXX|BUG|SLOW|COMPLEX" output_mode=content head_limit=30

# User flows scan
grep_pattern="route|path|endpoint|page|screen" output_mode=files_with_matches head_limit=20
```

## Output Format

```markdown
## Codebase Context

### Existing Resources
| Type | Count | Key Examples |
|------|-------|--------------|
| Components | N | ExampleFile.tsx, AnotherComponent.ts |
| Endpoints | N | api/users.ts, routes/main.ts |
| Features | N | auth/, dashboard/, reports/ |

### Pain Points Found
| Category | Count | Severity | Examples |
|----------|-------|----------|----------|
| TODO | N | LOW | "TODO: add validation" |
| FIXME | N | MEDIUM | "FIXME: race condition" |
| BOTTLENECK | N | HIGH | "BOTTLENECK: N+1 query" |

### Tech Debt Score
| Metric | Value | Impact |
|--------|-------|--------|
| Total Markers | N | Manual review needed |
| High Severity | N | Prioritize for cleanup |
| Coverage | N% | Debt density estimate |
```

## Integration

Add to SKILL.md P0 phase as prerequisite step:

```
P0-SCAN: Run codebase-scanner before ideation
- Captures existing resources for leverage
- Identifies pain points for feature targeting
- Surfaces tech debt for improvement proposals
```

---
*Module v1.0 | Codebase Scanner | MAIS+ Framework*
