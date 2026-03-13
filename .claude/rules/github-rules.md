---
description: GitHub operations rules for mandatory /mais-git-sync skill usage (no raw gh CLI), issue sync protocol (detect branch pattern feature/issue-N-*, post progress comment), and playbook reference
id: RULE-OPS-002
domain: ops
tier: all
enforcement: behavioral
last_verified: "2026-03-13"
---
# GitHub Operations Rules -- MAIS+ v10.3.2
## 1. Mandatory Skill Usage
- **ALL GitHub operations** (commit, push, issue comments, PRs) MUST use `/mais-git-sync` skill.
- **NEVER** use raw `gh` CLI or direct API calls for operations covered by the skill.

## 2. Issue Sync Protocol
- **ALWAYS detect** linked issue from branch name pattern (e.g., `feature/issue-5-*`).
- **ALWAYS post** progress comment if issue detected (unless `--no_issue` specified).
- **USE** stored token from `settings.local.json` via `github-actions.js` helper.

## 3. Playbook Reference
- **GitHub Playbook**: `.claude/core/playBooks/github.md` - Complete operations guide.

---
*MAIS+ Framework v10.3.2 | GitHub Operations Rules | Verified: 2026-03-05*
