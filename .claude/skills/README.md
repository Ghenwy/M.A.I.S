# SKILLS - MAIS+ Framework

Each folder here is a skill: a `SKILL.md` with frontmatter (`name`, `description`, optional
`argument-hint` and `disable-model-invocation`) and the steps Claude follows when it is invoked
with `/<name>` or the Skill tool. Some carry `scripts/` or `references/` next to it.

- List by use: [CLAUDE.md](CLAUDE.md)
- Machine index (name, description, argument hint, model-invocable flag): `.claude/core/index/skills.json`
- Regenerate the index: `node .claude/core/scripts/build/skills-indexer.js`
- Check index and list against disk: `node .claude/core/test/runner.js --suite=skillsIndexer`
- Write or audit a skill: `/mais-skill-creator`

## Conventions

| | |
|---|---|
| Description | One or two sentences saying when to use it. It is what decides whether the skill triggers |
| Contract | Inputs, outputs and the result states (OK, FAIL, PARTIAL, NOT_RUN) |
| Commands | Only commands that exist and run in this repository |
| Manual-only skills | `disable-model-invocation: true` (for example `mais-game-changing-features`, `mais_token_audit`) |
| Language | Spanish, ASCII 7-bit |

---
*MAIS+ Framework | Skills Module*
