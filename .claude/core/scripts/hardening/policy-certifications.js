'use strict';

const fs = require('fs');
const path = require('path');

const {
  PROJECT_ROOT,
  resolveRepoPath,
  readJson,
  nowIso
} = require('./hardening-utils');
const {
  buildChecksum,
  writeVersionedJsonFile,
  readVersionedJsonFile
} = require('../shared/versioned-persistence');
const {
  DEFAULT_TTL_HOURS,
  README_MANAGED_BLOCK
} = require('./policy-engine-config');

function addHours(isoString, hours) {
  return new Date(new Date(isoString).getTime() + (hours * 60 * 60 * 1000)).toISOString();
}

function uniq(values) {
  return [...new Set(values.filter(Boolean))];
}

function loadCurrentStateHash(input) {
  return buildChecksum(input);
}

function buildCertificationNameFromFile(fileName) {
  if (fileName.startsWith('production-ready-')) return 'production-ready';
  if (fileName.startsWith('release-ready-')) return 'release-ready';
  if (fileName.startsWith('framework-health-')) return 'framework-health';
  if (fileName.startsWith('CERT-')) return 'preflight';
  return fileName.replace(/-\d{4}-\d{2}-\d{2}.*$/, '');
}

function readCertificationPayload(filePath) {
  const data = readVersionedJsonFile(filePath, null);
  if (!data) {
    return null;
  }

  if (data.certification && typeof data.certification === 'object') {
    return {
      name: data.certification.name,
      status: data.certification.status,
      issued_at: data.metadata?.generated_at || null,
      expires_at: data.certification.expires_at || null,
      state_hash: data.certification.state_hash || null,
      prerequisites: data.certification.prerequisites || [],
      evidence_refs: data.certification.evidence_refs || [],
      invalidated_by: data.certification.invalidated_by || [],
      legacy: true
    };
  }

  return data;
}

function listCertificationFiles() {
  const certDir = resolveRepoPath('.claude/Framework/certifications');
  const preflightDir = resolveRepoPath('.claude/Framework/preflight/certificates');
  const files = [];

  for (const dir of [certDir, preflightDir]) {
    if (!fs.existsSync(dir)) {
      continue;
    }
    for (const entry of fs.readdirSync(dir)) {
      if (entry.endsWith('.json')) {
        files.push(path.join(dir, entry));
      }
    }
  }

  return files.sort();
}

function groupLatestCertifications() {
  const latest = new Map();
  for (const filePath of listCertificationFiles()) {
    const fileName = path.basename(filePath);
    const name = buildCertificationNameFromFile(fileName);
    const existing = latest.get(name);
    if (!existing || fileName > existing.fileName) {
      latest.set(name, { filePath, fileName });
    }
  }
  return latest;
}

function evaluateCertificationExpiry(policyState, waivers, profile, verdicts, actions, pushVerdict) {
  const latest = groupLatestCertifications();
  for (const [name, entry] of latest.entries()) {
    const payload = readCertificationPayload(entry.filePath);
    if (!payload) {
      continue;
    }
    const ttlHours = DEFAULT_TTL_HOURS[name] || 24;
    const issuedAt = payload.issued_at || nowIso();
    const expiresAt = payload.expires_at || addHours(issuedAt, ttlHours);
    const evidenceRefs = Array.isArray(payload.evidence_refs) ? payload.evidence_refs : [];
    const currentState = loadCurrentStateHash({
      name,
      profile,
      policy_summary: policyState.summary,
      evidence_refs: evidenceRefs.map((ref) => readJson(resolveRepoPath(ref), null))
    });
    const invalidatedBy = [];

    if (Date.now() > new Date(expiresAt).getTime()) {
      invalidatedBy.push('ttl_expired');
    }
    if (!payload.state_hash) {
      invalidatedBy.push('missing_state_hash');
    } else if (payload.state_hash !== currentState) {
      invalidatedBy.push('state_hash_changed');
    }
    if (name === 'framework-health' && policyState.healthGateStatus !== 'PASS') {
      invalidatedBy.push('health_gate_block');
    }
    if (name === 'release-ready' && policyState.summary.status !== 'PASS') {
      invalidatedBy.push('policy_gate_block');
    }
    if (invalidatedBy.length === 0) {
      continue;
    }

    pushVerdict(
      entry.filePath.replace(PROJECT_ROOT, '').replace(/^\/+/, ''),
      'certification_expired',
      'HIGH',
      'invalidate-cert',
      'VIOLATION',
      `Certification "${name}" is no longer valid`,
      { invalidated_by: invalidatedBy, expires_at: expiresAt },
      waivers,
      profile,
      verdicts,
      actions
    );
  }
}

function buildLifecycleReport(portfolio, actions) {
  const actionMap = new Map();
  for (const action of actions) {
    if (!actionMap.has(action.target)) {
      actionMap.set(action.target, []);
    }
    actionMap.get(action.target).push(action.action);
  }

  const byLifecycle = {};
  for (const entry of portfolio.scripts) {
    byLifecycle[entry.lifecycle] = (byLifecycle[entry.lifecycle] || 0) + 1;
  }

  return {
    generated_at: nowIso(),
    summary: {
      total_artifacts: portfolio.scripts.length,
      by_lifecycle: byLifecycle
    },
    artifacts: portfolio.scripts.map((entry) => ({
      path: entry.path,
      owner: entry.owner,
      lifecycle: entry.lifecycle,
      surface: entry.surface,
      status: entry.status,
      public_contract: entry.public_contract,
      implementation_status: entry.implementation_status,
      policy_actions: uniq(actionMap.get(entry.path) || []),
      age_days: entry.age_days
    }))
  };
}

function buildCertificationRecord(name, profile, status, evidenceRefs, prerequisites, invalidatedBy) {
  const issuedAt = nowIso();
  const expiresAt = addHours(issuedAt, DEFAULT_TTL_HOURS[name] || 24);
  const stateHash = loadCurrentStateHash({
    name,
    profile,
    evidence_refs: evidenceRefs.map((ref) => readJson(resolveRepoPath(ref), null)),
    prerequisites
  });

  return {
    name,
    target: 'repo',
    profile,
    status,
    issued_at: issuedAt,
    expires_at: expiresAt,
    state_hash: stateHash,
    prerequisites,
    evidence_refs: evidenceRefs,
    invalidated_by: invalidatedBy || []
  };
}

function buildCertificationTargetPath(name, issuedAt) {
  const date = (issuedAt || nowIso()).slice(0, 10);
  return `.claude/Framework/certifications/${name}-${date}.json`;
}

function writeCertificationRecord(name, record, options = {}) {
  const targetPath = buildCertificationTargetPath(name, record.issued_at);
  if (options.write !== false) {
    writeVersionedJsonFile(resolveRepoPath(targetPath), record, {
      schema: 'certification-record.v1',
      producer: 'policy-engine'
    });
  }
  return targetPath;
}

function buildClaimsPayload(policyReport, certificationPath, policyReportPath, lifecycleReportPath) {
  return {
    generated_at: nowIso(),
    status: policyReport.summary.status === 'PASS' ? 'READY_FOR_RELEASE_GATE' : 'NOT_CERTIFIED',
    managed_block: README_MANAGED_BLOCK,
    readme_managed: true,
    certification_path: certificationPath,
    policy_report_path: policyReportPath,
    lifecycle_report_path: lifecycleReportPath
  };
}

function renderClaimsMarkdown(claims, policyReport, certificationRecord) {
  return [
    '# Policy Claims',
    '',
    `Generated: ${claims.generated_at}`,
    `Readiness status: ${claims.status}`,
    `Policy gate: ${policyReport.summary.status}`,
    `Certification record: ${claims.certification_path || 'none'}`,
    `Certification status: ${certificationRecord.status}`,
    '',
    'This file is generated by the policy engine. Do not hand-edit readiness claims.'
  ].join('\n');
}

module.exports = {
  loadCurrentStateHash,
  buildCertificationNameFromFile,
  readCertificationPayload,
  listCertificationFiles,
  groupLatestCertifications,
  evaluateCertificationExpiry,
  buildLifecycleReport,
  buildCertificationRecord,
  buildCertificationTargetPath,
  writeCertificationRecord,
  buildClaimsPayload,
  renderClaimsMarkdown
};
