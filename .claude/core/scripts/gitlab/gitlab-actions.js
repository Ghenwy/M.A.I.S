#!/usr/bin/env node
'use strict';
// @owner mais_ops_docs_one
// @module gitlab-actions
// @domain gitlab
/**
 * MAIS+ GitLab Helper v2.0 -- read-only client for the GitLab API v4.
 *
 * Works against any GitLab instance. Nothing about the instance is hardcoded:
 *   host            GITLAB_HOST    | secrets.gitlab.host            | gitlab.com
 *   token           GITLAB_TOKEN   | secrets.gitlab.access_token
 *   default project GITLAB_PROJECT | secrets.gitlab.default_project | git remote
 * (settings come from .claude/settings.local.json, which is gitignored).
 *
 * SEC-TOKEN-001: the token travels only in the PRIVATE-TOKEN header and is
 * never printed. Every request has an explicit timeout.
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { readJson } = require('../shared/file-utils');
const { getProjectRoot } = require('../shared/project-root');

const DEFAULT_HOST = 'gitlab.com';
const API_BASE = '/api/v4';
const PAGE_SIZE = 100;
const MAX_PAGES = 50;
const REQUEST_TIMEOUT_MS = 15000;
const HOST_PATTERN = /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?$/i;

const STATUS_SYMBOLS = {
  success: '[OK]',
  failed: '[FAIL]',
  running: '[RUN]',
  manual: '[MAN]',
  pending: '[PEND]',
  canceled: '[CANC]',
  skipped: '[SKIP]'
};

class GitlabConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'GitlabConfigError';
    this.code = 'GL-CONFIG';
  }
}

class GitlabApiError extends Error {
  constructor(message, code, status) {
    super(message);
    this.name = 'GitlabApiError';
    this.code = code;
    this.status = status;
  }
}

// ============================================
// CONFIGURATION
// ============================================

function getSettingsPath() {
  const projectRoot = getProjectRoot();
  return path.join(projectRoot, '.claude', 'settings.local.json');
}

/**
 * Read the `secrets.gitlab` block. A missing or unreadable file is not an
 * error here: the environment alone is a valid configuration source.
 */
function loadGitlabSettings(settingsPath = getSettingsPath()) {
  if (!fs.existsSync(settingsPath)) {
    return {};
  }
  const settings = readJson(settingsPath, {});
  const secrets = (settings && settings.secrets) || {};
  return secrets.gitlab || {};
}

function resolveConfig(env = process.env, gitlabSettings = loadGitlabSettings()) {
  const host = env.GITLAB_HOST || gitlabSettings.host || DEFAULT_HOST;
  if (!HOST_PATTERN.test(host)) {
    throw new GitlabConfigError(`Invalid GitLab host "${host}". Expected a bare host name such as gitlab.com`);
  }
  const token = env.GITLAB_TOKEN || gitlabSettings.access_token || null;
  const defaultProject = env.GITLAB_PROJECT || gitlabSettings.default_project || null;
  return { host, token, defaultProject, timeoutMs: REQUEST_TIMEOUT_MS };
}

function getToken() {
  const config = resolveConfig();
  return config.token;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extract `group/project` from the first git remote that points at `host`.
 * Supports https://host/group/project(.git) and git@host:group/project(.git).
 */
function detectProjectFromRemote(gitConfigText, host) {
  const hostWithoutPort = host.split(':')[0];
  const escapedHost = escapeRegExp(hostWithoutPort);
  const remotePattern = new RegExp(`url\\s*=\\s*\\S*${escapedHost}(?::\\d+)?[/:](\\S+)`, 'i');
  const match = remotePattern.exec(gitConfigText);
  if (!match) {
    return null;
  }
  const projectPath = match[1].replace(/\.git$/, '');
  return projectPath || null;
}

function detectProjectFromGit(host, projectRoot = getProjectRoot()) {
  const gitConfigPath = path.join(projectRoot, '.git', 'config');
  if (!fs.existsSync(gitConfigPath)) {
    return null;
  }
  const gitConfigText = fs.readFileSync(gitConfigPath, 'utf8');
  return detectProjectFromRemote(gitConfigText, host);
}

// ============================================
// REQUEST
// ============================================

function buildApiPath(resourcePath, query = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    const isPresent = value !== undefined && value !== null && value !== '';
    if (isPresent) {
      params.append(key, String(value));
    }
  }
  const queryString = params.toString();
  const suffix = queryString ? `?${queryString}` : '';
  return `${API_BASE}${resourcePath}${suffix}`;
}

function projectPath(projectId, rest = '') {
  const encodedProject = encodeURIComponent(String(projectId));
  return `/projects/${encodedProject}${rest}`;
}

function parseBody(rawBody) {
  if (!rawBody) {
    return null;
  }
  try {
    return JSON.parse(rawBody);
  } catch (parseError) {
    // Some endpoints (job traces) answer plain text: hand it back untouched.
    return rawBody;
  }
}

function describeApiFailure(statusCode, parsedBody) {
  const detail = typeof parsedBody === 'string' ? parsedBody : JSON.stringify(parsedBody);
  const shortDetail = (detail || '').slice(0, 300);
  return new GitlabApiError(`GitLab API error ${statusCode}: ${shortDetail}`, `GL-API-${statusCode}`, statusCode);
}

/**
 * Authenticated request against the configured instance.
 * `overrides.config` and `overrides.transport` exist so tests never touch the network.
 */
function gitlabRequest(resourcePath, method = 'GET', body = null, overrides = {}) {
  const config = overrides.config || resolveConfig();
  const transport = overrides.transport || https;
  return new Promise((resolve, reject) => {
    if (!config.token) {
      const missing = 'No GitLab token found. Set GITLAB_TOKEN or secrets.gitlab.access_token in .claude/settings.local.json';
      reject(new GitlabApiError(missing, 'GL-NO-TOKEN', 0));
      return;
    }
    const [hostname, port] = config.host.split(':');
    const headers = { 'PRIVATE-TOKEN': config.token, 'User-Agent': 'MAIS-GitLab-Helper' };
    if (body) {
      headers['Content-Type'] = 'application/json';
    }
    const requestOptions = { hostname, port, path: buildApiPath(resourcePath), method, headers };
    const req = transport.request(requestOptions, (res) => {
      const chunks = [];
      let bodyCompleted = false;
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('error', (streamError) => {
        const reason = streamError && streamError.message ? streamError.message : 'unknown stream error';
        reject(new GitlabApiError(`GitLab response failed: ${reason}`, 'GL-NETWORK', 0));
      });
      // A dropped connection after the headers closes the stream without `end`:
      // without this the promise would stay pending forever.
      res.on('close', () => {
        if (!bodyCompleted) {
          reject(new GitlabApiError('GitLab response ended before the body was complete', 'GL-NETWORK', 0));
        }
      });
      res.on('end', () => {
        bodyCompleted = true;
        const rawBody = Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))).toString('utf8');
        const parsedBody = parseBody(rawBody);
        if (res.statusCode >= 400) {
          reject(describeApiFailure(res.statusCode, parsedBody));
          return;
        }
        resolve({ status: res.statusCode, headers: res.headers, data: parsedBody });
      });
    });
    req.setTimeout(config.timeoutMs, () => {
      const timeoutError = new GitlabApiError(`GitLab request timed out after ${config.timeoutMs} ms`, 'GL-NETWORK', 0);
      req.destroy(timeoutError);
    });
    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function getData(resourcePath, query, overrides) {
  const pathWithQuery = buildApiPath(resourcePath, query).slice(API_BASE.length);
  const response = await gitlabRequest(pathWithQuery, 'GET', null, overrides);
  return response.data;
}

// ============================================
// API (read-only)
// ============================================

function listPipelines(projectId, options = {}, overrides) {
  const query = { per_page: options.limit || 10, ref: options.ref, status: options.status };
  return getData(projectPath(projectId, '/pipelines'), query, overrides);
}

function getPipeline(projectId, pipelineId, overrides) {
  const pipeline = encodeURIComponent(String(pipelineId));
  return getData(projectPath(projectId, `/pipelines/${pipeline}`), {}, overrides);
}

/**
 * Follows GitLab's `x-next-page` header and aggregates every page.
 * Bounded by MAX_PAGES so a misbehaving server cannot loop forever.
 */
async function getAllPages(resourcePath, query, overrides) {
  const items = [];
  let page = '1';
  let pagesRead = 0;
  while (page) {
    if (pagesRead >= MAX_PAGES) {
      const limitMessage = `GitLab answered more than ${MAX_PAGES} pages for ${resourcePath}`;
      throw new GitlabApiError(limitMessage, 'GL-PAGINATION', 0);
    }
    const pageQuery = { ...query, per_page: PAGE_SIZE, page };
    const pathWithQuery = buildApiPath(resourcePath, pageQuery).slice(API_BASE.length);
    const response = await gitlabRequest(pathWithQuery, 'GET', null, overrides);
    const pageItems = Array.isArray(response.data) ? response.data : [];
    items.push(...pageItems);
    pagesRead += 1;
    const responseHeaders = response.headers || {};
    const nextPage = responseHeaders['x-next-page'];
    page = nextPage ? String(nextPage) : '';
  }
  return items;
}

function getPipelineJobs(projectId, pipelineId, overrides) {
  const pipeline = encodeURIComponent(String(pipelineId));
  return getAllPages(projectPath(projectId, `/pipelines/${pipeline}/jobs`), {}, overrides);
}

function listBranches(projectId, options = {}, overrides) {
  const query = { per_page: options.limit || 20, search: options.search };
  return getData(projectPath(projectId, '/repository/branches'), query, overrides);
}

function getBranch(projectId, branchName, overrides) {
  const branch = encodeURIComponent(branchName);
  return getData(projectPath(projectId, `/repository/branches/${branch}`), {}, overrides);
}

function listMRs(projectId, options = {}, overrides) {
  const query = { state: options.state || 'opened', per_page: options.limit || 20, target_branch: options.target };
  return getData(projectPath(projectId, '/merge_requests'), query, overrides);
}

function getMR(projectId, mrIid, overrides) {
  const iid = encodeURIComponent(String(mrIid));
  return getData(projectPath(projectId, `/merge_requests/${iid}`), {}, overrides);
}

function listIssues(projectId, options = {}, overrides) {
  const query = { state: options.state || 'opened', per_page: options.limit || 20, labels: options.labels };
  return getData(projectPath(projectId, '/issues'), query, overrides);
}

function listProjects(options = {}, overrides) {
  const query = { membership: true, simple: true, per_page: options.limit || 20, search: options.search };
  return getData('/projects', query, overrides);
}

function getProject(projectId, overrides) {
  return getData(projectPath(projectId), {}, overrides);
}

function listRegistryRepos(projectId, overrides) {
  return getData(projectPath(projectId, '/registry/repositories'), { per_page: 20 }, overrides);
}

function listRegistryTags(projectId, repoId, overrides) {
  const repo = encodeURIComponent(String(repoId));
  return getData(projectPath(projectId, `/registry/repositories/${repo}/tags`), { per_page: 20 }, overrides);
}

function listGroups(options = {}, overrides) {
  return getData('/groups', { per_page: options.limit || 20, simple: true }, overrides);
}

// ============================================
// CLI
// ============================================

function printLine(text = '') {
  process.stdout.write(`${text}\n`);
}

function printHeader(title) {
  printLine('');
  printLine(`[GL] ${title}:`);
  printLine('='.repeat(60));
}

function printList(items, formatter, emptyMessage) {
  const rows = items || [];
  if (rows.length === 0 && emptyMessage) {
    printLine(emptyMessage);
    return;
  }
  for (const item of rows) {
    printLine(formatter(item));
  }
}

function statusSymbol(status) {
  const label = String(status || 'unknown');
  return STATUS_SYMBOLS[label] || `[${label.toUpperCase()}]`;
}

function shortDate(isoDate, length) {
  return isoDate ? isoDate.slice(0, length) : 'N/A';
}

function requireProject(explicitProject, defaultProject) {
  const project = explicitProject || defaultProject;
  if (!project) {
    const hint = 'No project given. Pass <group/project> or set GITLAB_PROJECT / secrets.gitlab.default_project';
    throw new GitlabConfigError(hint);
  }
  return project;
}

function requireArg(value, usage) {
  if (!value) {
    throw new GitlabConfigError(`Usage: gitlab-actions.js ${usage}`);
  }
  return value;
}

async function cmdPipelines(args, defaultProject) {
  const project = requireProject(args[1], defaultProject);
  const pipelines = await listPipelines(project, { limit: args[2] });
  printHeader(`Pipelines for ${project}`);
  printList(pipelines, (p) => `${statusSymbol(p.status)} ${p.id} | ${p.ref} | ${shortDate(p.created_at, 19)}`, 'No pipelines found.');
}

async function cmdView(args, defaultProject) {
  const project = requireProject(args[1], defaultProject);
  const pipelineId = requireArg(args[2], 'view <project> <pipeline-id>');
  const pipeline = await getPipeline(project, pipelineId);
  const shortSha = pipeline.sha ? pipeline.sha.slice(0, 7) : 'N/A';
  const duration = pipeline.duration ? `${pipeline.duration}s` : 'N/A';
  printHeader('Pipeline Details');
  printLine(`ID:       ${pipeline.id}`);
  printLine(`Status:   ${pipeline.status}`);
  printLine(`Ref:      ${pipeline.ref}`);
  printLine(`SHA:      ${shortSha}`);
  printLine(`Created:  ${pipeline.created_at}`);
  printLine(`Duration: ${duration}`);
  printLine(`URL:      ${pipeline.web_url}`);
}

async function cmdJobs(args, defaultProject) {
  const project = requireProject(args[1], defaultProject);
  const pipelineId = requireArg(args[2], 'jobs <project> <pipeline-id>');
  const jobs = await getPipelineJobs(project, pipelineId);
  printHeader(`Jobs for pipeline ${pipelineId}`);
  printList(jobs, (job) => {
    const duration = job.duration ? `${job.duration.toFixed(1)}s` : 'N/A';
    return `${statusSymbol(job.status)} ${job.id} | ${job.name} | stage:${job.stage} | ${duration}`;
  }, 'No jobs found.');
}

async function cmdBranches(args, defaultProject) {
  const project = requireProject(args[1], defaultProject);
  const branches = await listBranches(project);
  printHeader(`Branches for ${project}`);
  printList(branches, (branch) => {
    const protection = branch.protected ? '[P]' : '   ';
    const commit = branch.commit || {};
    return `${protection} ${branch.name} | ${commit.short_id || 'N/A'} | ${shortDate(commit.committed_date, 10)}`;
  }, 'No branches found.');
}

async function cmdMRs(args, defaultProject) {
  const project = requireProject(args[1], defaultProject);
  const state = args[2] || 'opened';
  const mergeRequests = await listMRs(project, { state });
  printHeader(`Merge Requests (${state}) for ${project}`);
  printList(mergeRequests, (mr) => `!${mr.iid} | ${mr.title} | ${mr.source_branch} -> ${mr.target_branch} | ${mr.state}`, 'No merge requests found.');
}

async function cmdMR(args, defaultProject) {
  const project = requireProject(args[1], defaultProject);
  const iid = requireArg(args[2], 'mr <project> <iid>');
  const mr = await getMR(project, iid);
  const author = mr.author ? mr.author.username : 'N/A';
  printHeader(`MR !${mr.iid}`);
  printLine(`Title:  ${mr.title}`);
  printLine(`State:  ${mr.state}`);
  printLine(`Branch: ${mr.source_branch} -> ${mr.target_branch}`);
  printLine(`Author: ${author}`);
  printLine(`URL:    ${mr.web_url}`);
}

async function cmdIssues(args, defaultProject) {
  const project = requireProject(args[1], defaultProject);
  const state = args[2] || 'opened';
  const issues = await listIssues(project, { state });
  printHeader(`Issues (${state}) for ${project}`);
  printList(issues, (issue) => {
    const labels = (issue.labels || []).join(', ');
    return `#${issue.iid} | ${issue.title} | ${labels}`;
  }, 'No issues found.');
}

async function cmdProjects(args) {
  const projects = await listProjects({ search: args[1] });
  printHeader('Projects');
  printList(projects, (p) => `ID:${p.id} | ${p.path_with_namespace} | ${p.default_branch}`, 'No projects found.');
}

async function cmdRegistry(args, defaultProject) {
  const project = requireProject(args[1], defaultProject);
  const repos = await listRegistryRepos(project);
  printHeader(`Registry for ${project}`);
  printList(repos, (repo) => `ID:${repo.id} | ${repo.path}`, 'No registry repositories.');
}

async function cmdTags(args, defaultProject) {
  const project = requireProject(args[1], defaultProject);
  const repoId = requireArg(args[2], 'tags <project> <registry-repo-id>');
  const tags = await listRegistryTags(project, repoId);
  printHeader(`Registry tags (repo ${repoId})`);
  printList(tags, (tag) => `${tag.name} | ${tag.location || 'N/A'}`, 'No tags found.');
}

async function cmdGroups() {
  const groups = await listGroups();
  printHeader('Groups');
  printList(groups, (group) => `ID:${group.id} | ${group.full_path} | ${group.name}`, 'No groups found.');
}

function cmdToken(config) {
  const tokenState = config.token ? '[OK] Token configured' : '[FAIL] No token found';
  printLine(`${tokenState} (host: ${config.host})`);
  return config.token ? 0 : 1;
}

function printUsage(config) {
  const usage = [
    '',
    'MAIS+ GitLab Helper v2.0 (read-only, GitLab API v4)',
    `Host: ${config.host} | Default project: ${config.defaultProject || '(none)'}`,
    '',
    'Usage: node gitlab-actions.js <command> [project] [options]',
    '',
    '  pipelines, runs [project] [n]   List last n pipelines (default: 10)',
    '  view <project> <pipeline-id>    View pipeline details',
    '  jobs <project> <pipeline-id>    List jobs in a pipeline',
    '  branches [project]              List branches ([P] = protected)',
    '  mrs [project] [state]           List merge requests (default: opened)',
    '  mr <project> <iid>              View one merge request',
    '  issues [project] [state]        List issues (default: opened)',
    '  projects [search]               List projects you are a member of',
    '  registry [project]              List container registry repositories',
    '  tags <project> <repo-id>        List tags of a registry repository',
    '  groups                          List accessible groups',
    '  token                           Check that a token is configured',
    '',
    'Configuration (environment wins over .claude/settings.local.json):',
    '  GITLAB_HOST    | secrets.gitlab.host             (default: gitlab.com)',
    '  GITLAB_TOKEN   | secrets.gitlab.access_token',
    '  GITLAB_PROJECT | secrets.gitlab.default_project (else: git remote of that host)',
    ''
  ];
  printLine(usage.join('\n'));
}

const COMMAND_HANDLERS = {
  pipelines: cmdPipelines,
  runs: cmdPipelines,
  view: cmdView,
  jobs: cmdJobs,
  branches: cmdBranches,
  mrs: cmdMRs,
  mr: cmdMR,
  issues: cmdIssues,
  projects: cmdProjects,
  registry: cmdRegistry,
  tags: cmdTags,
  groups: cmdGroups
};

async function cli(args = process.argv.slice(2)) {
  const config = resolveConfig();
  const command = args[0];
  if (command === 'token') {
    return cmdToken(config);
  }
  const handler = COMMAND_HANDLERS[command];
  if (!handler) {
    printUsage(config);
    return command ? 1 : 0;
  }
  const defaultProject = config.defaultProject || detectProjectFromGit(config.host);
  await handler(args, defaultProject);
  return 0;
}

module.exports = {
  GitlabApiError,
  GitlabConfigError,
  resolveConfig,
  loadGitlabSettings,
  detectProjectFromRemote,
  buildApiPath,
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
  cli()
    .then((exitCode) => {
      process.exitCode = exitCode;
    })
    .catch((error) => {
      const code = error.code || 'GL-ERROR';
      process.stderr.write(`[FAIL] ${code}: ${error.message}\n`);
      process.exitCode = 1;
    });
}
