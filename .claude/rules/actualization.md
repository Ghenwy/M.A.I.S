---
description: Actualization rules for context sync (framework-context-sync.md playbook after entity changes), framework health check (framework-health.js), release gate (release-gate.js), changelog generation, and memory updates (/mais-learn)
id: RULE-OPS-001
domain: ops
tier: all
enforcement: manual
last_verified: "2026-03-13"
---
# Actualization Rules -- MAIS+ v10.3.2

## Context Sync
- After adding/removing any entity (agent, skill, command, playbook):
  run framework-context-sync.md playbook.
- Keep context_tree.json, CLAUDE.md cascade entries, and indexes synchronized.

## Framework Health Check
- Before any release: node .claude/core/scripts/hardening/framework-health.js --check all --output json --strict
- All checks must pass. Any FAIL = release blocked until resolved.

## Release Gate
- Mandatory before production deploy:
  node .claude/core/scripts/hardening/release-gate.js --profile production --output json --strict
- Gate must return PASS. BLOCK = deploy forbidden until all issues resolved.

## Changelog
- Generate before each value-delivering commit:
  node .claude/core/scripts/changelog/generate.js
- Follow Conventional Commits. Include breaking changes with migration notes.

## Version Management
- Single source of truth for version: .claude/CLAUDE.md SOT header.
- Update CHANGELOG.md on version bump.
- Breaking changes: document + migration guide + notify affected consumers.

## Memory Updates
- After significant sessions or framework changes: run /mais-learn.
- Findings persist to frameworkMemory.json (K-XXXXXX) and maisMemory.json (P/N-XXXXXX).
- Read existing patterns at session start before beginning new work.
- For errors/corrections: save immediately to frameworkMemory.json (see behaviour.md Error Memory Protocol).

## Index Regeneration
- After agent/skill/command changes: node .claude/core/scripts/build/agent-indexer.js
- Verify .claude/core/index/agents.json and skills.json reflect current state.

---
*MAIS+ Framework v10.3.2 | Actualization Rules | Verified: 2026-03-05*