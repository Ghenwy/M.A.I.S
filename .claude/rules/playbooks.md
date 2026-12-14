---
description: Playbooks rules for canonical location (.claude/core/playBooks/), minimum structure (header + STEP-NNN steps + verification), three ways (prevention/detection/recovery), and maintenance (90-day re-verification)
---
# Playbooks Rules -- MAIS+

## Canonical Location
- All playbooks: .claude/core/playBooks/ (singular canonical path).
- NEVER create playbooks elsewhere without updating index entries.

## Active Playbooks
- github.md: GitHub API operations. Verified 2026-03-02. Use via /mais-github-actions.
- framework-context-sync.md: Context sync after entity changes. Verified 2026-03-02.
- gitlab.md: GitLab API v4 read operations, any instance. DRAFT (rewritten 2026-12-10). Use via /mais-gitlab-actions.

## GitHub Operations
- Commit and push: /mais-git-sync skill. PRs, issues and CI: /mais-github-actions skill.
- NEVER use raw gh CLI for operations covered by those skills.
- Issue comments: only when asked. See github-rules.md.

## Minimum Playbook Structure
- Header: name, trigger conditions, scope, owner.
- Steps: unique ID (STEP-NNN) + action + expected result + on_failure.
- Three Ways: Prevention / Detection / Recovery.
- Verification: commands to confirm success state.

## Step Format
- Each step: deterministic, reproducible, with explicit verification command.
- on_failure: concrete fallback or escalation action.
- NEVER use ambiguous steps like "fix the issue" without specifics.

## Post-Creation Requirements
- Add entry to .claude/core/CLAUDE.md PlayBooks table with verification date.
- Register in context_tree.json if playbook covers an entity-level operation.
- Commit with: chore(playbooks): add {name} playbook

## Maintenance
- Update "Verified YYYY-MM-DD" after each successful validation run.
- Playbooks unverified >90 days: mark DRAFT until re-verified.

---
*MAIS+ Framework | Playbooks Rules | Verified: 2026-12-14*