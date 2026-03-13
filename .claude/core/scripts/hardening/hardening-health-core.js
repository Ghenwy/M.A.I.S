'use strict';

const fs = require('fs');
const path = require('path');

const {
  PROJECT_ROOT,
  runNodeScript,
  nowIso
} = require('./hardening-utils');
const {
  GATE_RESULT_SCHEMA,
  GATE_RESULT_VERSION,
  validateGateResultShape
} = require('../shared/gate-emitter');

const GATE_ARTIFACTS_DIR = '.claude/Framework/reports/hardening/latest/gates';

function classifySeverityToPriority(severity) {
  if (severity === 'CRITICAL') return 'P0';
  if (severity === 'HIGH') return 'P1';
  if (severity === 'MEDIUM') return 'P2';
  return 'P3';
}

function collectFindingsFromIssueList(issues, source) {
  const findings = [];
  for (const issue of issues || []) {
    const severity = issue.severity || 'LOW';
    findings.push({
      source,
      code: issue.code || 'UNKNOWN',
      severity,
      priority: classifySeverityToPriority(severity),
      message: issue.message || 'No message',
      details: issue
    });
  }
  return findings;
}

function parseJsonStrict(text) {
  if (!text || !text.trim()) {
    return {
      ok: false,
      reason: 'EMPTY_STDOUT',
      message: 'Gate produced empty stdout while JSON output was required'
    };
  }

  try {
    return {
      ok: true,
      value: JSON.parse(text.trim())
    };
  } catch (error) {
    return {
      ok: false,
      reason: 'INVALID_JSON',
      message: `Gate emitted invalid JSON: ${error.message}`
    };
  }
}

function buildGateEvidence(producer, targetScope, filesScanned, violationsCount) {
  return {
    generated_at: nowIso(),
    producer,
    target_scope: targetScope || '',
    files_scanned: filesScanned || 0,
    violations_count: violationsCount || 0
  };
}

function createBrokenGateResult(gateId, run, message, details = {}, legacy = {}) {
  return {
    gate_id: gateId,
    status: 'BROKEN_GATE',
    exit_code: Number.isInteger(run?.exitCode) ? run.exitCode : 1,
    summary: {
      message,
      totals: legacy.summary?.totals || {}
    },
    evidence: buildGateEvidence(
      gateId,
      details.target_scope,
      details.files_scanned,
      details.violations_count
    ),
    schema: GATE_RESULT_SCHEMA,
    version: GATE_RESULT_VERSION,
    error: {
      message,
      details: {
        ...details,
        stdout_present: Boolean(run?.stdout && run.stdout.trim()),
        stderr_present: Boolean(run?.stderr && run.stderr.trim()),
        exit_code: run?.exitCode,
        signal: run?.signal || null,
        timed_out: Boolean(run?.timedOut),
        error_message: run?.errorMessage || null
      }
    },
    ...legacy
  };
}

function createBrokenGateFinding(gateId, result) {
  return {
    source: gateId,
    code: `${gateId.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}-BROKEN-GATE`,
    severity: 'CRITICAL',
    priority: 'P0',
    message: result.summary?.message || 'Broken gate detected',
    details: result.error?.details || {}
  };
}

function annotateGenericCheckResult(gateId, payload, run, options = {}) {
  const status = options.status || 'PASS';
  const legacySummary = payload.summary && typeof payload.summary === 'object'
    ? payload.summary
    : {};

  return {
    ...payload,
    gate_id: gateId,
    status,
    exit_code: Number.isInteger(run.exitCode) ? run.exitCode : 0,
    summary: {
      ...legacySummary,
      message: legacySummary.message || options.summaryMessage || `${gateId} completed with status ${status}`,
      totals: legacySummary.totals || options.totals || {}
    },
    evidence: buildGateEvidence(
      options.producer || gateId,
      options.targetScope,
      options.filesScanned,
      options.violationsCount
    ),
    schema: GATE_RESULT_SCHEMA,
    version: GATE_RESULT_VERSION
  };
}

function validateProducedGateResult(expectedGateId, run, payload) {
  const shape = validateGateResultShape(payload);
  if (!shape.valid) {
    return {
      valid: false,
      message: `Gate emitted invalid result shape: ${shape.errors.join('; ')}`
    };
  }

  if (payload.gate_id !== expectedGateId) {
    return {
      valid: false,
      message: `Gate emitted unexpected gate_id "${payload.gate_id}" (expected "${expectedGateId}")`
    };
  }

  if (payload.exit_code !== run.exitCode) {
    return {
      valid: false,
      message: `Gate exit_code mismatch: payload=${payload.exit_code} runtime=${run.exitCode}`
    };
  }

  if (payload.status === 'PASS' && run.exitCode !== 0) {
    return {
      valid: false,
      message: `Gate declared PASS with non-zero runtime exit code ${run.exitCode}`
    };
  }

  if (payload.status === 'FAIL' && run.exitCode === 0) {
    return {
      valid: false,
      message: 'Gate declared FAIL with zero runtime exit code'
    };
  }

  if (payload.status === 'BROKEN_GATE' && run.exitCode === 0) {
    return {
      valid: false,
      message: 'Gate declared BROKEN_GATE with zero runtime exit code'
    };
  }

  if (payload.status === 'SKIPPED_BY_POLICY' && run.exitCode !== 0) {
    return {
      valid: false,
      message: 'Gate declared SKIPPED_BY_POLICY with non-zero runtime exit code'
    };
  }

  return { valid: true };
}

function writeGateArtifacts(gateId, run, payload) {
  const baseDir = path.join(PROJECT_ROOT, GATE_ARTIFACTS_DIR);
  fs.mkdirSync(baseDir, { recursive: true });
  fs.writeFileSync(path.join(baseDir, `${gateId}.json`), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  fs.writeFileSync(path.join(baseDir, `${gateId}.stdout.log`), run?.stdout || '', 'utf8');
  fs.writeFileSync(path.join(baseDir, `${gateId}.stderr.log`), run?.stderr || '', 'utf8');
}

function createBrokenCheckResponse(definition, run, message, details = {}) {
  const broken = createBrokenGateResult(definition.gateId, run, message, {
    target_scope: definition.targetScope,
    ...details
  });
  writeGateArtifacts(definition.gateId, run, broken);
  return {
    result: broken,
    findings: [createBrokenGateFinding(definition.gateId, broken)]
  };
}

function runStructuredCheck(definition) {
  const run = runNodeScript(definition.script, definition.args, {
    timeoutMs: definition.timeoutMs
  });

  if (run.timedOut || run.errorMessage) {
    return createBrokenCheckResponse(
      definition,
      run,
      `${definition.gateId} failed to execute cleanly`
    );
  }

  const parsed = parseJsonStrict(run.stdout);
  if (!parsed.ok) {
    return createBrokenCheckResponse(
      definition,
      run,
      `${definition.gateId} did not produce valid structured output`,
      {
        reason: parsed.reason,
        parse_message: parsed.message
      }
    );
  }

  const payload = parsed.value;

  if (definition.requiresGateContract) {
    const validation = validateProducedGateResult(definition.gateId, run, payload);
    if (!validation.valid) {
      return createBrokenCheckResponse(definition, run, validation.message);
    }

    writeGateArtifacts(definition.gateId, run, payload);
    return { result: payload, findings: definition.findings(payload) };
  }

  if (!definition.validate(payload)) {
    return createBrokenCheckResponse(
      definition,
      run,
      `${definition.gateId} emitted JSON without the minimum required shape`
    );
  }

  const normalized = annotateGenericCheckResult(definition.gateId, payload, run, {
    status: definition.status(payload, run),
    summaryMessage: definition.summaryMessage(payload, run),
    totals: definition.totals(payload),
    producer: definition.producer,
    targetScope: definition.targetScope,
    filesScanned: definition.filesScanned(payload),
    violationsCount: definition.violationsCount(payload)
  });

  writeGateArtifacts(definition.gateId, run, normalized);
  return {
    result: normalized,
    findings: definition.findings(normalized)
  };
}

module.exports = {
  GATE_ARTIFACTS_DIR,
  classifySeverityToPriority,
  collectFindingsFromIssueList,
  parseJsonStrict,
  buildGateEvidence,
  createBrokenGateResult,
  createBrokenGateFinding,
  annotateGenericCheckResult,
  validateProducedGateResult,
  writeGateArtifacts,
  runStructuredCheck
};
