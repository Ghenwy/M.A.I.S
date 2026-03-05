#!/usr/bin/env node
/**
 * @owner mais_ops_docs_one
 * MAIS+ GitLab Helper v1.0
 * Uses stored PAT to interact with GitLab API v4 (gitlab.example.com)
 *
 * Token scopes: api, read_api, create_runner, read_repository, write_repository,
 *               read_registry, write_registry, read_observability, write_observability
 * Token source: settings.local.json -> secrets.gitlab_examplecorp.access_token
 * Token name:   montse | expires: 2027-02-26
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');

const GITLAB_HOST = 'gitlab.example.com';
const API_BASE = '/api/v4';
const SETTINGS_PATH = path.join(getProjectRoot(), '.claude', 'settings.local.json');

/**
 * @owner mais_ops_docs_one
 * Get stored token from settings.local.json
 */
function getToken() {
  if (process.env.GITLAB_TOKEN) {
    return process.env.GITLAB_TOKEN;
  }
  if (fs.existsSync(SETTINGS_PATH)) {
    try {
      const settings = readJson(SETTINGS_PATH);
      if (settings.secrets && settings.secrets.gitlab_examplecorp && settings.secrets.gitlab_examplecorp.access_token) {
        return settings.secrets.gitlab_examplecorp.access_token;
      }
    } catch (e) {
      console.error('[gitlab-actions] Failed to read settings.local.json:', e.message);
    }
  }
  return null;
}

/**
 * @owner mais_ops_docs_one
 * Auto-detect project path from .git/config remote URL
 */
function detectProjectFromGit() {
  try {
    const gitConfig = fs.readFileSync('.git/config', 'utf-8');
    const match = gitConfig.match(/gitlab\.examplecorp\.com[\/:](.+?)(?:\.git)?(?:\s|$)/);
    if (match) return match[1].trim();
  } catch (e) { console.warn('[WARN][gitlab-actions]', e.message || String(e)); }
  return null;
}

/**
 * @owner mais_ops_docs_one
 * Make authenticated GitLab API request
 */
function gitlabRequest(apiPath, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const token = getToken();
    if (!token) {
      reject(new Error('No GitLab token found. Check settings.local.json secrets.gitlab_examplecorp.access_token'));
      return;
    }

    const options = {
      hostname: GITLAB_HOST,
      path: API_BASE + apiPath,
      method: method,
      headers: {
        'PRIVATE-TOKEN': token,
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : null;
          if (res.statusCode >= 400) {
            reject(new Error(`GitLab API error: ${res.statusCode} - ${JSON.stringify(parsed)}`));
          } else {
            resolve({ status: res.statusCode, headers: res.headers, data: parsed });
          }
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, data: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// ============================================
// PIPELINES
// ============================================

async function listPipelines(projectId, options = {}) {
  let p = `/projects/${encodeURIComponent(projectId)}/pipelines?per_page=${options.limit || 10}`;
  if (options.ref) p += `&ref=${options.ref}`;
  if (options.status) p += `&status=${options.status}`;
  const r = await gitlabRequest(p);
  return r.data;
}

async function getPipeline(projectId, pipelineId) {
  const r = await gitlabRequest(`/projects/${encodeURIComponent(projectId)}/pipelines/${pipelineId}`);
  return r.data;
}

async function getPipelineJobs(projectId, pipelineId) {
  const r = await gitlabRequest(`/projects/${encodeURIComponent(projectId)}/pipelines/${pipelineId}/jobs?per_page=50`);
  return r.data;
}

// ============================================
// BRANCHES
// ============================================

async function listBranches(projectId, options = {}) {
  let p = `/projects/${encodeURIComponent(projectId)}/repository/branches?per_page=${options.limit || 20}`;
  if (options.search) p += `&search=${options.search}`;
  const r = await gitlabRequest(p);
  return r.data;
}

async function getBranch(projectId, branchName) {
  const r = await gitlabRequest(`/projects/${encodeURIComponent(projectId)}/repository/branches/${encodeURIComponent(branchName)}`);
  return r.data;
}

// ============================================
// MERGE REQUESTS (read-only)
// ============================================

async function listMRs(projectId, options = {}) {
  let p = `/projects/${encodeURIComponent(projectId)}/merge_requests?state=${options.state || 'opened'}&per_page=${options.limit || 20}`;
  if (options.target) p += `&target_branch=${options.target}`;
  const r = await gitlabRequest(p);
  return r.data;
}

async function getMR(projectId, mrIid) {
  const r = await gitlabRequest(`/projects/${encodeURIComponent(projectId)}/merge_requests/${mrIid}`);
  return r.data;
}

// ============================================
// ISSUES (read-only)
// ============================================

async function listIssues(projectId, options = {}) {
  let p = `/projects/${encodeURIComponent(projectId)}/issues?state=${options.state || 'opened'}&per_page=${options.limit || 20}`;
  if (options.labels) p += `&labels=${options.labels}`;
  const r = await gitlabRequest(p);
  return r.data;
}

// ============================================
// PROJECTS
// ============================================

async function listProjects(options = {}) {
  let p = `/projects?membership=true&per_page=${options.limit || 20}&simple=true`;
  if (options.search) p += `&search=${options.search}`;
  const r = await gitlabRequest(p);
  return r.data;
}

async function getProject(projectId) {
  const r = await gitlabRequest(`/projects/${encodeURIComponent(projectId)}`);
  return r.data;
}

// ============================================
// REGISTRY (read-only)
// ============================================

async function listRegistryRepos(projectId) {
  const r = await gitlabRequest(`/projects/${encodeURIComponent(projectId)}/registry/repositories?per_page=20`);
  return r.data;
}

async function listRegistryTags(projectId, repoId) {
  const r = await gitlabRequest(`/projects/${encodeURIComponent(projectId)}/registry/repositories/${repoId}/tags?per_page=20`);
  return r.data;
}

// ============================================
// GROUPS
// ============================================

async function listGroups(options = {}) {
  const r = await gitlabRequest(`/groups?per_page=${options.limit || 20}&simple=true`);
  return r.data;
}

// ============================================
// CLI FORMATTERS (reduce nesting in switch cases)
// ============================================

function statusSymbol(status) {
  const map = { success: '[OK]', running: '[RUN]', failed: '[FAIL]', manual: '[MAN]' };
  return map[status] || `[${status.toUpperCase()}]`;
}

function printHeader(title) {
  console.log(`\n[GL] ${title}:`);
  console.log('='.repeat(60));
}

function printList(items, formatter) {
  for (const item of items || []) {
    console.log(formatter(item));
  }
}

function requireArg(value, usage) {
  if (!value) { console.error(`Usage: ${usage}`); process.exit(1); }
}

// ============================================
// CLI COMMAND HANDLERS
// ============================================

async function cmdPipelines(args, defaultProject) {
  const project = args[1] || defaultProject;
  const pipelines = await listPipelines(project, { limit: args[2] || 10 });
  printHeader(`Pipelines for ${project}`);
  printList(pipelines, p => `${statusSymbol(p.status)} ${p.id} | ${p.ref} | ${p.created_at.slice(0, 19)}`);
}

async function cmdView(args, defaultProject) {
  const project = args[1] || defaultProject;
  requireArg(args[2], 'gitlab-actions.js view <project> <pipeline-id>');
  const p = await getPipeline(project, args[2]);
  printHeader('Pipeline Details');
  console.log(`ID:       ${p.id}\nStatus:   ${p.status}\nRef:      ${p.ref}\nSHA:      ${p.sha?.slice(0, 7)}\nCreated:  ${p.created_at}\nDuration: ${p.duration || 'N/A'}s\nURL:      ${p.web_url}`);
}

async function cmdJobs(args, defaultProject) {
  const project = args[1] || defaultProject;
  requireArg(args[2], 'gitlab-actions.js jobs <project> <pipeline-id>');
  const jobs = await getPipelineJobs(project, args[2]);
  printHeader(`Jobs for pipeline ${args[2]}`);
  printList(jobs, j => {
    const dur = j.duration ? `${j.duration.toFixed(1)}s` : 'N/A';
    return `${statusSymbol(j.status)} ${j.id} | ${j.name} | stage:${j.stage} | ${dur}`;
  });
}

async function cmdBranches(args, defaultProject) {
  const project = args[1] || defaultProject;
  const branches = await listBranches(project);
  printHeader(`Branches for ${project}`);
  printList(branches, b => {
    const prot = b.protected ? '[P]' : '   ';
    return `${prot} ${b.name} | ${b.commit?.short_id} | ${b.commit?.committed_date?.slice(0, 10)}`;
  });
}

async function cmdMRs(args, defaultProject) {
  const project = args[1] || defaultProject;
  const state = args[2] || 'opened';
  const mrs = await listMRs(project, { state });
  printHeader(`Merge Requests (${state}) for ${project}`);
  if (!mrs || mrs.length === 0) { console.log('No merge requests found.'); return; }
  printList(mrs, m => `!${m.iid} | ${m.title} | ${m.source_branch} -> ${m.target_branch} | ${m.state}`);
}

async function cmdMR(args, defaultProject) {
  const project = args[1] || defaultProject;
  requireArg(args[2], 'gitlab-actions.js mr <project> <iid>');
  const m = await getMR(project, args[2]);
  printHeader(`MR !${m.iid}`);
  console.log(`Title:  ${m.title}\nState:  ${m.state}\nBranch: ${m.source_branch} -> ${m.target_branch}\nAuthor: ${m.author?.username}\nURL:    ${m.web_url}`);
}

async function cmdIssues(args, defaultProject) {
  const project = args[1] || defaultProject;
  const state = args[2] || 'opened';
  const issues = await listIssues(project, { state });
  printHeader(`Issues (${state}) for ${project}`);
  if (!issues || issues.length === 0) { console.log('No issues found.'); return; }
  printList(issues, i => `#${i.iid} | ${i.title} | ${i.labels?.join(', ') || ''}`);
}

async function cmdProjects(args) {
  const projects = await listProjects({ search: args[1] || '', limit: 20 });
  printHeader('Projects');
  printList(projects, p => `ID:${p.id} | ${p.path_with_namespace} | ${p.default_branch}`);
}

async function cmdRegistry(args, defaultProject) {
  const project = args[1] || defaultProject;
  const repos = await listRegistryRepos(project);
  printHeader(`Registry for ${project}`);
  if (!repos || repos.length === 0) { console.log('No registry repositories.'); return; }
  printList(repos, r => `ID:${r.id} | ${r.path} | tags:${r.tags_count ?? '?'}`);
}

async function cmdTags(args, defaultProject) {
  const project = args[1] || defaultProject;
  requireArg(args[2], 'gitlab-actions.js tags <project> <registry-repo-id>');
  const tags = await listRegistryTags(project, args[2]);
  printHeader(`Registry tags (repo ${args[2]})`);
  printList(tags, t => `${t.name} | ${t.created_at?.slice(0, 19) || 'N/A'}`);
}

async function cmdGroups() {
  const groups = await listGroups();
  printHeader('Groups');
  printList(groups, g => `ID:${g.id} | ${g.full_path} | ${g.name}`);
}

function printUsage() {
  console.log(`
MAIS+ GitLab Helper v1.0
========================
Host: gitlab.example.com | API v4 | Token: montse (api + write scopes) | Expires: 2027-02-26

Usage: node gitlab-actions.js <command> [project] [options]

PIPELINE COMMANDS:
  pipelines, runs [project] [n]       List last n pipelines (default: 10)
  view <project> <pipeline-id>        View pipeline details
  jobs <project> <pipeline-id>        List jobs in pipeline

BRANCH COMMANDS:
  branches [project]                  List branches

MERGE REQUEST COMMANDS:
  mrs [project] [state]               List MRs (default: opened)
  mr <project> <iid>                  View MR details

ISSUE COMMANDS:
  issues [project] [state]            List issues (default: opened)

PROJECT COMMANDS:
  projects [search]                   List accessible projects

REGISTRY COMMANDS:
  registry [project]                  List registry repositories
  tags <project> <repo-id>            List tags for registry repo

GROUP COMMANDS:
  groups                              List accessible groups

OTHER:
  token                               Check if token is configured

Examples:
  node gitlab-actions.js pipelines exampleapp/cmgateway 5
  node gitlab-actions.js jobs exampleapp/cmgateway 4531
  node gitlab-actions.js branches exampleapp/cmgateway
  node gitlab-actions.js registry exampleapp/cmgateway
  node gitlab-actions.js projects ia-stuff
`);
}

// ============================================
// CLI INTERFACE
// ============================================

async function cli() {
  const args = process.argv.slice(2);
  const command = args[0];
  const defaultProject = detectProjectFromGit() || 'exampleapp/cmgateway';

  const handlers = {
    pipelines: cmdPipelines, runs: cmdPipelines,
    view: cmdView, jobs: cmdJobs,
    branches: cmdBranches,
    mrs: cmdMRs, mr: cmdMR,
    issues: cmdIssues,
    projects: cmdProjects,
    registry: cmdRegistry, tags: cmdTags,
    groups: cmdGroups,
    token: () => {
      const t = getToken();
      console.log(t ? '[OK] Token configured (api, read_api, write_repository, write_registry, create_runner, read_observability, write_observability)' : '[FAIL] No token found');
    }
  };

  const handler = handlers[command];
  if (handler) {
    await handler(args, defaultProject);
  } else {
    printUsage();
  }
}

module.exports = {
  getToken,
  gitlabRequest,
  listPipelines,
  getPipeline,
  getPipelineJobs,
  listBranches,
  getBranch,
  listMRs,
  getMR,
  listIssues,
  listProjects,
  getProject,
  listRegistryRepos,
  listRegistryTags,
  listGroups
};

if (require.main === module) {
  cli().catch(err => {
    console.error('[ERROR]', err.message);
    process.exit(1);
  });
}
