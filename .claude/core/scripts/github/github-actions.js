#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ GitHub Helper v3.0 (Slim CLI Router)
 * Hexagonal architecture: domain logic in separate modules.
 *
 * Modules:
 *  github-client.js      HTTP transport: timeout, redirect, pagination, rate-limit
 *  github-workflows.js   Workflow/CI domain
 *  github-issues.js      Issue domain
 *  github-prs.js         PR domain
 *  github-milestones.js  Milestone CRUD
 *  github-branches.js    Branch management + hygiene
 *  github-phase2-handlers.js  Phase 2+ CLI handlers (extracted, LOC compliance)
 *
 * SEC-TOKEN-001: token values NEVER logged, printed, or exposed.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execSync, execFileSync } = require('child_process');

// ============================================
// DOMAIN IMPORTS
// ============================================

const {
  getToken,
  githubRequest,
  fetchAllPaginated,
  getDefaultBranch
} = require('./github-client');

const {
  listWorkflows,
  listRuns,
  getRun,
  getRunJobs,
  getJobLogs,
  rerunWorkflow,
  cancelRun
} = require('./github-workflows');

const {
  listIssues,
  createIssue,
  closeIssue,
  addComment,
  updateIssue,
  labelIssue
} = require('./github-issues');

const {
  listPRs,
  createPR,
  getPR,
  mergePR
} = require('./github-prs');

const {
  listMilestones,
  getMilestone,
  createMilestone,
  closeMilestone,
  deleteMilestone
} = require('./github-milestones');

const {
  listBranches,
  getBranch,
  listStaleBranches,
  deleteBranch
} = require('./github-branches');

// Phase 2 domain modules
const { computeVitalityScore, scoreToGrade } = require('./health-score');
const { compareBranches, computeConflictRisk } = require('./branch-awareness');
const { detectStack, renderTemplate, generateReusableWorkflow } = require('./workflow-generator');
const { fetchIssueGraph } = require('./issue-graph');
const { verifyPlaybook, listPlaybooks } = require('./playbook-verifier');
const { fetchMemoryReport } = require('./memory-recovery');
const { syncLabels, batchLabel } = require('./label-manager');
const { getLatestRelease, updateReadmeRelease, linkCommitToIssue } = require('./release-utils');
const { parseRunnerOutput, buildReport, toJUnit, toJSON: reportToJSON } = require('./test-reporter');

// Phase 4 domain modules -- MR-01 + MR-10
const { triageIssue, scoreIssue } = require('./issue-triager');
const { reviewPR } = require('./pr-reviewer');

// Phase 2+ CLI handlers (extracted module -- LOC gate compliance)
const { buildPhase2Handlers } = require('./github-phase2-handlers');

// ============================================
// CLI UTILITIES
// ============================================

function ghHeader(title) {
  console.log(`\n[GH] ${title}:`);
  console.log('='.repeat(60));
}

function requireGHArg(value, usage) {
  if (!value) {
    console.error(`Usage: node github-actions.js ${usage}`);
    process.exit(1);
  }
}

function detectOwnerRepo() {
  let owner = 'Ghenwy';
  let repo = 'M.A.I.S';
  try {
    // Ask git instead of reading .git/config: in a worktree .git is a file, not a directory.
    const gitOptions = { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] };
    const remoteUrl = execFileSync('git', ['config', '--get', 'remote.origin.url'], gitOptions);
    const match = remoteUrl.match(/github\.com[\/:]([^\/]+)\/([^\s]+)/);
    if (match) {
      owner = match[1];
      repo = match[2].replace(/\.git$/, '');
    }
  } catch (e) {
    console.error('[github-actions] No origin remote found, using the default repository:', e.message);
  }
  return { owner, repo };
}

// ============================================
// CLI COMMAND HANDLERS -- WORKFLOWS
// ============================================

async function ghCmdRuns(args, owner, repo) {
  const runs = await listRuns(owner, repo, { limit: args[1] || 10 });
  ghHeader('Recent Workflow Runs');
  for (const run of runs.workflow_runs || []) {
    const status = run.status === 'completed'
      ? (run.conclusion === 'success' ? '[OK]' : '[FAIL]')
      : '[RUNNING]';
    console.log(`${status} ${run.id} | ${run.name} | ${run.head_branch} | ${run.created_at} | ${run.html_url}`);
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
  console.log(`Name:      ${run.name}`);
  console.log(`Status:    ${run.status}`);
  console.log(`Conclusion:${run.conclusion || 'N/A'}`);
  console.log(`Branch:    ${run.head_branch}`);
  console.log(`Commit:    ${run.head_sha ? run.head_sha.slice(0, 7) : 'N/A'}`);
  console.log(`Triggered: ${run.created_at}`);
  console.log(`URL:       ${run.html_url}`);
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
    console.log(typeof logs === 'string' ? logs.slice(0, 2000) : JSON.stringify(logs).slice(0, 2000));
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

// ============================================
// CLI COMMAND HANDLERS -- ISSUES
// ============================================

async function ghCmdIssues(args, owner, repo) {
  const issues = await listIssues(owner, repo, { limit: args[1] || 20, state: args[2] || 'open' });
  ghHeader('Issues');
  for (const issue of issues || []) {
    const labels = issue.labels ? issue.labels.map(l => l.name).join(', ') : '';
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

// ============================================
// CLI COMMAND HANDLERS -- PULL REQUESTS
// ============================================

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
    const pr = await createPR(owner, repo, args[2], args[3], args[4], args[5] || '');
    console.log(`[OK] PR created: ${pr.html_url}`);
  } else if (subCmd === 'merge') {
    requireGHArg(args[2], 'pr merge <number>');
    await mergePR(owner, repo, args[2]);
    console.log(`[OK] PR #${args[2]} merged`);
  } else {
    console.error('Usage: node github-actions.js pr <create|merge> ...');
  }
}

// ============================================
// CLI COMMAND HANDLERS -- TOKEN CHECK
// ============================================

function ghCmdToken() {
  const token = getToken();
  if (token) {
    console.log('[OK] Token found.');
  } else {
    console.log('[FAIL] No token. Set github_token in settings.local.json or GITHUB_TOKEN env var.');
  }
}

// ============================================
// CLI COMMAND HANDLERS -- HEALTH (G-04)
// ============================================

async function ghCmdHealth(args, owner, repo) {
  const asJson = args[1] === '--json';
  const report = { token: false, rateLimit: null, repoAccess: false, actionsAccess: false, allOk: false };
  let failures = 0;

  const token = getToken();
  if (token) {
    report.token = true;
    if (!asJson) console.log('[OK] Token: configured');
  } else {
    failures++;
    if (!asJson) console.log('[FAIL] Token: missing -- check settings.local.json secrets.github_token');
  }

  try {
    const rl = await githubRequest('/rate_limit');
    const core = rl.data && rl.data.rate;
    if (core) {
      report.rateLimit = { remaining: core.remaining, limit: core.limit };
      const resetTime = new Date(core.reset * 1000).toISOString();
      if (!asJson) console.log(`[OK] Rate limit: ${core.remaining}/${core.limit} remaining, resets ${resetTime}`);
    }
  } catch (e) {
    failures++;
    if (!asJson) console.log(`[FAIL] Rate limit check: ${e.message}`);
  }

  try {
    const repoData = await githubRequest(`/repos/${owner}/${repo}`);
    report.repoAccess = true;
    const desc = repoData.data ? (repoData.data.description || '') : '';
    if (!asJson) console.log(`[OK] Repo access: ${owner}/${repo}${desc ? ' - ' + desc : ''}`);
  } catch (e) {
    failures++;
    if (!asJson) console.log(`[FAIL] Repo access: ${e.message}`);
  }

  try {
    const wf = await githubRequest(`/repos/${owner}/${repo}/actions/workflows`);
    const count = wf.data && wf.data.total_count !== undefined ? wf.data.total_count : '?';
    report.actionsAccess = true;
    if (!asJson) console.log(`[OK] Actions access: ${count} workflows found`);
  } catch (e) {
    failures++;
    if (!asJson) console.log(`[FAIL] Actions access: ${e.message}`);
  }

  report.allOk = failures === 0;

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('');
    console.log(failures === 0 ? '[ALL OK] GitHub health check passed' : `[FAIL] ${failures} check(s) failed`);
  }
}

// ============================================
// CLI COMMAND HANDLERS -- MILESTONES (G-13)
// ============================================

async function ghCmdMilestones(args, owner, repo) {
  const subCmd = args[1] || 'list';

  if (subCmd === 'list') {
    const milestones = await listMilestones(owner, repo, { state: args[2] || 'open' });
    ghHeader('Milestones');
    for (const m of milestones || []) {
      const due = m.due_on ? m.due_on.slice(0, 10) : 'no due date';
      console.log(`#${m.number} | ${m.title} | ${m.state} | due: ${due} | open: ${m.open_issues}`);
    }
  } else if (subCmd === 'create') {
    requireGHArg(args[2], 'milestones create "Title" [due_date]');
    const opts = args[3] ? { due_on: args[3] } : {};
    const m = await createMilestone(owner, repo, args[2], opts);
    console.log(`[OK] Milestone created: ${m.html_url}`);
  } else if (subCmd === 'close') {
    requireGHArg(args[2], 'milestones close <number>');
    await closeMilestone(owner, repo, args[2]);
    console.log(`[OK] Milestone #${args[2]} closed`);
  } else if (subCmd === 'delete') {
    requireGHArg(args[2], 'milestones delete <number>');
    await deleteMilestone(owner, repo, args[2]);
    console.log(`[OK] Milestone #${args[2]} deleted`);
  } else {
    console.error('Usage: node github-actions.js milestones <list|create|close|delete> ...');
  }
}

// ============================================
// CLI COMMAND HANDLERS -- BRANCH SYNC (G-09)
// ============================================

async function ghCmdSync(args, owner, repo) {
  let branchName;
  try {
    branchName = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8', timeout: 30000 }).trim();
  } catch (e) {
    console.error('[FAIL] Could not detect current branch:', e.message);
    return;
  }

  const match = branchName.match(/(?:feature|fix|hotfix|chore)\/issue-(\d+)/i);
  if (!match) {
    console.log(`[WARN] No issue number found in branch name: ${branchName}`);
    return;
  }

  const issueNumber = match[1];
  const subCmd = args[1];

  if (subCmd === 'comment') {
    requireGHArg(args[2], 'sync comment "message"');
    await addComment(owner, repo, issueNumber, args[2]);
    console.log(`[OK] Comment posted to issue #${issueNumber}`);
  } else if (subCmd === 'close') {
    await closeIssue(owner, repo, issueNumber);
    console.log(`[OK] Issue #${issueNumber} closed`);
  } else {
    const issue = await githubRequest(`/repos/${owner}/${repo}/issues/${issueNumber}`);
    const d = issue.data;
    console.log(`[OK] Synced with issue #${issueNumber}: ${d.title} [${d.state}]`);
    console.log(`     URL: ${d.html_url}`);
  }
}

// ============================================
// CLI COMMAND HANDLERS -- BRANCH HYGIENE (MR-07)
// ============================================

async function ghCmdHygiene(args, owner, repo) {
  const shouldDelete = args[1] === '--delete';
  const THRESHOLD_DAYS = 10;

  const stale = await listStaleBranches(owner, repo, THRESHOLD_DAYS);

  if (stale.length === 0) {
    console.log('[OK] No stale branches found');
    return;
  }

  for (const branch of stale) {
    if (shouldDelete) {
      try {
        await deleteBranch(owner, repo, branch.branchName);
        console.log(`[DELETED] ${branch.branchName} (merged ${branch.daysAgo} days ago in PR #${branch.prNumber})`);
      } catch (e) {
        console.log(`[FAIL] Could not delete ${branch.branchName}: ${e.message}`);
      }
    } else {
      console.log(`[STALE] ${branch.branchName} (merged ${branch.daysAgo} days ago in PR #${branch.prNumber}: ${branch.prTitle})`);
    }
  }

  if (!shouldDelete) {
    console.log(`\n[INFO] ${stale.length} stale branch(es) found. Use --delete to remove them.`);
  }
}

// ============================================
// CLI COMMAND HANDLERS -- SECRET SCANNING (G-06)
// ============================================

async function ghCmdSecrets(args, owner, repo) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/secret-scanning/alerts?state=open&per_page=20`
    );
    const alerts = Array.isArray(result.data) ? result.data : [];

    if (alerts.length === 0) {
      console.log('[OK] No open secret scanning alerts');
      return;
    }

    ghHeader(`Secret Scanning Alerts (${alerts.length} open)`);
    for (const alert of alerts) {
      // SEC-TOKEN-001: never print alert.secret_value
      console.log(`#${alert.number} | ${alert.secret_type} | ${alert.state} | created: ${alert.created_at}`);
    }
  } catch (e) {
    if (e.message && e.message.includes('404')) {
      console.log('[WARN] Secret scanning not available for this repo (requires GitHub Advanced Security)');
    } else {
      console.error(`[FAIL] ${e.message}`);
    }
  }
}

// ============================================
// CLI INTERFACE
// ============================================

async function cli() {
  const args = process.argv.slice(2);
  const command = args[0];
  const { owner, repo } = detectOwnerRepo();

  // Phase 1 handlers
  const phase1 = {
    token: ghCmdToken,
    runs: ghCmdRuns, list: ghCmdRuns,
    workflows: ghCmdWorkflows,
    view: ghCmdView, logs: ghCmdLogs,
    rerun: ghCmdRerun, cancel: ghCmdCancel,
    issues: ghCmdIssues, issue: ghCmdIssue,
    prs: ghCmdPRs, pr: ghCmdPR,
    milestones: ghCmdMilestones,
    hygiene: ghCmdHygiene,
    sync: ghCmdSync,
    secrets: ghCmdSecrets,
    health: ghCmdHealth
  };

  // Phase 2+ handlers (lazy-loaded from extracted module)
  const phase2deps = {
    ghHeader, requireGHArg,
    computeVitalityScore, scoreToGrade,
    compareBranches, computeConflictRisk,
    detectStack, renderTemplate, generateReusableWorkflow,
    fetchIssueGraph,
    verifyPlaybook, listPlaybooks,
    fetchMemoryReport,
    syncLabels, batchLabel,
    getLatestRelease, updateReadmeRelease, linkCommitToIssue,
    parseRunnerOutput, buildReport, toJUnit, reportToJSON,
    triageIssue, scoreIssue,
    reviewPR,
    listIssues,
    githubRequest
  };
  const phase2 = buildPhase2Handlers(phase2deps);

  const handlers = { ...phase1, ...phase2 };

  const handler = handlers[command];
  if (handler) {
    await handler(args, owner, repo);
  } else {
    if (phase2.printUsage) phase2.printUsage();
  }
}

// ============================================
// EXPORTS (backward compatible -- all originals + new)
// ============================================

module.exports = {
  // Client (shared transport)
  getToken,
  githubRequest,
  fetchAllPaginated,
  getDefaultBranch,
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
  updateIssue,
  labelIssue,
  // PRs
  listPRs,
  createPR,
  getPR,
  mergePR,
  // Milestones
  listMilestones,
  getMilestone,
  createMilestone,
  closeMilestone,
  deleteMilestone,
  // Branches
  listBranches,
  getBranch,
  listStaleBranches,
  deleteBranch,
  // Phase 2 -- Analytics + MR-04 Test Reporter
  computeVitalityScore, scoreToGrade,
  compareBranches, computeConflictRisk,
  detectStack, renderTemplate, generateReusableWorkflow,
  fetchIssueGraph,
  verifyPlaybook, listPlaybooks,
  fetchMemoryReport,
  syncLabels, batchLabel,
  getLatestRelease, updateReadmeRelease, linkCommitToIssue,
  parseRunnerOutput, buildReport, toJUnit, toJSON: reportToJSON,
  // Phase 4 -- MR-01 + MR-10
  triageIssue, scoreIssue,
  reviewPR
};

// Run CLI if called directly
if (require.main === module) {
  cli().catch(err => {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  });
}
