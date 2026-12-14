#!/usr/bin/env node
'use strict';
/**
 * @owner mais_ops_docs_one
 * MAIS+ GitHub Phase 2 CLI Handlers
 * Extracted from github-actions.js to comply with LOC gate (AP-TECH-002).
 * Contains handlers for: vitality, compare, workflow-gen, issue-graph,
 * playbook, memory, labels, release, commit-link, test-report, triage, pr-review.
 *
 * Every handler takes the injected dependencies first: (deps, args, owner, repo).
 * With --json a handler prints only the JSON payload.
 *
 * SEC-TOKEN-001: token values NEVER logged, printed, or exposed.
 */

const fs = require('fs');
const path = require('path');

const PLAYBOOKS_DIR = path.join(__dirname, '../../playBooks');

function printJson(value) {
  const text = JSON.stringify(value, null, 2);
  console.log(text);
}

async function ghCmdVitality(deps, args, owner, repo) {
  const result = await deps.computeVitalityScore(owner, repo);
  if (args.includes('--json')) {
    printJson(result);
    return;
  }
  const grade = result.grade || deps.scoreToGrade(result.score);
  deps.ghHeader(`Vitality Score: ${result.score}/100 (${grade})`);
  const dimensions = Object.entries(result.dimensions || {});
  for (const [name, dimension] of dimensions) {
    console.log(`  ${name}: ${dimension.score}/100 (weight ${dimension.weight})`);
  }
}

async function ghCmdCompare(deps, args, owner, repo) {
  deps.requireGHArg(args[1], 'compare <branch1> [branch2]');
  const base = args[1];
  const head = args[2] && args[2] !== '--json' ? args[2] : 'master';
  const result = await deps.compareBranches(owner, repo, base, head);
  if (args.includes('--json')) {
    printJson(result);
    return;
  }
  // compareBranches reports commits ahead as `additions` and commits behind as `deletions`.
  deps.ghHeader(`Branch Comparison: ${base} vs ${head}`);
  console.log(`Conflict risk: ${result.conflictRisk}/100 (${result.riskLevel})`);
  console.log(`Ahead: ${result.additions} | Behind: ${result.deletions}`);
  console.log(`Files changed: ${result.filesChanged}`);
}

async function ghCmdWorkflowGen(deps, args) {
  const positional = args.filter(arg => !arg.startsWith('--'));
  const stack = positional[1] ? positional[1].toLowerCase() : deps.detectStack(process.cwd());
  const type = (positional[2] || 'ci').toLowerCase();
  const isReusable = args.includes('--reusable');
  const yaml = isReusable ? deps.generateReusableWorkflow(stack) : deps.renderTemplate(stack, type);
  const kind = isReusable ? 'reusable' : type;
  if (args.includes('--json')) {
    printJson({ stack, type: kind, yaml });
    return;
  }
  deps.ghHeader(`Workflow Template: ${stack}/${kind}`);
  console.log(yaml);
}

async function ghCmdIssueGraph(deps, args, owner, repo) {
  const result = await deps.fetchIssueGraph(owner, repo);
  if (args.includes('--json')) {
    printJson(result);
    return;
  }
  deps.ghHeader('Issue Relationship Graph');
  console.log(result.ascii || result.message || '[No relationships found]');
}

function playbookVerify(deps, name) {
  const fileName = name.endsWith('.md') ? name : `${name}.md`;
  const playbookPath = path.join(PLAYBOOKS_DIR, fileName);
  const check = deps.verifyPlaybook(playbookPath);
  if (check.valid) {
    console.log(`[OK] ${name} verified (${check.stepCount} steps)`);
    return;
  }
  const issues = check.issues.join('; ');
  console.log(`[FAIL] ${issues}`);
}

function ghCmdPlaybook(deps, args) {
  const subCmd = args[1] || 'list';
  if (subCmd === 'list') {
    deps.ghHeader('Playbooks');
    const playbooks = deps.listPlaybooks(PLAYBOOKS_DIR);
    for (const playbook of playbooks) {
      const name = path.basename(playbook, '.md');
      console.log(`- ${name}`);
    }
    return;
  }
  if (subCmd === 'verify') {
    deps.requireGHArg(args[2], 'playbook verify <name>');
    playbookVerify(deps, args[2]);
    return;
  }
  console.error('Usage: node github-actions.js playbook <list|verify> [name]');
}

async function ghCmdMemory(deps, args, owner, repo) {
  const result = await deps.fetchMemoryReport(owner, repo);
  if (args.includes('--json')) {
    printJson(result);
    return;
  }
  const pulse = result.pulse;
  deps.ghHeader('Institutional Memory Pulse');
  if (!pulse) {
    console.log('[No pulse generated]');
    return;
  }
  console.log(`Period:  ${pulse.period}`);
  console.log(`Commits: ${pulse.totalCommits} (${result.totalCommits} in the ${result.period})`);
  const byType = Object.entries(pulse.byType || {});
  for (const [type, count] of byType) {
    console.log(`  ${type}: ${count}`);
  }
}

// label-manager's batchLabel labels every open issue, so the listed issues are labelled one by one here.
async function labelIssues(deps, owner, repo, csv, label) {
  const numbers = csv.split(',').map(n => n.trim());
  const invalid = numbers.filter(n => !/^\d+$/.test(n));
  if (invalid.length > 0) {
    console.error(`[ERROR] Not an issue number: ${invalid.join(', ')}`);
    return;
  }
  for (const number of numbers) {
    const endpoint = `/repos/${owner}/${repo}/issues/${number}/labels`;
    await deps.githubRequest(endpoint, 'POST', { labels: [label] });
  }
  console.log(`[OK] Labelled ${numbers.length} issue(s) with "${label}"`);
}

async function ghCmdLabels(deps, args, owner, repo) {
  const subCmd = args[1] || 'list';
  if (subCmd === 'sync') {
    const result = await deps.syncLabels(owner, repo);
    console.log(`[OK] Labels synced: ${result.created} created, ${result.updated} updated`);
    return;
  }
  if (subCmd === 'batch') {
    const hasBoth = args[2] && args[3];
    deps.requireGHArg(hasBoth ? args[2] : null, 'labels batch <issue-numbers-csv> <label>');
    await labelIssues(deps, owner, repo, args[2], args[3]);
    return;
  }
  console.error('Usage: node github-actions.js labels <sync|batch> ...');
}

async function releaseLatest(deps, args, owner, repo) {
  const rel = await deps.getLatestRelease(owner, repo);
  if (args.includes('--json')) {
    printJson(rel);
    return;
  }
  if (!rel) {
    console.log('[FAIL] No release found');
    return;
  }
  deps.ghHeader(`Latest Release: ${rel.tag}`);
  console.log(`Name:      ${rel.name}`);
  console.log(`Published: ${rel.published_at}`);
  console.log(`URL:       ${rel.html_url}`);
}

async function releaseUpdateReadme(deps, args, owner, repo) {
  const rel = await deps.getLatestRelease(owner, repo);
  if (!rel) {
    console.log('[FAIL] No release found');
    return;
  }
  const readmePath = args[2] || path.join(process.cwd(), 'README.md');
  const res = deps.updateReadmeRelease(readmePath, rel);
  console.log(res.updated ? `[OK] README updated: ${res.newVersion}` : '[FAIL] No marker or H1 found');
}

async function ghCmdRelease(deps, args, owner, repo) {
  const subCmd = args[1] || 'latest';
  if (subCmd === 'latest') {
    await releaseLatest(deps, args, owner, repo);
    return;
  }
  if (subCmd === 'update-readme') {
    await releaseUpdateReadme(deps, args, owner, repo);
    return;
  }
  console.error('Usage: node github-actions.js release <latest|update-readme>');
}

async function ghCmdCommitLink(deps, args, owner, repo) {
  const hasBoth = args[1] && args[2];
  deps.requireGHArg(hasBoth ? args[1] : null, 'commit-link <commit-sha> <issue-number>');
  const result = await deps.linkCommitToIssue(owner, repo, args[1], args[2]);
  if (result.linked) {
    const shortSha = args[1].slice(0, 7);
    console.log(`[OK] Commit ${shortSha} linked to #${result.issueNumber}`);
    return;
  }
  console.log('[FAIL] No issue number to link the commit to');
}

async function ghCmdTestReport(deps, args) {
  const format = (args[1] || 'json').toLowerCase();
  const text = args[2] ? fs.readFileSync(args[2], 'utf-8') : '';
  const parsed = deps.parseRunnerOutput(text, 'runner');
  const report = deps.buildReport([parsed]);
  const rendered = format === 'junit' ? deps.toJUnit(report) : deps.reportToJSON(report, true);
  console.log(rendered);
}

async function triageOne(deps, issueNumber, asJson, owner, repo) {
  const issueResp = await deps.githubRequest(`/repos/${owner}/${repo}/issues/${issueNumber}`);
  const issue = issueResp.data;
  const result = deps.triageIssue(issue);
  const score = deps.scoreIssue(issue);
  if (asJson) {
    printJson({ number: issueNumber, score, ...result });
    return;
  }
  const labels = result.suggestedLabels.join(', ') || 'none';
  deps.ghHeader(`Issue Triage: #${issueNumber} -- ${issue.title}`);
  console.log(`Priority:   ${result.priority}`);
  console.log(`Score:      ${score}/100`);
  console.log(`Labels:     ${labels}`);
  console.log(`Confidence: ${result.confidence}%`);
  console.log(`Reason:     ${result.reason}`);
}

async function triageOpen(deps, asJson, owner, repo) {
  const listed = await deps.listIssues(owner, repo, { limit: 20, state: 'open' });
  const issues = listed || [];
  if (asJson) {
    const results = issues.map(issue => ({
      number: issue.number,
      title: issue.title,
      ...deps.triageIssue(issue),
      score: deps.scoreIssue(issue)
    }));
    printJson(results);
    return;
  }
  deps.ghHeader('Issue Triage -- last 20 open issues');
  for (const issue of issues) {
    const result = deps.triageIssue(issue);
    const score = deps.scoreIssue(issue);
    const title = String(issue.title).slice(0, 60);
    console.log(`#${issue.number} | ${result.priority} | score:${score} | ${title}`);
  }
}

async function ghCmdTriage(deps, args, owner, repo) {
  const isNumber = args[1] && /^\d+$/.test(args[1]);
  const asJson = args.includes('--json');
  if (isNumber) {
    const issueNumber = parseInt(args[1], 10);
    await triageOne(deps, issueNumber, asJson, owner, repo);
    return;
  }
  await triageOpen(deps, asJson, owner, repo);
}

function commentedLabel(result, dryRun) {
  if (result.commented) return 'yes';
  return dryRun ? 'dry-run (skipped)' : 'no';
}

async function ghCmdPrReview(deps, args, owner, repo) {
  deps.requireGHArg(args[1], 'pr-review <pr_number> [--dry-run] [--json]');
  const prNumber = args[1];
  const dryRun = args.includes('--dry-run');
  const result = await deps.reviewPR(owner, repo, prNumber, { dryRun });
  if (args.includes('--json')) {
    printJson(result);
    return;
  }
  if (result.blocked) {
    console.log('[BLOCKED] GitHub agents are disabled (kill switch)');
    return;
  }
  const domains = (result.domains || []).join(', ') || 'none detected';
  const allowed = result.safetyCheck && result.safetyCheck.allowed;
  deps.ghHeader(`PR Review: #${prNumber}`);
  console.log(`Domains:    ${domains}`);
  console.log(`Agent:      ${result.agent}`);
  console.log(`Confidence: ${result.confidence}%`);
  console.log(`Safety:     ${allowed ? 'allowed' : 'blocked'}`);
  console.log(`Commented:  ${commentedLabel(result, dryRun)}`);
}

function ghPrintUsage() {
  console.log(`
MAIS+ GitHub Actions - Commands

  token          Check GitHub token validity [OK]/[FAIL]
  health         Run full health check (token, rate limit, repo access)
  runs           List recent workflow runs
  workflows      List workflows
  view           View run details
  issues         List/manage issues
  prs            List/manage pull requests
  milestones     List/create/close/delete milestones
  vitality       Run vitality checks on the repo
  compare        Compare two branches
  workflow-gen   Generate GitHub Actions workflow
  issue-graph    Build issue dependency graph
  playbook       List or verify playbooks
  memory         Run memory operations
  labels         Sync or batch labels
  release        Get latest release or update README
  commit-link    Get commit link for SHA
  test-report    Generate test report
  triage         Run issue triage
  pr-review      Run PR review

Run: node github-actions.js <command> --help for details
`);
}

const HANDLERS = {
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

/**
 * Bind the Phase 2 handlers to their dependencies.
 * @param {object} deps - Injected dependencies from github-actions.js
 * @returns {object} handlers map keyed by CLI command name, plus printUsage
 */
function buildPhase2Handlers(deps) {
  const bound = { printUsage: ghPrintUsage };
  for (const [name, handler] of Object.entries(HANDLERS)) {
    bound[name] = (args, owner, repo) => handler(deps, args, owner, repo);
  }
  return bound;
}

module.exports = { buildPhase2Handlers };
