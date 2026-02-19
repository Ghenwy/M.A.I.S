---
name: mais-git-sync
description: "Git synchronization skill for safe commits and push. Use when committing code, pushing changes, or synchronizing with remote. Ensures team collaboration safety: fetches before push, detects remote changes, prevents overwriting teammates' work. Typical cases: commit with quality descriptions, safe push, conflict prevention. Capabilities include Conventional Commits with detailed body, remote change detection, auto-pull before push, team-safe workflow with MAIS+ quality."
---

# MAIS+ Git Sync v1.0

> Safe git operations with team collaboration protection.
> **Never overwrite teammates' work. Always sync before push.**

## Purpose

This skill ensures safe git operations when working in a team environment. It generates high-quality commit messages and guarantees that no teammate's work (Juan, Maria, etc.) is ever lost.

---

## IA-First Contract

**Inputs**:
- `message` (optional): Custom commit message. If not provided, auto-generates from diff.
- `scope` (optional): Commit scope (e.g., "auth", "api", "ui")
- `type` (optional): Commit type override (feat, fix, refactor, etc.)
- `no_verify` (optional): Skip pre-commit checks (default: false)
- `dry_run` (optional): Show what would happen without executing

**Constraints**:
- NEVER push without fetching first
- NEVER force push to shared branches (main, develop, master)
- NEVER overwrite unmerged remote commits
- ALWAYS generate Conventional Commits format
- ALWAYS include Co-Authored-By when AI-assisted

**Outputs**:
- Commit hash
- Push status (success/conflict-blocked)
- Sync report (local vs remote state)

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
node -e "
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
"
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

### Example 3: Conflict Detected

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

## MUST NOT DO

- NEVER commit corrupt JSON files
- NEVER commit files with UTF-8 BOM
- NEVER skip the fetch step
- NEVER force push to shared branches
- NEVER overwrite unmerged remote commits
- NEVER commit without message
- NEVER push with unresolved conflicts
- NEVER assume you're the only one working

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

*mais-git-sync v1.0 - MAIS+ Framework*
*Team-Safe Git Operations*
