#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const {
  getRegistry,
  readVersionedJsonFile,
  writeVersionedJsonFile,
  readVersionedJsonlFile,
  migrateVersionedJsonlFileInPlace,
  auditIssue89Scope,
  migrateIssue89Scope,
  isVersionedDocument
} = require('../../scripts/shared/versioned-persistence');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

let passed = 0;
let failed = 0;
let warnings = 0;

function log(color, label, message) {
  process.stdout.write(`${color}${label}${colors.reset} ${message}\n`);
}

function pass(message) {
  passed += 1;
  log(colors.green, '[PASS]', message);
}

function fail(message) {
  failed += 1;
  log(colors.red, '[FAIL]', message);
}

function warn(message) {
  warnings += 1;
  log(colors.yellow, '[WARN]', message);
}

function assert(condition, message) {
  if (condition) {
    pass(message);
    return;
  }
  fail(message);
}

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'mais-memory-test-'));
}

function cleanupTempDir(dirPath) {
  fs.rmSync(dirPath, { recursive: true, force: true });
}

const PROJECT_ROOT = path.resolve(__dirname, '../../../../');
const MEMORY_DIR = path.join(PROJECT_ROOT, '.claude/Memory');
const REPORTS_DIR = path.join(PROJECT_ROOT, '.claude/Framework/reports/agent-eval');
const EXECUTOR_DIR = path.join(PROJECT_ROOT, '.claude/Framework/commands/mais_executor');

process.stdout.write(`${colors.cyan}>>>${colors.reset} Issue #89 persistence compatibility tests\n`);

// ---------------------------------------------------------------------------
// Registry sanity
// ---------------------------------------------------------------------------

try {
  const registry = getRegistry();
  const requiredSchemas = [
    'agent-memory.v1',
    'framework-memory.v1',
    'mais-memory.v1',
    'executor-memory.v1',
    'history-line.v1',
    'rsi-history.v1',
    'eval-baseline.v1',
    'eval-static.v1',
    'eval-contracts.v1',
    'eval-quality.v1',
    'eval-benchmark.v1',
    'eval-real-benchmark.v1',
    'rsi-diagnosis.v1',
    'rsi-diagnosis-ai.v1',
    'executor-snapshot.v1',
    'progress-executor.v1'
  ];
  for (const schemaId of requiredSchemas) {
    const config = registry.byId.get(schemaId);
    assert(Boolean(config), `registry includes ${schemaId}`);
    if (!config) {
      continue;
    }
    assert(typeof config.validator === 'string', `${schemaId} declares validator`);
    assert(Array.isArray(config.migrators_from), `${schemaId} declares migrators_from`);
    assert(typeof config.read_strategy === 'string', `${schemaId} declares read_strategy`);
    assert(typeof config.schema_path === 'string', `${schemaId} declares schema_path`);
  }
} catch (error) {
  fail(`registry load failed: ${error.message}`);
}

// ---------------------------------------------------------------------------
// Real repo files: must be readable via compatibility layer
// ---------------------------------------------------------------------------

const realFiles = [
  {
    name: 'agentMemory.json',
    path: path.join(MEMORY_DIR, 'agentMemory.json'),
    validate(value) {
      return Array.isArray(value.memory_bank?.entries);
    }
  },
  {
    name: 'frameworkMemory.json',
    path: path.join(MEMORY_DIR, 'frameworkMemory.json'),
    validate(value) {
      return Array.isArray(value.knowledge_base?.entries);
    }
  },
  {
    name: 'maisMemory.json',
    path: path.join(MEMORY_DIR, 'maisMemory.json'),
    validate(value) {
      return Boolean(value.behaviors?.sections);
    }
  },
  {
    name: 'executor_memory.json',
    path: path.join(EXECUTOR_DIR, 'executor_memory.json'),
    validate(value) {
      return Array.isArray(value.failure_patterns) && Array.isArray(value.session_history);
    }
  },
  {
    name: 'eval-benchmark.json',
    path: path.join(REPORTS_DIR, 'eval-benchmark.json'),
    validate(value) {
      return Array.isArray(value.agents || value.scores);
    }
  },
  {
    name: 'rsi-diagnosis.json',
    path: path.join(REPORTS_DIR, 'rsi-diagnosis.json'),
    validate(value) {
      return Array.isArray(value.diagnoses || value.agents);
    }
  }
];

for (const file of realFiles) {
  if (!fs.existsSync(file.path)) {
    warn(`${file.name} not present in this environment — skip`);
    continue;
  }
  try {
    const payload = readVersionedJsonFile(file.path, null);
    assert(Boolean(payload), `${file.name} loads through readVersionedJsonFile`);
    if (payload) {
      assert(file.validate(payload), `${file.name} normalizes to canonical reader shape`);
    }
  } catch (error) {
    fail(`${file.name} failed to read: ${error.message}`);
  }
}

// ---------------------------------------------------------------------------
// Legacy JSON file migration
// ---------------------------------------------------------------------------

{
  const tempDir = makeTempDir();
  try {
    const frameworkPath = path.join(tempDir, 'frameworkMemory.json');
    fs.writeFileSync(frameworkPath, JSON.stringify({
      'K-001': { type: 'plan_completion', status: 'success', date: '2026-03-01T10:00:00Z' }
    }, null, 2));

    const payload = readVersionedJsonFile(frameworkPath, null);
    assert(Array.isArray(payload.knowledge_base?.entries), 'legacy frameworkMemory reads as canonical knowledge_base.entries');
    assert(payload.knowledge_base.entries.length === 1, 'legacy frameworkMemory preserves entry count');

    const envelope = writeVersionedJsonFile(frameworkPath, payload, {
      schema: 'framework-memory.v1',
      producer: 'memory-test'
    });
    assert(isVersionedDocument(envelope), 'writeVersionedJsonFile returns versioned document');

    const persisted = JSON.parse(fs.readFileSync(frameworkPath, 'utf8'));
    assert(isVersionedDocument(persisted), 'frameworkMemory persisted as versioned document');
  } catch (error) {
    fail(`legacy JSON migration test failed: ${error.message}`);
  } finally {
    cleanupTempDir(tempDir);
  }
}

// ---------------------------------------------------------------------------
// Mixed JSONL migration
// ---------------------------------------------------------------------------

{
  const tempDir = makeTempDir();
  try {
    const historyPath = path.join(tempDir, 'history.jsonl');
    const legacyLine = {
      timestamp: '2026-03-10T12:40:03.180Z',
      session_id: 'legacy-1',
      agents: [{ agent: 'mais_qa_worker_two', scores: { sc: 100, cq: 81, td: 65, total: 84 } }]
    };
    const versionedLine = {
      schema: 'history-line.v1',
      version: 'v1',
      producer: 'memory-test',
      generated_at: '2026-03-12T10:00:00.000Z',
      checksum: 'd6fcaeb8705b8d4d19c4e8b6167f292271c450f6fbd0fc4f2b009dcb9f4d2b11',
      data: {
        timestamp: '2026-03-10T12:40:14.324Z',
        session_id: 'versioned-1',
        agents: [{ agent: 'mais_back_one', scores: { sc: 95, cq: 94, td: 90, total: 93 } }]
      }
    };
    versionedLine.checksum = require('../../scripts/shared/versioned-persistence').buildChecksum(versionedLine.data);
    fs.writeFileSync(historyPath, `${JSON.stringify(legacyLine)}\n${JSON.stringify(versionedLine)}\n`, 'utf8');

    const before = readVersionedJsonlFile(historyPath);
    assert(before.length === 2, 'mixed history.jsonl reads both legacy and versioned lines');

    const migration = migrateVersionedJsonlFileInPlace(historyPath, {
      schema: 'history-line.v1',
      producer: 'memory-test'
    });
    assert(migration.status === 'migrated', 'mixed history.jsonl migrates in place');

    const rawLines = fs.readFileSync(historyPath, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
    assert(rawLines.every((line) => isVersionedDocument(line)), 'migrated history.jsonl persists versioned lines only');
  } catch (error) {
    fail(`mixed JSONL migration test failed: ${error.message}`);
  } finally {
    cleanupTempDir(tempDir);
  }
}

// ---------------------------------------------------------------------------
// Scope audit + migration on isolated fixture root
// ---------------------------------------------------------------------------

{
  const tempRoot = makeTempDir();
  try {
    const files = [
      ['.claude/Memory/agentMemory.json', { 'MB-001': { agent: 'legacy', scope: 'test', timestamp: '2026-03-12T00:00:00.000Z' } }],
      ['.claude/Memory/frameworkMemory.json', { 'K-001': { type: 'plan_completion', status: 'success', date: '2026-03-01T10:00:00Z' } }],
      ['.claude/Memory/maisMemory.json', { behaviors: { version: '1.0', positive: [], negative: [] } }],
      ['.claude/Framework/commands/mais_executor/executor_memory.json', { failure_patterns: [], session_history: [], learning_stats: {} }],
      ['.claude/Framework/reports/agent-eval/history.jsonl', '{"timestamp":"2026-03-10T12:40:03.180Z","session_id":"legacy","agents":[]}\n'],
      ['.claude/Framework/reports/agent-eval/rsi-history.json', { entries: [] }],
      ['.claude/Framework/reports/agent-eval/eval-benchmark.json', { generated: '2026-03-12T08:56:19.783Z', agents: [] }],
      ['.claude/Framework/reports/agent-eval/eval-baseline.json', { generated: '2026-03-12T08:56:19.783Z', scores: [] }],
      ['.claude/Framework/reports/agent-eval/eval-static.json', { generated: '2026-03-12T08:56:19.783Z', agents: [] }],
      ['.claude/Framework/reports/agent-eval/eval-contracts.json', { generated: '2026-03-12T08:56:19.783Z', agents: [] }],
      ['.claude/Framework/reports/agent-eval/eval-quality.json', { generated: '2026-03-12T08:56:19.783Z', agents: [] }],
      ['.claude/Framework/reports/agent-eval/eval-real-benchmark.json', { generated: '2026-03-12T08:56:19.783Z', agents: [] }],
      ['.claude/Framework/reports/agent-eval/rsi-diagnosis.json', { generated: '2026-03-12T08:56:26.269Z', diagnoses: [] }],
      ['.claude/Framework/reports/agent-eval/rsi-diagnosis-ai.json', { meta: { generated: '2026-03-12T08:56:26.269Z' }, diagnoses: [] }]
    ];

    for (const [relativePath, content] of files) {
      const fullPath = path.join(tempRoot, relativePath);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      if (typeof content === 'string') {
        fs.writeFileSync(fullPath, content, 'utf8');
      } else {
        fs.writeFileSync(fullPath, JSON.stringify(content, null, 2), 'utf8');
      }
    }

    const auditBefore = auditIssue89Scope(tempRoot, { includeMissingOptional: true });
    assert(auditBefore.every((result) => result.status !== 'invalid'), 'fixture scope audit reports no invalid files before migration');
    assert(auditBefore.some((result) => result.status === 'legacy'), 'fixture scope audit detects legacy files before migration');

    const migration = migrateIssue89Scope(tempRoot, { includeMissingOptional: true, producer: 'memory-test' });
    assert(migration.some((result) => result.status === 'migrated'), 'fixture scope migration converts legacy files');

    const auditAfter = auditIssue89Scope(tempRoot, { includeMissingOptional: true });
    assert(auditAfter.every((result) => result.status !== 'legacy'), 'fixture scope audit reports no legacy files after migration');
    assert(auditAfter.every((result) => result.status !== 'invalid'), 'fixture scope audit reports no invalid files after migration');
  } catch (error) {
    fail(`scope audit/migration fixture failed: ${error.message}`);
  } finally {
    cleanupTempDir(tempRoot);
  }
}

// ---------------------------------------------------------------------------
// Real repo audit: no invalid files allowed
// ---------------------------------------------------------------------------

try {
  const audit = auditIssue89Scope(PROJECT_ROOT, { includeMissingOptional: true });
  const invalid = audit.filter((result) => result.status === 'invalid');
  assert(invalid.length === 0, 'real repo scope audit reports no invalid persistence files');
  const legacyCount = audit.filter((result) => result.status === 'legacy').length;
  if (legacyCount > 0) {
    warn(`real repo still has ${legacyCount} legacy persistence files before migration step`);
  } else {
    pass('real repo scope audit reports no legacy files');
  }
} catch (error) {
  fail(`real repo audit failed: ${error.message}`);
}

process.stdout.write(`\nSummary: passed=${passed} failed=${failed} warnings=${warnings}\n`);
process.exit(failed === 0 ? 0 : 1);
