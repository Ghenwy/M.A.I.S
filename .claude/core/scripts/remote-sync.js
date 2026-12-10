#!/usr/bin/env node
'use strict';
// @owner mais_ops_docs_one
// @module remote-sync
// @domain ops
/**
 * MAIS+ Remote Sync v2.0 -- copy the local project to a remote server over SSH.
 *
 * Target (environment wins over .claude/settings.local.json -> secrets.remote_server):
 *   MAIS_REMOTE_HOST | host      (required)
 *   MAIS_REMOTE_USER | user      (required)
 *   MAIS_REMOTE_PATH | path      (required, absolute or ~/...)
 *   MAIS_REMOTE_PORT | port      (default 22)
 *   MAIS_REMOTE_KEY  | ssh_key   (optional; otherwise ssh uses its own config/agent)
 *   MAIS_LOCAL_PATH  | local     (default: project root)
 *
 * Every external program runs through an argument array with no shell, and
 * every configured value is validated first, because the remote path and the
 * rsync `-e` option are still interpreted on the other side.
 *
 * Output: one JSON document on stdout. Exit code 0 = ok, 1 = failed.
 */

const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { readJson } = require('./shared/file-utils');
const { getProjectRoot } = require('./shared/project-root');

const DEFAULT_PORT = '22';
const CONNECT_TIMEOUT_SECONDS = 10;
const SSH_COMMAND_TIMEOUT_MS = 30000;
const RSYNC_TIMEOUT_MS = 30 * 60 * 1000;
const MAX_REPORTED_LINES = 200;

const HOST_PATTERN = /^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$/;
const USER_PATTERN = /^[A-Za-z_][A-Za-z0-9_.-]*$/;
const REMOTE_PATH_PATTERN = /^(~\/|\/)[A-Za-z0-9._+\/-]*$/;
const KEY_PATH_PATTERN = /^[A-Za-z0-9._+~\/-]+$/;

// settings.local.json holds the secrets: it must never travel with the sync.
const EXCLUDES = Object.freeze([
  'node_modules',
  '.git',
  '.claude/settings.local.json',
  '.claude/logs',
  '.claude/Framework/temp',
  '.claude/Framework/reports',
  '.claude/Framework/plans'
]);

class RemoteSyncError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'RemoteSyncError';
    this.code = code;
  }
}

// ============================================
// CONFIGURATION
// ============================================

function loadRemoteSettings(projectRoot = getProjectRoot()) {
  const settingsPath = path.join(projectRoot, '.claude', 'settings.local.json');
  if (!fs.existsSync(settingsPath)) {
    return {};
  }
  const settings = readJson(settingsPath, {});
  const secrets = (settings && settings.secrets) || {};
  return secrets.remote_server || {};
}

function resolveConfig(env = process.env, remoteSettings = loadRemoteSettings(), projectRoot = getProjectRoot()) {
  return {
    host: env.MAIS_REMOTE_HOST || remoteSettings.host || '',
    user: env.MAIS_REMOTE_USER || remoteSettings.user || '',
    remotePath: env.MAIS_REMOTE_PATH || remoteSettings.path || '',
    port: String(env.MAIS_REMOTE_PORT || remoteSettings.port || DEFAULT_PORT),
    sshKey: env.MAIS_REMOTE_KEY || remoteSettings.ssh_key || '',
    localPath: env.MAIS_LOCAL_PATH || remoteSettings.local || projectRoot
  };
}

function isValidPort(port) {
  const isNumeric = /^\d{1,5}$/.test(port);
  const portNumber = Number(port);
  return isNumeric && portNumber >= 1 && portNumber <= 65535;
}

function expandHome(filePath) {
  const homeDirectory = os.homedir();
  return filePath.startsWith('~/') ? path.join(homeDirectory, filePath.slice(2)) : filePath;
}

/**
 * Collect every problem instead of stopping at the first one: the caller
 * fixes the whole configuration in one pass.
 */
function findConfigProblems(config) {
  const problems = [];
  if (!HOST_PATTERN.test(config.host)) {
    problems.push('host: missing or not a plain host name / IP address');
  }
  if (!USER_PATTERN.test(config.user)) {
    problems.push('user: missing or not a plain account name');
  }
  const hasParentSegment = config.remotePath.split('/').includes('..');
  if (!REMOTE_PATH_PATTERN.test(config.remotePath) || hasParentSegment) {
    problems.push('path: must start with / or ~/ and use only letters, digits and . _ + - /');
  }
  if (!isValidPort(config.port)) {
    problems.push('port: must be a number between 1 and 65535');
  }
  if (config.sshKey && !KEY_PATH_PATTERN.test(config.sshKey)) {
    problems.push('ssh_key: path may only use letters, digits and . _ + - ~ /');
  }
  if (!fs.existsSync(config.localPath)) {
    problems.push('local: directory does not exist');
  }
  return problems;
}

function assertValidConfig(config) {
  const problems = findConfigProblems(config);
  if (problems.length > 0) {
    const detail = problems.join('; ');
    throw new RemoteSyncError('RSYNC-000', `Invalid remote_server configuration -> ${detail}`);
  }
}

// ============================================
// COMMAND BUILDERS (argument arrays, never shell strings)
// ============================================

function buildSshOptions(config) {
  const options = ['-p', config.port, '-o', 'BatchMode=yes', '-o', `ConnectTimeout=${CONNECT_TIMEOUT_SECONDS}`];
  if (config.sshKey) {
    options.push('-i', expandHome(config.sshKey));
  }
  return options;
}

function buildSshArgs(config, remoteCommand) {
  const sshOptions = buildSshOptions(config);
  const destination = `${config.user}@${config.host}`;
  return [...sshOptions, destination, '--', remoteCommand];
}

function buildRsyncArgs(config, options = {}) {
  const sshOptions = buildSshOptions(config);
  const remoteShell = ['ssh', ...sshOptions].join(' ');
  const excludeArgs = EXCLUDES.flatMap((pattern) => ['--exclude', pattern]);
  const dryRunArgs = options.dryRun ? ['--dry-run'] : [];
  const source = config.localPath.endsWith(path.sep) ? config.localPath : `${config.localPath}${path.sep}`;
  const destination = `${config.user}@${config.host}:${config.remotePath}/`;
  return ['-az', '--itemize-changes', ...dryRunArgs, ...excludeArgs, '-e', remoteShell, source, destination];
}

// ============================================
// EXECUTION
// ============================================

function lastLines(text) {
  const lines = (text || '').split('\n').filter((line) => line.trim() !== '');
  return lines.slice(-MAX_REPORTED_LINES);
}

function runStep(step, spawnImpl = spawnSync) {
  const spawnOptions = { encoding: 'utf8', shell: false, timeout: step.timeoutMs, maxBuffer: 64 * 1024 * 1024 };
  const result = spawnImpl(step.program, step.args, spawnOptions);
  if (result.error) {
    const reason = result.error.code === 'ENOENT' ? `${step.program} is not installed` : result.error.message;
    throw new RemoteSyncError(step.errorCode, `${step.name}: ${reason}`);
  }
  if (result.status !== 0) {
    const stderrTail = lastLines(result.stderr).slice(-5).join(' | ');
    throw new RemoteSyncError(step.errorCode, `${step.name}: exit code ${result.status} ${stderrTail}`.trim());
  }
  return { name: step.name, exit_code: result.status, output: lastLines(result.stdout) };
}

function planSteps(config, mode) {
  const connection = {
    name: 'ssh-connection',
    program: 'ssh',
    args: buildSshArgs(config, 'true'),
    timeoutMs: SSH_COMMAND_TIMEOUT_MS,
    errorCode: 'RSYNC-001'
  };
  const transfer = {
    name: mode === 'dry-run' ? 'rsync-dry-run' : 'rsync',
    program: 'rsync',
    args: buildRsyncArgs(config, { dryRun: mode === 'dry-run' }),
    timeoutMs: RSYNC_TIMEOUT_MS,
    errorCode: 'RSYNC-003'
  };
  const remoteState = {
    name: 'remote-state',
    program: 'ssh',
    args: buildSshArgs(config, `du -sh ${config.remotePath}`),
    timeoutMs: SSH_COMMAND_TIMEOUT_MS,
    errorCode: 'RSYNC-002'
  };
  const stepsByMode = {
    verify: [connection, remoteState],
    'dry-run': [connection, transfer],
    sync: [connection, transfer, remoteState]
  };
  return stepsByMode[mode];
}

function runRemoteSync(config, mode, spawnImpl = spawnSync) {
  assertValidConfig(config);
  const steps = planSteps(config, mode);
  const results = steps.map((step) => runStep(step, spawnImpl));
  const target = `${config.user}@${config.host}:${config.remotePath}`;
  return { status: 'ok', mode, target, excludes: EXCLUDES, steps: results };
}

// ============================================
// CLI
// ============================================

function parseMode(args) {
  if (args.includes('--help') || args.includes('-h')) {
    return 'help';
  }
  if (args.includes('--verify')) {
    return 'verify';
  }
  return args.includes('--dry-run') ? 'dry-run' : 'sync';
}

function printJson(payload) {
  const serialized = JSON.stringify(payload, null, 2);
  process.stdout.write(`${serialized}\n`);
}

const USAGE = {
  usage: 'node .claude/core/scripts/remote-sync.js [--dry-run | --verify | --help]',
  modes: {
    '(none)': 'check the SSH connection, rsync local -> remote, report remote size',
    '--dry-run': 'list what rsync would transfer, change nothing',
    '--verify': 'check the SSH connection and report remote size'
  },
  configuration: 'MAIS_REMOTE_HOST/USER/PATH/PORT/KEY or secrets.remote_server in .claude/settings.local.json'
};

function main(args = process.argv.slice(2)) {
  const mode = parseMode(args);
  if (mode === 'help') {
    printJson(USAGE);
    return 0;
  }
  try {
    const config = resolveConfig();
    const report = runRemoteSync(config, mode);
    printJson(report);
    return 0;
  } catch (error) {
    const code = error.code || 'RSYNC-999';
    printJson({ status: 'failed', mode, error_code: code, message: error.message });
    return 1;
  }
}

module.exports = {
  EXCLUDES,
  RemoteSyncError,
  resolveConfig,
  findConfigProblems,
  buildSshArgs,
  buildRsyncArgs,
  planSteps,
  runStep,
  runRemoteSync,
  parseMode
};

if (require.main === module) {
  process.exitCode = main();
}
