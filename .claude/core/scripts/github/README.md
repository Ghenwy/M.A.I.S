# GitHub Actions Helper - MAIS+ Framework

CLI tool to monitor and control GitHub Actions workflows.

## Setup

1. Create `.env` file with your GitHub token:
   ```
   GITHUB_TOKEN=ghp_xxxx...
   ```

2. The token needs these scopes:
   - `repo` - Repository access
   - `workflow` - Manage workflows

## Usage

```bash
# List recent workflow runs
node .claude/core/scripts/github/github-actions.js runs [limit]

# View run details
node .claude/core/scripts/github/github-actions.js view <run-id>

# View jobs in a run
node .claude/core/scripts/github/github-actions.js logs <run-id>

# Re-run a failed workflow
node .claude/core/scripts/github/github-actions.js rerun <run-id>

# Cancel a running workflow
node .claude/core/scripts/github/github-actions.js cancel <run-id>

# Check token status
node .claude/core/scripts/github/github-actions.js token
```

## Programmatic Usage

```javascript
const gh = require('./.claude/core/scripts/github/github-actions.js');

// List runs
const runs = await gh.listRuns('owner', 'repo', { limit: 10 });

// Get run details
const run = await gh.getRun('owner', 'repo', runId);

// Re-run if failed
if (run.conclusion === 'failure') {
  await gh.rerunWorkflow('owner', 'repo', runId);
}
```

## CI/CD Integration

After a push, check if tests passed:

```bash
# Wait and check last run
node .claude/core/scripts/github/github-actions.js runs 1 | grep -q "\[OK\]" && echo "Tests passed" || echo "Tests failed"
```

---
*MAIS+ Framework v10.0.0*
