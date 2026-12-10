#!/usr/bin/env node
/**
 * MAIS+ GitLab Helper Test Suite
 *
 * Sections:
 *   1. Configuration resolution (env > settings > default, host validation)
 *   2. Project detection from git remotes
 *   3. Request building (query encoding, project encoding)
 *   4. Transport contract (token header, timeout, error mapping)
 *   5. No private instance data in the script
 *
 * Zero real HTTP calls: the transport is always a fake.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SCRIPT_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'gitlab', 'gitlab-actions.js');
const gitlab = require(SCRIPT_PATH);

const pendingTests = [];
const failures = [];

function runTest(name, fn) {
  pendingTests.push({ name, fn });
}

function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion failed');
}

function assertEqual(actual, expected, message) {
  const actualText = JSON.stringify(actual);
  const expectedText = JSON.stringify(expected);
  if (actualText !== expectedText) {
    throw new Error(`${message || 'Value mismatch'}: expected ${expectedText}, got ${actualText}`);
  }
}

/**
 * Fake of the `https` module: records the request options and answers with
 * the scripted status and body, or stays silent to exercise the timeout.
 * `pages` scripts one answer per request; `dropConnection` closes mid-body.
 */
function createFakeTransport(script) {
  const calls = [];
  const transport = {
    calls,
    request(options, onResponse) {
      const req = new EventEmitter();
      const call = { options, body: null };
      calls.push(call);
      req.write = (chunk) => { call.body = chunk; };
      req.setTimeout = (ms, onTimeout) => { call.timeoutMs = ms; call.onTimeout = onTimeout; };
      req.destroy = (error) => { req.emit('error', error); };
      req.end = () => {
        if (script.hang) {
          setImmediate(call.onTimeout);
          return;
        }
        const pages = script.pages || [script];
        const pageIndex = Math.min(calls.length - 1, pages.length - 1);
        const page = pages[pageIndex];
        const res = new EventEmitter();
        res.statusCode = page.status;
        res.headers = page.headers || {};
        onResponse(res);
        res.emit('data', Buffer.from(page.body));
        if (page.dropConnection) {
          res.emit('close');
          return;
        }
        res.emit('end');
        res.emit('close');
      };
      return req;
    }
  };
  return transport;
}

const TEST_CONFIG = { host: 'gitlab.test.invalid', token: 'test-token', defaultProject: null, timeoutMs: 50 };

// ============================================
// SECTION 1: Configuration resolution
// ============================================

runTest('should default to gitlab.com with no token when nothing is configured', () => {
  const config = gitlab.resolveConfig({}, {});
  assertEqual(config.host, 'gitlab.com');
  assertEqual(config.token, null);
  assertEqual(config.defaultProject, null);
});

runTest('should read host, token and default project from the secrets.gitlab block', () => {
  const settings = { host: 'git.corp.invalid', access_token: 'from-settings', default_project: 'team/app' };
  const config = gitlab.resolveConfig({}, settings);
  assertEqual(config.host, 'git.corp.invalid');
  assertEqual(config.token, 'from-settings');
  assertEqual(config.defaultProject, 'team/app');
});

runTest('should let environment variables win over settings', () => {
  const settings = { host: 'git.corp.invalid', access_token: 'from-settings', default_project: 'team/app' };
  const env = { GITLAB_HOST: 'other.invalid:8443', GITLAB_TOKEN: 'from-env', GITLAB_PROJECT: 'env/project' };
  const config = gitlab.resolveConfig(env, settings);
  assertEqual(config.host, 'other.invalid:8443');
  assertEqual(config.token, 'from-env');
  assertEqual(config.defaultProject, 'env/project');
});

runTest('should reject a host that is a URL or contains a path', () => {
  for (const badHost of ['https://gitlab.com', 'gitlab.com/api', 'bad host', 'a@b']) {
    let thrown = null;
    try {
      gitlab.resolveConfig({ GITLAB_HOST: badHost }, {});
    } catch (error) {
      thrown = error;
    }
    assert(thrown instanceof gitlab.GitlabConfigError, `Expected GitlabConfigError for host "${badHost}"`);
  }
});

runTest('should return an empty block when settings.local.json does not exist', () => {
  const missingPath = path.join(PROJECT_ROOT, '.claude', 'Framework', 'temp', 'no-such-settings.json');
  assertEqual(gitlab.loadGitlabSettings(missingPath), {});
});

// ============================================
// SECTION 2: Project detection from git remotes
// ============================================

runTest('should detect the project from an https remote of the configured host', () => {
  const gitConfig = '[remote "origin"]\n\turl = https://git.corp.invalid/team/sub/app.git\n';
  assertEqual(gitlab.detectProjectFromRemote(gitConfig, 'git.corp.invalid'), 'team/sub/app');
});

runTest('should detect the project from an ssh remote of the configured host', () => {
  const gitConfig = '[remote "origin"]\n\turl = git@git.corp.invalid:team/app.git\n';
  assertEqual(gitlab.detectProjectFromRemote(gitConfig, 'git.corp.invalid:8443'), 'team/app');
});

runTest('should not detect a project from a remote of another host', () => {
  const gitConfig = '[remote "origin"]\n\turl = https://github.com/owner/repo.git\n';
  assertEqual(gitlab.detectProjectFromRemote(gitConfig, 'gitlab.com'), null);
});

runTest('should treat dots in the host literally when matching remotes', () => {
  const gitConfig = '[remote "origin"]\n\turl = https://gitlabXcom/owner/repo.git\n';
  assertEqual(gitlab.detectProjectFromRemote(gitConfig, 'gitlab.com'), null);
});

// ============================================
// SECTION 3: Request building
// ============================================

runTest('should URL-encode query values and drop empty ones', () => {
  const apiPath = gitlab.buildApiPath('/projects', { search: 'a b&c=d', ref: undefined, per_page: 5 });
  assertEqual(apiPath, '/api/v4/projects?search=a+b%26c%3Dd&per_page=5');
});

runTest('should encode the project path and send pagination for pipelines', async () => {
  const transport = createFakeTransport({ status: 200, body: '[{"id":1}]' });
  const pipelines = await gitlab.listPipelines('team/app', { limit: 3, ref: 'main' }, { config: TEST_CONFIG, transport });
  assertEqual(pipelines, [{ id: 1 }]);
  assertEqual(transport.calls[0].options.path, '/api/v4/projects/team%2Fapp/pipelines?per_page=3&ref=main');
  assertEqual(transport.calls[0].options.method, 'GET');
});

runTest('should encode branch names that contain slashes', async () => {
  const transport = createFakeTransport({ status: 200, body: '{"name":"feature/x"}' });
  await gitlab.getBranch(42, 'feature/x', { config: TEST_CONFIG, transport });
  assertEqual(transport.calls[0].options.path, '/api/v4/projects/42/repository/branches/feature%2Fx');
});

// ============================================
// SECTION 4: Transport contract
// ============================================

runTest('should send the token only in the PRIVATE-TOKEN header to the configured host', async () => {
  const transport = createFakeTransport({ status: 200, body: '[]' });
  await gitlab.listGroups({}, { config: TEST_CONFIG, transport });
  const options = transport.calls[0].options;
  assertEqual(options.hostname, 'gitlab.test.invalid');
  assertEqual(options.headers['PRIVATE-TOKEN'], 'test-token');
  assert(!options.path.includes('test-token'), 'Token must not appear in the URL');
});

runTest('should split host and port for the transport', async () => {
  const transport = createFakeTransport({ status: 200, body: '[]' });
  const config = Object.assign({}, TEST_CONFIG, { host: 'gitlab.test.invalid:8443' });
  await gitlab.listGroups({}, { config, transport });
  assertEqual(transport.calls[0].options.hostname, 'gitlab.test.invalid');
  assertEqual(transport.calls[0].options.port, '8443');
});

runTest('should fail with GL-NO-TOKEN before any request when the token is missing', async () => {
  const transport = createFakeTransport({ status: 200, body: '[]' });
  const config = Object.assign({}, TEST_CONFIG, { token: null });
  let thrown = null;
  try {
    await gitlab.listGroups({}, { config, transport });
  } catch (error) {
    thrown = error;
  }
  assertEqual(thrown && thrown.code, 'GL-NO-TOKEN');
  assertEqual(transport.calls.length, 0, 'No request may be sent without a token');
});

runTest('should map an HTTP error to GL-API-<status> without leaking the token', async () => {
  const transport = createFakeTransport({ status: 404, body: '{"message":"404 Project Not Found"}' });
  let thrown = null;
  try {
    await gitlab.getProject('team/missing', { config: TEST_CONFIG, transport });
  } catch (error) {
    thrown = error;
  }
  assertEqual(thrown && thrown.code, 'GL-API-404');
  assertEqual(thrown.status, 404);
  assert(thrown.message.includes('404 Project Not Found'), 'Error must carry the API message');
  assert(!thrown.message.includes('test-token'), 'Error must not contain the token');
});

runTest('should arm an explicit timeout and fail with GL-NETWORK when the server stays silent', async () => {
  const transport = createFakeTransport({ hang: true });
  let thrown = null;
  try {
    await gitlab.listGroups({}, { config: TEST_CONFIG, transport });
  } catch (error) {
    thrown = error;
  }
  assertEqual(transport.calls[0].timeoutMs, 50);
  assertEqual(thrown && thrown.code, 'GL-NETWORK');
});

runTest('should fail with GL-NETWORK when the connection drops after the headers', async () => {
  const transport = createFakeTransport({ status: 200, body: '[{"id":1', dropConnection: true });
  let thrown = null;
  try {
    await gitlab.listGroups({}, { config: TEST_CONFIG, transport });
  } catch (error) {
    thrown = error;
  }
  assertEqual(thrown && thrown.code, 'GL-NETWORK');
});

runTest('should follow x-next-page and return the jobs of every page', async () => {
  const firstPage = { status: 200, body: '[{"id":1},{"id":2}]', headers: { 'x-next-page': '2' } };
  const lastPage = { status: 200, body: '[{"id":3}]', headers: { 'x-next-page': '' } };
  const transport = createFakeTransport({ pages: [firstPage, lastPage] });
  const jobs = await gitlab.getPipelineJobs('team/app', 7, { config: TEST_CONFIG, transport });
  const jobIds = jobs.map((job) => job.id);
  assertEqual(jobIds, [1, 2, 3]);
  assertEqual(transport.calls.length, 2);
  assert(transport.calls[0].options.path.includes('page=1'), 'First request must ask for page 1');
  assert(transport.calls[1].options.path.includes('page=2'), 'Second request must ask for page 2');
});

runTest('should stop with GL-PAGINATION when the server never ends the pagination', async () => {
  const endlessPage = { status: 200, body: '[{"id":1}]', headers: { 'x-next-page': '2' } };
  const transport = createFakeTransport({ pages: [endlessPage] });
  let thrown = null;
  try {
    await gitlab.getPipelineJobs('team/app', 7, { config: TEST_CONFIG, transport });
  } catch (error) {
    thrown = error;
  }
  assertEqual(thrown && thrown.code, 'GL-PAGINATION');
});

runTest('should return a plain-text body untouched when it is not JSON', async () => {
  const transport = createFakeTransport({ status: 200, body: 'job trace line' });
  const response = await gitlab.gitlabRequest('/projects/1/jobs/2/trace', 'GET', null, { config: TEST_CONFIG, transport });
  assertEqual(response.data, 'job trace line');
});

// ============================================
// SECTION 5: No private instance data
// ============================================

runTest('should not hardcode any instance, project or token name in the script', () => {
  const source = fs.readFileSync(SCRIPT_PATH, 'utf8');
  const forbidden = [/example\.com/i, /examplecorp/i, /exampleapp/i, /cmgateway/i, /glpat-/i, /expires:/i];
  for (const pattern of forbidden) {
    assert(!pattern.test(source), `Script must not contain ${pattern}`);
  }
});

// ============================================
// RUN
// ============================================

async function runAll() {
  for (const test of pendingTests) {
    try {
      await test.fn();
    } catch (error) {
      failures.push({ name: test.name, error: error.message });
    }
  }
  const passed = pendingTests.length - failures.length;
  const summary = { suite: 'gitlab-actions', total: pendingTests.length, passed, failed: failures.length, failures };
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  process.exit(failures.length > 0 ? 1 : 0);
}

runAll();
