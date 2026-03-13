---
name: mais-git-sync
description: "Safe git commit, push, and sync skill for MAIS+ projects. ALWAYS use this skill — not raw git — whenever the user wants to commit, push, save, publish, or sync code changes, in any language or phrasing. Trigger on English: commit, push, save to git, publish changes, sync with remote, checkpoint work, let's ship it, push it. Trigger on Spanish: haz commit, pushea, sube los cambios, guarda en git, sincroniza con el remoto, publica los cambios, queremos subir esto, hay que commitear, sube, puseha. Also trigger on: /mais-git-sync, typos of push/commit, casual 'done let's save', 'I'm done with this feature'. Do NOT trigger for: git log (read-only), git diff review, branch creation only, git stash, PR code review, git pull without committing. Capabilities: Conventional Commits auto-generation, remote change detection, safe push with fetch-first, team conflict prevention, GitHub issue sync, CHANGELOG auto-update."
---

# MAIS+ Git Sync v1.1

> Safe git operations with team collaboration protection + Issue tracking integration.
> **Never overwrite teammates' work. Always sync before push. Keep issues updated.**

## Purpose

This skill ensures safe git operations when working in a team environment. It generates high-quality commit messages, guarantees that no teammate's work (Juan, Maria, etc.) is ever lost, and automatically updates GitHub issues with progress comments.

---

## IA-First Contract

**Inputs**:
- `message` (optional): Custom commit message. If not provided, auto-generates from diff.
- `scope` (optional): Commit scope (e.g., "auth", "api", "ui")
- `type` (optional): Commit type override (feat, fix, refactor, etc.)
- `no_verify` (optional): Skip pre-commit checks (default: false)
- `dry_run` (optional): Show what would happen without executing
- `issue` (optional): Issue number to update with progress comment (e.g., `5` or `#5`)
- `issue_comment` (optional): Custom progress comment. If not provided, auto-generates from changes.
- `no_issue` (optional): Skip issue detection even if branch matches (default: false)

**Constraints**:
- NEVER push without fetching first
- NEVER force push to shared branches (main, develop, master)
- NEVER overwrite unmerged remote commits
- ALWAYS generate Conventional Commits format
- ALWAYS include Co-Authored-By when AI-assisted
- ALWAYS detect linked issue from branch name pattern
- ALWAYS post progress comment if issue detected or specified

**Outputs**:
- Commit hash
- Push status (success/conflict-blocked)
- Sync report (local vs remote state)
- Issue comment status (posted/skipped/failed)

**Quality Gates**:
- [ ] Memory health check passed (MAIS+ projects)
- [ ] JSON validation passed (no corrupt JSONs in .claude/)
- [ ] No BOM detected in config files
- [ ] CHANGELOG generated (MAIS+ Framework projects)
- [ ] Fetch completed successfully
- [ ] No unpushed remote commits detected OR merged
- [ ] Commit message follows Conventional Commits
- [ ] Pre-commit hooks pass (if enabled)
- [ ] Push successful to remote

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `GIT-INVALID-JSON` | Corrupt JSON file in .claude/ | Fix JSON syntax, remove BOM |
| `GIT-BOM-DETECTED` | UTF-8 BOM in config file | Remove BOM with `node -e "..."` |
| `GIT-CRITICAL-MISSING` | Missing CLAUDE.md or settings | Restore from backup |
| `GIT-FETCH-FAIL` | Cannot reach remote | Check network/credentials |
| `GIT-REMOTE-AHEAD` | Remote has unmerged commits | Pull first, resolve conflicts |
| `GIT-CONFLICT-DETECTED` | Merge conflict | Manual resolution required |
| `GIT-FORCE-BLOCKED` | Force push blocked on shared branch | Use normal push or feature branch |
| `GIT-NO-CHANGES` | Nothing to commit | Skip or add files |
| `GIT-HOOK-FAILED` | Pre-commit hook failed | Fix issues, retry |

---

## Workflow

### Phase 1: Pre-Flight Checks

```bash
# 1. Check git status
git status --porcelain

# 2. Check current branch
git branch --show-current

# 3. Check remote tracking
git remote -v

# 4. Check for uncommitted changes
git diff --stat
git diff --cached --stat
```

**Decision Gate**:
- IF no changes AND no staged files -> EXIT with `GIT-NO-CHANGES`
- IF not on a branch (detached HEAD) -> WARN user

---

### Phase 1.5: Framework File Validation (MAIS+ Projects)

For MAIS+ Framework projects, validate critical files before committing:

```bash
# Check for JSON corruption in .claude/
# NOTE: heredoc with single-quoted delimiter ('JSEOF') prevents bash
# from expanding ! or $ inside the JS code (history expansion bug fix).
node << 'JSEOF'
const fs = require('fs');
const path = require('path');

function findJsons(dir) {
  let results = [];
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory() && !entry.name.startsWith('.')) {
        results = results.concat(findJsons(fullPath));
      } else if (entry.isFile() && entry.name.endsWith('.json')) {
        results.push(fullPath);
      }
    }
  } catch (e) {}
  return results;
}

const errors = [];
const jsons = findJsons('.claude');
for (const file of jsons) {
  try {
    const content = fs.readFileSync(file, 'utf8');
    if (content.charCodeAt(0) === 0xFEFF) {
      errors.push(file + ': BOM detected');
      continue;
    }
    JSON.parse(content);
  } catch (e) {
    errors.push(file + ': ' + e.message.substring(0, 80));
  }
}

if (errors.length > 0) {
  console.log('JSON_VALIDATION_FAILED');
  errors.forEach(e => console.log('  ERROR: ' + e));
  process.exit(1);
}
console.log('JSON_VALIDATION_PASSED: ' + jsons.length + ' files OK');
JSEOF
```

**Validation Checks**:
| Check | Description | Error Code |
|-------|-------------|------------|
| JSON Parse | All .json files must be valid JSON | `GIT-INVALID-JSON` |
| BOM Detection | No UTF-8 BOM in config files | `GIT-BOM-DETECTED` |
| Critical Files | CLAUDE.md, settings.local.json exist | `GIT-CRITICAL-MISSING` |

**Decision Gate**:
- IF any JSON errors detected -> EXIT with `GIT-INVALID-JSON`
- IF BOM detected -> Remove BOM and WARN user

---

### Phase 2: Fetch & Sync Check (CRITICAL)

```bash
# 1. Fetch all remotes (DO NOT SKIP)
git fetch --all --tags

# 2. Get local HEAD
LOCAL=$(git rev-parse HEAD)

# 3. Get remote HEAD for current branch
BRANCH=$(git branch --show-current)
REMOTE=$(git rev-parse "origin/$BRANCH" 2>/dev/null || echo "none")

# 4. Check divergence
if [ "$REMOTE" != "none" ]; then
  # Commits in remote not in local
  REMOTE_AHEAD=$(git rev-list --count HEAD..origin/$BRANCH)
  # Commits in local not in remote
  LOCAL_AHEAD=$(git rev-list --count origin/$BRANCH..HEAD)
fi
```

**Sync Status Matrix**:
| Scenario | Remote Ahead | Local Ahead | Action |
|----------|-------------|-------------|--------|
| Up to date | 0 | 0 | Proceed to commit |
| Local ahead | 0 | N | Proceed (will push) |
| Remote ahead | N | 0 | Pull first |
| Diverged | N | M | Pull + merge/rebase |

**CRITICAL RULE**:
```
IF REMOTE_AHEAD > 0 THEN
  WARN: "Remote has N commits from teammates"
  ACTION: git pull --rebase origin $BRANCH
  IF conflicts THEN
    BLOCK: "Conflicts detected. Manual resolution required."
    EXIT with GIT-CONFLICT-DETECTED
  END
END
```

---

### Phase 2.5: CHANGELOG Generation (MAIS+ Framework)

For MAIS+ Framework projects, automatically update CHANGELOG.md before committing:

```bash
# Generate CHANGELOG (only if .claude exists)
if [ -d ".claude" ]; then
  CHANGELOG_SCRIPT=".claude/core/scripts/changelog/generate.js"
  if [ -f "$CHANGELOG_SCRIPT" ]; then
    echo "[CHANGELOG] Generating..."
    node "$CHANGELOG_SCRIPT" --quiet

    # Check if CHANGELOG was modified
    if ! git diff --quiet .claude/CHANGELOG.md 2>/dev/null; then
      echo "[CHANGELOG] Updated - staging for commit"
      git add .claude/CHANGELOG.md
    fi
  fi
fi
```

**CHANGELOG Quality Gates**:
| Check | Description | Action |
|-------|-------------|--------|
| Script exists | generate.js available | Skip if not found |
| Changes detected | CHANGELOG.md modified | Auto-stage for commit |
| Generation success | No errors in output | Continue to commit |

**Decision Gate**:
- IF changelog generation fails -> WARN but CONTINUE (non-blocking)
- IF CHANGELOG.md modified -> Auto-stage for commit
- IF .claude directory missing -> Skip (not MAIS+ project)

**Output Format**:
```
[CHANGELOG] Generating...
[CHANGELOG] Updated - staging for commit
  +5 features, +2 fixes, +1 chore
```

---

### Phase 2.6: Issue Sync (GitHub Integration)

Automatically detect and update linked GitHub issues with progress comments.

#### Issue Detection Patterns

| Branch Pattern | Issue Extracted | Example |
|----------------|-----------------|---------|
| `feature/issue-5-*` | #5 | feature/issue-5-add-auth |
| `feature/#5-*` | #5 | feature/#5-add-auth |
| `fix/issue-5-*` | #5 | fix/issue-5-token-bug |
| `fix/#5-*` | #5 | fix/#5-token-bug |
| `feature/5-*` | #5 | feature/5-dashboard |
| `bugfix/5-*` | #5 | bugfix/5-login-crash |
| `hotfix/5-*` | #5 | hotfix/5-critical-leak |

#### Commit Message Patterns (Fallback)

| Commit Message Pattern | Issue Extracted | Example |
|------------------------|-----------------|---------|
| `Closes: #5` | #5 | `feat: add feature Closes: #5` |
| `Fixes: #5` | #5 | `fix: bug Fixes: #5` |
| `Refs: #5` | #5 | `docs: update Refs: #5` |
| `Issue: #5` | #5 | `feat: feature Issue: #5` |
| `[#5]` | #5 | `[#5] feat: add feature` |

#### Detection Script

```bash
# Extract issue number from branch name OR commit message
BRANCH=$(git branch --show-current)
ISSUE_NUM=""

# PRIORITY 1: Manual override via parameter
if [ -n "$ISSUE_PARAM" ]; then
  ISSUE_NUM="$ISSUE_PARAM"
fi

# PRIORITY 2: Branch name patterns
if [ -z "$ISSUE_NUM" ]; then
  if [[ "$BRANCH" =~ issue-([0-9]+) ]]; then
    ISSUE_NUM="${BASH_REMATCH[1]}"
  elif [[ "$BRANCH" =~ \#([0-9]+) ]]; then
    ISSUE_NUM="${BASH_REMATCH[1]}"
  elif [[ "$BRANCH" =~ ^[^/]+/([0-9]+)- ]]; then
    ISSUE_NUM="${BASH_REMATCH[1]}"
  fi
fi

# PRIORITY 3: Commit message patterns (fallback)
# Extract from staged commit message or last commit
if [ -z "$ISSUE_NUM" ]; then
  COMMIT_MSG=""
  if [ -n "$(git diff --cached)" ]; then
    # Staged changes - use MERGE_MSG or prepared commit
    COMMIT_MSG=$(cat .git/MERGE_MSG 2>/dev/null || cat .git/COMMIT_EDITMSG 2>/dev/null || "")
  else
    # Use last commit message
    COMMIT_MSG=$(git log -1 --format="%s %b" 2>/dev/null || "")
  fi

  # Pattern matching on commit message
  if [[ "$COMMIT_MSG" =~ [Cc]loses:[[:space:]]*#([0-9]+) ]]; then
    ISSUE_NUM="${BASH_REMATCH[1]}"
  elif [[ "$COMMIT_MSG" =~ [Ff]ixes:[[:space:]]*#([0-9]+) ]]; then
    ISSUE_NUM="${BASH_REMATCH[1]}"
  elif [[ "$COMMIT_MSG" =~ [Rr]efs:[[:space:]]*#([0-9]+) ]]; then
    ISSUE_NUM="${BASH_REMATCH[1]}"
  elif [[ "$COMMIT_MSG" =~ [Ii]ssue:[[:space:]]*#([0-9]+) ]]; then
    ISSUE_NUM="${BASH_REMATCH[1]}"
  elif [[ "$COMMIT_MSG" =~ \[([0-9]+)\] ]]; then
    ISSUE_NUM="${BASH_REMATCH[1]}"
  fi
fi

# Skip if explicitly disabled
if [ "$NO_ISSUE" = "true" ]; then
  ISSUE_NUM=""
fi
```

#### Progress Comment Generation

**Auto-Generated Comment Template**:
```markdown
## Progress Update

**Commit**: `{commit_hash}` | **Branch**: `{branch}`

### Changes Made
{bullet_list_from_diff}

### Files Modified
{files_list}

---
*Auto-generated by MAIS+ Git Sync*
```

**Comment Generation Script**:

```bash
# Generate progress comment from git diff
generate_progress_comment() {
  local COMMIT_HASH="$1"
  local BRANCH="$2"

  # Get commit message
  local COMMIT_MSG=$(git log -1 --format="%s" $COMMIT_HASH)

  # Get changed files
  local FILES=$(git diff-tree --no-commit-id --name-status -r $COMMIT_HASH | \
    awk '{printf "- %s %s\n", $1, $2}')

  # Get diff summary
  local SUMMARY=$(git diff-tree --no-commit-id --stat -r $COMMIT_HASH | tail -1)

  # Build comment
  cat << EOF
## Progress Update

**Commit**: \`$COMMIT_HASH\` | **Branch**: \`$BRANCH\`

### Commit Message
$COMMIT_MSG

### Files Changed
$FILES

### Summary
$SUMMARY

---
*Auto-generated by MAIS+ Git Sync*
EOF
}
```

#### GitHub API Integration

```bash
# Post comment using github-actions.js helper
post_issue_comment() {
  local ISSUE_NUM="$1"
  local COMMENT="$2"

  # Use MAIS+ GitHub helper with stored token
  node .claude/core/scripts/github/github-actions.js issue comment "$ISSUE_NUM" "$COMMENT"

  if [ $? -eq 0 ]; then
    echo "[ISSUE SYNC] Comment posted to #$ISSUE_NUM"
  else
    echo "[ISSUE SYNC] WARN: Failed to post comment to #$ISSUE_NUM"
  fi
}
```

#### Issue Sync Workflow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   DETECT     │────▶│   GENERATE   │────▶│    POST      │
│Issue from    │     │Progress      │     │Comment to    │
│Branch/Param  │     │Comment       │     │GitHub        │
└──────────────┘     └──────────────┘     └──────────────┘
       │                    │                    │
       ▼                    ▼                    ▼
  [issue #5]        [bullets from          [comment URL]
  or NONE           diff + commit]
```

**Decision Gate**:
- IF issue detected AND `no_issue` != true -> Generate and post comment
- IF `issue` parameter provided -> Override detection, post to specified issue
- IF `issue_comment` provided -> Use custom comment instead of auto-generated
- IF no issue detected AND no `issue` param -> Skip (WARN in verbose mode)

**Output Format**:
```
[ISSUE SYNC] Detected issue #5 from branch: feature/issue-5-scripts
[ISSUE SYNC] Generating progress comment...
[ISSUE SYNC] Posting to GitHub...
[ISSUE SYNC] OK - Comment posted to #5
```

**Error Codes**:
| Code | Description | Action |
|------|-------------|--------|
| `GIT-ISSUE-NOT-FOUND` | Issue number does not exist | Check issue exists on GitHub |
| `GIT-ISSUE-TOKEN-FAIL` | GitHub token invalid/missing | Check settings.local.json |
| `GIT-ISSUE-API-FAIL` | GitHub API error | Check network/rate limits |

---

### Phase 3: Change Analysis

Analyze staged and unstaged changes to generate commit message:

```bash
# Get file changes
git diff --cached --name-status
git diff --name-status

# Get diff summary
git diff --cached --stat
git diff --stat

# Get recent commits for style reference
git log --oneline -10
```

**Change Type Detection**:
| Pattern | Type | Examples |
|---------|------|----------|
| New files in src/ | feat | New feature |
| Modified test files | test | Testing |
| package.json changes | chore | Dependencies |
| *.md files | docs | Documentation |
| Fix in existing files | fix | Bug fix |
| Refactor without behavior change | refactor | Code cleanup |
| CSS/styling changes | style | Formatting |

**Scope Detection**:
| Path Pattern | Scope |
|-------------|-------|
| src/api/* | api |
| src/auth/* | auth |
| src/ui/* | ui |
| src/db/* | db |
| .claude/commands/* | commands |
| .claude/skills/* | skills |
| .claude/agents/* | agents |

---

### Phase 4: Commit Message Generation

#### Simple Style (Default)
```
<type>(<scope>): <description>
```

#### Full Style (For Breaking Changes / Major Features)
```
<type>(<scope>): <description>

<body>

<footer>
```

**Message Rules**:
1. Subject line: 50 chars max, imperative mood
2. Body (if used): Explain WHAT and WHY (not HOW)
3. Wrap body at 72 characters
4. Always include Co-Authored-By if AI-assisted

**Emoji Mapping** (for human-readable output):
| Type | Emoji | Description |
|------|-------|-------------|
| feat | :sparkles: | New feature |
| fix | :bug: | Bug fix |
| docs | :memo: | Documentation |
| style | :art: | Code style |
| refactor | :recycle: | Refactoring |
| perf | :zap: | Performance |
| test | :white_check_mark: | Testing |
| chore | :wrench: | Maintenance |
| ci | :construction_worker: | CI/CD |
| build | :package: | Build system |

---

### Phase 5: Commit Execution

```bash
# Stage files if needed
if [ -n "$(git diff --name-only)" ]; then
  # Ask user which files to stage OR stage all modified
  git add -A
fi

# Run pre-commit hooks (unless --no-verify)
if [ "$NO_VERIFY" != "true" ]; then
  # Check for pre-commit hooks
  if [ -f ".git/hooks/pre-commit" ] || [ -f ".pre-commit-config.yaml" ]; then
    git commit -m "$MESSAGE"
    HOOK_EXIT=$?
    if [ $HOOK_EXIT -ne 0 ]; then
      EXIT with GIT-HOOK-FAILED
    fi
  else
    git commit -m "$MESSAGE"
  fi
else
  git commit --no-verify -m "$MESSAGE"
fi
```

---

### Phase 6: Safe Push Protocol

```bash
# Re-fetch to double-check (CRITICAL)
git fetch origin

# Re-check remote status
REMOTE_AHEAD=$(git rev-list --count HEAD..origin/$BRANCH 2>/dev/null || echo "0")

if [ "$REMOTE_AHEAD" -gt 0 ]; then
  # Teammate pushed while we were committing!
  WARN: "Remote changed during commit. Pulling..."
  git pull --rebase origin $BRANCH

  if [ $? -ne 0 ]; then
    BLOCK: "New conflicts detected. Aborting push."
    EXIT with GIT-CONFLICT-DETECTED
  fi
fi

# Safe to push
git push origin $BRANCH
```

**Force Push Rules**:
| Branch | Force Push Allowed |
|--------|-------------------|
| main/master | NEVER |
| develop | NEVER |
| feature/* | WITH WARNING |
| personal/* | ALLOWED |
| fix/* | WITH WARNING |

---

## Commit Message Templates

### Feature Addition
```
feat(<scope>): add <feature description>

Implement <what> that enables <why/benefit>.

Changes:
- <change 1>
- <change 2>
- <change 3>

This change <impact/context>.

Closes: #<issue>
Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>
```

### Bug Fix
```
fix(<scope>): resolve <bug description>

The issue was caused by <root cause>.

Fix:
- <fix description>

This resolves <symptom> that occurred when <condition>.

Fixes: #<issue>
Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>
```

### Breaking Change
```
feat(<scope>): <description>

BREAKING CHANGE: <what breaks>

Migration guide:
1. <step 1>
2. <step 2>

<additional context>

Closes: #<issue>
Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>
```

---

## Examples

### Example 1: Simple Feature Commit

```
User: /mais-git-sync

Montse: Analyzing repository state...

[PRE-FLIGHT]
Branch: feature/dashboard
Remote: origin/feature/dashboard
Status: 3 modified files

[SYNC CHECK]
Fetching origin...
Local: a1b2c3d
Remote: a1b2c3d (up to date)

[ANALYSIS]
Modified files:
 M  src/dashboard/server.js
 M  src/dashboard/metrics.js
 A  src/dashboard/events.js

Detected type: feat
Detected scope: dashboard

[CHANGELOG]
Generating CHANGELOG...
Updated: +5 features, +2 fixes
Staging .claude/CHANGELOG.md

[COMMIT MESSAGE]
feat(dashboard): add real-time event streaming

Implement Server-Sent Events (SSE) for dashboard
real-time updates with automatic reconnection.

Changes:
- Add EventBus with history tracking
- Add SSE endpoint at /events
- Add client reconnection logic

[EXECUTE]
Commit: a2b3c4d
Push: SUCCESS

Done! Your changes are now on origin/feature/dashboard.
```

### Example 2: Remote Has Changes (Teammate Pushed)

```
User: /mais-git-sync

Montse: Analyzing repository state...

[PRE-FLIGHT]
Branch: feature/auth
Remote: origin/feature/auth
Status: 2 modified files

[SYNC CHECK]
Fetching origin...
Local: x1y2z3a
Remote: x1y2z3a...b4c5d6e (+2 commits)

WARNING: Remote has 2 commits not in your local!
This could be work from Juan or another teammate.

Remote commits:
- b4c5d6e "fix(auth): resolve token validation" (Juan, 10 min ago)
- c5d6e7f "test(auth): add JWT edge cases" (Juan, 8 min ago)

[ACTION]
Pulling and rebasing your changes on top...
git pull --rebase origin feature/auth

Rebase successful!
Your commit is now on top of Juan's work.

[COMMIT MESSAGE]
feat(auth): add OAuth2 PKCE flow

[EXECUTE]
Commit: d6e7f8g (rebased)
Push: SUCCESS

Done! Your changes are merged with Juan's work.
```

### Example 4: Issue Sync - Auto-detected from Branch

```
User: /mais-git-sync

Montse: Analyzing repository state...

[PRE-FLIGHT]
Branch: feature/issue-5-script-extraction
Remote: origin/feature/issue-5-script-extraction
Status: 4 modified files

[SYNC CHECK]
Fetching origin...
Local: a1b2c3d
Remote: a1b2c3d (up to date)

[ISSUE SYNC]
Detected issue #5 from branch pattern: feature/issue-5-*
Generating progress comment...

[ANALYSIS]
Modified files:
 M  .claude/commands/mais_plan_creator.md
 M  .claude/core/scripts/script_plan_creator/dag-validator.js
 A  .claude/core/test/plan_creator/plan-creator-scripts.test.js
 M  .claude/core/test/runner.js

Detected type: feat
Detected scope: plan-creator

[CHANGELOG]
Generating CHANGELOG...
Updated: +1 feature
Staging .claude/CHANGELOG.md

[COMMIT MESSAGE]
feat(plan-creator): integrate scripts into command protocols

- Add prd-detector.js to F0 PRD Detection
- Add stack-to-cleancode.js to F2 CleanCode Rules
- Add dag-validator.js to F4 Dependency Graph
- Add agent-mapper.js to F5 Agent Assignment
- Update command version v1.2 -> v1.3

Closes: #5
Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>

[EXECUTE]
Commit: b4c5d6e
Push: SUCCESS

[ISSUE SYNC]
Posting progress comment to GitHub...
OK - Comment posted to #5
URL: https://github.com/Ghenwy/M.A.I.S/issues/5#issuecomment-...

Done! Your changes are now on origin/feature/issue-5-script-extraction
Issue #5 has been updated with progress.
```

### Example 5: Issue Sync - Manual Override

```
User: /mais-git-sync --issue=5 --issue_comment="Completed phase 1 of script extraction"

Montse: Analyzing repository state...

[PRE-FLIGHT]
Branch: feature/scripts-refactor
Remote: origin/feature/scripts-refactor
Status: 2 modified files

[ISSUE SYNC]
Manual issue override: #5
Using custom comment: "Completed phase 1 of script extraction"

[... rest of workflow ...]

[ISSUE SYNC]
Posting custom comment to GitHub...
OK - Comment posted to #5

Done! Your changes are now on origin/feature/scripts-refactor
```

### Example 6: Conflict Detected

```
User: /mais-git-sync

Montse: Analyzing repository state...

[SYNC CHECK]
Fetching origin...
Remote has 1 commit not in local:
- a1b2c3d "feat(api): update user endpoints" (Maria, 5 min ago)

[ACTION]
Pulling with rebase...
git pull --rebase origin main

CONFLICT in src/api/users.js:
  Your change:     const MAX_ITEMS = 100;
  Maria's change:  const MAX_ITEMS = 50;

[BLOCKED]
Cannot auto-resolve. Manual intervention required.

Options:
1. Open src/api/users.js and resolve conflict
2. Run: git add src/api/users.js
3. Run: git rebase --continue
4. Then run /mais-git-sync again

Aborted. Your changes are preserved.
```

---

## MUST DO

- ALWAYS run memory health check at startup (MAIS+ projects)
- ALWAYS generate CHANGELOG before commit (MAIS+ Framework projects)
- ALWAYS validate JSONs in .claude/ before commit (MAIS+ projects)
- ALWAYS fetch before push
- ALWAYS check for remote changes
- ALWAYS use Conventional Commits format
- ALWAYS include Co-Authored-By for AI work
- ALWAYS warn about teammate commits
- ALWAYS pull/rebase before push if remote ahead
- ALWAYS detect linked issue from branch name
- ALWAYS post progress comment if issue detected (unless --no_issue)

## MUST NOT DO

- NEVER commit corrupt JSON files
- NEVER commit files with UTF-8 BOM
- NEVER skip the fetch step
- NEVER force push to shared branches
- NEVER overwrite unmerged remote commits
- NEVER commit without message
- NEVER push with unresolved conflicts
- NEVER assume you're the only one working
- NEVER post to issues without valid token
- NEVER fail silently on issue comment errors (WARN instead)

---

## Integration with MAIS+ Workflow

```javascript
// In MAIS+Executor - After successful task completion
if (taskCompleted && hasChanges) {
  await runSkill("mais-git-sync", {
    scope: task.scope,
    type: task.commitType || "feat",
    dry_run: false
  });
}
```

---

## Command Reference

| Command | Description |
|---------|-------------|
| `git fetch --all` | Fetch all remotes |
| `git rev-list --count HEAD..origin/$BRANCH` | Count remote commits ahead |
| `git rev-list --count origin/$BRANCH..HEAD` | Count local commits ahead |
| `git pull --rebase origin $BRANCH` | Rebase on remote |
| `git push origin $BRANCH` | Push to remote |
| `git log --oneline -5` | Recent commits for style |

---

## Team Collaboration Notes

This skill is designed for team environments where multiple developers (Juan, Maria, Carlos, etc.) may be working on the same branches. The key principle is:

> **"Better to pull and merge than to force push and lose work."**

When in doubt:
1. Fetch first
2. Check remote status
3. Pull if needed
4. Then push

---

*mais-git-sync v1.1 - MAIS+ Framework*
*Team-Safe Git Operations + GitHub Issue Sync*
