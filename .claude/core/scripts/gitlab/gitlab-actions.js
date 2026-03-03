#!/usr/bin/env node
/**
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
 * Auto-detect project path from .git/config remote URL
 */
function detectProjectFromGit() {
  try {
    const gitConfig = fs.readFileSync('.git/config', 'utf-8');
    const match = gitConfig.match(/gitlab\.examplecorp\.com[\/:](.+?)(?:\.git)?(?:\s|$)/);
    if (match) return match[1].trim();
  } catch (e) { /* no git repo */ }
  return null;
}

/**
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
// CLI INTERFACE
// ============================================

async function cli() {
  const args = process.argv.slice(2);
  const command = args[0];

  // Auto-detect or use default project
  let defaultProject = detectProjectFromGit() || 'exampleapp/cmgateway';

  switch (command) {

    // PIPELINE COMMANDS
    case 'pipelines':
    case 'runs': {
      const project = args[1] || defaultProject;
      const limit = args[2] || 10;
      const pipelines = await listPipelines(project, { limit });
      console.log(`\n[GL] Pipelines for ${project}:`);
      console.log('='.repeat(60));
      for (const p of pipelines || []) {
        const sym = p.status === 'success' ? '[OK]' : p.status === 'running' ? '[RUN]' : p.status === 'failed' ? '[FAIL]' : `[${p.status.toUpperCase()}]`;
        console.log(`${sym} ${p.id} | ${p.ref} | ${p.created_at.slice(0, 19)}`);
      }
      break;
    }

    case 'view': {
      const project = args[1] || defaultProject;
      const pipelineId = args[2];
      if (!pipelineId) { console.error('Usage: gitlab-actions.js view <project> <pipeline-id>'); process.exit(1); }
      const p = await getPipeline(project, pipelineId);
      console.log('\n[GL] Pipeline Details:');
      console.log('='.repeat(60));
      console.log(`ID:       ${p.id}`);
      console.log(`Status:   ${p.status}`);
      console.log(`Ref:      ${p.ref}`);
      console.log(`SHA:      ${p.sha?.slice(0, 7)}`);
      console.log(`Created:  ${p.created_at}`);
      console.log(`Duration: ${p.duration || 'N/A'}s`);
      console.log(`URL:      ${p.web_url}`);
      break;
    }

    case 'jobs': {
      const project = args[1] || defaultProject;
      const pipelineId = args[2];
      if (!pipelineId) { console.error('Usage: gitlab-actions.js jobs <project> <pipeline-id>'); process.exit(1); }
      const jobs = await getPipelineJobs(project, pipelineId);
      console.log(`\n[GL] Jobs for pipeline ${pipelineId}:`);
      console.log('='.repeat(60));
      for (const j of jobs || []) {
        const dur = j.duration ? `${j.duration.toFixed(1)}s` : 'N/A';
        const sym = j.status === 'success' ? '[OK]' : j.status === 'failed' ? '[FAIL]' : j.status === 'manual' ? '[MAN]' : `[${j.status.toUpperCase()}]`;
        console.log(`${sym} ${j.id} | ${j.name} | stage:${j.stage} | ${dur}`);
      }
      break;
    }

    // BRANCH COMMANDS
    case 'branches': {
      const project = args[1] || defaultProject;
      const branches = await listBranches(project);
      console.log(`\n[GL] Branches for ${project}:`);
      console.log('='.repeat(60));
      for (const b of branches || []) {
        const prot = b.protected ? '[P]' : '   ';
        console.log(`${prot} ${b.name} | ${b.commit?.short_id} | ${b.commit?.committed_date?.slice(0, 10)}`);
      }
      break;
    }

    // MR COMMANDS
    case 'mrs': {
      const project = args[1] || defaultProject;
      const state = args[2] || 'opened';
      const mrs = await listMRs(project, { state });
      console.log(`\n[GL] Merge Requests (${state}) for ${project}:`);
      console.log('='.repeat(60));
      if (!mrs || mrs.length === 0) { console.log('No merge requests found.'); break; }
      for (const m of mrs) {
        console.log(`!${m.iid} | ${m.title} | ${m.source_branch} -> ${m.target_branch} | ${m.state}`);
      }
      break;
    }

    case 'mr': {
      const project = args[1] || defaultProject;
      const mrIid = args[2];
      if (!mrIid) { console.error('Usage: gitlab-actions.js mr <project> <iid>'); process.exit(1); }
      const m = await getMR(project, mrIid);
      console.log(`\n[GL] MR !${m.iid}:`);
      console.log('='.repeat(60));
      console.log(`Title:  ${m.title}`);
      console.log(`State:  ${m.state}`);
      console.log(`Branch: ${m.source_branch} -> ${m.target_branch}`);
      console.log(`Author: ${m.author?.username}`);
      console.log(`URL:    ${m.web_url}`);
      break;
    }

    // ISSUE COMMANDS
    case 'issues': {
      const project = args[1] || defaultProject;
      const state = args[2] || 'opened';
      const issues = await listIssues(project, { state });
      console.log(`\n[GL] Issues (${state}) for ${project}:`);
      console.log('='.repeat(60));
      if (!issues || issues.length === 0) { console.log('No issues found.'); break; }
      for (const i of issues) {
        const labels = i.labels?.join(', ') || '';
        console.log(`#${i.iid} | ${i.title} | ${labels}`);
      }
      break;
    }

    // PROJECT COMMANDS
    case 'projects': {
      const search = args[1] || '';
      const projects = await listProjects({ search, limit: 20 });
      console.log('\n[GL] Projects:');
      console.log('='.repeat(60));
      for (const p of projects || []) {
        console.log(`ID:${p.id} | ${p.path_with_namespace} | ${p.default_branch}`);
      }
      break;
    }

    // REGISTRY COMMANDS
    case 'registry': {
      const project = args[1] || defaultProject;
      const repos = await listRegistryRepos(project);
      console.log(`\n[GL] Registry for ${project}:`);
      console.log('='.repeat(60));
      if (!repos || repos.length === 0) { console.log('No registry repositories.'); break; }
      for (const r of repos) {
        console.log(`ID:${r.id} | ${r.path} | tags:${r.tags_count ?? '?'}`);
      }
      break;
    }

    case 'tags': {
      const project = args[1] || defaultProject;
      const repoId = args[2];
      if (!repoId) { console.error('Usage: gitlab-actions.js tags <project> <registry-repo-id>'); process.exit(1); }
      const tags = await listRegistryTags(project, repoId);
      console.log(`\n[GL] Registry tags (repo ${repoId}):`);
      console.log('='.repeat(60));
      for (const t of tags || []) {
        console.log(`${t.name} | ${t.created_at?.slice(0, 19) || 'N/A'}`);
      }
      break;
    }

    // GROUPS
    case 'groups': {
      const groups = await listGroups();
      console.log('\n[GL] Groups:');
      console.log('='.repeat(60));
      for (const g of groups || []) {
        console.log(`ID:${g.id} | ${g.full_path} | ${g.name}`);
      }
      break;
    }

    // TOKEN CHECK
    case 'token': {
      const token = getToken();
      console.log(token ? '[OK] Token configured (api, read_api, write_repository, write_registry, create_runner, read_observability, write_observability)' : '[FAIL] No token found');
      break;
    }

    default:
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
