#!/usr/bin/env node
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
 *
 * SEC-TOKEN-001: token values NEVER logged, printed, or exposed.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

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

// Phase 4 domain modules — MR-01 + MR-10
const { triageIssue, scoreIssue } = require('./issue-triager');
const { reviewPR } = require('./pr-reviewer');

// ============================================
// CLI UTILITIES
// ============================================

function ghHeader(title) {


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
// CLI COMMAND HANDLERS — WORKFLOWS
// ============================================

async function ghCmdRuns(args, owner, repo) {
  const runs = await listRuns(owner, repo, { limit: args[1] || 10 });
  ghHeader('Recent Workflow Runs');
  for (const run of runs.workflow_runs || []) {
    const status = run.status === 'completed'
      ? (run.conclusion === 'success' ? '[OK]' : '[FAIL]')
      : '[RUNNING]';

  }
}

async function ghCmdWorkflows(args, owner, repo) {
  const workflows = await listWorkflows(owner, repo);
  ghHeader('Workflows');
  for (const wf of workflows.workflows || []) {

  }
}

async function ghCmdView(args, owner, repo) {
  requireGHArg(args[1], 'view <run-id>');
  const run = await getRun(owner, repo, args[1]);
  ghHeader('Run Details');







}

async function ghCmdLogs(args, owner, repo) {
  requireGHArg(args[1], 'logs <run-id>');
  const jobs = await getRunJobs(owner, repo, args[1]);
  if (!jobs.jobs || jobs.jobs.length === 0) return;

  for (const job of jobs.jobs) {

  }
  if (args[2] === '--full' && jobs.jobs[0]) {

    const logs = await getJobLogs(owner, repo, jobs.jobs[0].id);

  }
}

async function ghCmdRerun(args, owner, repo) {
  requireGHArg(args[1], 'rerun <run-id>');
  const result = await rerunWorkflow(owner, repo, args[1]);

}

async function ghCmdCancel(args, owner, repo) {
  requireGHArg(args[1], 'cancel <run-id>');
  const result = await cancelRun(owner, repo, args[1]);

}

// ============================================
// CLI COMMAND HANDLERS — ISSUES
// ============================================

async function ghCmdIssues(args, owner, repo) {
  const issues = await listIssues(owner, repo, { limit: args[1] || 20, state: args[2] || 'open' });
  ghHeader('Issues');
  for (const issue of issues || []) {
    const labels = issue.labels ? issue.labels.map(l => l.name).join(', ') : '';

  }
}

async function ghCmdIssue(args, owner, repo) {
  const subCmd = args[1];
  if (subCmd === 'create') {
    requireGHArg(args[2], 'issue create "Title" "Body" [labels]');
    const labels = args[4] ? args[4].split(',') : [];
    const issue = await createIssue(owner, repo, args[2], args[3] || '', { labels });

  } else if (subCmd === 'close') {
    requireGHArg(args[2], 'issue close <number>');
    await closeIssue(owner, repo, args[2]);

  } else if (subCmd === 'comment') {
    requireGHArg(args[2] && args[3] ? args[2] : null, 'issue comment <number> "Comment"');
    await addComment(owner, repo, args[2], args[3]);

  } else {
    console.error('Usage: node github-actions.js issue <create|close|comment> ...');
  }
}

// ============================================
// CLI COMMAND HANDLERS — PULL REQUESTS
// ============================================

async function ghCmdPRs(args, owner, repo) {
  const prs = await listPRs(owner, repo, { limit: args[1] || 20, state: args[2] || 'open' });
  ghHeader('Pull Requests');
  for (const pr of prs || []) {
    const status = pr.draft ? '[DRAFT]' : (pr.merged ? '[MERGED]' : '');

  }
}

async function ghCmdPR(args, owner, repo) {
  const subCmd = args[1];
  if (subCmd === 'create') {
    requireGHArg(args[2] && args[3] ? args[2] : null, 'pr create "Title" head-branch [base-branch] ["Body"]');
    const pr = await createPR(owner, repo, args[2], args[3], args[4], args[5] || '');

  } else if (subCmd === 'merge') {
    requireGHArg(args[2], 'pr merge <number>');
    await mergePR(owner, repo, args[2]);

  } else {
    console.error('Usage: node github-actions.js pr <create|merge> ...');
  }
}

// ============================================
// CLI COMMAND HANDLERS — HEALTH (G-04)
// ============================================

async function ghCmdHealth(args, owner, repo) {
  const asJson = args[1] === '--json';
  const report = { token: false, rateLimit: null, repoAccess: false, actionsAccess: false, allOk: false };
  let failures = 0;

  const token = getToken();
  if (token) {
    report.token = true;

  } else {
    failures++;

  }

  try {
    const rl = await githubRequest('/rate_limit');
    const core = rl.data && rl.data.rate;
    if (core) {
      report.rateLimit = { remaining: core.remaining, limit: core.limit };
      const resetTime = new Date(core.reset * 1000).toISOString();

    }
  } catch (e) {
    failures++;

  }

  try {
    const repoData = await githubRequest(`/repos/${owner}/${repo}`);
    report.repoAccess = true;
    const desc = repoData.data ? (repoData.data.description || '') : '';

  } catch (e) {
    failures++;

  }

  try {
    const wf = await githubRequest(`/repos/${owner}/${repo}/actions/workflows`);
    const count = wf.data && wf.data.total_count !== undefined ? wf.data.total_count : '?';
    report.actionsAccess = true;

  } catch (e) {
    failures++;

  }

  report.allOk = failures === 0;

  if (asJson) {

  } else {


  }
}

// ============================================
// CLI COMMAND HANDLERS — MILESTONES (G-13)
// ============================================

async function ghCmdMilestones(args, owner, repo) {
  const subCmd = args[1] || 'list';

  if (subCmd === 'list') {
    const milestones = await listMilestones(owner, repo, { state: args[2] || 'open' });
    ghHeader('Milestones');
    for (const m of milestones || []) {
      const due = m.due_on ? m.due_on.slice(0, 10) : 'no due date';

    }
  } else if (subCmd === 'create') {
    requireGHArg(args[2], 'milestones create "Title" [due_date]');
    const opts = args[3] ? { due_on: args[3] } : {};
    const m = await createMilestone(owner, repo, args[2], opts);

  } else if (subCmd === 'close') {
    requireGHArg(args[2], 'milestones close <number>');
    await closeMilestone(owner, repo, args[2]);

  } else if (subCmd === 'delete') {
    requireGHArg(args[2], 'milestones delete <number>');
    await deleteMilestone(owner, repo, args[2]);

  } else {
    console.error('Usage: node github-actions.js milestones <list|create|close|delete> ...');
  }
}

// ============================================
// CLI COMMAND HANDLERS — BRANCH SYNC (G-09)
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

    return;
  }

  const issueNumber = match[1];
  const subCmd = args[1];

  if (subCmd === 'comment') {
    requireGHArg(args[2], 'sync comment "message"');
    await addComment(owner, repo, issueNumber, args[2]);

  } else if (subCmd === 'close') {
    await closeIssue(owner, repo, issueNumber);

  } else {
    const issue = await githubRequest(`/repos/${owner}/${repo}/issues/${issueNumber}`);
    const d = issue.data;


  }
}

// ============================================
// CLI COMMAND HANDLERS — BRANCH HYGIENE (MR-07)
// ============================================

async function ghCmdHygiene(args, owner, repo) {
  const shouldDelete = args[1] === '--delete';
  const THRESHOLD_DAYS = 10;
  const cutoffDate = new Date(Date.now() - THRESHOLD_DAYS * 86400000);



  const stale = await listStaleBranches(owner, repo, THRESHOLD_DAYS);

  if (stale.length === 0) {

    return;
  }

  for (const branch of stale) {
    if (shouldDelete) {
      try {
        await deleteBranch(owner, repo, branch.branchName);

      } catch (e) {

      }
    } else {

    }
  }

  if (!shouldDelete) {

  }
}

// ============================================
// CLI COMMAND HANDLERS — SECRET SCANNING (G-06)
// ============================================

async function ghCmdSecrets(args, owner, repo) {
  try {
    const result = await githubRequest(
      `/repos/${owner}/${repo}/secret-scanning/alerts?state=open&per_page=20`
    );
    const alerts = Array.isArray(result.data) ? result.data : [];

    if (alerts.length === 0) {

      return;
    }

    ghHeader(`Secret Scanning Alerts (${alerts.length} open)`);
    for (const alert of alerts) {
      // SEC-TOKEN-001: never print alert.secret_value

    }
  } catch (e) {
    if (e.message && e.message.includes('404')) {

    } else {
      console.error(`[FAIL] ${e.message}`);
    }
  }
}

// ============================================
// CLI COMMAND HANDLERS — PHASE 2
// ============================================

async function ghCmdVitality(args, owner, repo) {
  const asJson = args[1] === '--json';
  const result = await computeVitalityScore(owner, repo);

  ghHeader(`Vitality Score: ${result.score}/100 (${scoreToGrade(result.score)})`);
  for (const [dim, val] of Object.entries(result.breakdown || {})) {

  }
}

async function ghCmdCompare(args, owner, repo) {
  requireGHArg(args[1], 'compare <branch1> [branch2]');
  const asJson = args[3] === '--json';
  const base = args[1];
  const head = args[2] || 'master';
  const result = await compareBranches(owner, repo, base, head);
  const risk = computeConflictRisk(result);

  ghHeader(`Branch Comparison: ${base} vs ${head}`);


}

async function ghCmdWorkflowGen(args) {
  const stack = args[1] ? args[1].toLowerCase() : detectStack(process.cwd());
  const type = (args[2] || 'ci').toLowerCase();
  const isReusable = args.includes('--reusable');
  const asJson = args.includes('--json');
  const yaml = isReusable ? generateReusableWorkflow(stack) : renderTemplate(stack, type);
  const label = isReusable ? `${stack}/reusable` : `${stack}/${type}`;

  ghHeader(`Workflow Template: ${label}`);

}

async function ghCmdIssueGraph(args, owner, repo) {
  const asJson = args[1] === '--json';
  const result = await fetchIssueGraph(owner, repo);

  ghHeader('Issue Relationship Graph');

}

function ghCmdPlaybook(args) {
  const subCmd = args[1] || 'list';
  const pbDir = path.join(__dirname, '../../playBooks');
  if (subCmd === 'list') {
    ghHeader('Playbooks');

  } else if (subCmd === 'verify') {
    requireGHArg(args[2], 'playbook verify <name>');
    const r = verifyPlaybook(path.join(pbDir, args[2].endsWith('.md') ? args[2] : args[2] + '.md'));

  } else {
    console.error('Usage: node github-actions.js playbook <list|verify> [name]');
  }
}

async function ghCmdMemory(args, owner, repo) {
  const result = await fetchMemoryReport(owner, repo);

  ghHeader('Institutional Memory Pulse');

}

async function ghCmdLabels(args, owner, repo) {
  const subCmd = args[1] || 'list';
  if (subCmd === 'sync') {
    const result = await syncLabels(owner, repo);

  } else if (subCmd === 'batch') {
    requireGHArg(args[2] && args[3] ? args[2] : null, 'labels batch <issue-numbers-csv> <label>');
    const numbers = args[2].split(',').map(n => n.trim());
    const result = await batchLabel(owner, repo, numbers, args[3]);

  } else {
    console.error('Usage: node github-actions.js labels <sync|batch> ...');
  }
}

async function ghCmdRelease(args, owner, repo) {
  const subCmd = args[1] || 'latest';
  if (subCmd === 'latest') {
    const rel = await getLatestRelease(owner, repo);

    ghHeader(`Latest Release: ${rel.tag_name}`);

  } else if (subCmd === 'update-readme') {
    const rel = await getLatestRelease(owner, repo);

    const res = updateReadmeRelease(args[2] || path.join(process.cwd(), 'README.md'), rel);

  } else {
    console.error('Usage: node github-actions.js release <latest|update-readme>');
  }
}

async function ghCmdCommitLink(args, owner, repo) {
  requireGHArg(args[1] && args[2] ? args[1] : null, 'commit-link <commit-sha> <issue-number>');
  const result = await linkCommitToIssue(owner, repo, args[1], args[2]);

}

async function ghCmdTestReport(args) {
  const format = (args[1] || 'json').toLowerCase();
  const text = args[2] ? require('fs').readFileSync(args[2], 'utf-8') : '';
  const report = buildReport([parseRunnerOutput(text, 'runner')]);

}

// CLI: MR-01 Issue Triage
async function ghCmdTriage(args, owner, repo) {
  const issueNumber = args[1] && /^\d+$/.test(args[1]) ? parseInt(args[1], 10) : null;
  const asJson = args.includes('--json');

  if (issueNumber) {
    const issueResp = await githubRequest(`/repos/${owner}/${repo}/issues/${issueNumber}`);
    const issue = issueResp.data;
    const result = triageIssue(issue);
    const score = scoreIssue(issue);

    ghHeader(`Issue Triage: #${issueNumber} — ${issue.title}`);





  } else {
    const issues = await listIssues(owner, repo, { limit: 20, state: 'open' });
    if (asJson) {
      const results = (issues || []).map(i => ({
        number: i.number, title: i.title,
        ...triageIssue(i), score: scoreIssue(i)
      }));

      return;
    }
    ghHeader('Issue Triage — last 20 open issues');
    for (const issue of (issues || [])) {
      const result = triageIssue(issue);
      const score = scoreIssue(issue);

    }
  }
}

// CLI: MR-10 PR Code Review
async function ghCmdPrReview(args, owner, repo) {
  requireGHArg(args[1], 'pr-review <pr_number> [--dry-run] [--json]');
  const prNumber = args[1];
  const dryRun = args.includes('--dry-run');
  const asJson = args.includes('--json');

  const result = await reviewPR(owner, repo, prNumber, { dryRun });

  ghHeader(`PR Review: #${prNumber}`);





}

// CLI: Usage
function ghPrintUsage() {










}

// CLI Interface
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
    milestones: ghCmdMilestones,
    hygiene: ghCmdHygiene,
    sync: ghCmdSync,
    secrets: ghCmdSecrets,
    health: ghCmdHealth,

    vitality: ghCmdVitality,
    compare: ghCmdCompare,
    'workflow-gen': ghCmdWorkflowGen,
    'issue-graph': ghCmdIssueGraph,
    playbook: ghCmdPlaybook,
    memory: ghCmdMemory,
    labels: ghCmdLabels,
    release: ghCmdRelease,
    'commit-link': ghCmdCommitLink,
    'test-report': ghCmdTestReport,
    triage: ghCmdTriage,
    'pr-review': ghCmdPrReview
  };

  const handler = handlers[command];
  if (handler) {
    await handler(args, owner, repo);
  } else {
    ghPrintUsage();
  }
}

// ============================================
// EXPORTS (backward compatible — all 16 originals + new)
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
  // Phase 2 — Analytics + MR-04 Test Reporter
  computeVitalityScore, scoreToGrade,
  compareBranches, computeConflictRisk,
  detectStack, renderTemplate, generateReusableWorkflow,
  fetchIssueGraph,
  verifyPlaybook, listPlaybooks,
  fetchMemoryReport,
  syncLabels, batchLabel,
  getLatestRelease, updateReadmeRelease, linkCommitToIssue,
  parseRunnerOutput, buildReport, toJUnit, toJSON: reportToJSON,
  // Phase 4 — MR-01 + MR-10
  triageIssue, scoreIssue,
  reviewPR
};

// Run CLI if called directly
if (require.main === module) {
  cli().catch(err => {
    console.error('[ERROR]', err.message);
    process.exit(1);
  });
}
