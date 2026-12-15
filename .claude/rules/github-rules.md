---
description: GitHub operations rules - commit and push through /mais-git-sync, PRs and issues through /mais-github-actions, issue comments only on request, and playbook reference
---
# GitHub Operations Rules -- MAIS+
## 1. Mandatory Skill Usage
- **Commit and push** MUST use the `/mais-git-sync` skill. Push only when the user asks for it.
- **PRs, issues and CI runs** MUST use the `/mais-github-actions` skill.
- **NEVER** use raw `gh` CLI or direct API calls for operations covered by those skills.

## 2. Issue Sync Protocol
- **Comment on an issue only when asked** (`/mais-git-sync issue <n>`). An issue comment is public:
  a number in the branch name is not a request to post.
- **USE** the token from `settings.local.json` or `GITHUB_TOKEN` via the `github-actions.js` helper.

## 3. Playbook Reference
- **GitHub Playbook**: `.claude/core/playBooks/github.md` - Complete operations guide.

---
*MAIS+ Framework | GitHub Operations Rules | Verified: 2026-12-14*
