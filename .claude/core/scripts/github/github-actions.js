/**
 * MAIS+ GitHub Actions Helper v1.0
 * Uses stored PAT to interact with GitHub Actions API
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

// Token storage paths (gitignored, priority order)
const TOKEN_PATHS = [
  path.join(__dirname, '..', '..', 'playBook', 'github', '.env'),  // .claude/core/playBook/github/.env
  path.join(__dirname, '..', '..', 'github', '.env'),               // fallback
  path.join(__dirname, '..', '..', 'Framework', 'secrets', 'github-token.txt')
];

/**
 * Get stored token from multiple sources
 */
function getToken() {
  // 1. Try environment variable first
  if (process.env.GITHUB_TOKEN) {
    return process.env.GITHUB_TOKEN;
  }

  // 2. Try .env file (parse GITHUB_TOKEN=xxx format)
  for (const tokenPath of TOKEN_PATHS) {
    if (fs.existsSync(tokenPath)) {
      const content = fs.readFileSync(tokenPath, 'utf-8').trim();
      // Handle .env format: GITHUB_TOKEN=xxx
      if (content.includes('=')) {
        const match = content.match(/GITHUB_TOKEN\s*=\s*(.+)/);
        if (match) return match[1].trim();
      }
      // Handle plain token format
      return content;
    }
  }

  return null;
}

/**
 * Make authenticated GitHub API request
 */
function githubRequest(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const token = getToken();
    if (!token) {
      reject(new Error('No GitHub token found. Set GITHUB_TOKEN env or create .claude/Framework/secrets/github-token.txt'));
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

/**
 * List workflows in a repository
 */
async function listWorkflows(owner, repo) {
  const result = await githubRequest(`/repos/${owner}/${repo}/actions/workflows`);
  return result.data;
}

/**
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
 * Get run details
 */
async function getRun(owner, repo, runId) {
  const result = await githubRequest(`/repos/${owner}/${repo}/actions/runs/${runId}`);
  return result.data;
}

/**
 * Get run jobs
 */
async function getRunJobs(owner, repo, runId) {
  const result = await githubRequest(`/repos/${owner}/${repo}/actions/runs/${runId}/jobs`);
  return result.data;
}

/**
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
 * Re-run a workflow
 */
async function rerunWorkflow(owner, repo, runId) {
  const result = await githubRequest(`/repos/${owner}/${repo}/actions/runs/${runId}/rerun`, 'POST');
  return result.status === 201;
}

/**
 * Cancel a workflow run
 */
async function cancelRun(owner, repo, runId) {
  const result = await githubRequest(`/repos/${owner}/${repo}/actions/runs/${runId}/cancel`, 'POST');
  return result.status === 202;
}

/**
 * CLI interface
 */
async function cli() {
  const args = process.argv.slice(2);
  const command = args[0];

  // Get owner/repo from git remote or use default
  let owner = 'Ghenwy';
  let repo = 'M.A.I.S';

  try {
    const gitConfig = fs.readFileSync('.git/config', 'utf-8');
    // Match repo name including dots (e.g., M.A.I.S)
    const match = gitConfig.match(/github\.com[\/:]([^\/]+)\/([^\s]+)/);
    if (match) {
      owner = match[1];
      // Remove .git suffix if present
      repo = match[2].replace(/\.git$/, '');
    }
  } catch (e) {}

  switch (command) {
    case 'runs':
    case 'list':
      const runs = await listRuns(owner, repo, { limit: args[1] || 10 });
      console.log('\n[GH] Recent Workflow Runs:');
      console.log('='.repeat(60));
      for (const run of runs.workflow_runs || []) {
        const status = run.status === 'completed'
          ? (run.conclusion === 'success' ? '[OK]' : '[FAIL]')
          : '[RUNNING]';
        console.log(`${status} ${run.id} | ${run.name} | ${run.head_branch} | ${run.created_at}`);
      }
      break;

    case 'workflows':
      const workflows = await listWorkflows(owner, repo);
      console.log('\n[GH] Workflows:');
      console.log('='.repeat(60));
      for (const wf of workflows.workflows || []) {
        console.log(`- ${wf.name} (${wf.id}) - ${wf.state}`);
      }
      break;

    case 'view':
      const runId = args[1];
      if (!runId) {
        console.error('Usage: node github-actions.js view <run-id>');
        process.exit(1);
      }
      const run = await getRun(owner, repo, runId);
      console.log('\n[GH] Run Details:');
      console.log('='.repeat(60));
      console.log(`Name: ${run.name}`);
      console.log(`Status: ${run.status}`);
      console.log(`Conclusion: ${run.conclusion || 'N/A'}`);
      console.log(`Branch: ${run.head_branch}`);
      console.log(`Commit: ${run.head_sha?.slice(0, 7)}`);
      console.log(`Triggered: ${run.created_at}`);
      console.log(`URL: ${run.html_url}`);
      break;

    case 'logs':
      const logRunId = args[1];
      if (!logRunId) {
        console.error('Usage: node github-actions.js logs <run-id>');
        process.exit(1);
      }
      const jobs = await getRunJobs(owner, repo, logRunId);
      if (jobs.jobs && jobs.jobs.length > 0) {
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
      break;

    case 'rerun':
      const rerunId = args[1];
      if (!rerunId) {
        console.error('Usage: node github-actions.js rerun <run-id>');
        process.exit(1);
      }
      const rerunResult = await rerunWorkflow(owner, repo, rerunId);
      console.log(rerunResult ? '[OK] Workflow re-run triggered' : '[FAIL] Could not re-run');
      break;

    case 'cancel':
      const cancelId = args[1];
      if (!cancelId) {
        console.error('Usage: node github-actions.js cancel <run-id>');
        process.exit(1);
      }
      const cancelResult = await cancelRun(owner, repo, cancelId);
      console.log(cancelResult ? '[OK] Workflow cancelled' : '[FAIL] Could not cancel');
      break;

    case 'token':
      const token = getToken();
      console.log(token ? '[OK] Token configured' : '[FAIL] No token found');
      break;

    default:
      console.log(`
MAIS+ GitHub Actions Helper v1.0
================================

Usage: node github-actions.js <command> [options]

Commands:
  runs, list       List recent workflow runs
  workflows        List available workflows
  view <run-id>    View run details
  logs <run-id>    View jobs in a run
  rerun <run-id>   Re-run a workflow
  cancel <run-id>  Cancel a running workflow
  token            Check if token is configured

Token Setup:
  Set GITHUB_TOKEN env var OR
  Create .claude/Framework/secrets/github-token.txt
`);
  }
}

// Export for module use
module.exports = {
  getToken,
  githubRequest,
  listWorkflows,
  listRuns,
  getRun,
  getRunJobs,
  getJobLogs,
  rerunWorkflow,
  cancelRun
};

// Run CLI if called directly
if (require.main === module) {
  cli().catch(err => {
    console.error('[ERROR]', err.message);
    process.exit(1);
  });
}
