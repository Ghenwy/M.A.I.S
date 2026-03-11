# API Reference

> Programmatic use of GitHub functions. Read this when integrating with other MAIS+ components or building custom workflows.

---

## Import

```javascript
const gh = require('./github-actions.js');
```

---

## Workflow Functions

```javascript
// List workflow runs
await gh.listRuns(owner, repo, { limit: 10, status: 'completed' });

// Get run details
await gh.getRun(owner, repo, runId);

// Get jobs in a run
await gh.getRunJobs(owner, repo, runId);

// Get job logs
await gh.getJobLogs(owner, repo, jobId);

// Re-run workflow
await gh.rerunWorkflow(owner, repo, runId);

// Cancel workflow
await gh.cancelRun(owner, repo, runId);
```

---

## Issue Functions

```javascript
// List issues
await gh.listIssues(owner, repo, { state: 'open', labels: 'bug' });

// Create issue
await gh.createIssue(owner, repo, title, body, { labels: ['bug'] });

// Close issue
await gh.closeIssue(owner, repo, issueNumber);

// Add comment
await gh.addComment(owner, repo, issueNumber, commentBody);
```

---

## PR Functions

```javascript
// List PRs
await gh.listPRs(owner, repo, { state: 'open', base: 'main' });

// Create PR
await gh.createPR(owner, repo, title, head, base, body);

// Get PR details
await gh.getPR(owner, repo, prNumber);

// Merge PR
await gh.mergePR(owner, repo, prNumber, { mergeMethod: 'squash' });
```

---

## Integration Pattern

```javascript
// After task completion - create issue for tracking
if (task.requiresIssue) {
  await gh.createIssue(owner, repo,
    `Task: ${task.title}`,
    task.description,
    { labels: ['task', task.scope] }
  );
}

// After PR created - merge if checks pass
if (prReady && checksPassed) {
  await gh.mergePR(owner, repo, prNumber);
  await gh.closeIssue(owner, repo, linkedIssueNumber);
}
```

---

*API Reference v1.0*
