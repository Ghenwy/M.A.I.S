'use strict';

const {
  normalizeAgentMemory,
  normalizeFrameworkMemory,
  normalizeMaisMemory,
  normalizeExecutorMemory
} = require('./memory-normalizers');
const { buildChecksum } = require('./versioned-persistence-core');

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
    return { generated: new Date().toISOString() };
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

const MIGRATORS = {
  'agent-memory.v1': normalizeAgentMemory,
  'framework-memory.v1': normalizeFrameworkMemory,
  'mais-memory.v1': normalizeMaisMemory,
  'executor-memory.v1': normalizeExecutorMemory,
  'history-line.v1': normalizeHistoryEntry,
  'rsi-history.v1': normalizeRsiHistory,
  'eval-baseline.v1': normalizeEvalReport,
  'eval-static.v1': normalizeEvalReport,
  'eval-contracts.v1': normalizeEvalReport,
  'eval-quality.v1': normalizeEvalReport,
  'eval-benchmark.v1': normalizeEvalReport,
  'eval-real-benchmark.v1': normalizeEvalReport,
  'rsi-diagnosis.v1': normalizeDiagnosis,
  'rsi-diagnosis-ai.v1': normalizeDiagnosis,
  'executor-snapshot.v1': normalizeExecutorSnapshot,
  'progress-snapshot-ref.v1': normalizeProgressSnapshotRef,
  'progress-executor.v1': normalizeProgressExecutor
};

function migrateLegacyPayload(schemaId, value) {
  const migrator = MIGRATORS[schemaId];
  return migrator ? migrator(value) : value;
}

module.exports = {
  normalizeHistoryEntry,
  normalizeRsiHistory,
  normalizeEvalReport,
  normalizeDiagnosis,
  normalizeExecutorSnapshot,
  normalizeProgressSnapshotRef,
  normalizeProgressExecutor,
  migrateLegacyPayload
};
