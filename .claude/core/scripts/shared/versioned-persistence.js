'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const childProcess = require('child_process');

const {
  normalizeAgentMemory,
  normalizeFrameworkMemory,
  normalizeMaisMemory,
  normalizeExecutorMemory
} = require('./memory-normalizers');

const VERSION = 'v1';
const DEFAULT_PRODUCER = 'mais-framework';
const REGISTRY_PATH = path.resolve(__dirname, '../../schemas/persistence/registry.json');
const SCHEMAS_DIR = path.resolve(__dirname, '../../schemas/persistence');

const SCHEMA_BY_FILE = {
  'agentMemory.json': 'agent-memory.v1',
  'frameworkMemory.json': 'framework-memory.v1',
  'maisMemory.json': 'mais-memory.v1',
  'executor_memory.json': 'executor-memory.v1',
  'history.jsonl': 'history-line.v1',
  'rsi-history.json': 'rsi-history.v1',
  'eval-static.json': 'eval-static.v1',
  'eval-contracts.json': 'eval-contracts.v1',
  'eval-quality.json': 'eval-quality.v1',
  'eval-benchmark.json': 'eval-benchmark.v1',
  'eval-baseline.json': 'eval-baseline.v1',
  'eval-real-benchmark.json': 'eval-real-benchmark.v1',
  'rsi-diagnosis.json': 'rsi-diagnosis.v1',
  'rsi-diagnosis-ai.json': 'rsi-diagnosis-ai.v1',
  'progress_executor.json': 'progress-executor.v1',
  'script-registry.json': 'runtime-portfolio.v1',
  'deprecations.json': 'deprecations-ledger.v1',
  'policy-catalog.json': 'policy-catalog.v1',
  'policy-waivers.json': 'policy-waivers.v1',
  'policy_report.json': 'policy-report.v1',
  'lifecycle_report.json': 'lifecycle-report.v1',
  'claims.json': 'policy-claims.v1'
};

const ISSUE_89_TARGETS = [
  {
    schema: 'agent-memory.v1',
    relativePath: '.claude/Memory/agentMemory.json',
    kind: 'json'
  },
  {
    schema: 'framework-memory.v1',
    relativePath: '.claude/Memory/frameworkMemory.json',
    kind: 'json'
  },
  {
    schema: 'mais-memory.v1',
    relativePath: '.claude/Memory/maisMemory.json',
    kind: 'json'
  },
  {
    schema: 'executor-memory.v1',
    relativePath: '.claude/Framework/commands/mais_executor/executor_memory.json',
    kind: 'json'
  },
  {
    schema: 'progress-executor.v1',
    relativePath: '.claude/Framework/commands/mais_executor/progress_executor.json',
    kind: 'json',
    optional: true
  },
  {
    schema: 'history-line.v1',
    relativePath: '.claude/Framework/reports/agent-eval/history.jsonl',
    kind: 'jsonl'
  },
  {
    schema: 'rsi-history.v1',
    relativePath: '.claude/Framework/reports/agent-eval/rsi-history.json',
    kind: 'json'
  },
  {
    schema: 'eval-baseline.v1',
    relativePath: '.claude/Framework/reports/agent-eval/eval-baseline.json',
    kind: 'json'
  },
  {
    schema: 'eval-static.v1',
    relativePath: '.claude/Framework/reports/agent-eval/eval-static.json',
    kind: 'json'
  },
  {
    schema: 'eval-contracts.v1',
    relativePath: '.claude/Framework/reports/agent-eval/eval-contracts.json',
    kind: 'json'
  },
  {
    schema: 'eval-quality.v1',
    relativePath: '.claude/Framework/reports/agent-eval/eval-quality.json',
    kind: 'json'
  },
  {
    schema: 'eval-benchmark.v1',
    relativePath: '.claude/Framework/reports/agent-eval/eval-benchmark.json',
    kind: 'json'
  },
  {
    schema: 'eval-real-benchmark.v1',
    relativePath: '.claude/Framework/reports/agent-eval/eval-real-benchmark.json',
    kind: 'json'
  },
  {
    schema: 'rsi-diagnosis.v1',
    relativePath: '.claude/Framework/reports/agent-eval/rsi-diagnosis.json',
    kind: 'json'
  },
  {
    schema: 'rsi-diagnosis-ai.v1',
    relativePath: '.claude/Framework/reports/agent-eval/rsi-diagnosis-ai.json',
    kind: 'json'
  }
];

let registryCache = null;

function stableSortValue(value) {
  if (Array.isArray(value)) {
    return value.map(stableSortValue);
  }

  if (value && typeof value === 'object') {
    const output = {};
    for (const key of Object.keys(value).sort()) {
      const current = value[key];
      if (typeof current === 'undefined') {
        continue;
      }
      output[key] = stableSortValue(current);
    }
    return output;
  }

  return value;
}

function stableStringify(value) {
  return JSON.stringify(stableSortValue(value));
}

function buildChecksum(data) {
  return crypto.createHash('sha256').update(stableStringify(data), 'utf8').digest('hex');
}

function getRegistry() {
  if (registryCache) {
    return registryCache;
  }

  const parsed = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
  const schemas = Array.isArray(parsed.schemas) ? parsed.schemas : [];
  const byId = new Map();

  for (const schema of schemas) {
    if (!schema || typeof schema.id !== 'string') {
      continue;
    }
    byId.set(schema.id, schema);
  }

  registryCache = {
    version: parsed.version || '1.0.0',
    generated_at: parsed.generated_at || null,
    schemas,
    byId
  };

  return registryCache;
}

function getSchemaConfig(schemaId) {
  return getRegistry().byId.get(schemaId) || null;
}

function inferSchemaFromPath(filePath) {
  const base = path.basename(filePath);
  if (SCHEMA_BY_FILE[base]) {
    return SCHEMA_BY_FILE[base];
  }
  if (filePath.includes(`${path.sep}snapshots${path.sep}`) && base.endsWith('.json')) {
    return 'executor-snapshot.v1';
  }
  return 'generic-document.v1';
}

function isVersionedDocument(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    typeof value.schema === 'string' &&
    typeof value.version === 'string' &&
    Object.prototype.hasOwnProperty.call(value, 'data')
  );
}

function unwrapVersionedDocument(value) {
  return isVersionedDocument(value) ? value.data : value;
}

function hasOwn(value, key) {
  return Boolean(value && typeof value === 'object' && Object.prototype.hasOwnProperty.call(value, key));
}

function ensureObject(value, fieldName, issues) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    issues.push(`${fieldName} must be an object`);
    return false;
  }
  return true;
}

function ensureArray(value, fieldName, issues) {
  if (!Array.isArray(value)) {
    issues.push(`${fieldName} must be an array`);
    return false;
  }
  return true;
}

function ensureString(value, fieldName, issues, options = {}) {
  if (typeof value !== 'string') {
    issues.push(`${fieldName} must be a string`);
    return false;
  }
  if (options.minLength && value.length < options.minLength) {
    issues.push(`${fieldName} must have at least ${options.minLength} characters`);
    return false;
  }
  return true;
}

function ensureBoolean(value, fieldName, issues) {
  if (typeof value !== 'boolean') {
    issues.push(`${fieldName} must be a boolean`);
    return false;
  }
  return true;
}

function validateAgentMemory(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  if (!ensureObject(value.memory_bank, 'memory_bank', issues)) {
    return issues;
  }
  if (!ensureArray(value.memory_bank.entries, 'memory_bank.entries', issues)) {
    return issues;
  }
  return issues;
}

function validateFrameworkMemory(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  if (!ensureObject(value.knowledge_base, 'knowledge_base', issues)) {
    return issues;
  }
  if (!ensureArray(value.knowledge_base.entries, 'knowledge_base.entries', issues)) {
    return issues;
  }
  return issues;
}

function validateMaisMemory(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  if (!ensureObject(value.behaviors, 'behaviors', issues)) {
    return issues;
  }
  if (!ensureObject(value.behaviors.sections, 'behaviors.sections', issues)) {
    return issues;
  }
  return issues;
}

function validateExecutorMemory(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  if (!ensureArray(value.failure_patterns, 'failure_patterns', issues)) {
    return issues;
  }
  if (!ensureArray(value.session_history, 'session_history', issues)) {
    return issues;
  }
  if (!ensureObject(value.learning_stats, 'learning_stats', issues)) {
    return issues;
  }
  return issues;
}

function validateHistoryLine(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  ensureString(value.timestamp, 'timestamp', issues, { minLength: 1 });
  ensureString(value.session_id, 'session_id', issues, { minLength: 1 });
  if (ensureArray(value.agents, 'agents', issues)) {
    for (let index = 0; index < value.agents.length; index += 1) {
      const agent = value.agents[index];
      if (!ensureObject(agent, `agents[${index}]`, issues)) {
        continue;
      }
      ensureString(agent.agent, `agents[${index}].agent`, issues, { minLength: 1 });
    }
  }
  return issues;
}

function validateRsiHistory(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  ensureArray(value.entries, 'entries', issues);
  return issues;
}

function validateEvalReport(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  if (
    !hasOwn(value, 'generated') &&
    !(value.meta && typeof value.meta.generated === 'string')
  ) {
    issues.push('generated timestamp is required');
  }
  return issues;
}

function validateDiagnosis(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  const diagnoses = value.diagnoses || value.agents;
  if (!Array.isArray(diagnoses)) {
    issues.push('diagnoses or agents must be an array');
  }
  return issues;
}

function validateExecutorSnapshot(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  ensureString(value.subphase_id, 'subphase_id', issues, { minLength: 1 });
  ensureString(value.timestamp, 'timestamp', issues, { minLength: 1 });
  ensureString(value.phase, 'phase', issues, { minLength: 1 });
  ensureString(value.agent, 'agent', issues, { minLength: 1 });
  return issues;
}

function validateProgressSnapshotRef(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  ensureString(value.subphase_id, 'subphase_id', issues, { minLength: 1 });
  ensureString(value.snapshot_path, 'snapshot_path', issues, { minLength: 1 });
  return issues;
}

function validateProgressExecutor(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  const required = ['executor_id', 'plan_type', 'plan_path', 'status'];
  for (const field of required) {
    ensureString(value[field], field, issues, { minLength: 1 });
  }
  if (hasOwn(value, 'snapshots') && Array.isArray(value.snapshots)) {
    for (let index = 0; index < value.snapshots.length; index += 1) {
      const snapshotIssues = validateProgressSnapshotRef(value.snapshots[index]);
      for (const issue of snapshotIssues) {
        issues.push(`snapshots[${index}].${issue}`);
      }
    }
  }
  return issues;
}

function validateRuntimePortfolio(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  if (!ensureArray(value.scripts, 'scripts', issues)) {
    return issues;
  }
  for (let index = 0; index < value.scripts.length; index += 1) {
    const entry = value.scripts[index];
    if (!ensureObject(entry, `scripts[${index}]`, issues)) {
      continue;
    }
    ensureString(entry.path, `scripts[${index}].path`, issues, { minLength: 1 });
    ensureString(entry.owner, `scripts[${index}].owner`, issues, { minLength: 1 });
    ensureString(entry.status, `scripts[${index}].status`, issues, { minLength: 1 });
    if (hasOwn(entry, 'lifecycle')) {
      ensureString(entry.lifecycle, `scripts[${index}].lifecycle`, issues, { minLength: 1 });
    }
    if (hasOwn(entry, 'surface')) {
      ensureString(entry.surface, `scripts[${index}].surface`, issues, { minLength: 1 });
    }
    if (hasOwn(entry, 'implementation_status')) {
      ensureString(entry.implementation_status, `scripts[${index}].implementation_status`, issues, { minLength: 1 });
    }
    if (hasOwn(entry, 'public_contract')) {
      ensureBoolean(entry.public_contract, `scripts[${index}].public_contract`, issues);
    }
    if (hasOwn(entry, 'consumers')) {
      ensureArray(entry.consumers, `scripts[${index}].consumers`, issues);
    }
    if (hasOwn(entry, 'tests')) {
      ensureArray(entry.tests, `scripts[${index}].tests`, issues);
    }
  }
  return issues;
}

function validateDeprecationsLedger(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  if (!ensureArray(value.deprecations, 'deprecations', issues)) {
    return issues;
  }
  for (let index = 0; index < value.deprecations.length; index += 1) {
    const entry = value.deprecations[index];
    if (!ensureObject(entry, `deprecations[${index}]`, issues)) {
      continue;
    }
    ensureString(entry.path, `deprecations[${index}].path`, issues, { minLength: 1 });
    ensureString(entry.owner, `deprecations[${index}].owner`, issues, { minLength: 1 });
    ensureString(entry.status, `deprecations[${index}].status`, issues, { minLength: 1 });
    ensureString(entry.replacement_path, `deprecations[${index}].replacement_path`, issues, { minLength: 1 });
    ensureString(entry.introduced_at, `deprecations[${index}].introduced_at`, issues, { minLength: 1 });
    ensureString(entry.remove_after, `deprecations[${index}].remove_after`, issues, { minLength: 1 });
  }
  return issues;
}

function validatePolicyCatalog(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  if (!ensureArray(value.policies, 'policies', issues)) {
    return issues;
  }
  for (let index = 0; index < value.policies.length; index += 1) {
    const policy = value.policies[index];
    if (!ensureObject(policy, `policies[${index}]`, issues)) {
      continue;
    }
    ensureString(policy.id, `policies[${index}].id`, issues, { minLength: 1 });
    ensureString(policy.description, `policies[${index}].description`, issues, { minLength: 1 });
    ensureString(policy.severity, `policies[${index}].severity`, issues, { minLength: 1 });
    ensureString(policy.action, `policies[${index}].action`, issues, { minLength: 1 });
    ensureString(policy.mode, `policies[${index}].mode`, issues, { minLength: 1 });
    ensureString(policy.condition, `policies[${index}].condition`, issues, { minLength: 1 });
    ensureString(policy.owner, `policies[${index}].owner`, issues, { minLength: 1 });
    if (hasOwn(policy, 'inputs')) {
      ensureArray(policy.inputs, `policies[${index}].inputs`, issues);
    }
    if (hasOwn(policy, 'waiver_allowed')) {
      ensureBoolean(policy.waiver_allowed, `policies[${index}].waiver_allowed`, issues);
    }
  }
  return issues;
}

function validatePolicyWaivers(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  if (!ensureArray(value.waivers, 'waivers', issues)) {
    return issues;
  }
  for (let index = 0; index < value.waivers.length; index += 1) {
    const waiver = value.waivers[index];
    if (!ensureObject(waiver, `waivers[${index}]`, issues)) {
      continue;
    }
    ensureString(waiver.policy_id, `waivers[${index}].policy_id`, issues, { minLength: 1 });
    ensureString(waiver.target, `waivers[${index}].target`, issues, { minLength: 1 });
    ensureString(waiver.owner, `waivers[${index}].owner`, issues, { minLength: 1 });
    ensureString(waiver.reason, `waivers[${index}].reason`, issues, { minLength: 1 });
    ensureString(waiver.approved_by, `waivers[${index}].approved_by`, issues, { minLength: 1 });
    ensureString(waiver.created_at, `waivers[${index}].created_at`, issues, { minLength: 1 });
    ensureString(waiver.expires_at, `waivers[${index}].expires_at`, issues, { minLength: 1 });
  }
  return issues;
}

function validatePolicyReport(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  ensureString(value.profile, 'profile', issues, { minLength: 1 });
  ensureObject(value.summary, 'summary', issues);
  ensureArray(value.verdicts, 'verdicts', issues);
  ensureArray(value.actions, 'actions', issues);
  return issues;
}

function validateLifecycleReport(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  ensureObject(value.summary, 'summary', issues);
  ensureArray(value.artifacts, 'artifacts', issues);
  return issues;
}

function validateCertificationRecord(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  ensureString(value.name, 'name', issues, { minLength: 1 });
  ensureString(value.status, 'status', issues, { minLength: 1 });
  ensureString(value.issued_at, 'issued_at', issues, { minLength: 1 });
  ensureString(value.expires_at, 'expires_at', issues, { minLength: 1 });
  ensureString(value.state_hash, 'state_hash', issues, { minLength: 16 });
  if (hasOwn(value, 'prerequisites')) {
    ensureArray(value.prerequisites, 'prerequisites', issues);
  }
  if (hasOwn(value, 'evidence_refs')) {
    ensureArray(value.evidence_refs, 'evidence_refs', issues);
  }
  if (hasOwn(value, 'invalidated_by')) {
    ensureArray(value.invalidated_by, 'invalidated_by', issues);
  }
  return issues;
}

function validatePolicyClaims(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  ensureString(value.generated_at, 'generated_at', issues, { minLength: 1 });
  ensureString(value.status, 'status', issues, { minLength: 1 });
  ensureString(value.managed_block, 'managed_block', issues, { minLength: 1 });
  if (hasOwn(value, 'readme_managed')) {
    ensureBoolean(value.readme_managed, 'readme_managed', issues);
  }
  return issues;
}

const VALIDATORS = {
  'generic-document': () => [],
  'generic-line': () => [],
  'agent-memory': validateAgentMemory,
  'framework-memory': validateFrameworkMemory,
  'mais-memory': validateMaisMemory,
  'executor-memory': validateExecutorMemory,
  'history-line': validateHistoryLine,
  'rsi-history': validateRsiHistory,
  'eval-report': validateEvalReport,
  'rsi-diagnosis': validateDiagnosis,
  'executor-snapshot': validateExecutorSnapshot,
  'progress-snapshot-ref': validateProgressSnapshotRef,
  'progress-executor': validateProgressExecutor,
  'runtime-portfolio': validateRuntimePortfolio,
  'deprecations-ledger': validateDeprecationsLedger,
  'policy-catalog': validatePolicyCatalog,
  'policy-waivers': validatePolicyWaivers,
  'policy-report': validatePolicyReport,
  'lifecycle-report': validateLifecycleReport,
  'certification-record': validateCertificationRecord,
  'policy-claims': validatePolicyClaims
};

function getValidatorName(schemaId) {
  const config = getSchemaConfig(schemaId);
  if (config && typeof config.validator === 'string') {
    return config.validator;
  }

  if (schemaId.startsWith('eval-')) {
    return 'eval-report';
  }
  if (schemaId === 'rsi-diagnosis.v1' || schemaId === 'rsi-diagnosis-ai.v1') {
    return 'rsi-diagnosis';
  }
  if (schemaId === 'progress-executor.v1') {
    return 'progress-executor';
  }
  if (schemaId === 'progress-snapshot-ref.v1') {
    return 'progress-snapshot-ref';
  }
  return schemaId.replace(/\.v\d+$/, '');
}

function validatePayloadForSchema(schemaId, payload) {
  const validatorName = getValidatorName(schemaId);
  const validator = VALIDATORS[validatorName] || VALIDATORS['generic-document'];
  const issues = validator(payload);
  return { valid: issues.length === 0, issues };
}

function validateVersionedDocument(document, options = {}) {
  const issues = [];
  if (!isVersionedDocument(document)) {
    issues.push('value is not a versioned document');
    return { valid: false, issues };
  }

  if (!/^v\d+$/.test(document.version)) {
    issues.push(`unsupported version "${document.version}"`);
  }
  if (typeof document.producer !== 'string' || document.producer.length === 0) {
    issues.push('producer must be a non-empty string');
  }
  if (typeof document.generated_at !== 'string' || document.generated_at.length === 0) {
    issues.push('generated_at must be a non-empty string');
  }

  const expectedSchema = options.schema || inferSchemaFromPath(options.filePath || '');
  if (expectedSchema !== 'generic-document.v1' && document.schema !== expectedSchema) {
    issues.push(`schema mismatch: expected ${expectedSchema}, got ${document.schema}`);
  }

  if (typeof document.checksum === 'string' && document.checksum.length > 0) {
    const actualChecksum = buildChecksum(document.data);
    if (document.checksum !== actualChecksum && options.strictChecksum) {
      issues.push('checksum mismatch');
    }
  }

  const payloadValidation = validatePayloadForSchema(document.schema, document.data);
  issues.push(...payloadValidation.issues);
  return { valid: issues.length === 0, issues };
}

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function normalizeHistoryEntry(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      timestamp: new Date(0).toISOString(),
      session_id: 'unknown',
      agents: []
    };
  }

  const entry = clone(value);
  entry.timestamp = typeof entry.timestamp === 'string' ? entry.timestamp : new Date().toISOString();
  entry.session_id = typeof entry.session_id === 'string' ? entry.session_id : `legacy-${buildChecksum(entry).slice(0, 12)}`;
  entry.agents = Array.isArray(entry.agents)
    ? entry.agents.map((agent) => {
      const scores = agent && typeof agent === 'object' ? clone(agent.scores || {}) : {};
      if (
        typeof scores.total !== 'number' &&
        typeof scores.sc === 'number' &&
        typeof scores.cq === 'number' &&
        typeof scores.td === 'number'
      ) {
        scores.total = scores.sc + scores.cq + scores.td;
      }
      return {
        ...(agent && typeof agent === 'object' ? clone(agent) : {}),
        scores
      };
    })
    : [];

  return entry;
}

function normalizeRsiHistory(value) {
  if (Array.isArray(value)) {
    return { entries: value };
  }
  if (!value || typeof value !== 'object') {
    return { entries: [] };
  }
  const normalized = clone(value);
  normalized.entries = Array.isArray(normalized.entries) ? normalized.entries : [];
  return normalized;
}

function normalizeEvalReport(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      generated: new Date().toISOString()
    };
  }

  const normalized = clone(value);
  if (!normalized.generated && normalized.meta && typeof normalized.meta.generated === 'string') {
    normalized.generated = normalized.meta.generated;
  }
  if (!normalized.generated) {
    normalized.generated = new Date().toISOString();
  }
  if (!normalized.agents && Array.isArray(normalized.scores)) {
    normalized.agents = normalized.scores;
  }
  if (!normalized.regression) {
    normalized.regression = {
      regressions: [],
      improvements: [],
      stable: []
    };
  }
  return normalized;
}

function normalizeDiagnosis(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      generated: new Date().toISOString(),
      total_diagnosed: 0,
      diagnoses: []
    };
  }

  const normalized = clone(value);
  if (!normalized.generated && normalized.meta && typeof normalized.meta.generated === 'string') {
    normalized.generated = normalized.meta.generated;
  }
  if (!Array.isArray(normalized.diagnoses) && Array.isArray(normalized.agents)) {
    normalized.diagnoses = normalized.agents;
  }
  if (!Array.isArray(normalized.diagnoses)) {
    normalized.diagnoses = [];
  }
  if (typeof normalized.total_diagnosed !== 'number') {
    normalized.total_diagnosed = normalized.diagnoses.length;
  }
  if (!normalized.generated) {
    normalized.generated = new Date().toISOString();
  }
  return normalized;
}

function normalizeExecutorSnapshot(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      subphase_id: 'UNKNOWN',
      timestamp: new Date().toISOString(),
      phase: 'unknown',
      agent: 'unknown',
      duration_seconds: 0,
      result: 'UNKNOWN',
      dod_verified: [],
      dod_missing: [],
      evidence_paths: [],
      files_modified: [],
      tests_affected: [],
      notes: '',
      dod_complete: false
    };
  }
  const normalized = clone(value);
  normalized.dod_verified = Array.isArray(normalized.dod_verified) ? normalized.dod_verified : [];
  normalized.dod_missing = Array.isArray(normalized.dod_missing) ? normalized.dod_missing : [];
  normalized.evidence_paths = Array.isArray(normalized.evidence_paths) ? normalized.evidence_paths : [];
  normalized.files_modified = Array.isArray(normalized.files_modified) ? normalized.files_modified : [];
  normalized.tests_affected = Array.isArray(normalized.tests_affected) ? normalized.tests_affected : [];
  return normalized;
}

function normalizeProgressSnapshotRef(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      subphase_id: 'UNKNOWN',
      timestamp: new Date().toISOString(),
      snapshot_path: ''
    };
  }
  return clone(value);
}

function normalizeProgressExecutor(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      executor_id: 'UNKNOWN',
      plan_type: 'TRADITIONAL',
      plan_path: '',
      started: new Date().toISOString(),
      status: 'INITIALIZING',
      hard_rules: {
        minimum_subphases: 0,
        completed_count: 0,
        minimum_met: false
      },
      execution_state: {
        current_phase: null,
        current_subphase: null,
        execution_order: [],
        completed_subphases: [],
        failed_subphases: [],
        skipped_subphases: []
      },
      checkpoints: {
        passed: [],
        failed: [],
        pending: []
      },
      reentries: [],
      snapshots: []
    };
  }

  const normalized = clone(value);
  normalized.snapshots = Array.isArray(normalized.snapshots)
    ? normalized.snapshots.map(normalizeProgressSnapshotRef)
    : [];
  return normalized;
}

function migrateLegacyPayload(schemaId, value) {
  switch (schemaId) {
    case 'agent-memory.v1':
      return normalizeAgentMemory(value);
    case 'framework-memory.v1':
      return normalizeFrameworkMemory(value);
    case 'mais-memory.v1':
      return normalizeMaisMemory(value);
    case 'executor-memory.v1':
      return normalizeExecutorMemory(value);
    case 'history-line.v1':
      return normalizeHistoryEntry(value);
    case 'rsi-history.v1':
      return normalizeRsiHistory(value);
    case 'eval-baseline.v1':
    case 'eval-static.v1':
    case 'eval-contracts.v1':
    case 'eval-quality.v1':
    case 'eval-benchmark.v1':
    case 'eval-real-benchmark.v1':
      return normalizeEvalReport(value);
    case 'rsi-diagnosis.v1':
    case 'rsi-diagnosis-ai.v1':
      return normalizeDiagnosis(value);
    case 'executor-snapshot.v1':
      return normalizeExecutorSnapshot(value);
    case 'progress-snapshot-ref.v1':
      return normalizeProgressSnapshotRef(value);
    case 'progress-executor.v1':
      return normalizeProgressExecutor(value);
    default:
      return value;
  }
}

function createVersionedDocument(data, options = {}) {
  const schema = options.schema || 'generic-document.v1';
  const version = options.version || VERSION;
  const producer = options.producer || DEFAULT_PRODUCER;
  const generatedAt = options.generated_at || new Date().toISOString();
  const checksum = options.checksum || buildChecksum(data);

  return {
    schema,
    version,
    producer,
    generated_at: generatedAt,
    checksum,
    data
  };
}

function createVersionedJsonlLine(data, options = {}) {
  return createVersionedDocument(data, {
    schema: options.schema || 'generic-line.v1',
    version: options.version || VERSION,
    producer: options.producer || DEFAULT_PRODUCER
  });
}

function hasFallbackArg(argsLength) {
  return argsLength >= 2;
}

function prepareDocumentForRead(filePath, value, options = {}) {
  const schema = options.schema || inferSchemaFromPath(filePath);

  if (isVersionedDocument(value)) {
    const validation = validateVersionedDocument(value, { filePath, schema });
    if (!validation.valid && !options.skipValidation) {
      throw new Error(`Invalid versioned document for ${filePath}: ${validation.issues.join('; ')}`);
    }
    return options.unwrap === false ? value : value.data;
  }

  const migrated = migrateLegacyPayload(schema, value);
  const payloadValidation = validatePayloadForSchema(schema, migrated);
  if (!payloadValidation.valid && !options.skipValidation) {
    throw new Error(`Invalid legacy payload for ${filePath}: ${payloadValidation.issues.join('; ')}`);
  }

  if (options.unwrap === false) {
    return createVersionedDocument(migrated, {
      schema,
      producer: options.producer || 'legacy-migrator'
    });
  }
  return migrated;
}

function readVersionedJsonFile(filePath, fallback = null, options = {}) {
  const hasFallback = hasFallbackArg(arguments.length);
  try {
    if (!fs.existsSync(filePath)) {
      return fallback;
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return prepareDocumentForRead(filePath, parsed, options);
  } catch (error) {
    if (hasFallback) {
      return fallback;
    }
    throw new Error(`Failed to read ${filePath}: ${error.message}`);
  }
}

function validateBeforeWrite(filePath, schema, data) {
  const payloadValidation = validatePayloadForSchema(schema, data);
  if (!payloadValidation.valid) {
    throw new Error(`Invalid payload for ${filePath}: ${payloadValidation.issues.join('; ')}`);
  }
}

function ensureDirExists(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function writeVersionedJsonFile(filePath, data, options = {}) {
  const schema = options.schema || inferSchemaFromPath(filePath);
  validateBeforeWrite(filePath, schema, data);

  const envelope = createVersionedDocument(data, {
    schema,
    version: options.version || VERSION,
    producer: options.producer || DEFAULT_PRODUCER,
    generated_at: options.generated_at
  });

  ensureDirExists(filePath);
  const content = JSON.stringify(envelope, null, options.pretty === false ? 0 : 2);
  if (options.atomic === false) {
    fs.writeFileSync(filePath, content, 'utf8');
    return envelope;
  }

  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, content, 'utf8');
  fs.renameSync(tempPath, filePath);
  return envelope;
}

function parseVersionedJsonlLine(line, options = {}) {
  const schema = options.schema || 'generic-line.v1';
  const parsed = JSON.parse(line);
  return prepareDocumentForRead(options.filePath || '', parsed, {
    ...options,
    schema
  });
}

function appendVersionedJsonl(filePath, data, options = {}) {
  const schema = options.schema || inferSchemaFromPath(filePath);
  validateBeforeWrite(filePath, schema, data);
  ensureDirExists(filePath);
  const line = JSON.stringify(createVersionedJsonlLine(data, {
    schema,
    version: options.version || VERSION,
    producer: options.producer || DEFAULT_PRODUCER
  }));
  fs.appendFileSync(filePath, `${line}\n`, 'utf8');
}

function readVersionedJsonlFile(filePath, options = {}) {
  if (!fs.existsSync(filePath)) {
    return [];
  }

  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) {
    return [];
  }

  const schema = options.schema || inferSchemaFromPath(filePath);
  const items = [];
  for (const line of raw.split('\n')) {
    if (!line.trim()) {
      continue;
    }
    try {
      items.push(parseVersionedJsonlLine(line, {
        ...options,
        schema,
        filePath
      }));
    } catch (error) {
      if (!options.skipInvalid) {
        throw new Error(`Failed to parse ${filePath}: ${error.message}`);
      }
    }
  }
  return items;
}

function migrateVersionedJsonFileInPlace(filePath, options = {}) {
  if (!fs.existsSync(filePath)) {
    return { status: 'missing', path: filePath };
  }

  const schema = options.schema || inferSchemaFromPath(filePath);
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (isVersionedDocument(raw)) {
    const validation = validateVersionedDocument(raw, { filePath, schema });
    if (!validation.valid) {
      return { status: 'invalid', path: filePath, issues: validation.issues };
    }
    return { status: 'compatible', path: filePath, schema };
  }

  const migrated = migrateLegacyPayload(schema, raw);
  writeVersionedJsonFile(filePath, migrated, {
    schema,
    producer: options.producer || 'issue-89-migrator'
  });
  return { status: 'migrated', path: filePath, schema };
}

function migrateVersionedJsonlFileInPlace(filePath, options = {}) {
  if (!fs.existsSync(filePath)) {
    return { status: 'missing', path: filePath };
  }

  const schema = options.schema || inferSchemaFromPath(filePath);
  const rawContent = fs.readFileSync(filePath, 'utf8');
  if (!rawContent.trim()) {
    return { status: 'compatible', path: filePath, schema, lines: 0 };
  }

  const lines = rawContent.split('\n').filter((line) => line.trim().length > 0);
  let hasLegacy = false;
  const output = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch (error) {
      return {
        status: 'invalid',
        path: filePath,
        issues: [`line ${index + 1}: ${error.message}`]
      };
    }

    if (isVersionedDocument(parsed)) {
      const validation = validateVersionedDocument(parsed, { filePath, schema });
      if (!validation.valid) {
        return {
          status: 'invalid',
          path: filePath,
          issues: validation.issues.map((issue) => `line ${index + 1}: ${issue}`)
        };
      }
      output.push(JSON.stringify(parsed));
      continue;
    }

    hasLegacy = true;
    const migrated = migrateLegacyPayload(schema, parsed);
    const payloadValidation = validatePayloadForSchema(schema, migrated);
    if (!payloadValidation.valid) {
      return {
        status: 'invalid',
        path: filePath,
        issues: payloadValidation.issues.map((issue) => `line ${index + 1}: ${issue}`)
      };
    }
    output.push(JSON.stringify(createVersionedJsonlLine(migrated, {
      schema,
      producer: options.producer || 'issue-89-migrator'
    })));
  }

  if (!hasLegacy) {
    return { status: 'compatible', path: filePath, schema, lines: lines.length };
  }

  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, `${output.join('\n')}\n`, 'utf8');
  fs.renameSync(tempPath, filePath);
  return { status: 'migrated', path: filePath, schema, lines: lines.length };
}

function auditJsonFile(filePath, schema) {
  if (!fs.existsSync(filePath)) {
    return { status: 'missing', path: filePath, schema };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (isVersionedDocument(raw)) {
      const validation = validateVersionedDocument(raw, { filePath, schema });
      return validation.valid
        ? { status: 'compatible', path: filePath, schema }
        : { status: 'invalid', path: filePath, schema, issues: validation.issues };
    }
    const migrated = migrateLegacyPayload(schema, raw);
    const validation = validatePayloadForSchema(schema, migrated);
    return validation.valid
      ? { status: 'legacy', path: filePath, schema }
      : { status: 'invalid', path: filePath, schema, issues: validation.issues };
  } catch (error) {
    return { status: 'invalid', path: filePath, schema, issues: [error.message] };
  }
}

function auditJsonlFile(filePath, schema) {
  if (!fs.existsSync(filePath)) {
    return { status: 'missing', path: filePath, schema };
  }
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) {
    return { status: 'compatible', path: filePath, schema, lines: 0 };
  }

  let hasLegacy = false;
  const issues = [];
  const lines = raw.split('\n').filter(Boolean);
  for (let index = 0; index < lines.length; index += 1) {
    try {
      const parsed = JSON.parse(lines[index]);
      if (isVersionedDocument(parsed)) {
        const validation = validateVersionedDocument(parsed, { filePath, schema });
        if (!validation.valid) {
          issues.push(...validation.issues.map((issue) => `line ${index + 1}: ${issue}`));
        }
      } else {
        hasLegacy = true;
        const payloadValidation = validatePayloadForSchema(schema, migrateLegacyPayload(schema, parsed));
        if (!payloadValidation.valid) {
          issues.push(...payloadValidation.issues.map((issue) => `line ${index + 1}: ${issue}`));
        }
      }
    } catch (error) {
      issues.push(`line ${index + 1}: ${error.message}`);
    }
  }

  if (issues.length > 0) {
    return { status: 'invalid', path: filePath, schema, lines: lines.length, issues };
  }
  return { status: hasLegacy ? 'legacy' : 'compatible', path: filePath, schema, lines: lines.length };
}

function auditIssue89Scope(projectRoot, options = {}) {
  const results = [];

  for (const target of ISSUE_89_TARGETS) {
    const fullPath = path.join(projectRoot, target.relativePath);
    const result = target.kind === 'jsonl'
      ? auditJsonlFile(fullPath, target.schema)
      : auditJsonFile(fullPath, target.schema);
    if (result.status === 'missing' && target.optional && !options.includeMissingOptional) {
      continue;
    }
    result.relativePath = target.relativePath;
    results.push(result);
  }

  const snapshotsRoot = path.join(projectRoot, '.claude/Framework/commands/mais_executor/snapshots');
  if (fs.existsSync(snapshotsRoot)) {
    const snapshotFiles = listFilesRecursive(snapshotsRoot)
      .filter((filePath) => filePath.endsWith('.json'));
    for (const snapshotFile of snapshotFiles) {
      const result = auditJsonFile(snapshotFile, 'executor-snapshot.v1');
      result.relativePath = path.relative(projectRoot, snapshotFile).replace(/\\/g, '/');
      results.push(result);
    }
  }

  return results;
}

function migrateIssue89Scope(projectRoot, options = {}) {
  const results = [];
  for (const target of ISSUE_89_TARGETS) {
    const fullPath = path.join(projectRoot, target.relativePath);
    const result = target.kind === 'jsonl'
      ? migrateVersionedJsonlFileInPlace(fullPath, {
        schema: target.schema,
        producer: options.producer || 'issue-89-migrator'
      })
      : migrateVersionedJsonFileInPlace(fullPath, {
        schema: target.schema,
        producer: options.producer || 'issue-89-migrator'
      });
    if (result.status === 'missing' && target.optional && !options.includeMissingOptional) {
      continue;
    }
    result.relativePath = target.relativePath;
    results.push(result);
  }

  const snapshotsRoot = path.join(projectRoot, '.claude/Framework/commands/mais_executor/snapshots');
  if (fs.existsSync(snapshotsRoot)) {
    const snapshotFiles = listFilesRecursive(snapshotsRoot)
      .filter((filePath) => filePath.endsWith('.json'));
    for (const snapshotFile of snapshotFiles) {
      const result = migrateVersionedJsonFileInPlace(snapshotFile, {
        schema: 'executor-snapshot.v1',
        producer: options.producer || 'issue-89-migrator'
      });
      result.relativePath = path.relative(projectRoot, snapshotFile).replace(/\\/g, '/');
      results.push(result);
    }
  }

  return results;
}

function listFilesRecursive(rootDir) {
  const files = [];
  const stack = [rootDir];

  while (stack.length > 0) {
    const currentDir = stack.pop();
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else {
        files.push(fullPath);
      }
    }
  }

  return files;
}

function scanForDirectIssue89Writes(projectRoot) {
  const targetLiterals = [
    'agentMemory\\.json',
    'frameworkMemory\\.json',
    'maisMemory\\.json',
    'executor_memory\\.json',
    'history\\.jsonl',
    'rsi-history\\.json',
    'eval-[a-z-]+\\.json',
    'rsi-diagnosis(?:-ai)?\\.json',
    'progress_executor\\.json'
  ].join('|');
  const targetVariables = '[A-Z0-9_]*(?:AGENT_MEMORY|FRAMEWORK_MEMORY|MAIS_MEMORY|EXECUTOR_MEMORY|HISTORY|RSI_HISTORY|EVAL|DIAGNOSIS|PROGRESS_EXECUTOR)[A-Z0-9_]*';

  const allowedFiles = new Set();

  try {
    const command = [
      'rg',
      '--glob', '!**/node_modules/**',
      '--glob', '!**/.git/**',
      '--glob', '!**/test/**',
      '--glob', '!**/__tests__/**',
      '--glob', '!**/*.test.js',
      '--glob', '!**/*.test.ts',
      '-n',
      `(writeFileSync|appendFileSync)\\([^\\n]*(?:${targetLiterals}|${targetVariables})`,
      '.claude',
      'agent-lab',
      'webos'
    ];
    const output = childProcess.execFileSync(command[0], command.slice(1), {
      cwd: projectRoot,
      encoding: 'utf8'
    });

    return output
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const match = line.match(/^([^:]+):(\d+):(.*)$/);
        if (!match) {
          return null;
        }
        const relativePath = match[1].replace(/\\/g, '/');
        return {
          relativePath,
          line: Number(match[2]),
          source: match[3].trim(),
          allowed: allowedFiles.has(relativePath)
        };
      })
      .filter(Boolean);
  } catch (error) {
    if (error.status === 1) {
      return [];
    }
    throw error;
  }
}

function getIssue89Targets() {
  return ISSUE_89_TARGETS.map((target) => ({ ...target }));
}

module.exports = {
  VERSION,
  SCHEMAS_DIR,
  REGISTRY_PATH,
  SCHEMA_BY_FILE,
  ISSUE_89_TARGETS,
  stableStringify,
  buildChecksum,
  getRegistry,
  getSchemaConfig,
  inferSchemaFromPath,
  isVersionedDocument,
  unwrapVersionedDocument,
  validatePayloadForSchema,
  validateVersionedDocument,
  createVersionedDocument,
  readVersionedJsonFile,
  writeVersionedJsonFile,
  createVersionedJsonlLine,
  appendVersionedJsonl,
  parseVersionedJsonlLine,
  readVersionedJsonlFile,
  migrateLegacyPayload,
  migrateVersionedJsonFileInPlace,
  migrateVersionedJsonlFileInPlace,
  auditIssue89Scope,
  migrateIssue89Scope,
  scanForDirectIssue89Writes,
  getIssue89Targets
};
