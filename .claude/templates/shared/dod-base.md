# Definition of Done (DoD) - Base Template

This document defines the base Definition of Done (DoD) for MAIS+ commands.

## PRE-CONDITIONS

- [ ] `.claude/rules/rules.md` has been read
- [ ] `.claude/CLAUDE.md` has been read
- [ ] Relevant memory files are accessible (agentMemory.json, frameworkMemory.json, maisMemory.json)

## EXECUTION

- Phases executed with documented reasons:
  1. **Discovery/Requirement Alignment** - Confirm scope and acceptance criteria
  2. **Planning/Design** - Define concrete steps and success criteria
  3. **Implementation** - Apply changes with atomic steps
  4. **Verification** - Validate outcomes against DoD

## OUTPUT FILES

- [ ] Output JSON exists and has valid structure
- [ ] Output path documented in command context

### Example Verification Commands

```bash
# Check metadata
jq '.metadata' outputs/*.json

# List phases
jq '.phases[] | {name, status}' outputs/*.json

# Validate structure
jq 'keys' outputs/*.json
```

## MEMORY

- [ ] `agentMemory.json` updated with task completion entry

---

*MAIS+ Framework - Shared Template*
