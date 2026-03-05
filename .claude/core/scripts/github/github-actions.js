#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ GitHub Helper v2.0 (Deep Cap Actions Helper)
 * Uses stored PAT to interact with GitHub API
 *
 * Features:
 * - Workflow runs monitoring
 * - Issue management (create, list, close)
 * - PR management (create, list)
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');

// Token from settings.local.json (gitignored)
const SETTINGS_PATH = path.join(getProjectRoot(), '.claude', 'settings.local.json');

/**
 * @owner mais_ops_docs_one
 * Get stored token from settings.local.json
 */
function getToken() {
  // 1. Try environment variable first
  if (process.env.GITHUB_TOKEN) {
    return process.env.GITHUB_TOKEN;
  }

  // 2. Try settings.local.json (secrets.github_token.value)
  if (fs.existsSync(SETTINGS_PATH)) {
    try {
      const settings = readJson(SETTINGS_PATH);
      if (settings.secrets && settings.secrets.github_token && settings.secrets.github_token.value) {
        return settings.secrets.github_token.value;
      }
    } catch (e) {
      console.error('[github-actions] Failed to read settings.local.json:', e.message);
    }
  }

  return null;
}

/**
 * @owner mais_ops_docs_one
 * Make authenticated GitHub API request
 */
function githubRequest(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const token = getToken();
    if (!token) {
      reject(new Error('No GitHub token found. Check settings.local.json secrets.github_token'));
      return;
    }

    const options = {
      hostname: 'api.github.com',
      path: path,
      method: method,
      headers: {
        'Authorization': `token ${token}`,
        'User-Agent': 'MAIS-GitHub-Helper',
        'Accept': 'application/vnd.github.v3+json'
      }
    };

    if (body) {
      options.headers['Content-Type'] = 'application/json';
    }

    const req = https.request(options, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 400) {
          reject(new Error(`GitHub API error: ${res.statusCode} - ${data}`));
        } else {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            data: data ? JSON.parse(data) : null
          });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

// ============================================
// WORKFLOW ACTIONS
// ============================================

/**
 * @owner mais_ops_docs_one
 * List workflows in a repository
 */
async function listWorkflows(owner, repo) {
  const result = await githubRequest(`/repos/${owner}/${repo}/actions/workflows`);
  return result.data;
}

/**
 * @owner mais_ops_docs_one
 * List workflow runs
 */
async function listRuns(owner, repo, options = {}) {
  let path = `/repos/${owner}/${repo}/actions/runs?per_page=${options.limit || 20}`;
  if (options.status) path += `&status=${options.status}`;
  if (options.branch) path += `&branch=${options.branch}`;

  const result = await githubRequest(path);
  return result.data;
}

/**
 * @owner mais_ops_docs_one
 * Get run details
 */
async function getRun(owner, repo, runId) {
  const result = await githubRequest(`/repos/${owner}/${repo}/actions/runs/${runId}`);
  return result.data;
}

/**
 * @owner mais_ops_docs_one
 * Get run jobs
 */
async function getRunJobs(owner, repo, runId) {
  const result = await githubRequest(`/repos/${owner}/${repo}/actions/runs/${runId}/jobs`);
  return result.data;
}

/**
 * @owner mais_ops_docs_one
 * Get job logs
 */
async function getJobLogs(owner, repo, jobId) {
  const token = getToken();
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.github.com',
      path: `/repos/${owner}/${repo}/actions/jobs/${jobId}/logs`,
      headers: {
        'Authorization': `token ${token}`,
        'User-Agent': 'MAIS-GitHub-Helper',
        'Accept': 'application/vnd.github.v3+json'
      }
    };

    https.get(options, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

/**
 * @owner mais_ops_docs_one
 * Re-run a workflow
 */
async function rerunWorkflow(owner, repo, runId) {
  const result = await githubRequest(`/repos/${owner}/${repo}/actions/runs/${runId}/rerun`, 'POST');
  return result.status === 201;
}

/**
 * @owner mais_ops_docs_one
 * Cancel a workflow run
 */
async function cancelRun(owner, repo, runId) {
  const result = await githubRequest(`/repos/${owner}/${repo}/actions/runs/${runId}/cancel`, 'POST');
  return result.status === 202;
}

// ============================================
// ISSUE MANAGEMENT
// ============================================

/**
 * @owner mais_ops_docs_one
 * List issues
 */
async function listIssues(owner, repo, options = {}) {
  let path = `/repos/${owner}/${repo}/issues?state=${options.state || 'open'}&per_page=${options.limit || 20}`;
  if (options.labels) path += `&labels=${options.labels}`;

  const result = await githubRequest(path);
  return result.data;
}

/**
 * @owner mais_ops_docs_one
 * Create an issue
 */
async function createIssue(owner, repo, title, body, options = {}) {
  const issueData = {
    title: title,
    body: body || ''
  };

  if (options.labels) {
    issueData.labels = Array.isArray(options.labels) ? options.labels : options.labels.split(',');
  }
  if (options.assignees) {
    issueData.assignees = Array.isArray(options.assignees) ? options.assignees : options.assignees.split(',');
  }

  const result = await githubRequest(`/repos/${owner}/${repo}/issues`, 'POST', issueData);
  return result.data;
}

/**
 * @owner mais_ops_docs_one
 * Close an issue
 */
async function closeIssue(owner, repo, issueNumber) {
  const result = await githubRequest(`/repos/${owner}/${repo}/issues/${issueNumber}`, 'PATCH', {
    state: 'closed'
  });
  return result.data;
}

/**
 * @owner mais_ops_docs_one
 * Add comment to issue
 */
async function addComment(owner, repo, issueNumber, body) {
  const result = await githubRequest(`/repos/${owner}/${repo}/issues/${issueNumber}/comments`, 'POST', {
    body: body
  });
  return result.data;
}

// ============================================
// PR MANAGEMENT
// ============================================

/**
 * @owner mais_ops_docs_one
 * List pull requests
 */
async function listPRs(owner, repo, options = {}) {
  let path = `/repos/${owner}/${repo}/pulls?state=${options.state || 'open'}&per_page=${options.limit || 20}`;
  if (options.base) path += `&base=${options.base}`;
  if (options.head) path += `&head=${options.head}`;

  const result = await githubRequest(path);
  return result.data;
}

/**
 * @owner mais_ops_docs_one
 * Create a pull request
 */
async function createPR(owner, repo, title, head, base, body) {
  const result = await githubRequest(`/repos/${owner}/${repo}/pulls`, 'POST', {
    title: title,
    head: head,
    base: base || 'main',
    body: body || ''
  });
  return result.data;
}

/**
 * @owner mais_ops_docs_one
 * Get PR details
 */
async function getPR(owner, repo, prNumber) {
  const result = await githubRequest(`/repos/${owner}/${repo}/pulls/${prNumber}`);
  return result.data;
}

/**
 * @owner mais_ops_docs_one
 * Merge a pull request
 */
async function mergePR(owner, repo, prNumber, options = {}) {
  const result = await githubRequest(`/repos/${owner}/${repo}/pulls/${prNumber}/merge`, 'PUT', {
    commit_title: options.commitTitle || `Merge PR #${prNumber}`,
    merge_method: options.mergeMethod || 'squash'
  });
  return result.data;
}

// ============================================
// CLI HELPERS
// ============================================

function ghHeader(title) {
  console.log(`\n[GH] ${title}:`);
  console.log('='.repeat(60));
}

function requireGHArg(value, usage) {
  if (!value) { console.error(`Usage: node github-actions.js ${usage}`); process.exit(1); }
}

function detectOwnerRepo() {
  let owner = 'Ghenwy';
  let repo = 'M.A.I.S';
  try {
    const gitConfig = fs.readFileSync('.git/config', 'utf-8');
    const match = gitConfig.match(/github\.com[\/:]([^\/]+)\/([^\s]+)/);
    if (match) {
      owner = match[1];
      repo = match[2].replace(/\.git$/, '');
    }
  } catch (e) {
    console.error('[github-actions] Failed to parse .git/config:', e.message);
  }
  return { owner, repo };
}

// ============================================
// CLI COMMAND HANDLERS
// ============================================

async function ghCmdRuns(args, owner, repo) {
  const runs = await listRuns(owner, repo, { limit: args[1] || 10 });
  ghHeader('Recent Workflow Runs');
  for (const run of runs.workflow_runs || []) {
    const status = run.status === 'completed'
      ? (run.conclusion === 'success' ? '[OK]' : '[FAIL]')
      : '[RUNNING]';
    console.log(`${status} ${run.id} | ${run.name} | ${run.head_branch} | ${run.created_at}`);
  }
}

async function ghCmdWorkflows(args, owner, repo) {
  const workflows = await listWorkflows(owner, repo);
  ghHeader('Workflows');
  for (const wf of workflows.workflows || []) {
    console.log(`- ${wf.name} (${wf.id}) - ${wf.state}`);
  }
}

async function ghCmdView(args, owner, repo) {
  requireGHArg(args[1], 'view <run-id>');
  const run = await getRun(owner, repo, args[1]);
  ghHeader('Run Details');
  console.log(`Name: ${run.name}\nStatus: ${run.status}\nConclusion: ${run.conclusion || 'N/A'}\nBranch: ${run.head_branch}\nCommit: ${run.head_sha?.slice(0, 7)}\nTriggered: ${run.created_at}\nURL: ${run.html_url}`);
}

async function ghCmdLogs(args, owner, repo) {
  requireGHArg(args[1], 'logs <run-id>');
  const jobs = await getRunJobs(owner, repo, args[1]);
  if (!jobs.jobs || jobs.jobs.length === 0) return;
  console.log('\n[GH] Jobs in run:');
  for (const job of jobs.jobs) {
    console.log(`- ${job.name} (${job.status}/${job.conclusion || 'running'})`);
  }
  if (args[2] === '--full' && jobs.jobs[0]) {
    console.log('\n[GH] Logs for first job:');
    const logs = await getJobLogs(owner, repo, jobs.jobs[0].id);
    console.log(logs.slice(0, 2000));
  }
}

async function ghCmdRerun(args, owner, repo) {
  requireGHArg(args[1], 'rerun <run-id>');
  const result = await rerunWorkflow(owner, repo, args[1]);
  console.log(result ? '[OK] Workflow re-run triggered' : '[FAIL] Could not re-run');
}

async function ghCmdCancel(args, owner, repo) {
  requireGHArg(args[1], 'cancel <run-id>');
  const result = await cancelRun(owner, repo, args[1]);
  console.log(result ? '[OK] Workflow cancelled' : '[FAIL] Could not cancel');
}

async function ghCmdIssues(args, owner, repo) {
  const issues = await listIssues(owner, repo, { limit: args[1] || 20, state: args[2] || 'open' });
  ghHeader('Issues');
  for (const issue of issues || []) {
    const labels = issue.labels?.map(l => l.name).join(', ') || '';
    console.log(`#${issue.number} | ${issue.title} | ${labels}`);
  }
}

async function ghCmdIssue(args, owner, repo) {
  const subCmd = args[1];
  if (subCmd === 'create') {
    requireGHArg(args[2], 'issue create "Title" "Body" [labels]');
    const labels = args[4] ? args[4].split(',') : [];
    const issue = await createIssue(owner, repo, args[2], args[3] || '', { labels });
    console.log(`[OK] Issue created: ${issue.html_url}`);
  } else if (subCmd === 'close') {
    requireGHArg(args[2], 'issue close <number>');
    await closeIssue(owner, repo, args[2]);
    console.log(`[OK] Issue #${args[2]} closed`);
  } else if (subCmd === 'comment') {
    requireGHArg(args[2] && args[3] ? args[2] : null, 'issue comment <number> "Comment"');
    await addComment(owner, repo, args[2], args[3]);
    console.log(`[OK] Comment added to #${args[2]}`);
  } else {
    console.error('Usage: node github-actions.js issue <create|close|comment> ...');
  }
}

async function ghCmdPRs(args, owner, repo) {
  const prs = await listPRs(owner, repo, { limit: args[1] || 20, state: args[2] || 'open' });
  ghHeader('Pull Requests');
  for (const pr of prs || []) {
    const status = pr.draft ? '[DRAFT]' : (pr.merged ? '[MERGED]' : '');
    console.log(`#${pr.number} | ${pr.title} | ${pr.head.ref} -> ${pr.base.ref} ${status}`);
  }
}

async function ghCmdPR(args, owner, repo) {
  const subCmd = args[1];
  if (subCmd === 'create') {
    requireGHArg(args[2] && args[3] ? args[2] : null, 'pr create "Title" head-branch [base-branch] ["Body"]');
    const pr = await createPR(owner, repo, args[2], args[3], args[4] || 'main', args[5] || '');
    console.log(`[OK] PR created: ${pr.html_url}`);
  } else if (subCmd === 'merge') {
    requireGHArg(args[2], 'pr merge <number>');
    await mergePR(owner, repo, args[2]);
    console.log(`[OK] PR #${args[2]} merged`);
  } else {
    console.error('Usage: node github-actions.js pr <create|merge> ...');
  }
}

function ghPrintUsage() {
  console.log(`
MAIS+ GitHub Helper v2.0 (Deep Cap Actions Helper)
==================================================

Usage: node github-actions.js <command> [options]

WORKFLOW COMMANDS:
  runs, list [n]          List last n workflow runs (default: 10)
  workflows               List available workflows
  view <run-id>           View run details
  logs <run-id> [--full]  View jobs in a run
  rerun <run-id>          Re-run a workflow
  cancel <run-id>         Cancel a running workflow

ISSUE COMMANDS:
  issues [n] [state]      List issues (default: 20, open)
  issue create "Title" "Body" [labels]   Create issue
  issue close <number>                   Close issue
  issue comment <number> "Comment"       Add comment

PR COMMANDS:
  prs [n] [state]         List PRs (default: 20, open)
  pr create "Title" head [base] ["Body"] Create PR
  pr merge <number>                      Merge PR

OTHER:
  token                   Check if token is configured

Examples:
  node github-actions.js runs 5
  node github-actions.js issue create "Bug fix" "Description" "bug,urgent"
  node github-actions.js pr create "Feature X" feature-x main "Description"
`);
}

// ============================================
// CLI INTERFACE
// ============================================

async function cli() {
  const args = process.argv.slice(2);
  const command = args[0];
  const { owner, repo } = detectOwnerRepo();

  const handlers = {
    runs: ghCmdRuns, list: ghCmdRuns,
    workflows: ghCmdWorkflows,
    view: ghCmdView, logs: ghCmdLogs,
    rerun: ghCmdRerun, cancel: ghCmdCancel,
    issues: ghCmdIssues, issue: ghCmdIssue,
    prs: ghCmdPRs, pr: ghCmdPR,
    token: () => {
      const t = getToken();
      console.log(t ? '[OK] Token configured' : '[FAIL] No token found');
    }
  };

  const handler = handlers[command];
  if (handler) {
    await handler(args, owner, repo);
  } else {
    ghPrintUsage();
  }
}

// Export for module use
module.exports = {
  getToken,
  githubRequest,
  // Workflows
  listWorkflows,
  listRuns,
  getRun,
  getRunJobs,
  getJobLogs,
  rerunWorkflow,
  cancelRun,
  // Issues
  listIssues,
  createIssue,
  closeIssue,
  addComment,
  // PRs
  listPRs,
  createPR,
  getPR,
  mergePR
};

// Run CLI if called directly
if (require.main === module) {
  cli().catch(err => {
    console.error('[ERROR]', err.message);
    process.exit(1);
  });
}
