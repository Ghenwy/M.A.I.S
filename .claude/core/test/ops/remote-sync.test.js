#!/usr/bin/env node
/**
 * MAIS+ Remote Sync Test Suite
 *
 * Sections:
 *   1. Configuration resolution and validation (injection attempts rejected)
 *   2. Command builders (argument arrays, excludes, dry-run)
 *   3. Execution plan per mode and error mapping
 *   4. Source contract (no shell, no private server data)
 *
 * No process is ever spawned: spawnSync is always a fake.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SCRIPT_PATH = path.join(PROJECT_ROOT, '.claude', 'core', 'scripts', 'remote-sync.js');
const remoteSync = require(SCRIPT_PATH);

let testsRun = 0;
const failures = [];

function runTest(name, fn) {
  testsRun++;
  try {
    fn();
  } catch (error) {
    failures.push({ name, error: error.message });
  }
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

function validConfig(overrides) {
  const base = {
    host: 'server.test.invalid',
    user: 'deploy',
    remotePath: '~/projects/MAIS+',
    port: '2222',
    sshKey: '',
    localPath: PROJECT_ROOT
  };
  return Object.assign(base, overrides || {});
}

function createFakeSpawn(resultsByProgram) {
  const calls = [];
  const spawnImpl = (program, args, options) => {
    calls.push({ program, args, options });
    const scripted = resultsByProgram[program] || {};
    return Object.assign({ status: 0, stdout: '', stderr: '' }, scripted);
  };
  spawnImpl.calls = calls;
  return spawnImpl;
}

// ============================================
// SECTION 1: Configuration
// ============================================

runTest('should resolve the target from the secrets.remote_server block', () => {
  const settings = { host: 'h.invalid', user: 'u', path: '/srv/app', port: 2200, ssh_key: '~/.ssh/id_ed25519' };
  const config = remoteSync.resolveConfig({}, settings, PROJECT_ROOT);
  assertEqual(config.host, 'h.invalid');
  assertEqual(config.user, 'u');
  assertEqual(config.remotePath, '/srv/app');
  assertEqual(config.port, '2200');
  assertEqual(config.sshKey, '~/.ssh/id_ed25519');
  assertEqual(config.localPath, PROJECT_ROOT);
});

runTest('should let environment variables win and default the port to 22', () => {
  const env = { MAIS_REMOTE_HOST: 'env.invalid', MAIS_REMOTE_USER: 'envuser', MAIS_REMOTE_PATH: '/env/path' };
  const config = remoteSync.resolveConfig(env, { host: 'h.invalid', user: 'u', path: '/srv/app' }, PROJECT_ROOT);
  assertEqual(config.host, 'env.invalid');
  assertEqual(config.user, 'envuser');
  assertEqual(config.remotePath, '/env/path');
  assertEqual(config.port, '22');
});

runTest('should accept a valid configuration', () => {
  assertEqual(remoteSync.findConfigProblems(validConfig()), []);
});

runTest('should report every missing required field at once', () => {
  const problems = remoteSync.findConfigProblems(validConfig({ host: '', user: '', remotePath: '' }));
  assertEqual(problems.length, 3);
});

runTest('should reject shell metacharacters and option injection in every field', () => {
  const attempts = [
    { host: 'server.invalid;reboot' },
    { host: '-oProxyCommand=evil' },
    { user: 'root$(id)' },
    { user: '-l' },
    { remotePath: '~/app; rm -rf /' },
    { remotePath: '/srv/app $(id)' },
    { remotePath: '/srv/../etc' },
    { remotePath: 'relative/path' },
    { port: '22 -oProxyCommand=evil' },
    { port: '70000' },
    { sshKey: '/keys/id -oProxyCommand=evil' }
  ];
  for (const attempt of attempts) {
    const problems = remoteSync.findConfigProblems(validConfig(attempt));
    assert(problems.length === 1, `Expected exactly one problem for ${JSON.stringify(attempt)}, got ${problems.length}`);
  }
});

runTest('should refuse to run anything when the configuration is invalid', () => {
  const spawnImpl = createFakeSpawn({});
  let thrown = null;
  try {
    remoteSync.runRemoteSync(validConfig({ host: 'bad host' }), 'sync', spawnImpl);
  } catch (error) {
    thrown = error;
  }
  assertEqual(thrown && thrown.code, 'RSYNC-000');
  assertEqual(spawnImpl.calls.length, 0);
});

// ============================================
// SECTION 2: Command builders
// ============================================

runTest('should build ssh arguments as an array ending in the remote command', () => {
  const args = remoteSync.buildSshArgs(validConfig(), 'true');
  const expected = ['-p', '2222', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', 'deploy@server.test.invalid', '--', 'true'];
  assertEqual(args, expected);
});

runTest('should pass the identity file expanded from ~ when a key is configured', () => {
  const args = remoteSync.buildSshArgs(validConfig({ sshKey: '~/.ssh/id_ed25519' }), 'true');
  const keyIndex = args.indexOf('-i');
  assert(keyIndex > -1, 'Expected -i in ssh arguments');
  assertEqual(args[keyIndex + 1], path.join(os.homedir(), '.ssh', 'id_ed25519'));
});

runTest('should build rsync arguments with every exclude and the remote destination', () => {
  const args = remoteSync.buildRsyncArgs(validConfig());
  for (const pattern of remoteSync.EXCLUDES) {
    const excludeIndex = args.indexOf(pattern);
    assert(excludeIndex > 0 && args[excludeIndex - 1] === '--exclude', `Missing --exclude ${pattern}`);
  }
  assertEqual(args[args.length - 1], 'deploy@server.test.invalid:~/projects/MAIS+/');
  assertEqual(args[args.length - 2], `${PROJECT_ROOT}${path.sep}`);
  assert(!args.includes('--dry-run'), 'A real sync must not carry --dry-run');
  assert(!args.includes('--delete'), 'The sync must never delete remote files');
});

runTest('should never ship the secrets file or the git directory', () => {
  assert(remoteSync.EXCLUDES.includes('.claude/settings.local.json'), 'settings.local.json must be excluded');
  assert(remoteSync.EXCLUDES.includes('.git'), '.git must be excluded');
});

runTest('should add --dry-run only in dry-run mode', () => {
  const args = remoteSync.buildRsyncArgs(validConfig(), { dryRun: true });
  assert(args.includes('--dry-run'), 'Expected --dry-run');
});

// ============================================
// SECTION 3: Execution plan and error mapping
// ============================================

runTest('should plan connection + transfer + remote state for a sync', () => {
  const names = remoteSync.planSteps(validConfig(), 'sync').map((step) => step.name);
  assertEqual(names, ['ssh-connection', 'rsync', 'remote-state']);
});

runTest('should not plan a transfer for verify and not touch remote state for dry-run', () => {
  const verifyNames = remoteSync.planSteps(validConfig(), 'verify').map((step) => step.name);
  const dryRunNames = remoteSync.planSteps(validConfig(), 'dry-run').map((step) => step.name);
  assertEqual(verifyNames, ['ssh-connection', 'remote-state']);
  assertEqual(dryRunNames, ['ssh-connection', 'rsync-dry-run']);
});

runTest('should run every step without a shell and with a timeout', () => {
  const spawnImpl = createFakeSpawn({ rsync: { stdout: '>f+++++++++ README.md\n' } });
  const report = remoteSync.runRemoteSync(validConfig(), 'sync', spawnImpl);
  assertEqual(report.status, 'ok');
  assertEqual(report.target, 'deploy@server.test.invalid:~/projects/MAIS+');
  assertEqual(spawnImpl.calls.map((call) => call.program), ['ssh', 'rsync', 'ssh']);
  for (const call of spawnImpl.calls) {
    assertEqual(call.options.shell, false);
    assert(call.options.timeout > 0, 'Every step needs a timeout');
    assert(Array.isArray(call.args), 'Arguments must be an array');
  }
  assertEqual(report.steps[1].output, ['>f+++++++++ README.md']);
});

runTest('should stop at a failed connection with RSYNC-001 and never start the transfer', () => {
  const spawnImpl = createFakeSpawn({ ssh: { status: 255, stderr: 'Connection refused\n' } });
  let thrown = null;
  try {
    remoteSync.runRemoteSync(validConfig(), 'sync', spawnImpl);
  } catch (error) {
    thrown = error;
  }
  assertEqual(thrown && thrown.code, 'RSYNC-001');
  assert(thrown.message.includes('Connection refused'), 'Error must carry the stderr tail');
  assertEqual(spawnImpl.calls.length, 1);
});

runTest('should map a failed transfer to RSYNC-003', () => {
  const spawnImpl = createFakeSpawn({ rsync: { status: 23, stderr: 'partial transfer\n' } });
  let thrown = null;
  try {
    remoteSync.runRemoteSync(validConfig(), 'dry-run', spawnImpl);
  } catch (error) {
    thrown = error;
  }
  assertEqual(thrown && thrown.code, 'RSYNC-003');
});

runTest('should explain a missing program instead of a raw spawn error', () => {
  const missing = Object.assign(new Error('spawnSync rsync ENOENT'), { code: 'ENOENT' });
  const spawnImpl = createFakeSpawn({ rsync: { error: missing } });
  let thrown = null;
  try {
    remoteSync.runRemoteSync(validConfig(), 'dry-run', spawnImpl);
  } catch (error) {
    thrown = error;
  }
  assert(thrown && thrown.message.includes('rsync is not installed'), 'Expected a clear message');
});

runTest('should parse the CLI mode with --help and --verify taking precedence', () => {
  assertEqual(remoteSync.parseMode([]), 'sync');
  assertEqual(remoteSync.parseMode(['--dry-run']), 'dry-run');
  assertEqual(remoteSync.parseMode(['--dry-run', '--verify']), 'verify');
  assertEqual(remoteSync.parseMode(['--verify', '-h']), 'help');
});

// ============================================
// SECTION 4: Source contract
// ============================================

runTest('should not use shell execution or carry private server data in the script', () => {
  const source = fs.readFileSync(SCRIPT_PATH, 'utf8');
  const forbidden = [/execSync/, /\bexec\(/, /shell:\s*true/, /develop-?_?2/i, /eco-user/i, /nvm use/];
  for (const pattern of forbidden) {
    assert(!pattern.test(source), `Script must not contain ${pattern}`);
  }
});

const passed = testsRun - failures.length;
const summary = { suite: 'remote-sync', total: testsRun, passed, failed: failures.length, failures };
process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
process.exit(failures.length > 0 ? 1 : 0);
