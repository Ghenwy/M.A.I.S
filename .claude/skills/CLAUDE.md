# SKILLS - MAIS+ Framework v10.3.2

A skill is a folder with a `SKILL.md`, invoked with `/<name>` or the Skill tool.

---

## Claude Cascade

| Component | Path |
|-----------|------|
| **SOT** | `.claude/CLAUDE.md` |
| Agents | `.claude/agents/CLAUDE.md` |
| Commands | `.claude/commands/CLAUDE.md` |
| Core | `.claude/core/CLAUDE.md` |
| Framework | `.claude/Framework/CLAUDE.md` |
| Memory | `.claude/Memory/CLAUDE.md` |
| Skills | THIS FILE |
| Templates | `.claude/templates/CLAUDE.md` |
| Rules | `.claude/rules/rules.md` |

---

## Skills by use

Total skills: 33. Descriptions: `.claude/core/index/skills.json` (generated from each frontmatter).

| Use | Skills |
|-----|--------|
| Development pipeline | `mais_prd_gen`, `mais_plan_creator`, `mais_plan_creator_atdd`, `mais_executor`, `mais_analyst_debug`, `mais_fixer`, `mais_dev_team`, `mais_token_audit` |
| Quality, security, design | `mais-cleancode-enforcement`, `mais-code-analysis`, `mais-prod-ready`, `mais-security-tools`, `mais-ui-a11y-tools`, `mais-playwright`, `senior-architect`, `mais-design-system-intelligence`, `mais-ops-reliability` |
| Git and remotes | `mais-git-sync`, `mais-github-actions`, `mais-gitlab-actions`, `changelog`, `remote-sync` |
| Knowledge and memory | `mais-rag`, `mais-context`, `mais-learn`, `mais-critical-memory`, `mais-deepresearch`, `mais-docs` |
| Framework and product | `mais-council`, `mais-agent-studio`, `mais-skill-creator`, `mais-game-changing-features`, `mais-telegram` |

## Maintenance

After adding, renaming or removing a skill:

```bash
node .claude/core/scripts/build/skills-indexer.js
node .claude/core/test/runner.js --suite=skillsIndexer
```

The suite fails when the index or the table above does not match the folders on disk.
New skills follow `/mais-skill-creator`.

---
*MAIS+ Framework v10.3.2 | Skills Module*
