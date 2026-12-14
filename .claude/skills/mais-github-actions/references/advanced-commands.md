# Advanced GitHub CLI Commands

> Phase 2+ extensions for power users. Read this when you need repo health, branch comparison, or autonomous agent features.

---

## Phase 2 CLI Expansion

```bash
# Repo vitality score (health metrics)
node .claude/core/scripts/github/github-actions.js health [--json]

# Compare two branches
node .claude/core/scripts/github/github-actions.js compare <branch1> <branch2>

# Generate CI workflow YAML
node .claude/core/scripts/github/github-actions.js workflow-gen [stack] [type]
node .claude/core/scripts/github/github-actions.js workflow-gen nodejs ci --reusable

# Issue dependency graph
node .claude/core/scripts/github/github-actions.js issue-graph [--json]

# Verify playbook links
node .claude/core/scripts/github/github-actions.js playbook [--verify]

# Memory health scan
node .claude/core/scripts/github/github-actions.js memory [--scan]

# Label management (both write to the repo)
node .claude/core/scripts/github/github-actions.js labels sync
node .claude/core/scripts/github/github-actions.js labels batch <issue-numbers-csv> <label>

# Create release
node .claude/core/scripts/github/github-actions.js release [--draft] [--notes]

# Link commit to issue
node .claude/core/scripts/github/github-actions.js commit-link <sha>

# Test run summary
node .claude/core/scripts/github/github-actions.js test-report [--json]
```

---

## Phase 4 CLI Commands (github-actions.js)

```bash
# Triage all open issues (score + priority + suggested labels)
node .claude/core/scripts/github/github-actions.js triage [--json]

# Triage single issue
node .claude/core/scripts/github/github-actions.js triage 42 [--json]

# PR code review (domain detection + MAIS+ agent assignment)
node .claude/core/scripts/github/github-actions.js pr-review 7 [--dry-run] [--json]
```

---

## Phase 4 Autonomous Agents (github-agents.js)

> Kill switch: `MAIS_GITHUB_AGENTS_DISABLED=1`

```bash
# CI failure pattern analysis
node .claude/core/scripts/github/github-agents.js ci-triage [--json]

# Auto-fix CI issues
node .claude/core/scripts/github/github-agents.js ci-heal [--dry-run]

# AI PR review
node .claude/core/scripts/github/github-agents.js review-pr <pr-number> [--dry-run]

# AI issue triage + priority assignment
node .claude/core/scripts/github/github-agents.js issue-triage <issue-number> [--dry-run]

# Issue velocity (4 weeks open/close)
node .claude/core/scripts/github/github-agents.js velocity [--json]

# DORA metrics (deployment freq, lead time, CFR, MTTR)
node .claude/core/scripts/github/github-agents.js dora [--json]

# Commit frequency (4 weeks)
node .claude/core/scripts/github/github-agents.js commit-freq [--json]

# Sync issues to project board
node .claude/core/scripts/github/github-agents.js board [--dry-run]

# Start local webhook server
node .claude/core/scripts/github/github-agents.js webhook-start [--port=3001] [--dry-run]
```

---

## Supporting Scripts (25 modules)

The github-actions.js CLI orchestrates these modules:

| Script | Purpose |
|--------|---------|
| `github-client.js` | Base API client with auth |
| `github-workflows.js` | Workflow operations |
| `github-issues.js` | Issue CRUD |
| `github-prs.js` | PR operations |
| `github-milestones.js` | Milestone management |
| `github-branches.js` | Branch operations |
| `health-score.js` | Repo vitality metrics |
| `branch-awareness.js` | Current branch detection |
| `issue-graph.js` | Issue dependency graph |
| `playbook-verifier.js` | Playbook link validation |
| `label-manager.js` | Label CRUD |
| `release-utils.js` | Release management |
| `test-reporter.js` | Test run summaries |
| `issue-triager.js` | AI issue triage (MR-01) |
| `safety-guard.js` | Destructive op protection |
| `webhook-router.js` | Webhook event routing |
| `ci-intelligence.js` | CI failure analysis |
| `webhook-server.js` | Local webhook server |
| `board-sync.js` | Project board sync |
| `workflow-generator.js` | YAML workflow generation |
| `velocity-calculator.js` | Issue velocity metrics |
| `memory-recovery.js` | Context recovery |
| `pr-reviewer.js` | AI PR review (MR-10) |
| `github-agents.js` | Autonomous agent orchestration |

---

*Advanced Commands Reference v1.0*
