# GitHub Actions Helper - MAIS+ Framework

CLI tool to monitor and control GitHub Actions workflows.

## Setup

1. Ensure `settings.local.json` contains your GitHub token:
   ```json
   {
     "secrets": {
       "github_token": { "value": "ghp_xxxx...", "description": "GitHub PAT - scopes: repo, workflow" }
     }
   }
   ```
   The script reads this via the `secrets.github_token.value` key.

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
*MAIS+ Framework v10.2.1*
