'use strict';

const {
  buildChecksum,
  getSchemaConfig,
  inferSchemaFromPath,
  isVersionedDocument,
  hasOwn
} = require('./versioned-persistence-core');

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
  if (!ensureObject(value, 'data', issues) ||
      !ensureObject(value.memory_bank, 'memory_bank', issues) ||
      !ensureArray(value.memory_bank.entries, 'memory_bank.entries', issues)) {
    return issues;
  }

  value.memory_bank.entries.forEach((entry, index) => {
    if (!ensureObject(entry, `memory_bank.entries[${index}]`, issues)) {
      return;
    }
    ensureString(entry.id, `memory_bank.entries[${index}].id`, issues, { minLength: 1 });
    ensureString(entry.timestamp, `memory_bank.entries[${index}].timestamp`, issues, { minLength: 1 });
    ensureString(entry.agent, `memory_bank.entries[${index}].agent`, issues, { minLength: 1 });
    ensureString(entry.scope, `memory_bank.entries[${index}].scope`, issues, { minLength: 1 });
    if (ensureObject(entry.metrics, `memory_bank.entries[${index}].metrics`, issues)) {
      ensureString(entry.notes, `memory_bank.entries[${index}].notes`, issues);
    }
  });
  return issues;
}

function validateFrameworkMemory(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues) ||
      !ensureObject(value.knowledge_base, 'knowledge_base', issues)) {
    return issues;
  }
  ensureArray(value.knowledge_base.entries, 'knowledge_base.entries', issues);
  return issues;
}

function validateMaisMemory(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues) ||
      !ensureObject(value.behaviors, 'behaviors', issues)) {
    return issues;
  }
  ensureObject(value.behaviors.sections, 'behaviors.sections', issues);
  return issues;
}

function validateExecutorMemory(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  ensureArray(value.failure_patterns, 'failure_patterns', issues);
  ensureArray(value.session_history, 'session_history', issues);
  ensureObject(value.learning_stats, 'learning_stats', issues);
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
    value.agents.forEach((agent, index) => {
      if (ensureObject(agent, `agents[${index}]`, issues)) {
        ensureString(agent.agent, `agents[${index}].agent`, issues, { minLength: 1 });
      }
    });
  }
  return issues;
}

function validateRsiHistory(value) {
  const issues = [];
  if (ensureObject(value, 'data', issues)) {
    ensureArray(value.entries, 'entries', issues);
  }
  return issues;
}

function validateEvalReport(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues)) {
    return issues;
  }
  if (!hasOwn(value, 'generated') && !(value.meta && typeof value.meta.generated === 'string')) {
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
  ['subphase_id', 'timestamp', 'phase', 'agent'].forEach((field) => {
    ensureString(value[field], field, issues, { minLength: 1 });
  });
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
  ['executor_id', 'plan_type', 'plan_path', 'status'].forEach((field) => {
    ensureString(value[field], field, issues, { minLength: 1 });
  });
  if (hasOwn(value, 'snapshots') && Array.isArray(value.snapshots)) {
    value.snapshots.forEach((snapshot, index) => {
      const snapshotIssues = validateProgressSnapshotRef(snapshot);
      snapshotIssues.forEach((issue) => issues.push(`snapshots[${index}].${issue}`));
    });
  }
  return issues;
}

function validateRuntimePortfolio(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues) || !ensureArray(value.scripts, 'scripts', issues)) {
    return issues;
  }

  value.scripts.forEach((entry, index) => {
    if (!ensureObject(entry, `scripts[${index}]`, issues)) {
      return;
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
  });

  return issues;
}

function validateDeprecationsLedger(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues) || !ensureArray(value.deprecations, 'deprecations', issues)) {
    return issues;
  }
  value.deprecations.forEach((entry, index) => {
    if (!ensureObject(entry, `deprecations[${index}]`, issues)) {
      return;
    }
    ['path', 'owner', 'status', 'replacement_path', 'introduced_at', 'remove_after'].forEach((field) => {
      ensureString(entry[field], `deprecations[${index}].${field}`, issues, { minLength: 1 });
    });
  });
  return issues;
}

function validatePolicyCatalog(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues) || !ensureArray(value.policies, 'policies', issues)) {
    return issues;
  }
  value.policies.forEach((policy, index) => {
    if (!ensureObject(policy, `policies[${index}]`, issues)) {
      return;
    }
    ['id', 'description', 'severity', 'action', 'mode', 'condition', 'owner'].forEach((field) => {
      ensureString(policy[field], `policies[${index}].${field}`, issues, { minLength: 1 });
    });
    if (hasOwn(policy, 'inputs')) {
      ensureArray(policy.inputs, `policies[${index}].inputs`, issues);
    }
    if (hasOwn(policy, 'waiver_allowed')) {
      ensureBoolean(policy.waiver_allowed, `policies[${index}].waiver_allowed`, issues);
    }
  });
  return issues;
}

function validatePolicyWaivers(value) {
  const issues = [];
  if (!ensureObject(value, 'data', issues) || !ensureArray(value.waivers, 'waivers', issues)) {
    return issues;
  }
  value.waivers.forEach((waiver, index) => {
    if (!ensureObject(waiver, `waivers[${index}]`, issues)) {
      return;
    }
    ['policy_id', 'target', 'owner', 'reason', 'approved_by', 'created_at', 'expires_at'].forEach((field) => {
      ensureString(waiver[field], `waivers[${index}].${field}`, issues, { minLength: 1 });
    });
  });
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

module.exports = {
  ensureObject,
  ensureArray,
  ensureString,
  ensureBoolean,
  validatePayloadForSchema,
  validateVersionedDocument
};
