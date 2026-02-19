# PREFLIGHT MANDATORY ACTIONS FOR ALL AGENTS AND COMMANDS
**Version**: 1.1 | Last Updated: 2026-02-16 | Status: Active

---

## CRITICAL: Source of Truth (SOT)
**READ FIRST**: `.claude/CLAUDE.md` is the Source of Truth for MAIS+ Framework.
All agents MUST read and apply SOT before any action. If conflict, SOT wins.

---

## cleanCode Rules
Read, apply and follow the cleanCode Rules from:
- **Path**: `.claude/core/cleanCode/general.yaml`
- **Access**: Direct read required before execution

## Memory Rules
Full read of Memory system (apply knowledge to improve):
- `.claude/Memory/frameworkMemory.json` (Framework knowledge)
- `.claude/Memory/maisMemory.json` (Behavioral patterns)
- `.claude/Memory/agentMemory.json` (Agent execution logs)

## Non-negotiable Rules
1. **ASCII only** in all outputs (PowerShell/Windows compatibility)
2. **Temp files MUST go to** `.claude/Framework/temp/agents/` - never in root or scattered
   - Max size: 100MB per file
   - Auto-cleanup after 7 days
3. **Do not claim runs** you did not execute. If not run, emit `RUNNABILITY_GAP`
4. **Do not modify** `.claude/agents/*` or `.claude/commands/*` unless user asks
5. **When using Bash for search**, prefer `rg` over `grep`:
   - Example: `rg "pattern" --type json`
   - Example: `rg "TODO" --type py -C 2`

## PROJECT_CONTEXT & EXECUTION_SEED
Calculate project_name using this algorithm:
1. Try: `package.json` → `.name` field
2. Else try: `pom.xml` → `<artifactId>` or `<name>`
3. Else try: `go.mod` → module name
4. Else: Use root folder name

**Print block format:**
```
**PROJECT_CONTEXT**: <project_name>
**FRAMEWORK_VERSION**: MAIS+ v10.0.0
**SOT_PATH**: .claude/CLAUDE.md
```

## Completion Checklist
Verify all items before proceeding:
- [ ] Read SOT `.claude/CLAUDE.md`
- [ ] Read cleanCode rules from `.claude/core/cleanCode/general.yaml`
- [ ] Read 3 Memory files (framework, mais, agent)
- [ ] Validated ASCII output (no accents/emojis in operational output)
- [ ] Located temp directory: `.claude/Framework/temp/agents/`
- [ ] Calculated project_name using algorithm
- [ ] Printed PROJECT_CONTEXT block

When ALL steps done, print:
```
**Validations Completed**
**Mais+ Agent Starting...**
```

---

## Preflight Scripts (Optional but Recommended)
For enhanced validation, run:
```bash
# Universal Context Provider (project detection)
node .claude/core/scripts/preflight/ucp.js

# Memory Warmup Service (validation + cache)
node .claude/core/scripts/preflight/mws.js

# Memory Health Check
node .claude/core/scripts/preflight/memory-check.js
```

---
*MAIS+ Framework v10.0.0 | Preflight v1.1*
