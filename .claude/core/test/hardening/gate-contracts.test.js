#!/usr/bin/env node
/**
 * MAIS+ Gate Contracts Test Suite
 *
 * Validates fail-closed helpers and gate result contract checks.
 */

const {
  parseJsonStrict,
  createBrokenGateResult,
  validateProducedGateResult,
  readAuditCounts
} = require('../../scripts/hardening/framework-health');
const {
  buildPortfolioReferences,
  testMentionsScript,
  resolvePortfolioOwner
} = require('../../scripts/hardening/policy-portfolio');
const { DEFAULT_OWNERS_BY_PREFIX } = require('../../scripts/hardening/policy-engine-config');
const fs = require('fs');
const path = require('path');

let testsRun = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

function runTest(name, fn) {
  testsRun++;
  try {
    fn();
  } catch (error) {
    testsFailed++;
    process.stderr.write(`FAIL ${name}: ${error.message}\n`);
  }
}

runTest('parseJsonStrict rejects empty stdout', () => {
  const result = parseJsonStrict('');
  assert(result.ok === false, 'Empty stdout should fail');
  assert(result.reason === 'EMPTY_STDOUT', 'Should report EMPTY_STDOUT');
});

runTest('parseJsonStrict rejects invalid JSON', () => {
  const result = parseJsonStrict('{invalid');
  assert(result.ok === false, 'Invalid JSON should fail');
  assert(result.reason === 'INVALID_JSON', 'Should report INVALID_JSON');
});

runTest('createBrokenGateResult marks BROKEN_GATE and records timeout evidence', () => {
  const result = createBrokenGateResult(
    'synthetic-gate',
    { exitCode: 1, stdout: '', stderr: '', timedOut: true, errorMessage: 'timeout' },
    'Synthetic timeout'
  );
  assert(result.status === 'BROKEN_GATE', 'Broken result should expose BROKEN_GATE');
  assert(result.error.details.timed_out === true, 'Broken result should preserve timeout evidence');
});

runTest('validateProducedGateResult accepts coherent PASS gate', () => {
  const result = validateProducedGateResult('coherent-gate', { exitCode: 0 }, {
    gate_id: 'coherent-gate',
    status: 'PASS',
    exit_code: 0,
    summary: { message: 'ok', totals: {} },
    evidence: { generated_at: new Date().toISOString() },
    schema: 'gate_result.schema.json',
    version: '1.0.0'
  });
  assert(result.valid === true, 'Coherent PASS gate should validate');
});

runTest('validateProducedGateResult rejects exit/status mismatch', () => {
  const result = validateProducedGateResult('broken-gate', { exitCode: 1 }, {
    gate_id: 'broken-gate',
    status: 'PASS',
    exit_code: 1,
    summary: { message: 'incorrect', totals: {} },
    evidence: { generated_at: new Date().toISOString() },
    schema: 'gate_result.schema.json',
    version: '1.0.0'
  });
  assert(result.valid === false, 'PASS with non-zero exit code must be rejected');
});

runTest('readAuditCounts returns the counts of a real pnpm audit payload', () => {
  const payload = {
    advisories: {},
    metadata: { vulnerabilities: { info: 0, low: 1, moderate: 4, high: 2, critical: 3 } }
  };
  const result = readAuditCounts(payload);
  assert(result.ok === true, 'Payload with counts should be accepted');
  assert(result.counts.critical === 3, 'Should read critical count');
  assert(result.counts.high === 2, 'Should read high count');
  assert(result.counts.moderate === 4, 'Should read moderate count');
});

runTest('readAuditCounts rejects the error payload pnpm prints without network', () => {
  const payload = {
    error: { code: 'ERR_PNPM_AUDIT_BAD_RESPONSE', message: 'Failed to request the audit endpoint' }
  };
  const result = readAuditCounts(payload);
  assert(result.ok === false, 'Error payload must not be read as zero vulnerabilities');
  assert(result.reason === 'MISSING_VULNERABILITY_COUNTS', 'Should report MISSING_VULNERABILITY_COUNTS');
});

runTest('readAuditCounts rejects incomplete or non-numeric counts', () => {
  const missingLevel = { metadata: { vulnerabilities: { low: 0, moderate: 0, high: 0, critical: 0 } } };
  const nonNumeric = { metadata: { vulnerabilities: { info: 0, low: 0, moderate: 0, high: '0', critical: 0 } } };
  const missingResult = readAuditCounts(missingLevel);
  const nonNumericResult = readAuditCounts(nonNumeric);
  assert(missingResult.ok === false, 'A missing severity level must be rejected');
  assert(missingResult.reason === 'INVALID_VULNERABILITY_COUNTS', 'Should report INVALID_VULNERABILITY_COUNTS');
  assert(nonNumericResult.ok === false, 'A non-numeric count must be rejected');
});

runTest('readAuditCounts rejects null and non-object payloads', () => {
  const nullResult = readAuditCounts(null);
  const arrayResult = readAuditCounts([]);
  assert(nullResult.ok === false, 'null must be rejected');
  assert(arrayResult.ok === false, 'An array must be rejected');
});

runTest('buildPortfolioReferences recomputes tests and drops carried consumers of deleted files', () => {
  const script = { path: 'scripts/a.js', direct_references: [], imported_by: [] };
  const existingEntry = {
    tests: ['test/stale.test.js'],
    consumers: ['scripts/kept-consumer.js', 'scripts/deleted-consumer.js']
  };
  const existingFiles = new Set(['test/stale.test.js', 'scripts/kept-consumer.js']);
  const referenceExists = (reference) => existingFiles.has(reference);
  const testReferenceMap = new Map([['scripts/a.js', new Set(['test/current.test.js'])]]);
  const result = buildPortfolioReferences(script, existingEntry, testReferenceMap, referenceExists);
  assert(result.tests.join(',') === 'test/current.test.js', 'Tests must come from the current tree only');
  assert(result.consumers.length === 1, 'Only the consumer that still exists should remain');
  assert(result.consumers[0] === 'scripts/kept-consumer.js', 'Should keep the existing consumer reference');
});

runTest('testMentionsScript needs the file name or a module path, not a bare word', () => {
  const scriptPath = '.claude/core/scripts/assets/build.js';
  assert(testMentionsScript("it('should build the slug')", scriptPath) === false, 'A bare word must not count');
  assert(testMentionsScript("node assets/build.js --all", scriptPath) === true, 'The file name counts');
  assert(testMentionsScript("require('../../scripts/assets/build')", scriptPath) === true, 'A module path counts');
  assert(testMentionsScript('see .claude/core/scripts/assets/build.js', scriptPath) === true, 'The full path counts');
});

runTest('testMentionsScript sees a module loaded through path.join', () => {
  const scriptPath = '.claude/core/scripts/shared/frontmatter-parser.js';
  const joined = "require(path.join(ROOT, 'scripts', 'shared', 'frontmatter-parser'))";
  assert(testMentionsScript(joined, scriptPath) === true, 'The last segment of a joined require counts');
  assert(testMentionsScript("expect(label('frontmatter-parser'))", scriptPath) === false, 'A quoted word outside path.join must not count');
});

runTest('buildPortfolioReferences keeps references found in the current tree', () => {
  const script = {
    path: 'scripts/a.js',
    direct_references: ['scripts/found-consumer.js', 'test/found.test.js'],
    imported_by: ['scripts/importer.js']
  };
  const testReferenceMap = new Map([['scripts/a.js', new Set(['test/mapped.test.js'])]]);
  const referenceExists = () => false;
  const result = buildPortfolioReferences(script, null, testReferenceMap, referenceExists);
  assert(result.tests.join(',') === 'test/found.test.js,test/mapped.test.js', 'Fresh test references must not be filtered');
  assert(result.consumers.join(',') === 'scripts/found-consumer.js,scripts/importer.js', 'Fresh consumers must not be filtered');
});

runTest('resolvePortfolioOwner prefers the configured prefix over the carried owner', () => {
  const registry = { owners_by_prefix: { 'scripts/x/': 'agent_new' } };
  const knownAgents = new Set(['agent_new', 'agent_old']);
  const isKnownAgent = (name) => knownAgents.has(name);
  const owner = resolvePortfolioOwner({ path: 'scripts/x/a.js' }, registry, { owner: 'agent_old' }, isKnownAgent);
  assert(owner === 'agent_new', `Expected agent_new, got ${owner}`);
});

runTest('resolvePortfolioOwner reports owners that are not agents as unknown_owner', () => {
  const registry = { owners_by_prefix: { 'scripts/x/': 'deleted_agent' } };
  const isKnownAgent = () => false;
  const owner = resolvePortfolioOwner({ path: 'scripts/x/a.js', owner: 'other' }, registry, { owner: 'gone' }, isKnownAgent);
  assert(owner === 'unknown_owner', `Expected unknown_owner, got ${owner}`);
});

runTest('resolvePortfolioOwner falls back to a carried owner that is still an agent', () => {
  const registry = { owners_by_prefix: {} };
  const isKnownAgent = (name) => name === 'still_here';
  const owner = resolvePortfolioOwner({ path: 'scripts/y/b.js' }, registry, { owner: 'still_here' }, isKnownAgent);
  assert(owner === 'still_here', `Expected still_here, got ${owner}`);
});

runTest('every owner in DEFAULT_OWNERS_BY_PREFIX is an agent file in .claude/agents', () => {
  const agentsDir = path.join(__dirname, '..', '..', '..', 'agents');
  const owners = [...new Set(Object.values(DEFAULT_OWNERS_BY_PREFIX))];
  const missing = owners.filter((owner) => !fs.existsSync(path.join(agentsDir, `${owner}.md`)));
  assert(owners.length > 0, 'The owner map must not be empty');
  assert(missing.length === 0, `Owners without an agent file: ${missing.join(', ')}`);
});

process.exit(testsFailed > 0 ? 1 : 0);
